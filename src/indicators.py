"""Cálculo local y estrictamente causal de las métricas crudas de los 4 pilares."""

from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np
import pandas as pd

from src.config import (
    APPROX_BLOCKS_PER_DAY,
    GENESIS_DATE_STR,
    HALVING_INTERVAL_BLOCKS,
    MIN_OLS_OBSERVATIONS,
    MM200_WINDOW_DAYS,
    RAINBOW_BAND_THRESHOLDS,
    RAINBOW_TOP_BAND,
    SPIRAL_PEAK_PROGRESS,
    STH_MAX_STALE_DAYS,
)


@dataclass(frozen=True)
class HalvingSpiralMetrics:
    """Métricas deterministas del Pilar 4 (Ciclo temporal / Espiral de Halving)."""

    block_height: int
    halving_epoch: int
    blocks_into_cycle: int
    cycle_progress: float  # [0.0, 1.0)
    cycle_progress_pct: float  # [0.0, 100.0)
    approx_days_since_halving: int
    score_spiral: float  # [0.0, 100.0]


def classify_rainbow_band(z_sigma: float) -> str:
    """Clasifica el múltiplo de desviaciones estándar acumuladas (z <= t) en 7 bandas Rainbow.

    1. Liquidación extrema (< -1.5σ)
    2. Acumulación fuerte (-1.5σ a -0.8σ)
    3. Zona de valor (-0.8σ a -0.2σ)
    4. Valor justo (-0.2σ a +0.4σ)
    5. Expansión alcista (+0.4σ a +1.0σ)
    6. Sobrecompra (+1.0σ a +1.6σ)
    7. Burbuja extrema (> +1.6σ)
    """
    if not np.isfinite(z_sigma):
        return "Valor justo"

    # Límites inferiores/superiores fieles a (< -1.5σ) en el extremo inferior y (> +1.6σ) en el superior
    for idx, (threshold, label) in enumerate(RAINBOW_BAND_THRESHOLDS):
        is_last_threshold = idx == len(RAINBOW_BAND_THRESHOLDS) - 1
        if is_last_threshold:
            if z_sigma <= threshold:
                return label
        else:
            if z_sigma < threshold:
                return label

    return RAINBOW_TOP_BAND


