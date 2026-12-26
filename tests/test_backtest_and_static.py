"""Pruebas unitarias para el motor de backtest causal y el exportador estático (GitHub Pages)."""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd
import pytest

from src.backtest import run_causal_dca_backtest
from src.dashboard import DashboardStateCache, export_static_site


def _make_synthetic_cycle_series() -> dict[str, list]:
    """Genera un ciclo sintético (euforia -> crash -> recuperación) para probar el backtest."""
    dates = pd.date_range("2021-01-01", "2023-12-31", freq="D")
    n = len(dates)
    prices = []
    scores = []
    pl = []
    nupl = []
    mom = []
    spi = []
    mom_ref = []

    for i in range(n):
        frac = i / max(1, n - 1)
        if frac < 0.30:
            # Año 1: burbuja / sobrecompra (precio alto, score 75-90)
            p = 55_000.0 + 10_000.0 * (frac / 0.30)
            sc = 75.0 + 15.0 * (frac / 0.30)
            mref = 40_000.0
        elif frac < 0.65:
            # Año 2: crash / capitulación (precio bajo, score 12-18)
            p = 18_000.0
            sc = 15.0
            mref = 35_000.0
        else:
            # Año 3: recuperación (precio sube a 50,000, score 42)
            p = 18_000.0 + 32_000.0 * ((frac - 0.65) / 0.35)
            sc = 42.0
            mref = 28_000.0

        prices.append(round(p, 2))
        scores.append(round(sc, 1))
        pl.append(round(sc, 1))
        nupl.append(round(sc, 1))
        mom.append(round(sc, 1))
        spi.append(round(sc, 1))
        mom_ref.append(mref)

    return {
        "dates": [d.strftime("%Y-%m-%d") for d in dates],
        "price_usd": prices,
        "risk_score": scores,
        "score_power_law": pl,
        "score_nupl": nupl,
        "score_momentum": mom,
        "score_spiral": spi,
        "momentum_ref_usd": mom_ref,
    }


def test_backtest_equal_budget_and_beats_blind_dca_through_bubble_crash() -> None:
    """En un ciclo burbuja->crash->recuperación, pausar en euforia y acumular en suelo supera al DCA fijo con igual presupuesto."""
    series = _make_synthetic_cycle_series()
    res = run_causal_dca_backtest(series, start_date="2021-01-01", monthly_budget_usd=100.0, mode="accumulate")

    # Exactamente el mismo presupuesto total en ambas estrategias
    assert res.watcher.total_budget_usd == pytest.approx(res.fixed_dca.total_budget_usd)
    assert res.months_count == 36
    assert res.watcher.total_budget_usd == pytest.approx(3600.0)

    # Nunca gasta más que el presupuesto ni deja caja negativa
    assert res.watcher.cash_reserve_usd >= 0.0
    assert res.watcher.usd_invested <= res.watcher.total_budget_usd + 1e-6

    # En burbuja pausó compras y en crash desplegó la reserva comprando más barato
    assert res.watcher.paused_months >= 9
    assert res.watcher.sells_count == 0
    assert res.watcher.btc_accumulated > res.fixed_dca.btc_accumulated
    assert res.watcher.final_value_usd > res.fixed_dca.final_value_usd
    assert res.watcher.avg_buy_price_usd is not None and res.fixed_dca.avg_buy_price_usd is not None
    assert res.watcher.avg_buy_price_usd < res.fixed_dca.avg_buy_price_usd
    # El colchón de efectivo amortigua el drawdown máximo
    assert res.watcher.max_drawdown_pct > res.fixed_dca.max_drawdown_pct


