"""Motor de normalización anti-retrofitting, score compuesto, dispersión y veto de tendencia."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd

from src.config import (
    EXPANSIVE_WEIGHT,
    HIGH_DIVERGENCE_THRESHOLD,
    MODEL_VERSION,
    PILLAR_WEIGHTS,
    PILLAR_WEIGHTS_NO_NUPL,
    ROLLING_PERCENTILE_WINDOW_DAYS,
    ROLLING_WEIGHT,
    TREND_VETO_SUNDAYS_REQUIRED,
)
from src.indicators import (
    HalvingSpiralMetrics,
    compute_expanding_power_law,
    compute_halving_spiral,
    compute_momentum_pillar_series,
    compute_nupl_pillar_series,
)


@dataclass(frozen=True)
class PillarNormalizationDetail:
    """Detalle de percentiles expansivo y móvil (8 años) para un pilar en la fecha `t`."""

    raw_value: float
    p_exp: float  # [0.0, 1.0]
    p_roll: float  # [0.0, 1.0]
    subscore: float  # [0.0, 100.0]


@dataclass(frozen=True)
class RiskEvaluationSnapshot:
    """Instantánea completa de evaluación cuantitativa para una fecha UTC `t`."""

    date_utc: str
    model_version: str
    price_usd: float
    fair_value_usd: float
    rainbow_band: str
    dist_fair_pct: float
    residual_z_sigma: float
    nupl_raw: float | None
    nupl_source: str
    nupl_fallback: bool
    momentum_ref_usd: float
    momentum_source: str
    sth_fallback: bool
    dist_momentum_pct: float
    block_height: int
    cycle_progress_pct: float
    approx_days_since_halving: int
    score_power_law: float
    score_nupl: float | None
    score_momentum: float
    score_spiral: float
    active_weights: dict[str, float]
    risk_score: float
    dispersion: float
    high_divergence: bool
    trend_veto: bool


def empirical_percentile_rank(sample: np.ndarray, current_value: float) -> float:
    """Calcula el percentil empírico en `[0.0, 1.0]` de `current_value` dentro de `sample`.

    Usa interpolación simétrica de empates `(menores + 0.5 * (iguales - 1)) / (n - 1)`
    para cubrir exactamente `[0.0, 1.0]` sin sesgo direccional.
    """
    finite = sample[np.isfinite(sample)]
    m = len(finite)
    if m == 0 or not np.isfinite(current_value):
        raise ValueError("Muestra vacía o valor actual no finito al calcular percentil.")
    if m == 1:
        return 0.5

    less = float(np.sum(finite < current_value))
    equal = float(np.sum(finite == current_value))
    if equal == 0.0:
        # Si current_value no está exactamente en el arreglo, interpola posición relativa
        rank = less / float(m)
    else:
        rank = (less + 0.5 * (equal - 1.0)) / float(m - 1)
    return float(np.clip(rank, 0.0, 1.0))


def compute_anti_retrofit_subscore(
    series: pd.Series,
    as_of_date: pd.Timestamp | str | None = None,
    *,
    rolling_window_days: int = ROLLING_PERCENTILE_WINDOW_DAYS,
    expansive_weight: float = EXPANSIVE_WEIGHT,
    rolling_weight: float = ROLLING_WEIGHT,
) -> PillarNormalizationDetail:
    """Normaliza una serie cruda en la fecha `t` usando exclusivamente observaciones `<= t`.

    - `P_exp`: percentil en ventana expansiva completa (`inicio .. t`).
    - `P_roll`: percentil en ventana móvil de los últimos 2,920 días (8 años), o el total
      disponible si hay menos de 2,920 observaciones.
    - `subscore = (0.5 * P_exp + 0.5 * P_roll) * 100`.
    """
    if series.empty:
        raise ValueError("La serie para normalización anti-retrofitting está vacía.")

    clean = pd.to_numeric(series, errors="coerce")
    clean.index = pd.to_datetime(clean.index).floor("D")
    clean = clean[~clean.index.duplicated(keep="last")].sort_index()

    target_ts = clean.index.max() if as_of_date is None else pd.Timestamp(as_of_date).floor("D")
    causal_slice = clean.loc[clean.index <= target_ts].dropna()

    if causal_slice.empty:
        raise ValueError(f"No existen datos válidos <= {target_ts.strftime('%Y-%m-%d')} para normalizar.")

    current_val = float(causal_slice.iloc[-1])
    exp_arr = causal_slice.to_numpy(dtype=np.float64)

    # Ventana móvil de los últimos 8 años calendario (2,920 días) o total disponible si es menor
    cutoff_ts = causal_slice.index[-1] - pd.Timedelta(int(rolling_window_days - 1), unit="D")
    roll_slice = causal_slice.loc[causal_slice.index >= cutoff_ts]
    if len(roll_slice) > rolling_window_days:
        roll_slice = roll_slice.iloc[-rolling_window_days:]
    roll_arr = roll_slice.to_numpy(dtype=np.float64)

    p_exp = empirical_percentile_rank(exp_arr, current_val)
    p_roll = empirical_percentile_rank(roll_arr, current_val)
    subscore = float(np.clip((expansive_weight * p_exp + rolling_weight * p_roll) * 100.0, 0.0, 100.0))

    return PillarNormalizationDetail(
        raw_value=current_val,
        p_exp=p_exp,
        p_roll=p_roll,
        subscore=subscore,
    )


def compute_anti_retrofit_series(
    series: pd.Series,
    *,
    rolling_window_days: int = ROLLING_PERCENTILE_WINDOW_DAYS,
    expansive_weight: float = EXPANSIVE_WEIGHT,
    rolling_weight: float = ROLLING_WEIGHT,
) -> pd.Series:
    """Calcula la serie histórica diaria completa de sub-scores [0, 100] sin sesgo de futuro.

    Para cada índice `t`, utiliza estrictamente datos `<= t`, combinando el percentil
    expansivo completo y el percentil móvil de los últimos `rolling_window_days` días.
    """
    if series.empty:
        return pd.Series(dtype=float, index=series.index)

    clean = pd.to_numeric(series, errors="coerce")
    result = pd.Series(np.nan, index=clean.index, dtype=float)

    valid_mask = clean.notna() & np.isfinite(clean)
    valid_s = clean.loc[valid_mask]
    if valid_s.empty:
        return result

    dates_ns = pd.to_datetime(valid_s.index).floor("D").asi8
    arr = valid_s.to_numpy(dtype=np.float64)
    n = len(arr)
    scores = np.empty(n, dtype=np.float64)
    scores[0] = 50.0

    window_ns = int(rolling_window_days - 1) * 86_400_000_000_000
    left_ptr = 0

    for i in range(1, n):
        v = arr[i]
        exp_slice = arr[: i + 1]
        less_e = int(np.count_nonzero(exp_slice < v))
        eq_e = int(np.count_nonzero(exp_slice == v))
        p_exp = (less_e + 0.5 * (eq_e - 1.0)) / float(i)

        cutoff_ns = dates_ns[i] - window_ns
        while left_ptr < i and dates_ns[left_ptr] < cutoff_ns:
            left_ptr += 1

        roll_start = left_ptr
        if (i + 1 - roll_start) > rolling_window_days:
            roll_start = i + 1 - rolling_window_days

        if roll_start == 0:
            p_roll = p_exp
        else:
            roll_slice = arr[roll_start : i + 1]
            m_r = len(roll_slice) - 1
            if m_r <= 0:
                p_roll = 0.5
            else:
                less_r = int(np.count_nonzero(roll_slice < v))
                eq_r = int(np.count_nonzero(roll_slice == v))
                p_roll = (less_r + 0.5 * (eq_r - 1.0)) / float(m_r)

        scores[i] = (expansive_weight * p_exp + rolling_weight * p_roll) * 100.0

    result.loc[valid_mask] = np.clip(scores, 0.0, 100.0)
    return result


def estimate_historical_block_heights(
    dates: pd.DatetimeIndex,
    current_block_height: int,
) -> np.ndarray:
    """Estima alturas de bloque históricas interpolando hitos exactos de Halving hasta el bloque actual."""
    anchors: list[tuple[pd.Timestamp, float]] = [
        (pd.Timestamp("2009-01-03"), 0.0),
        (pd.Timestamp("2012-11-28"), 210_000.0),
        (pd.Timestamp("2016-07-09"), 420_000.0),
        (pd.Timestamp("2020-05-11"), 630_000.0),
        (pd.Timestamp("2024-04-20"), 840_000.0),
    ]
    last_date = pd.Timestamp(dates[-1]).floor("D")
    # Filtra anclas anteriores a la última fecha y ancla exactamente hoy en current_block_height
    active_anchors = [(d, h) for d, h in anchors if d < last_date]
    active_anchors.append((last_date, float(current_block_height)))

    anchor_x = np.array([d.value for d, _ in active_anchors], dtype=np.float64)
    anchor_y = np.array([h for _, h in active_anchors], dtype=np.float64)
    query_x = pd.to_datetime(dates).floor("D").asi8.astype(np.float64)

    interp_heights = np.interp(query_x, anchor_x, anchor_y)
    interp_heights[-1] = float(current_block_height)
    return np.maximum(0, np.rint(interp_heights).astype(np.int64))


def build_historical_dashboard_timeseries(
    price_df: pd.DataFrame,
    *,
    block_height: int,
    nupl_series: pd.Series | None = None,
    nupl_fallback_used: bool = False,
    sth_realized_price_series: pd.Series | None = None,
    sth_fallback_used: bool = False,
) -> pd.DataFrame:
    """Genera el DataFrame histórico diario completo (precio, bandas Rainbow, 4 pilares y score 0-100) para el Dashboard."""
    pl_df = compute_expanding_power_law(price_df)
    idx = pl_df.index

    score_pl_s = compute_anti_retrofit_series(pl_df["log_residual"])

    mom_df = compute_momentum_pillar_series(
        price_df,
        sth_realized_price_series,
        sth_fallback_used=sth_fallback_used,
    )
    score_mom_s = compute_anti_retrofit_series(mom_df["momentum_ratio"])

    use_no_nupl = nupl_fallback_used or nupl_series is None or nupl_series.dropna().empty
    if not use_no_nupl and nupl_series is not None:
        aligned_nupl = compute_nupl_pillar_series(idx, nupl_series)
        if aligned_nupl.dropna().empty or pd.isna(aligned_nupl.iloc[-1]):
            use_no_nupl = True
            aligned_nupl = pd.Series(np.nan, index=idx, dtype=float)
            score_nupl_s = pd.Series(np.nan, index=idx, dtype=float)
        else:
            score_nupl_s = compute_anti_retrofit_series(aligned_nupl)
    else:
        aligned_nupl = pd.Series(np.nan, index=idx, dtype=float)
        score_nupl_s = pd.Series(np.nan, index=idx, dtype=float)

    est_blocks = estimate_historical_block_heights(idx, block_height)
    cycle_prog = (est_blocks % 210_000) / 210_000.0
    score_spiral_arr = np.clip(50.0 * (1.0 + np.cos(2.0 * np.pi * (cycle_prog - 0.28))), 0.0, 100.0)
    score_spiral_s = pd.Series(score_spiral_arr, index=idx, dtype=float)

    # Cálculo fila a fila del score compuesto respetando disponibilidad causal de cada pilar
    has_nupl_row = score_nupl_s.notna() if not use_no_nupl else pd.Series(False, index=idx)
    w_full = PILLAR_WEIGHTS
    w_no = PILLAR_WEIGHTS_NO_NUPL

    comp_with_nupl = (
        w_full["power_law"] * score_pl_s
        + w_full["nupl"] * score_nupl_s.fillna(0.0)
        + w_full["momentum"] * score_mom_s
        + w_full["spiral"] * score_spiral_s
    )
    comp_without_nupl = (
        w_no["power_law"] * score_pl_s
        + w_no["momentum"] * score_mom_s
        + w_no["spiral"] * score_spiral_s
    )
    risk_score_s = pd.Series(
        np.where(has_nupl_row, comp_with_nupl, comp_without_nupl),
        index=idx,
        dtype=float,
    ).clip(0.0, 100.0)

    # Bandas Rainbow proyectadas en USD: 10^(log10(fair_value) + k * sigma_t)
    log_fv = np.log10(pl_df["fair_value_usd"].to_numpy(dtype=np.float64))
    sigma = pl_df["residual_cum_std"].to_numpy(dtype=np.float64)

    def _band_price(mult: float) -> np.ndarray:
        return np.where(np.isfinite(log_fv) & np.isfinite(sigma), np.power(10.0, log_fv + mult * sigma), np.nan)

    return pd.DataFrame(
        {
            "date": idx.strftime("%Y-%m-%d"),
            "price_usd": pl_df["close"],
            "fair_value_usd": pl_df["fair_value_usd"],
            "band_m15_usd": _band_price(-1.5),
            "band_m08_usd": _band_price(-0.8),
            "band_m02_usd": _band_price(-0.2),
            "band_p04_usd": _band_price(0.4),
            "band_p10_usd": _band_price(1.0),
            "band_p16_usd": _band_price(1.6),
            "rainbow_band": pl_df["rainbow_band"],
            "momentum_ref_usd": mom_df["momentum_ref_usd"],
            "mm200_usd": mom_df["mm200_usd"],
            "nupl_pct": aligned_nupl * 100.0,
            "score_power_law": score_pl_s,
            "score_nupl": score_nupl_s,
            "score_momentum": score_mom_s,
            "score_spiral": score_spiral_s,
            "risk_score": risk_score_s,
        },
        index=idx,
    )


def evaluate_trend_veto(
    close_series: pd.Series,
    reference_series: pd.Series,
    as_of_date: pd.Timestamp | str | None = None,
    *,
    fallback_reference_series: pd.Series | None = None,
    consecutive_sundays: int = TREND_VETO_SUNDAYS_REQUIRED,
) -> bool:
    """Verifica el circuit breaker semanal (veto de tendencia).

    Revisa los últimos `consecutive_sundays` cierres semanales (domingos, `weekday == 6`)
    en o antes de `as_of_date`. Si en ambos el precio cerró estrictamente por debajo del
    `STH Realized Price` (o `MM200 diaria` en fallback), devuelve `True`.
    """
    df = pd.DataFrame({"close": close_series, "ref": reference_series})
    if fallback_reference_series is not None:
        df["ref"] = df["ref"].fillna(fallback_reference_series)

    df.index = pd.to_datetime(df.index).floor("D")
    df = df.sort_index()
    if as_of_date is not None:
        cutoff = pd.Timestamp(as_of_date).floor("D")
        df = df.loc[df.index <= cutoff]

    df = df.dropna(subset=["close", "ref"])
    sundays = df.loc[df.index.dayofweek == 6]
    if len(sundays) < consecutive_sundays:
        return False

    recent_sundays = sundays.iloc[-consecutive_sundays:]
    return bool((recent_sundays["close"] < recent_sundays["ref"]).all())


def compute_composite_score_and_dispersion(
    *,
    score_power_law: float,
    score_nupl: float | None,
    score_momentum: float,
    score_spiral: float,
    nupl_fallback_used: bool,
    divergence_threshold: float = HIGH_DIVERGENCE_THRESHOLD,
) -> tuple[float, float, bool, dict[str, float]]:
    """Calcula `risk_score` ponderado, `dispersion` y `high_divergence`.

    Si `nupl_fallback_used` es `True` (o `score_nupl` es `None`), desactiva NUPL
    y repondera los 3 pilares restantes a `35/65`, `20/65`, `10/65` (suma = 1.0).
    """
    use_no_nupl = nupl_fallback_used or score_nupl is None or not np.isfinite(score_nupl)

    if use_no_nupl:
        weights = dict(PILLAR_WEIGHTS_NO_NUPL)
        active_scores = {
            "power_law": float(score_power_law),
            "momentum": float(score_momentum),
            "spiral": float(score_spiral),
        }
    else:
        weights = dict(PILLAR_WEIGHTS)
        active_scores = {
            "power_law": float(score_power_law),
            "nupl": float(score_nupl),
            "momentum": float(score_momentum),
            "spiral": float(score_spiral),
        }

    composite = sum(weights[k] * active_scores[k] for k in weights)
    risk_score = float(np.clip(composite, 0.0, 100.0))

    vals = list(active_scores.values())
    dispersion = float(max(vals) - min(vals))
    high_divergence = bool(dispersion > divergence_threshold)

    return risk_score, dispersion, high_divergence, weights


def evaluate_market_risk(
    price_df: pd.DataFrame,
    *,
    block_height: int,
    nupl_series: pd.Series | None = None,
    nupl_source: str = "coinmetrics_mvrv_derived",
    nupl_fallback_used: bool = False,
    sth_realized_price_series: pd.Series | None = None,
    sth_fallback_used: bool = False,
    as_of_date: pd.Timestamp | str | None = None,
) -> RiskEvaluationSnapshot:
    """Ejecuta el pipeline cuantitativo completo hasta `as_of_date` sin sesgo de futuro."""
    work_price = price_df.copy()
    work_price["date"] = pd.to_datetime(work_price["date"]).dt.floor("D")
    if as_of_date is not None:
        cutoff = pd.Timestamp(as_of_date).floor("D")
        work_price = work_price.loc[work_price["date"] <= cutoff].copy()

    if work_price.empty:
        raise ValueError("No hay datos de precio disponibles para la fecha solicitada.")

    # Pilar 1: Valoración estructural (Power Law expansivo + Rainbow)
    pl_df = compute_expanding_power_law(work_price)
    target_ts = pl_df.index[-1]
    latest_pl = pl_df.iloc[-1]
    if pd.isna(latest_pl["log_residual"]) or pd.isna(latest_pl["fair_value_usd"]):
        raise ValueError(
            f"Historial insuficiente ({len(pl_df)} días) para ajustar regresión Power Law."
        )

    pl_norm = compute_anti_retrofit_subscore(pl_df["log_residual"], as_of_date=target_ts)

    # Pilar 2: Ganancias en red (NUPL) con regla de fallback y reponderación
    effective_nupl_fallback = nupl_fallback_used or nupl_series is None or nupl_series.dropna().empty
    nupl_raw_val: float | None = None
    score_nupl_val: float | None = None

    if not effective_nupl_fallback and nupl_series is not None:
        aligned_nupl = compute_nupl_pillar_series(pl_df.index, nupl_series)
        causal_nupl = aligned_nupl.loc[aligned_nupl.index <= target_ts].dropna()
        if causal_nupl.empty or pd.isna(aligned_nupl.loc[target_ts]):
            effective_nupl_fallback = True
        else:
            nupl_norm = compute_anti_retrofit_subscore(causal_nupl, as_of_date=target_ts)
            nupl_raw_val = nupl_norm.raw_value
            score_nupl_val = nupl_norm.subscore

    effective_nupl_source = "FALLBACK_DISABLED" if effective_nupl_fallback else nupl_source

    # Pilar 3: Momentum corto/medio (Ratio Precio / STH Realized Price o MM200 diaria)
    mom_df = compute_momentum_pillar_series(
        work_price,
        sth_realized_price_series,
        sth_fallback_used=sth_fallback_used,
    )
    latest_mom = mom_df.loc[target_ts]
    effective_sth_fallback = str(latest_mom["momentum_source"]) == "MM200"

    if pd.isna(latest_mom["momentum_ratio"]):
        raise ValueError(
            f"Insuficientes días ({len(mom_df)}) para calcular referencia de momentum ({latest_mom['momentum_source']})."
        )
    mom_norm = compute_anti_retrofit_subscore(mom_df["momentum_ratio"], as_of_date=target_ts)

    # Pilar 4: Ciclo temporal (Espiral de Halving)
    spiral: HalvingSpiralMetrics = compute_halving_spiral(block_height)

    # Score compuesto y dispersión
    risk_score, dispersion, high_divergence, active_weights = compute_composite_score_and_dispersion(
        score_power_law=pl_norm.subscore,
        score_nupl=score_nupl_val,
        score_momentum=mom_norm.subscore,
        score_spiral=spiral.score_spiral,
        nupl_fallback_used=effective_nupl_fallback,
    )

    # Veto de tendencia (últimos 2 cierres dominicales por debajo de STH RP o MM200)
    trend_veto = evaluate_trend_veto(
        close_series=mom_df["close"],
        reference_series=mom_df["momentum_ref_usd"],
        as_of_date=target_ts,
        fallback_reference_series=mom_df["mm200_usd"],
    )

    return RiskEvaluationSnapshot(
        date_utc=target_ts.strftime("%Y-%m-%d"),
        model_version=MODEL_VERSION,
        price_usd=float(latest_pl["close"]),
        fair_value_usd=float(latest_pl["fair_value_usd"]),
        rainbow_band=str(latest_pl["rainbow_band"]),
        dist_fair_pct=float(latest_pl["dist_fair_pct"]),
        residual_z_sigma=float(latest_pl["residual_z_sigma"]) if pd.notna(latest_pl["residual_z_sigma"]) else 0.0,
        nupl_raw=nupl_raw_val,
        nupl_source=effective_nupl_source,
        nupl_fallback=effective_nupl_fallback,
        momentum_ref_usd=float(latest_mom["momentum_ref_usd"]),
        momentum_source=str(latest_mom["momentum_source"]),
        sth_fallback=effective_sth_fallback,
        dist_momentum_pct=float(latest_mom["dist_momentum_pct"]),
        block_height=spiral.block_height,
        cycle_progress_pct=spiral.cycle_progress_pct,
        approx_days_since_halving=spiral.approx_days_since_halving,
        score_power_law=pl_norm.subscore,
        score_nupl=score_nupl_val,
        score_momentum=mom_norm.subscore,
        score_spiral=spiral.score_spiral,
        active_weights=active_weights,
        risk_score=risk_score,
        dispersion=dispersion,
        high_divergence=high_divergence,
        trend_veto=trend_veto,
    )