def compute_expanding_power_law(
    price_df: pd.DataFrame,
    *,
    genesis_date_str: str = GENESIS_DATE_STR,
    min_observations: int = MIN_OLS_OBSERVATIONS,
) -> pd.DataFrame:
    """Calcula Power Law OLS en escala log-log con ventana expansiva estricta (cero lookahead).

    Para cada fecha `t`, ajusta `log10(close) = a_t + b_t * log10(d)` usando únicamente
    observaciones `<= t`, donde `d = (fecha - 2009-01-03).days`.

    Devuelve un DataFrame indexado por `date` con:
    - `days_since_genesis`
    - `close`
    - `ols_intercept`, `ols_slope`
    - `fair_value_usd`
    - `log_residual` (`log10(precio) - log10(fair_value)`)
    - `residual_cum_std` (desviación estándar histórica acumulada del residuo `<= t`)
    - `residual_z_sigma` (`log_residual / residual_cum_std`)
    - `rainbow_band`
    - `dist_fair_pct` (`((precio / fair_value) - 1) * 100`)
    """
    if price_df.empty:
        raise ValueError("price_df no puede estar vacío para calcular Power Law.")
    if "date" not in price_df.columns or "close" not in price_df.columns:
        raise ValueError("price_df debe contener las columnas 'date' y 'close'.")

    df = price_df[["date", "close"]].copy()
    df["date"] = pd.to_datetime(df["date"]).dt.floor("D")
    df["close"] = pd.to_numeric(df["close"], errors="coerce")
    df = df.dropna(subset=["date", "close"])
    df = df[df["close"] > 0.0].sort_values("date").drop_duplicates(subset=["date"], keep="last")

    genesis_ts = pd.Timestamp(genesis_date_str)
    days = (df["date"] - genesis_ts).dt.days.to_numpy(dtype=np.float64)
    valid_mask = days >= 1.0
    if not np.all(valid_mask):
        df = df.loc[valid_mask].copy()
        days = days[valid_mask]

    if df.empty:
        raise ValueError("No hay fechas posteriores al bloque Génesis (2009-01-03).")

    prices = df["close"].to_numpy(dtype=np.float64)
    log_d = np.log10(days)
    log_p = np.log10(prices)

    # Centrado en constante fija (3.0 = 1000 días) para máxima estabilidad numérica sin sesgo de futuro
    center_const = 3.0
    u = log_d - center_const
    n = np.arange(1, len(df) + 1, dtype=np.float64)

    sum_u = np.cumsum(u)
    sum_y = np.cumsum(log_p)
    sum_uu = np.cumsum(u * u)
    sum_uy = np.cumsum(u * log_p)

    mean_u = sum_u / n
    mean_y = sum_y / n
    s_uu = sum_uu - n * (mean_u * mean_u)
    s_uy = sum_uy - n * (mean_u * mean_y)

    eff_min_obs = max(2, min_observations)
    can_fit = (n >= eff_min_obs) & (s_uu > 1e-12)

    slopes = np.full(len(df), np.nan, dtype=np.float64)
    intercepts = np.full(len(df), np.nan, dtype=np.float64)
    log_fair = np.full(len(df), np.nan, dtype=np.float64)

    slopes[can_fit] = s_uy[can_fit] / s_uu[can_fit]
    centered_intercepts = mean_y[can_fit] - slopes[can_fit] * mean_u[can_fit]
    intercepts[can_fit] = centered_intercepts - slopes[can_fit] * center_const
    log_fair[can_fit] = intercepts[can_fit] + slopes[can_fit] * log_d[can_fit]

    fair_value = np.power(10.0, log_fair)
    log_residual = log_p - log_fair

    res_series = pd.Series(log_residual, index=df["date"])
    residual_cum_std = res_series.expanding(min_periods=max(2, eff_min_obs // 2)).std(ddof=1).to_numpy(dtype=np.float64)

    with np.errstate(divide="ignore", invalid="ignore"):
        z_sigma = np.where(
            np.isfinite(residual_cum_std) & (residual_cum_std > 1e-12),
            log_residual / residual_cum_std,
            np.nan,
        )
        dist_fair_pct = ((prices / fair_value) - 1.0) * 100.0

    rainbow_bands = [classify_rainbow_band(z) for z in z_sigma]

    out = pd.DataFrame(
        {
            "days_since_genesis": days.astype(int),
            "close": prices,
            "ols_intercept": intercepts,
            "ols_slope": slopes,
            "fair_value_usd": fair_value,
            "log_residual": log_residual,
            "residual_cum_std": residual_cum_std,
            "residual_z_sigma": z_sigma,
            "rainbow_band": rainbow_bands,
            "dist_fair_pct": dist_fair_pct,
        },
        index=pd.DatetimeIndex(df["date"], name="date"),
    )
    return out


def compute_nupl_pillar_series(
    price_index: pd.DatetimeIndex,
    nupl_series: pd.Series,
    *,
    max_ffill_days: int = STH_MAX_STALE_DAYS + 3,
) -> pd.Series:
    """Alinea la serie diaria histórica de NUPL al calendario de precios sin usar datos futuros."""
    if nupl_series.empty:
        return pd.Series(np.nan, index=price_index, dtype=float, name="nupl_raw")

    clean = nupl_series.copy()
    clean.index = pd.to_datetime(clean.index).floor("D")
    clean = pd.to_numeric(clean, errors="coerce").dropna()
    clean = clean[~clean.index.duplicated(keep="last")].sort_index()

    union_idx = price_index.union(clean.index).sort_values()
    aligned = clean.reindex(union_idx).ffill(limit=max_ffill_days).reindex(price_index)
    aligned.name = "nupl_raw"
    return aligned


def compute_momentum_pillar_series(
    price_df: pd.DataFrame,
    sth_realized_price_series: pd.Series | None,
    *,
    sth_fallback_used: bool,
    mm200_window: int = MM200_WINDOW_DAYS,
    max_sth_ffill_days: int = STH_MAX_STALE_DAYS,
) -> pd.DataFrame:
    """Calcula el Pilar 3: Ratio Precio / STH Realized Price (o Precio / MM200 diaria en fallback).

    Devuelve un DataFrame indexado por `date` con:
    - `close`
    - `mm200_usd`
    - `sth_realized_price_usd`
    - `momentum_ref_usd` (referencia activa según `sth_fallback_used`)
    - `momentum_source` (`"STH_RP"` o `"MM200"`)
    - `momentum_ratio` (`close / momentum_ref_usd`)
    - `dist_momentum_pct` (`((close / momentum_ref_usd) - 1) * 100`)
    """
    df = price_df[["date", "close"]].copy()
    df["date"] = pd.to_datetime(df["date"]).dt.floor("D")
    df["close"] = pd.to_numeric(df["close"], errors="coerce")
    df = df.dropna(subset=["date", "close"]).sort_values("date").drop_duplicates(subset=["date"], keep="last")
    idx = pd.DatetimeIndex(df["date"], name="date")

    close_s = pd.Series(df["close"].to_numpy(dtype=np.float64), index=idx, name="close")
    mm200_s = close_s.rolling(window=mm200_window, min_periods=mm200_window).mean()

    sth_aligned = pd.Series(np.nan, index=idx, dtype=float)
    if sth_realized_price_series is not None and not sth_realized_price_series.empty:
        clean_sth = sth_realized_price_series.copy()
        clean_sth.index = pd.to_datetime(clean_sth.index).floor("D")
        clean_sth = pd.to_numeric(clean_sth, errors="coerce")
        clean_sth = clean_sth[clean_sth > 0.0].dropna()
        clean_sth = clean_sth[~clean_sth.index.duplicated(keep="last")].sort_index()
        if not clean_sth.empty:
            union_idx = idx.union(clean_sth.index).sort_values()
            sth_aligned = clean_sth.reindex(union_idx).ffill(limit=max_sth_ffill_days).reindex(idx)

    use_fallback = sth_fallback_used or sth_aligned.dropna().empty or pd.isna(sth_aligned.iloc[-1])
    if use_fallback:
        ref_s = mm200_s
        source_label = "MM200"
    else:
        ref_s = sth_aligned
        source_label = "STH_RP"

    with np.errstate(divide="ignore", invalid="ignore"):
        ratio_s = close_s / ref_s
        dist_pct_s = (ratio_s - 1.0) * 100.0

    return pd.DataFrame(
        {
            "close": close_s,
            "mm200_usd": mm200_s,
            "sth_realized_price_usd": sth_aligned,
            "momentum_ref_usd": ref_s,
            "momentum_source": source_label,
            "momentum_ratio": ratio_s,
            "dist_momentum_pct": dist_pct_s,
        },
        index=idx,
    )


def compute_halving_spiral(
    block_height: int,
    *,
    halving_interval: int = HALVING_INTERVAL_BLOCKS,
    peak_progress: float = SPIRAL_PEAK_PROGRESS,
    blocks_per_day: float = APPROX_BLOCKS_PER_DAY,
) -> HalvingSpiralMetrics:
    """Calcula el Pilar 4 (Espiral de Halving) mediante mapeo coseno circular suave [0, 100].

    - `progreso = (altura_bloque % 210000) / 210000` en `[0.0, 1.0)`.
    - Máximo `100.0` en `progreso == 0.28` (ventana de 12–16 meses post-halving).
    - Mínimo `0.0` en `progreso == 0.78` (zona histórica de suelo bajista).
    """
    if block_height < 0:
        raise ValueError(f"block_height debe ser >= 0; recibido: {block_height}")

    halving_epoch = block_height // halving_interval
    blocks_into_cycle = block_height % halving_interval
    cycle_progress = blocks_into_cycle / float(halving_interval)
    cycle_progress_pct = cycle_progress * 100.0
    approx_days = int(round(blocks_into_cycle / blocks_per_day))

    angle = 2.0 * math.pi * (cycle_progress - peak_progress)
    raw_score = 50.0 * (1.0 + math.cos(angle))
    clamped_score = float(np.clip(raw_score, 0.0, 100.0))

    return HalvingSpiralMetrics(
        block_height=block_height,
        halving_epoch=halving_epoch,
        blocks_into_cycle=blocks_into_cycle,
        cycle_progress=cycle_progress,
        cycle_progress_pct=cycle_progress_pct,
        approx_days_since_halving=approx_days,
        score_spiral=clamped_score,
    )