def test_backtest_full_cycle_takes_profit_in_overbought_when_not_vetoed() -> None:
    """En modo ciclo completo, si acumula barato y luego entra a euforia (>=70 sin veto), realiza tomas de ganancia."""
    dates = pd.date_range("2022-01-01", "2024-06-30", freq="D")
    n = len(dates)
    prices, scores, mref = [], [], []
    for i in range(n):
        if i < n // 2:
            prices.append(20_000.0)
            scores.append(15.0)
            mref.append(19_000.0)  # sobre ref -> sin veto
        else:
            prices.append(90_000.0)
            scores.append(88.0)  # extremo de ciclo
            mref.append(50_000.0)  # sobre ref -> sin veto

    series = {
        "dates": [d.strftime("%Y-%m-%d") for d in dates],
        "price_usd": prices,
        "risk_score": scores,
        "score_power_law": scores,
        "score_nupl": scores,
        "score_momentum": scores,
        "score_spiral": scores,
        "momentum_ref_usd": mref,
    }
    res_acc = run_causal_dca_backtest(series, monthly_budget_usd=100.0, mode="accumulate")
    res_full = run_causal_dca_backtest(series, monthly_budget_usd=100.0, mode="full_cycle")

    assert res_acc.watcher.sells_count == 0
    assert res_full.watcher.sells_count > 0
    assert res_full.watcher.cash_reserve_usd > res_acc.watcher.cash_reserve_usd


def test_backtest_high_divergence_cuts_buy_multiplier_in_half() -> None:
    """Si los pilares divergen > 35 pts, el despliegue en zona de compra se reduce a la mitad."""
    dates = pd.date_range("2023-01-01", "2023-06-30", freq="D")
    n = len(dates)
    base_series = {
        "dates": [d.strftime("%Y-%m-%d") for d in dates],
        "price_usd": [30_000.0] * n,
        "risk_score": [30.0] * n,  # Acumulación (1.5x)
        "score_power_law": [30.0] * n,
        "score_nupl": [30.0] * n,
        "score_momentum": [30.0] * n,
        "score_spiral": [30.0] * n,
        "momentum_ref_usd": [25_000.0] * n,
    }
    div_series = dict(base_series)
    div_series["score_power_law"] = [10.0] * n
    div_series["score_momentum"] = [60.0] * n  # brecha 50 > 35 -> recorte 50% (1.5x -> 0.75x)

    res_calm = run_causal_dca_backtest(base_series, monthly_budget_usd=100.0, mode="accumulate")
    res_div = run_causal_dca_backtest(div_series, monthly_budget_usd=100.0, mode="accumulate")

    assert res_div.watcher.usd_invested < res_calm.watcher.usd_invested
    assert res_div.watcher.cash_reserve_usd > res_calm.watcher.cash_reserve_usd


def test_export_static_site_generates_pages_bundle(tmp_path: Path) -> None:
    """Verifica que export_static_site genere docs/.nojekyll, assets y data/dashboard.json válidos."""

    class StubCache(DashboardStateCache):
        def get_payload(self, *, force_refresh=False, dca_base_usd=None, capital_usd=None):
            return {
                "model_version": "v1.0",
                "date_utc": "2026-12-26",
                "fetched_at_utc": "2026-12-26 00:15:00 UTC",
                "summary": {"risk_score": 12.0, "price_usd": 50_000.0},
                "series": {"dates": ["2026-12-26"], "price_usd": [50_000.0], "risk_score": [12.0]},
            }

    hist_csv = tmp_path / "history_v1.csv"
    hist_csv.write_text("date_utc,price_usd\n2026-12-26,50000\n", encoding="utf-8")

    web_src = tmp_path / "web_src"
    web_src.mkdir()
    (web_src / "index.html").write_text("<html><body>BTC Watcher</body></html>", encoding="utf-8")
    (web_src / "bluepaper.html").write_text("<html><body>Bluepaper</body></html>", encoding="utf-8")

    out_dir = tmp_path / "docs"
    cache = StubCache(history_path=hist_csv, persist_disk=False)
    export_static_site(out_dir, cache=cache, web_dir=web_src, persist_disk=False)

    assert (out_dir / ".nojekyll").is_file()
    assert (out_dir / "index.html").is_file()
    assert (out_dir / "bluepaper.html").is_file()
    assert (out_dir / "data" / "history_v1.csv").is_file()

    exported = json.loads((out_dir / "data" / "dashboard.json").read_text(encoding="utf-8"))
    assert exported["static_mode"] is True
    assert exported["date_utc"] == "2026-12-26"
