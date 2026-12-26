"""Pruebas unitarias para indicadores causales, motor anti-retrofitting, fallbacks y veto."""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
import pytest

from src.config import GENESIS_DATE_STR, PILLAR_WEIGHTS, PILLAR_WEIGHTS_NO_NUPL
from src.indicators import (
    classify_rainbow_band,
    compute_expanding_power_law,
    compute_halving_spiral,
    compute_momentum_pillar_series,
)
from src.providers import (
    HttpClient,
    ProviderError,
    fetch_block_height,
    fetch_onchain_metrics,
    fetch_unified_price_history,
)
from src.risk_engine import (
    build_historical_dashboard_timeseries,
    compute_anti_retrofit_series,
    compute_anti_retrofit_subscore,
    compute_composite_score_and_dispersion,
    evaluate_market_risk,
    evaluate_trend_veto,
)


def _make_synthetic_market_data(num_days: int = 3_200, start_date: str = "2013-01-01") -> tuple[pd.DataFrame, pd.Series, pd.Series]:
    """Genera series diarias deterministas de precio, NUPL y STH Realized Price para pruebas."""
    rng = np.random.default_rng(seed=42)
    dates = pd.date_range(start=start_date, periods=num_days, freq="D")
    genesis = pd.Timestamp(GENESIS_DATE_STR)
    days_since_genesis = (dates - genesis).days.to_numpy(dtype=np.float64)

    # Tendencia Power Law base + ciclo sinusoidal + ruido reproducible
    cycle_wave = 0.28 * np.sin(2.0 * np.pi * np.arange(num_days) / 1_460.0)
    noise = rng.normal(0.0, 0.03, size=num_days)
    log_price = -16.5 + 5.6 * np.log10(days_since_genesis) + cycle_wave + noise
    close = np.power(10.0, log_price)

    price_df = pd.DataFrame(
        {
            "date": dates,
            "open": close * 0.995,
            "high": close * 1.015,
            "low": close * 0.985,
            "close": close,
            "volume": np.full(num_days, 15_000.0),
        }
    )

    sth_rp = pd.Series(close, index=dates).rolling(155, min_periods=1).mean()
    nupl = pd.Series(np.clip(0.35 + 0.35 * np.sin(2.0 * np.pi * np.arange(num_days) / 1_460.0), -0.6, 0.85), index=dates)
    return price_df, nupl, sth_rp


def test_expanding_ols_matches_polyfit_and_has_zero_lookahead() -> None:
    """Garantiza que la regresión OLS log-log expansiva coincida con polyfit y no tenga sesgo de futuro."""
    price_df, nupl_s, sth_s = _make_synthetic_market_data(num_days=3_100)
    cutoff_idx = 2_400
    cutoff_date = price_df["date"].iloc[cutoff_idx]

    # Ejecución A: serie truncada estrictamente en cutoff_date
    truncated_df = price_df.iloc[: cutoff_idx + 1].copy()
    pl_trunc = compute_expanding_power_law(truncated_df)
    snap_trunc = evaluate_market_risk(
        truncated_df,
        block_height=880_000,
        nupl_series=nupl_s.iloc[: cutoff_idx + 1],
        sth_realized_price_series=sth_s.iloc[: cutoff_idx + 1],
        as_of_date=cutoff_date,
    )

    # Ejecución B: serie completa con una burbuja extrema 50x añadida en fechas futuras (> cutoff_date)
    shocked_df = price_df.copy()
    shocked_df.loc[shocked_df["date"] > cutoff_date, "close"] *= 50.0
    shocked_nupl = nupl_s.copy()
    shocked_nupl.loc[shocked_nupl.index > cutoff_date] = 0.98
    shocked_sth = sth_s.copy()
    shocked_sth.loc[shocked_sth.index > cutoff_date] *= 30.0

    pl_full = compute_expanding_power_law(shocked_df)
    snap_from_full = evaluate_market_risk(
        shocked_df,
        block_height=880_000,
        nupl_series=shocked_nupl,
        sth_realized_price_series=shocked_sth,
        as_of_date=cutoff_date,
    )

    # Invariante anti-retrofitting: los resultados en cutoff_date deben ser idénticos
    row_a = pl_trunc.loc[cutoff_date]
    row_b = pl_full.loc[cutoff_date]
    assert row_a["fair_value_usd"] == pytest.approx(row_b["fair_value_usd"], rel=1e-12, abs=1e-12)
    assert row_a["log_residual"] == pytest.approx(row_b["log_residual"], rel=1e-12, abs=1e-12)
    assert row_a["rainbow_band"] == row_b["rainbow_band"]

    assert snap_trunc.risk_score == pytest.approx(snap_from_full.risk_score, abs=1e-12)
    assert snap_trunc.score_power_law == pytest.approx(snap_from_full.score_power_law, abs=1e-12)
    assert snap_trunc.score_nupl == pytest.approx(snap_from_full.score_nupl, abs=1e-12)
    assert snap_trunc.score_momentum == pytest.approx(snap_from_full.score_momentum, abs=1e-12)

    # Validación numérica contra np.polyfit directo sobre la ventana [0 .. cutoff_idx]
    log_d = np.log10(pl_trunc["days_since_genesis"].to_numpy(dtype=np.float64))
    log_p = np.log10(pl_trunc["close"].to_numpy(dtype=np.float64))
    expected_slope, expected_intercept = np.polyfit(log_d, log_p, 1)

    assert row_a["ols_slope"] == pytest.approx(expected_slope, rel=1e-10)
    assert row_a["ols_intercept"] == pytest.approx(expected_intercept, rel=1e-10)


