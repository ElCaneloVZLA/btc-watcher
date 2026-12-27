"""Constantes del modelo, pesos de pilares, bandas de riesgo, DCA e histéresis."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Final

# Versión del modelo cuantitativo
MODEL_VERSION: Final[str] = "v1.0"

# Rutas del repositorio
PROJECT_ROOT: Final[Path] = Path(__file__).resolve().parent.parent
DATA_DIR: Final[Path] = PROJECT_ROOT / "data"
SEED_CSV_PATH: Final[Path] = DATA_DIR / "btc_seed_2011_2017.csv"
HISTORY_CSV_PATH: Final[Path] = DATA_DIR / "history_v1.csv"
STATE_JSON_PATH: Final[Path] = DATA_DIR / "state.json"
DASHBOARD_SNAPSHOT_PATH: Final[Path] = DATA_DIR / "dashboard_snapshot.json"
DCA_JOURNAL_PATH: Final[Path] = DATA_DIR / "my_dca_purchases.json"

# Parámetros de protocolo Bitcoin y series históricas
GENESIS_DATE_STR: Final[str] = "2009-01-03"
MIN_HISTORY_START_DATE: Final[str] = "2011-01-01"
BINANCE_LAUNCH_DATE: Final[str] = "2017-08-17"

HALVING_INTERVAL_BLOCKS: Final[int] = 210_000
APPROX_BLOCKS_PER_DAY: Final[float] = 144.0

# Parámetros de la Espiral de Halving (Pilar 4)
# Máximo (100) en 28% del ciclo (~12-16 meses post-halving); mínimo (0) en 78% del ciclo.
SPIRAL_PEAK_PROGRESS: Final[float] = 0.28
SPIRAL_TROUGH_PROGRESS: Final[float] = 0.78

# Pesos de los 4 pilares (suman 1.00)
PILLAR_WEIGHTS: Final[dict[str, float]] = {
    "power_law": 0.35,
    "nupl": 0.35,
    "momentum": 0.20,
    "spiral": 0.10,
}

# Reponderación proporcional cuando NUPL no está disponible (suman 1.00 = 65/65)
PILLAR_WEIGHTS_NO_NUPL: Final[dict[str, float]] = {
    "power_law": 35.0 / 65.0,
    "momentum": 20.0 / 65.0,
    "spiral": 10.0 / 65.0,
}

# Clasificación de 7 bandas estilo Rainbow según desviaciones estándar acumuladas (z-score <= t)
# Límites superiores exclusivos para las primeras 5 bandas, <= 1.6 para Sobrecompra y > 1.6 para Burbuja extrema
RAINBOW_BAND_THRESHOLDS: Final[tuple[tuple[float, str], ...]] = (
    (-1.5, "Liquidación extrema"),
    (-0.8, "Acumulación fuerte"),
    (-0.2, "Zona de valor"),
    (0.4, "Valor justo"),
    (1.0, "Expansión alcista"),
    (1.6, "Sobrecompra"),
)
RAINBOW_TOP_BAND: Final[str] = "Burbuja extrema"

# Parámetros de normalización anti-retrofitting
MIN_OLS_OBSERVATIONS: Final[int] = 30
ROLLING_PERCENTILE_WINDOW_DAYS: Final[int] = 2_920  # 8 años (8 * 365 días)
EXPANSIVE_WEIGHT: Final[float] = 0.50
ROLLING_WEIGHT: Final[float] = 0.50

# Parámetros de Momentum / STH Realized Price y fallbacks
STH_MAX_STALE_DAYS: Final[int] = 4
MM200_WINDOW_DAYS: Final[int] = 200

# Dispersión entre pilares y veto de tendencia semanal
HIGH_DIVERGENCE_THRESHOLD: Final[float] = 35.0
DIVERGENCE_BUY_CUT_FACTOR: Final[float] = 0.50
TREND_VETO_SUNDAYS_REQUIRED: Final[int] = 2

# DCA base por defecto
DEFAULT_DCA_BASE_USD: Final[float] = 100.0


@dataclass(frozen=True)
class RiskBandSpec:
    """Especificación de una banda de riesgo compuesto y su regla operativa DCA."""

    key: str
    lower: float
    upper: float  # Exclusivo salvo en la última banda (100.0 inclusivo)
    phase: str
    climate_label: str
    emoji: str
    multiplier: float
    is_buy: bool
    action_text: str
    is_extreme: bool


RISK_BANDS: Final[tuple[RiskBandSpec, ...]] = (
    RiskBandSpec(
        key="capitulacion",
        lower=0.0,
        upper=20.0,
        phase="Capitulación / Valor extremo",
        climate_label="Frío extremo / Oportunidad histórica",
        emoji="🟢",
        multiplier=2.5,
        is_buy=True,
        action_text="Compra agresiva (2.5x)",
        is_extreme=True,
    ),
    RiskBandSpec(
        key="acumulacion",
        lower=20.0,
        upper=35.0,
        phase="Acumulación",
        climate_label="Descuento estructural",
        emoji="🔵",
        multiplier=1.5,
        is_buy=True,
        action_text="Compra reforzada (1.5x)",
        is_extreme=False,
    ),
    RiskBandSpec(
        key="neutra",
        lower=35.0,
        upper=55.0,
        phase="Zona neutra / Expansión",
        climate_label="Equilibrio / Tendencia saludable",
        emoji="⚪",
        multiplier=1.0,
        is_buy=True,
        action_text="DCA estándar (1.0x)",
        is_extreme=False,
    ),
    RiskBandSpec(
        key="caliente",
        lower=55.0,
        upper=70.0,
        phase="Mercado caliente",
        climate_label="Optimismo elevado / Precaución",
        emoji="🟡",
        multiplier=0.0,
        is_buy=False,
        action_text="Pausar compras y acumular liquidez (0.0x)",
        is_extreme=False,
    ),
    RiskBandSpec(
        key="sobrecompra",
        lower=70.0,
        upper=85.0,
        phase="Sobrecompra / Euforia inicial",
        climate_label="Euforia alcista inicial",
        emoji="🟠",
        multiplier=0.0,
        is_buy=False,
        action_text="Toma de ganancias escalonada (vender 5%–10% por tramo)",
        is_extreme=True,
    ),
    RiskBandSpec(
        key="extremo_ciclo",
        lower=85.0,
        upper=100.0,
        phase="Extremo de ciclo",
        climate_label="Euforia extrema / Riesgo máximo",
        emoji="🔴",
        multiplier=0.0,
        is_buy=False,
        action_text="Desriesgue fuerte (vender 15%–25% por tramo)",
        is_extreme=True,
    ),
)

# Umbrales de cadencia de alertas e histéresis
SUNDAY_WEEKDAY_UTC: Final[int] = 6
EXTREME_LOW_THRESHOLD: Final[float] = 20.0
EXTREME_HIGH_THRESHOLD: Final[float] = 70.0
EXTREME_TOP_THRESHOLD: Final[float] = 85.0
ALERT_HYSTERESIS_POINTS: Final[float] = 3.0

# Parámetros HTTP por defecto
HTTP_TIMEOUT_SECONDS: Final[int] = 20
HTTP_MAX_RETRIES: Final[int] = 3
HTTP_BACKOFF_BASE_SECONDS: Final[float] = 1.5
HTTP_USER_AGENT: Final[str] = f"btc-watcher/{MODEL_VERSION} (+https://github.com/ElCaneloVZLA/btc-watcher)"

# Columnas obligatorias del registro inmutable data/history_v1.csv
HISTORY_COLUMNS: Final[tuple[str, ...]] = (
    "date_utc",
    "model_version",
    "price_usd",
    "fair_value_usd",
    "rainbow_band",
    "nupl_raw",
    "momentum_ref_usd",
    "momentum_source",
    "block_height",
    "cycle_progress_pct",
    "score_power_law",
    "score_nupl",
    "score_momentum",
    "score_spiral",
    "risk_score",
    "dispersion",
    "high_divergence",
    "trend_veto",
    "nupl_fallback",
    "dca_phase",
    "dca_multiplier",
    "dca_amount_usd",
)