@pytest.mark.parametrize(
    ("z_sigma", "expected_band"),
    [
        (-1.80, "Liquidación extrema"),
        (-1.50, "Acumulación fuerte"),
        (-0.81, "Acumulación fuerte"),
        (-0.50, "Zona de valor"),
        (0.00, "Valor justo"),
        (0.39, "Valor justo"),
        (0.75, "Expansión alcista"),
        (1.00, "Sobrecompra"),
        (1.60, "Sobrecompra"),
        (1.61, "Burbuja extrema"),
    ],
)
def test_classify_rainbow_band_seven_tiers(z_sigma: float, expected_band: str) -> None:
    """Verifica las 7 bandas estilo Rainbow y sus fronteras en unidades de sigma acumulada."""
    assert classify_rainbow_band(z_sigma) == expected_band


def test_halving_spiral_anchors_and_cycle_math() -> None:
    """Comprueba anclajes deterministas del Pilar 4: máximo en 28% y mínimo en 78% del ciclo."""
    # Pico alcista histórico: 28% de 210,000 = 58,800 bloques dentro del ciclo
    peak = compute_halving_spiral(840_000 + 58_800)
    assert peak.cycle_progress == pytest.approx(0.28, abs=1e-9)
    assert peak.cycle_progress_pct == pytest.approx(28.0, abs=1e-7)
    assert peak.score_spiral == pytest.approx(100.0, abs=1e-9)
    assert peak.approx_days_since_halving == round(58_800 / 144.0)

    # Suelo bajista histórico: 78% de 210,000 = 163,800 bloques dentro del ciclo
    trough = compute_halving_spiral(840_000 + 163_800)
    assert trough.cycle_progress == pytest.approx(0.78, abs=1e-9)
    assert trough.score_spiral == pytest.approx(0.0, abs=1e-9)

    # Puntos medios (0.03 y 0.53 del ciclo) deben mapear a 50.0
    mid = compute_halving_spiral(840_000 + int(0.53 * 210_000))
    assert mid.score_spiral == pytest.approx(50.0, abs=1e-6)

    # Invariancia por época de halving
    epoch_3 = compute_halving_spiral(630_000 + 42_000)
    epoch_4 = compute_halving_spiral(840_000 + 42_000)
    assert epoch_3.score_spiral == pytest.approx(epoch_4.score_spiral, abs=1e-12)


def test_anti_retrofit_normalization_combines_expansive_and_8y_rolling() -> None:
    """Verifica el promedio 50/50 entre percentil expansivo completo y ventana móvil de 2,920 días."""
    # 3,501 días: primeros 581 días muy altos (1000..1580), últimos 2,920 días entre 0 y 500
    total_days = 3_501
    dates = pd.date_range("2015-01-01", periods=total_days, freq="D")
    early_high = np.linspace(1_000.0, 1_580.0, 581)
    recent_window = np.linspace(0.0, 500.0, 2_920)
    values = np.concatenate([early_high, recent_window])
    series = pd.Series(values, index=dates)

    # El último valor (500.0) es el máximo absoluto de los últimos 2,920 días (P_roll = 1.0),
    # pero en la ventana expansiva completa tiene 2,919 menores de 3,500 intervalos (P_exp = 2919 / 3500).
    res = compute_anti_retrofit_subscore(series)
    expected_p_roll = 1.0
    expected_p_exp = 2_919.0 / 3_500.0
    expected_subscore = (0.5 * expected_p_exp + 0.5 * expected_p_roll) * 100.0

    assert res.p_roll == pytest.approx(expected_p_roll, abs=1e-9)
    assert res.p_exp == pytest.approx(expected_p_exp, abs=1e-9)
    assert res.subscore == pytest.approx(expected_subscore, abs=1e-7)


def test_nupl_fallback_reweights_remaining_pillars_to_100_pct() -> None:
    """Cuando NUPL falla, desactiva el pilar y repondera a 35/65, 20/65 y 10/65."""
    score, disp, high_div, weights = compute_composite_score_and_dispersion(
        score_power_law=40.0,
        score_nupl=None,
        score_momentum=70.0,
        score_spiral=10.0,
        nupl_fallback_used=True,
    )
    assert sum(weights.values()) == pytest.approx(1.0, abs=1e-12)
    assert weights == pytest.approx(PILLAR_WEIGHTS_NO_NUPL)

    expected_score = (35.0 * 40.0 + 20.0 * 70.0 + 10.0 * 10.0) / 65.0
    assert score == pytest.approx(expected_score, abs=1e-9)
    assert disp == pytest.approx(60.0, abs=1e-9)
    assert high_div is True

    # Con los 4 pilares activos usa 35%, 35%, 20%, 10% y umbral estricto > 35 en dispersión
    score_ok, disp_ok, high_div_ok, weights_ok = compute_composite_score_and_dispersion(
        score_power_law=50.0,
        score_nupl=60.0,
        score_momentum=40.0,
        score_spiral=25.0,
        nupl_fallback_used=False,
    )
    assert weights_ok == pytest.approx(PILLAR_WEIGHTS)
    assert score_ok == pytest.approx(0.35 * 50.0 + 0.35 * 60.0 + 0.20 * 40.0 + 0.10 * 25.0)
    assert disp_ok == pytest.approx(35.0)
    assert high_div_ok is False  # Estricto > 35


def test_sth_staleness_over_4_days_activates_mm200_fallback() -> None:
    """Verifica que un STH Realized Price con desfase > 4 días active automáticamente MM200 diaria."""
    price_df, nupl_s, _ = _make_synthetic_market_data(num_days=400, start_date="2024-01-01")
    ref_date = price_df["date"].max()

    class StubStaleOnchainClient(HttpClient):
        def __init__(self) -> None:
            pass

        def get_json(self, url: str, *, params: dict[str, Any] | None = None, headers: dict[str, str] | None = None) -> Any:
            if "sth-realized-price" in url:
                # 6 días de retraso (> 4 días permitidos)
                stale_day = (ref_date - pd.Timedelta(6, unit="D")).strftime("%Y-%m-%d")
                return [{"d": stale_day, "sthRealizedPrice": "55000.0"}]
            if "/nupl" in url:
                raise ProviderError("Endpoint NUPL caído")
            if "coinmetrics" in url:
                # Serie fresca derivada de CapMVRVCur (MVRV = 2.0 => NUPL = 0.5)
                return {
                    "data": [
                        {"time": d.strftime("%Y-%m-%dT00:00:00Z"), "CapMVRVCur": "2.0"}
                        for d in price_df["date"]
                    ]
                }
            raise ProviderError(f"URL no esperada: {url}")

    stub = StubStaleOnchainClient()
    onchain = fetch_onchain_metrics(ref_date, client=stub)

    assert onchain.sth_fallback_used is True
    assert onchain.sth_source == "MM200"
    assert onchain.nupl_fallback_used is False
    assert onchain.nupl_source == "coinmetrics_mvrv_derived"
    assert onchain.nupl_series.iloc[-1] == pytest.approx(0.5, abs=1e-9)

    mom_df = compute_momentum_pillar_series(
        price_df,
        onchain.sth_realized_price_series,
        sth_fallback_used=onchain.sth_fallback_used,
    )
    assert mom_df["momentum_source"].iloc[-1] == "MM200"
    expected_mm200 = price_df["close"].iloc[-200:].mean()
    assert mom_df["momentum_ref_usd"].iloc[-1] == pytest.approx(expected_mm200, rel=1e-9)


def test_weekly_trend_veto_requires_two_consecutive_sunday_closes_below_ref() -> None:
    """Comprueba que trend_veto solo se active cuando los últimos 2 domingos cerraron bajo STH/MM200."""
    # 21 días terminando el miércoles 2026-12-23 (incluye domingos 2026-12-13 y 2026-12-20)
    dates = pd.date_range("2026-12-03", "2026-12-23", freq="D")
    close = pd.Series(100_000.0, index=dates)
    ref = pd.Series(95_000.0, index=dates)

    # Caso 1: Ambos domingos (12-13 y 12-20) cierran bajo la referencia (90k < 95k)
    close.loc[pd.Timestamp("2026-12-13")] = 90_000.0
    close.loc[pd.Timestamp("2026-12-20")] = 91_000.0
    assert evaluate_trend_veto(close, ref) is True

    # Caso 2: Solo el último domingo cerró bajo la referencia, el anterior cerró arriba
    close.loc[pd.Timestamp("2026-12-13")] = 96_000.0
    assert evaluate_trend_veto(close, ref) is False

    # Caso 3: Caídas entre semana (martes/miércoles), pero domingos por encima -> sin veto
    close.loc[pd.Timestamp("2026-12-20")] = 97_000.0
    close.loc[pd.Timestamp("2026-12-22")] = 80_000.0
    close.loc[pd.Timestamp("2026-12-23")] = 80_000.0
    assert evaluate_trend_veto(close, ref) is False


def test_layer1_fallbacks_rpc_to_mempool_and_binance_to_kraken(tmp_path: Any) -> None:
    """Valida el fallback automático de RPC -> mempool.space y de Binance -> Kraken XBTUSD."""
    seed_csv = tmp_path / "btc_seed_2011_2017.csv"
    seed_dates = pd.date_range("2010-12-25", "2017-08-17", freq="D")
    pd.DataFrame(
        {
            "date": seed_dates.strftime("%Y-%m-%d"),
            "open": 500.0,
            "high": 510.0,
            "low": 490.0,
            "close": 505.0,
            "volume": 100.0,
        }
    ).to_csv(seed_csv, index=False)

    class Layer1FallbackStub(HttpClient):
        def __init__(self) -> None:
            pass

        def post_json(self, url: str, payload: dict[str, Any], **kwargs: Any) -> Any:
            raise ProviderError("Nodo RPC local fuera de línea")

        def get_text(self, url: str, **kwargs: Any) -> str:
            if "mempool.space" in url:
                return "890123"
            raise ProviderError("Endpoint desconocido")

        def get_json(self, url: str, **kwargs: Any) -> Any:
            if "binance" in url:
                raise ProviderError("Binance HTTP 451/503")
            if "kraken.com" in url:
                ts_1 = int(pd.Timestamp("2017-08-18", tz="UTC").timestamp())
                ts_2 = int(pd.Timestamp("2017-08-19", tz="UTC").timestamp())
                return {
                    "error": [],
                    "result": {
                        "XXBTZUSD": [
                            [ts_1, "4200.0", "4350.0", "4100.0", "4280.0", "4250.0", "1200.0", 100],
                            [ts_2, "4280.0", "4400.0", "4180.0", "4360.0", "4310.0", "1300.0", 110],
                        ],
                        "last": ts_2,
                    },
                }
            raise ProviderError(f"URL inesperada: {url}")

    stub = Layer1FallbackStub()
    blk = fetch_block_height(stub, rpc_url="http://127.0.0.1:8332", rpc_user="btc", rpc_pass="secret")
    assert blk.block_height == 890_123
    assert blk.source == "mempool_space"

    prices = fetch_unified_price_history(stub, seed_path=seed_csv, persist_seed=False)
    assert prices.seed_source == "local_seed_csv"
    assert prices.recent_source == "kraken_xbtusd"
    assert prices.df["date"].min() <= pd.Timestamp("2011-01-01")
    assert prices.df["close"].iloc[-1] == pytest.approx(4_360.0)


def test_dashboard_historical_timeseries_matches_point_in_time_snapshot() -> None:
    """Verifica que la serie histórica completa del Dashboard coincida exactamente con el cálculo puntual."""
    price_df, nupl_s, sth_s = _make_synthetic_market_data(num_days=900, start_date="2022-01-01")

    # Comparar compute_anti_retrofit_series en múltiples fechas contra compute_anti_retrofit_subscore puntual
    full_scores = compute_anti_retrofit_series(nupl_s)
    for check_idx in (120, 450, 899):
        dt = nupl_s.index[check_idx]
        point = compute_anti_retrofit_subscore(nupl_s, as_of_date=dt)
        assert full_scores.loc[dt] == pytest.approx(point.subscore, abs=1e-10)

    snap = evaluate_market_risk(
        price_df,
        block_height=900_000,
        nupl_series=nupl_s,
        sth_realized_price_series=sth_s,
    )
    hist_df = build_historical_dashboard_timeseries(
        price_df,
        block_height=900_000,
        nupl_series=nupl_s,
        sth_realized_price_series=sth_s,
    )

    last_row = hist_df.iloc[-1]
    assert last_row["risk_score"] == pytest.approx(snap.risk_score, abs=1e-9)
    assert last_row["fair_value_usd"] == pytest.approx(snap.fair_value_usd, abs=1e-9)
    assert last_row["band_m15_usd"] < last_row["fair_value_usd"] < last_row["band_p16_usd"]

