"""Conectores HTTP con backoff exponencial y cadenas de fallback en dos capas."""

from __future__ import annotations

import logging
import os
import ssl
import time
from collections.abc import Callable
from concurrent.futures import Future, ThreadPoolExecutor
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import certifi
import numpy as np
import pandas as pd
import requests
from requests.adapters import HTTPAdapter

from src.config import (
    BINANCE_LAUNCH_DATE,
    GENESIS_DATE_STR,
    HTTP_BACKOFF_BASE_SECONDS,
    HTTP_MAX_RETRIES,
    HTTP_TIMEOUT_SECONDS,
    HTTP_USER_AGENT,
    MIN_HISTORY_START_DATE,
    SEED_CSV_PATH,
    STH_MAX_STALE_DAYS,
)

logger = logging.getLogger(__name__)

TRANSIENT_STATUS_CODES: frozenset[int] = frozenset({429, 500, 502, 503, 504})


class ProviderError(RuntimeError):
    """Error irrecuperable tras agotar proveedores primarios y de respaldo."""


class SystemTrustSSLAdapter(HTTPAdapter):
    """Adaptador HTTPS con verificación TLS estricta que combina el almacén del SO y certifi."""

    def init_poolmanager(self, *args: Any, **kwargs: Any) -> Any:
        ctx = ssl.create_default_context()
        try:
            ctx.load_verify_locations(cafile=certifi.where())
        except OSError:
            pass
        kwargs["ssl_context"] = ctx
        return super().init_poolmanager(*args, **kwargs)


class HttpClient:
    """Cliente HTTP ligero con reintentos y backoff exponencial."""

    def __init__(
        self,
        session: requests.Session | None = None,
        timeout: int = HTTP_TIMEOUT_SECONDS,
        max_retries: int = HTTP_MAX_RETRIES,
        backoff_base: float = HTTP_BACKOFF_BASE_SECONDS,
        sleep_fn: Callable[[float], None] = time.sleep,
    ) -> None:
        if session is None:
            session = requests.Session()
            session.mount("https://", SystemTrustSSLAdapter())
        self.session = session
        self.session.headers.setdefault("User-Agent", HTTP_USER_AGENT)
        self.timeout = timeout
        self.max_retries = max(1, max_retries)
        self.backoff_base = backoff_base
        self._sleep = sleep_fn

    def request(
        self,
        method: str,
        url: str,
        *,
        params: dict[str, Any] | None = None,
        json_payload: dict[str, Any] | None = None,
        headers: dict[str, str] | None = None,
        auth: tuple[str, str] | None = None,
    ) -> requests.Response:
        last_exc: Exception | None = None

        for attempt in range(self.max_retries):
            try:
                response = self.session.request(
                    method=method,
                    url=url,
                    params=params,
                    json=json_payload,
                    headers=headers,
                    auth=auth,
                    timeout=self.timeout,
                )
                if response.status_code in TRANSIENT_STATUS_CODES:
                    raise requests.HTTPError(
                        f"HTTP transitorio {response.status_code} en {url}",
                        response=response,
                    )
                response.raise_for_status()
                return response
            except requests.RequestException as exc:
                last_exc = exc
                status_code = getattr(getattr(exc, "response", None), "status_code", None)
                # Errores definitivos de cliente (ej. 401, 403, 404, 451) no se reintentan en el mismo host
                if (
                    status_code is not None
                    and 400 <= status_code < 500
                    and status_code not in TRANSIENT_STATUS_CODES
                ):
                    logger.warning("Fallo HTTP definitivo (%s) en %s: %s", status_code, url, exc)
                    raise ProviderError(f"HTTP {status_code} al consultar {url}") from exc

                if attempt < self.max_retries - 1:
                    wait_s = self.backoff_base * (2**attempt)
                    logger.warning(
                        "Intento %d/%d falló para %s (%s). Reintentando en %.2fs...",
                        attempt + 1,
                        self.max_retries,
                        url,
                        exc,
                        wait_s,
                    )
                    self._sleep(wait_s)

        raise ProviderError(f"Agotados {self.max_retries} intentos para {url}: {last_exc}") from last_exc

    def get_json(
        self,
        url: str,
        *,
        params: dict[str, Any] | None = None,
        headers: dict[str, str] | None = None,
    ) -> Any:
        resp = self.request("GET", url, params=params, headers=headers)
        try:
            return resp.json()
        except ValueError as exc:
            raise ProviderError(f"Respuesta JSON inválida desde {url}") from exc

    def get_text(
        self,
        url: str,
        *,
        params: dict[str, Any] | None = None,
        headers: dict[str, str] | None = None,
    ) -> str:
        resp = self.request("GET", url, params=params, headers=headers)
        return resp.text.strip()

    def post_json(
        self,
        url: str,
        payload: dict[str, Any],
        *,
        headers: dict[str, str] | None = None,
        auth: tuple[str, str] | None = None,
    ) -> Any:
        resp = self.request("POST", url, json_payload=payload, headers=headers, auth=auth)
        try:
            return resp.json()
        except ValueError as exc:
            raise ProviderError(f"Respuesta JSON-RPC inválida desde {url}") from exc


@dataclass(frozen=True)
class PriceHistoryResult:
    """Resultado unificado de Capa 1 para precio histórico diario OHLCV."""

    df: pd.DataFrame  # Columnas: date (Timestamp UTC 00:00), open, high, low, close, volume
    seed_source: str
    recent_source: str


@dataclass(frozen=True)
class BlockHeightResult:
    """Resultado de Capa 1 para altura de bloque actual."""

    block_height: int
    source: str


@dataclass(frozen=True)
class OnChainMetricsResult:
    """Resultado de Capa 2 para métricas on-chain con banderas de fallback."""

    nupl_series: pd.Series  # Índice: Timestamp UTC 00:00, valores float (ratio -inf..1.0)
    nupl_source: str
    nupl_fallback_used: bool
    sth_realized_price_series: pd.Series  # Índice: Timestamp UTC 00:00, valores USD float
    sth_source: str
    sth_fallback_used: bool


def _normalize_ohlcv_df(df: pd.DataFrame) -> pd.DataFrame:
    """Normaliza tipos, fechas UTC diarias (00:00:00), orden ascendente y deduplicación."""
    required = ["date", "open", "high", "low", "close", "volume"]
    missing = [col for col in required if col not in df.columns]
    if missing:
        raise ProviderError(f"DataFrame OHLCV incompleto; faltan columnas: {missing}")

    clean = df[required].copy()
    clean["date"] = pd.to_datetime(clean["date"], utc=True, errors="coerce").dt.floor("D").dt.tz_localize(None)
    for col in ("open", "high", "low", "close", "volume"):
        clean[col] = pd.to_numeric(clean[col], errors="coerce")

    genesis_ts = pd.Timestamp(GENESIS_DATE_STR)
    clean = clean.dropna(subset=["date", "close"])
    clean = clean[(clean["close"] > 0.0) & (clean["date"] > genesis_ts)]
    for col in ("open", "high", "low"):
        clean[col] = clean[col].fillna(clean["close"])
    clean["volume"] = clean["volume"].fillna(0.0)

    clean = clean.sort_values("date").drop_duplicates(subset=["date"], keep="last").reset_index(drop=True)
    return clean


def fetch_coinmetrics_price_history(
    client: HttpClient,
    start_date: str = "2010-07-18",
    end_date: str | None = None,
) -> pd.DataFrame:
    """Descarga precio diario histórico desde CoinMetrics Community API (`PriceUSD`)."""
    url: str | None = "https://community-api.coinmetrics.io/v4/timeseries/asset-metrics"
    params: dict[str, Any] | None = {
        "assets": "btc",
        "metrics": "PriceUSD",
        "frequency": "1d",
        "start_time": start_date,
        "page_size": 10000,
    }
    if end_date:
        params["end_time"] = end_date

    rows: list[dict[str, Any]] = []
    pages_fetched = 0
    while url and pages_fetched < 10:
        payload = client.get_json(url, params=params)
        params = None  # next_page_url ya incluye query params
        pages_fetched += 1

        data = payload.get("data", []) if isinstance(payload, dict) else []
        for item in data:
            raw_price = item.get("PriceUSD")
            raw_time = item.get("time")
            if raw_price is None or raw_time is None:
                continue
            try:
                price_val = float(raw_price)
            except (TypeError, ValueError):
                continue
            if price_val > 0:
                rows.append(
                    {
                        "date": raw_time,
                        "open": price_val,
                        "high": price_val,
                        "low": price_val,
                        "close": price_val,
                        "volume": 0.0,
                    }
                )
        url = payload.get("next_page_url") if isinstance(payload, dict) else None

    if not rows:
        raise ProviderError("CoinMetrics Community no devolvió filas válidas de PriceUSD.")

    return _normalize_ohlcv_df(pd.DataFrame(rows))


def fetch_blockchain_info_price_history(
    client: HttpClient,
    start_date: str = "2010-07-18",
    end_date: str | None = None,
) -> pd.DataFrame:
    """Descarga precio histórico diario desde Blockchain.com Charts API (`market-price`)."""
    url = "https://api.blockchain.info/charts/market-price"
    params = {
        "timespan": "all",
        "sampled": "false",
        "metadata": "false",
        "cors": "true",
        "format": "json",
    }
    payload = client.get_json(url, params=params)
    values = payload.get("values", []) if isinstance(payload, dict) else []
    if not values:
        raise ProviderError("Blockchain.com Charts API no devolvió puntos de market-price.")

    rows: list[dict[str, Any]] = []
    for point in values:
        try:
            ts = int(float(point["x"]))
            price = float(point["y"])
        except (KeyError, TypeError, ValueError):
            continue
        if price <= 0:
            continue
        dt = datetime.fromtimestamp(ts, tz=timezone.utc).strftime("%Y-%m-%d")
        rows.append(
            {
                "date": dt,
                "open": price,
                "high": price,
                "low": price,
                "close": price,
                "volume": 0.0,
            }
        )

    df = _normalize_ohlcv_df(pd.DataFrame(rows))
    df = df[df["date"] >= pd.Timestamp(start_date)]
    if end_date:
        df = df[df["date"] <= pd.Timestamp(end_date)]
    if df.empty:
        raise ProviderError("Blockchain.com Charts API devolvió un rango vacío tras filtrar fechas.")
    return df.reset_index(drop=True)


def fetch_early_price_backfill(
    client: HttpClient,
    start_date: str = "2010-07-18",
    end_date: str | None = None,
) -> tuple[pd.DataFrame, str]:
    """Obtiene historial temprano desde CoinMetrics Community con fallback a Blockchain.com."""
    try:
        df = fetch_coinmetrics_price_history(client, start_date=start_date, end_date=end_date)
        logger.info("Tramo histórico descargado vía CoinMetrics Community (%d filas).", len(df))
        return df, "coinmetrics_community"
    except ProviderError as cm_exc:
        logger.warning("Fallo CoinMetrics Community para historial temprano (%s); intentando Blockchain.com...", cm_exc)
        df = fetch_blockchain_info_price_history(client, start_date=start_date, end_date=end_date)
        logger.info("Tramo histórico descargado vía Blockchain.com Charts (%d filas).", len(df))
        return df, "blockchain_charts"


def load_or_generate_seed_history(
    client: HttpClient,
    seed_path: Path = SEED_CSV_PATH,
    persist: bool = True,
) -> tuple[pd.DataFrame, str]:
    """Carga `data/btc_seed_2011_2017.csv` si existe, o lo genera desde fuentes abiertas."""
    if seed_path.exists() and seed_path.stat().st_size > 0:
        try:
            raw_df = pd.read_csv(seed_path)
            # Soporta tanto columnas OHLCV completas como CSVs simples (date, close/price)
            col_map = {c.lower().strip(): c for c in raw_df.columns}
            if "date" in col_map and ("close" in col_map or "price" in col_map or "price_usd" in col_map):
                close_col = col_map.get("close") or col_map.get("price") or col_map["price_usd"]
                standardized = pd.DataFrame(
                    {
                        "date": raw_df[col_map["date"]],
                        "close": raw_df[close_col],
                        "open": raw_df[col_map["open"]] if "open" in col_map else raw_df[close_col],
                        "high": raw_df[col_map["high"]] if "high" in col_map else raw_df[close_col],
                        "low": raw_df[col_map["low"]] if "low" in col_map else raw_df[close_col],
                        "volume": raw_df[col_map["volume"]] if "volume" in col_map else 0.0,
                    }
                )
                norm_df = _normalize_ohlcv_df(standardized)
                if not norm_df.empty and norm_df["date"].min() <= pd.Timestamp(MIN_HISTORY_START_DATE):
                    logger.info(
                        "Archivo seed cargado desde %s (%d filas, %s a %s).",
                        seed_path,
                        len(norm_df),
                        norm_df["date"].min().strftime("%Y-%m-%d"),
                        norm_df["date"].max().strftime("%Y-%m-%d"),
                    )
                    return norm_df, "local_seed_csv"
                logger.warning(
                    "El seed en %s no cubre desde %s; descargando tramo temprano completo.",
                    seed_path,
                    MIN_HISTORY_START_DATE,
                )
        except Exception as exc:
            logger.warning("No se pudo leer seed local %s (%s); regenerando desde API abierta.", seed_path, exc)

    seed_df, source = fetch_early_price_backfill(
        client,
        start_date="2010-07-18",
        end_date="2017-12-31",
    )
    if persist:
        try:
            seed_path.parent.mkdir(parents=True, exist_ok=True)
            out_df = seed_df.copy()
            out_df["date"] = out_df["date"].dt.strftime("%Y-%m-%d")
            out_df.to_csv(seed_path, index=False)
            logger.info("Archivo seed persistido en %s (%d filas).", seed_path, len(out_df))
        except OSError as exc:
            logger.warning("No se pudo guardar seed en disco %s: %s", seed_path, exc)

    return seed_df, f"generated_{source}"


def fetch_binance_daily_ohlcv(
    client: HttpClient,
    start_date: str = BINANCE_LAUNCH_DATE,
) -> tuple[pd.DataFrame, str]:
    """Descarga velas diarias `BTCUSDT` (1d) desde Binance con mirror oficial anti-geobloqueo."""
    endpoints = (
        ("binance_api", "https://api.binance.com/api/v3/klines"),
        ("binance_vision", "https://data-api.binance.vision/api/v3/klines"),
    )
    start_ts_ms = int(pd.Timestamp(start_date, tz="UTC").timestamp() * 1000)
    last_err: Exception | None = None

    for source_name, base_url in endpoints:
        try:
            cursor_ms = start_ts_ms
            rows: list[dict[str, Any]] = []
            max_pages = 15

            for _ in range(max_pages):
                params = {
                    "symbol": "BTCUSDT",
                    "interval": "1d",
                    "startTime": cursor_ms,
                    "limit": 1000,
                }
                batch = client.get_json(base_url, params=params)
                if not isinstance(batch, list) or not batch:
                    break

                for kline in batch:
                    open_ms = int(kline[0])
                    dt = datetime.fromtimestamp(open_ms / 1000.0, tz=timezone.utc).strftime("%Y-%m-%d")
                    rows.append(
                        {
                            "date": dt,
                            "open": float(kline[1]),
                            "high": float(kline[2]),
                            "low": float(kline[3]),
                            "close": float(kline[4]),
                            "volume": float(kline[5]),
                        }
                    )

                last_open_ms = int(batch[-1][0])
                if len(batch) < 1000:
                    break
                cursor_ms = last_open_ms + 86_400_000

            if not rows:
                raise ProviderError(f"{source_name} devolvió lista de velas vacía.")

            df = _normalize_ohlcv_df(pd.DataFrame(rows))
            logger.info("Velas diarias obtenidas desde %s (%d días).", source_name, len(df))
            return df, source_name
        except ProviderError as exc:
            last_err = exc
            logger.warning("Proveedor %s no disponible (%s).", source_name, exc)

    raise ProviderError(f"Todos los endpoints de Binance fallaron: {last_err}") from last_err


def fetch_kraken_daily_ohlcv(
    client: HttpClient,
    start_date: str = BINANCE_LAUNCH_DATE,
) -> tuple[pd.DataFrame, str]:
    """Fallback automático de Capa 1: velas diarias `XBTUSD` (1440m) desde Kraken API pública."""
    url = "https://api.kraken.com/0/public/OHLC"
    since_sec = int(pd.Timestamp(start_date, tz="UTC").timestamp())
    payload = client.get_json(url, params={"pair": "XBTUSD", "interval": 1440, "since": since_sec})

    if not isinstance(payload, dict):
        raise ProviderError("Respuesta inesperada desde Kraken OHLC.")
    errors = payload.get("error", [])
    if errors:
        raise ProviderError(f"Error devuelto por Kraken API: {errors}")

    result = payload.get("result", {})
    candle_key = next((k for k in result if k != "last"), None)
    if not candle_key or not isinstance(result.get(candle_key), list):
        raise ProviderError("Kraken OHLC no incluyó serie de velas para XBTUSD.")

    rows: list[dict[str, Any]] = []
    for item in result[candle_key]:
        ts_sec = int(item[0])
        dt = datetime.fromtimestamp(ts_sec, tz=timezone.utc).strftime("%Y-%m-%d")
        rows.append(
            {
                "date": dt,
                "open": float(item[1]),
                "high": float(item[2]),
                "low": float(item[3]),
                "close": float(item[4]),
                "volume": float(item[6]),
            }
        )

    if not rows:
        raise ProviderError("Kraken OHLC devolvió 0 velas.")

    df = _normalize_ohlcv_df(pd.DataFrame(rows))
    logger.info("Velas diarias obtenidas vía fallback Kraken XBTUSD (%d días).", len(df))
    return df, "kraken_xbtusd"


def fetch_unified_price_history(
    client: HttpClient | None = None,
    *,
    seed_path: Path = SEED_CSV_PATH,
    persist_seed: bool = True,
) -> PriceHistoryResult:
    """Construye el historial diario continuo de BTC en USD desde <= 2011-01-01 hasta hoy."""
    http = client or HttpClient()
    seed_df, seed_source = load_or_generate_seed_history(http, seed_path=seed_path, persist=persist_seed)

    try:
        recent_df, recent_source = fetch_binance_daily_ohlcv(http, start_date=BINANCE_LAUNCH_DATE)
    except ProviderError as binance_exc:
        logger.warning("Fallo Binance OHLCV (%s); activando fallback Kraken XBTUSD.", binance_exc)
        recent_df, recent_source = fetch_kraken_daily_ohlcv(http, start_date=BINANCE_LAUNCH_DATE)

    frames = [seed_df]

    # Si Kraken devuelve solo las últimas ~720 velas, rellenamos cualquier brecha intermedia (> 2 días)
    gap_days = int((recent_df["date"].min() - seed_df["date"].max()).days)
    if gap_days > 2:
        bridge_start = (seed_df["date"].max() + pd.Timedelta(1, unit="D")).strftime("%Y-%m-%d")
        bridge_end = (recent_df["date"].min() - pd.Timedelta(1, unit="D")).strftime("%Y-%m-%d")
        logger.info(
            "Detectada brecha de %d días entre seed y %s (%s a %s); rellenando tramo intermedio...",
            gap_days,
            recent_source,
            bridge_start,
            bridge_end,
        )
        try:
            bridge_df, bridge_src = fetch_early_price_backfill(
                http,
                start_date=bridge_start,
                end_date=bridge_end,
            )
            frames.append(bridge_df)
            recent_source = f"{recent_source}+{bridge_src}"
        except ProviderError as bridge_exc:
            logger.warning("No se pudo rellenar brecha intermedia (%s).", bridge_exc)

    frames.append(recent_df)
    unified = _normalize_ohlcv_df(pd.concat(frames, ignore_index=True))

    if unified.empty:
        raise ProviderError("El historial unificado de precios resultó vacío.")
    if unified["date"].min() > pd.Timestamp(MIN_HISTORY_START_DATE):
        raise ProviderError(
            f"El historial inicia en {unified['date'].min().strftime('%Y-%m-%d')}, "
            f"posterior al mínimo requerido ({MIN_HISTORY_START_DATE})."
        )

    return PriceHistoryResult(
        df=unified,
        seed_source=seed_source,
        recent_source=recent_source,
    )


def fetch_block_height(
    client: HttpClient | None = None,
    *,
    rpc_url: str | None = None,
    rpc_user: str | None = None,
    rpc_pass: str | None = None,
) -> BlockHeightResult:
    """Obtiene la altura actual de bloque priorizando nodo Bitcoin Core local y fallback a mempool.space."""
    http = client or HttpClient()
    resolved_rpc_url = (rpc_url if rpc_url is not None else os.getenv("BTC_RPC_URL", "")).strip()
    resolved_rpc_user = (rpc_user if rpc_user is not None else os.getenv("BTC_RPC_USER", "")).strip()
    resolved_rpc_pass = (rpc_pass if rpc_pass is not None else os.getenv("BTC_RPC_PASS", "")).strip()

    if resolved_rpc_url:
        try:
            auth = (resolved_rpc_user, resolved_rpc_pass) if (resolved_rpc_user or resolved_rpc_pass) else None
            payload = {
                "jsonrpc": "1.0",
                "id": "btc-watcher-v1",
                "method": "getblockcount",
                "params": [],
            }
            rpc_resp = http.post_json(resolved_rpc_url, payload=payload, auth=auth)
            if isinstance(rpc_resp, dict) and rpc_resp.get("error") is None and rpc_resp.get("result") is not None:
                height = int(rpc_resp["result"])
                if height > 0:
                    logger.info("Altura de bloque obtenida desde nodo RPC local: #%d.", height)
                    return BlockHeightResult(block_height=height, source="bitcoin_core_rpc")
            raise ProviderError(f"Respuesta RPC inesperada: {rpc_resp}")
        except (ProviderError, ValueError, TypeError) as rpc_exc:
            logger.warning(
                "Fallo consulta JSON-RPC getblockcount (%s); aplicando fallback a mempool.space.",
                rpc_exc,
            )

    public_endpoints = (
        ("mempool_space", "https://mempool.space/api/blocks/tip/height"),
        ("blockstream_info", "https://blockstream.info/api/blocks/tip/height"),
    )
    last_err: Exception | None = None
    for source_name, url in public_endpoints:
        try:
            raw_text = http.get_text(url)
            height = int(raw_text)
            if height <= 0:
                raise ProviderError(f"Altura de bloque no positiva ({height}) desde {source_name}")
            logger.info("Altura de bloque obtenida desde %s: #%d.", source_name, height)
            return BlockHeightResult(block_height=height, source=source_name)
        except (ProviderError, ValueError) as exc:
            last_err = exc
            logger.warning("Fallo consulta de altura en %s: %s", source_name, exc)

    raise ProviderError(f"Imposible obtener altura de bloque de ningún proveedor: {last_err}") from last_err


def _parse_bgeometrics_records(
    payload: Any,
    candidate_keys: tuple[str, ...],
) -> pd.Series:
    """Extrae una serie diaria UTC desde respuestas JSON de BGeometrics (`bitcoin-data.com`)."""
    if isinstance(payload, dict):
        if "data" in payload and isinstance(payload["data"], list):
            records = payload["data"]
        else:
            records = [payload]
    elif isinstance(payload, list):
        records = payload
    else:
        raise ProviderError("Formato JSON inesperado desde BGeometrics.")

    meta_keys = {"d", "date", "time", "unixts", "timestamp", "id", "delayed", "message"}
    dates: list[pd.Timestamp] = []
    values: list[float] = []

    for rec in records:
        if not isinstance(rec, dict):
            continue

        dt_val: pd.Timestamp | None = None
        for d_key in ("d", "date", "time"):
            if rec.get(d_key):
                parsed = pd.to_datetime(rec[d_key], utc=True, errors="coerce")
                if pd.notna(parsed):
                    dt_val = parsed.floor("D").tz_localize(None)
                    break

        if dt_val is None and rec.get("unixTs") is not None:
            try:
                ts_sec = float(rec["unixTs"])
                if ts_sec > 1e11:
                    ts_sec /= 1000.0
                dt_val = pd.Timestamp(datetime.fromtimestamp(ts_sec, tz=timezone.utc)).floor("D").tz_localize(None)
            except (TypeError, ValueError, OSError):
                dt_val = None

        if dt_val is None:
            continue

        metric_raw: Any = None
        for key in candidate_keys:
            if key in rec and rec[key] is not None:
                metric_raw = rec[key]
                break

        if metric_raw is None:
            for key, val in rec.items():
                if key.lower() not in meta_keys and val is not None and not isinstance(val, bool):
                    metric_raw = val
                    break

        if metric_raw is None:
            continue

        try:
            num_val = float(metric_raw)
        except (TypeError, ValueError):
            continue

        if np.isfinite(num_val):
            dates.append(dt_val)
            values.append(num_val)

    if not dates:
        raise ProviderError("BGeometrics no devolvió puntos numéricos válidos.")

    series = pd.Series(values, index=pd.DatetimeIndex(dates), dtype=float)
    series = series[~series.index.duplicated(keep="last")].sort_index()
    return series


def fetch_bgeometrics_metric(
    client: HttpClient,
    endpoint_slug: str,
    candidate_keys: tuple[str, ...],
    api_token: str | None = None,
) -> pd.Series:
    """Consulta una serie completa en BGeometrics (`bitcoin-data.com/v1/<slug>`)."""
    token = (api_token if api_token is not None else os.getenv("BGEOMETRICS_API_TOKEN", "")).strip()
    if token:
        url = f"https://api.bitcoin-data.com/v1/{endpoint_slug}"
        params: dict[str, Any] | None = {"token": token}
    else:
        url = f"https://bitcoin-data.com/v1/{endpoint_slug}"
        params = None

    payload = client.get_json(url, params=params)
    return _parse_bgeometrics_records(payload, candidate_keys=candidate_keys)


def fetch_coinmetrics_derived_nupl(
    client: HttpClient,
    start_date: str = "2010-07-18",
) -> pd.Series:
    """Fallback de NUPL desde CoinMetrics Community: `NUPL = 1 - (1 / CapMVRVCur)`."""
    url: str | None = "https://community-api.coinmetrics.io/v4/timeseries/asset-metrics"
    params: dict[str, Any] | None = {
        "assets": "btc",
        "metrics": "CapMVRVCur",
        "frequency": "1d",
        "start_time": start_date,
        "page_size": 10000,
    }

    dates: list[pd.Timestamp] = []
    values: list[float] = []
    pages_fetched = 0

    while url and pages_fetched < 10:
        payload = client.get_json(url, params=params)
        params = None
        pages_fetched += 1

        data = payload.get("data", []) if isinstance(payload, dict) else []
        for item in data:
            raw_mvrv = item.get("CapMVRVCur")
            raw_time = item.get("time")
            if raw_mvrv is None or raw_time is None:
                continue
            try:
                mvrv = float(raw_mvrv)
            except (TypeError, ValueError):
                continue
            if mvrv <= 0.0 or not np.isfinite(mvrv):
                continue

            dt = pd.to_datetime(raw_time, utc=True, errors="coerce")
            if pd.isna(dt):
                continue
            dates.append(dt.floor("D").tz_localize(None))
            values.append(1.0 - (1.0 / mvrv))

        url = payload.get("next_page_url") if isinstance(payload, dict) else None

    if not dates:
        raise ProviderError("CoinMetrics Community no devolvió serie válida de CapMVRVCur.")

    series = pd.Series(values, index=pd.DatetimeIndex(dates), dtype=float)
    series = series[~series.index.duplicated(keep="last")].sort_index()
    return series


def _normalize_nupl_scale(series: pd.Series) -> pd.Series:
    """Asegura que NUPL esté expresado en ratio (-inf, 1.0) y no en porcentaje (-inf, 100)."""
    if series.empty:
        return series
    # Matemáticamente NUPL = 1 - 1/MVRV < 1.0 siempre. Si supera 1.05 viene en escala 0-100.
    if float(series.max()) > 1.05:
        return series / 100.0
    return series


def _evaluate_bg_nupl_candidate(
    raw_bg_nupl: pd.Series | None,
    bg_exc: Exception | None,
    ref_day: pd.Timestamp,
    max_stale_days: int,
) -> tuple[pd.Series, str, pd.Series | None, bool]:
    """Evalúa frescura y profundidad histórica del NUPL obtenido desde BGeometrics."""
    nupl_series = pd.Series(dtype=float)
    nupl_source = "FALLBACK_DISABLED"
    bg_nupl: pd.Series | None = None

    if bg_exc is not None:
        logger.warning("Fallo BGeometrics NUPL (%s); intentando derivación desde CoinMetrics CapMVRVCur...", bg_exc)
    elif raw_bg_nupl is not None:
        candidate = _normalize_nupl_scale(raw_bg_nupl)
        if not candidate.empty:
            lag_days = int((ref_day - candidate.index.max()).days)
            if lag_days <= max_stale_days:
                bg_nupl = candidate
                nupl_series = candidate
                nupl_source = "bgeometrics_nupl"
                logger.info(
                    "NUPL cargado desde BGeometrics (%d días, último=%s, desfase=%dd).",
                    len(candidate),
                    candidate.index.max().strftime("%Y-%m-%d"),
                    lag_days,
                )
            else:
                logger.warning(
                    "NUPL en BGeometrics tiene desfase de %d días (> %dd, último=%s); probando fallback CoinMetrics...",
                    lag_days,
                    max_stale_days,
                    candidate.index.max().strftime("%Y-%m-%d"),
                )

    needs_cm_nupl = nupl_series.empty or (
        bg_nupl is not None and (ref_day - bg_nupl.index.min()).days < 2_920
    )
    return nupl_series, nupl_source, bg_nupl, needs_cm_nupl


def _finalize_onchain_metrics(
    *,
    ref_day: pd.Timestamp,
    nupl_series: pd.Series,
    nupl_source: str,
    bg_nupl: pd.Series | None,
    raw_cm_nupl: pd.Series | None,
    cm_exc: Exception | None,
    raw_sth: pd.Series | None,
    sth_exc: Exception | None,
    max_stale_days: int,
) -> OnChainMetricsResult:
    """Consolida reglas de fallback para NUPL y STH Realized Price a partir de las series descargadas."""
    nupl_fallback_used = False

    if cm_exc is not None:
        logger.warning("Fallo fallback CoinMetrics CapMVRVCur (%s).", cm_exc)
    elif raw_cm_nupl is not None:
        cm_nupl = _normalize_nupl_scale(raw_cm_nupl)
        if not cm_nupl.empty:
            cm_lag = int((ref_day - cm_nupl.index.max()).days)
            if bg_nupl is not None and not nupl_series.empty:
                early_cm = cm_nupl[cm_nupl.index < bg_nupl.index.min()]
                if not early_cm.empty:
                    nupl_series = pd.concat([early_cm, bg_nupl]).sort_index()
                    nupl_source = "bgeometrics_nupl+coinmetrics_backfill"
            elif cm_lag <= max_stale_days + 3:
                nupl_series = cm_nupl
                nupl_source = "coinmetrics_mvrv_derived"
                logger.info(
                    "NUPL derivado desde CoinMetrics CapMVRVCur (%d días, último=%s, desfase=%dd).",
                    len(cm_nupl),
                    cm_nupl.index.max().strftime("%Y-%m-%d"),
                    cm_lag,
                )
            else:
                logger.warning(
                    "CoinMetrics CapMVRVCur desfasado por %d días (último=%s).",
                    cm_lag,
                    cm_nupl.index.max().strftime("%Y-%m-%d"),
                )

    if nupl_series.empty:
        nupl_fallback_used = True
        nupl_source = "FALLBACK_DISABLED"
        logger.warning(
            "Ningún proveedor devolvió NUPL válido y actualizado. "
            "Activando nupl_fallback_used=True (reponderación 35/65, 20/65, 10/65)."
        )

    sth_series = pd.Series(dtype=float)
    sth_source = "MM200"
    sth_fallback_used = True

    if sth_exc is not None:
        logger.warning(
            "No se obtuvo STH Realized Price (%s). Activando fallback local MM200 diaria (sth_fallback_used=True).",
            sth_exc,
        )
    elif raw_sth is not None:
        candidate_sth = raw_sth[raw_sth > 0.0]
        if not candidate_sth.empty:
            sth_lag = int((ref_day - candidate_sth.index.max()).days)
            if sth_lag <= max_stale_days:
                sth_series = candidate_sth
                sth_source = "STH_RP"
                sth_fallback_used = False
                logger.info(
                    "STH Realized Price actualizado desde BGeometrics (%d días, último=%s, desfase=%dd).",
                    len(candidate_sth),
                    candidate_sth.index.max().strftime("%Y-%m-%d"),
                    sth_lag,
                )
            else:
                logger.warning(
                    "STH Realized Price presenta desfase de %d días (> %d días, último=%s). "
                    "Activando fallback local MM200 diaria (sth_fallback_used=True).",
                    sth_lag,
                    max_stale_days,
                    candidate_sth.index.max().strftime("%Y-%m-%d"),
                )

    return OnChainMetricsResult(
        nupl_series=nupl_series,
        nupl_source=nupl_source,
        nupl_fallback_used=nupl_fallback_used,
        sth_realized_price_series=sth_series,
        sth_source=sth_source,
        sth_fallback_used=sth_fallback_used,
    )


def _unpack_optional_future(fut: Future[pd.Series]) -> tuple[pd.Series | None, Exception | None]:
    try:
        return fut.result(), None
    except Exception as exc:
        return None, exc


def _fetch_bgeometrics_pair_single_lane(
    *,
    ref_day_hint: pd.Timestamp | None,
    bgeometrics_token: str | None,
    max_stale_days: int,
) -> tuple[pd.Series | None, Exception | None, pd.Series | None, Exception | None]:
    """Consulta BGeometrics en un único carril secuencial para evitar colisiones HTTP 429 por IP.

    Sin token de pago usa `max_retries=1` y `timeout=5s` (fail-fast hacia CoinMetrics / MM200).
    Si `sth-realized-price` ya viene con retraso > `max_stale_days` o devuelve 429 sin token,
    omite la segunda llamada a `/nupl` para no saturar el host ni añadir latencia.
    """
    token = (bgeometrics_token if bgeometrics_token is not None else os.getenv("BGEOMETRICS_API_TOKEN", "")).strip()
    bg_http = HttpClient(timeout=8 if token else 5, max_retries=2 if token else 1)

    raw_sth: pd.Series | None = None
    sth_exc: Exception | None = None
    try:
        raw_sth = fetch_bgeometrics_metric(
            bg_http,
            endpoint_slug="sth-realized-price",
            candidate_keys=("sthRealizedPrice", "sth_realized_price", "sth-realized-price", "value", "v"),
            api_token=bgeometrics_token,
        )
    except Exception as exc:
        sth_exc = exc

    # Si no hay token y el endpoint gratuito ya dio error/429 o viene retrasado (> max_stale_days),
    # evitamos una segunda petición inútil al mismo host porque CoinMetrics ya corre en paralelo.
    if not token:
        if sth_exc is not None:
            return None, sth_exc, None, sth_exc
        if raw_sth is not None and not raw_sth.empty and ref_day_hint is not None:
            hint_lag = int((ref_day_hint - raw_sth.index.max()).days)
            if hint_lag > max_stale_days:
                stale_note = ProviderError(
                    f"Capa gratuita BGeometrics con desfase de {hint_lag}d (> {max_stale_days}d)"
                )
                return None, stale_note, raw_sth, None

    raw_bg_nupl: pd.Series | None = None
    bg_exc: Exception | None = None
    try:
        raw_bg_nupl = fetch_bgeometrics_metric(
            bg_http,
            endpoint_slug="nupl",
            candidate_keys=("nupl", "value", "v"),
            api_token=bgeometrics_token,
        )
    except Exception as exc:
        bg_exc = exc

    return raw_bg_nupl, bg_exc, raw_sth, sth_exc


def fetch_onchain_metrics(
    reference_date: pd.Timestamp,
    client: HttpClient | None = None,
    *,
    bgeometrics_token: str | None = None,
    max_stale_days: int = STH_MAX_STALE_DAYS,
) -> OnChainMetricsResult:
    """Obtiene series on-chain de Capa 2 (NUPL y STH Realized Price) con reglas estrictas de fallback."""
    ref_day = pd.Timestamp(reference_date).floor("D")
    if ref_day.tzinfo is not None:
        ref_day = ref_day.tz_localize(None)

    # Modo determinista secuencial cuando se inyecta un cliente/stub explícito (ej. tests unitarios)
    if client is not None:
        raw_bg_nupl: pd.Series | None = None
        bg_exc: Exception | None = None
        try:
            raw_bg_nupl = fetch_bgeometrics_metric(
                client,
                endpoint_slug="nupl",
                candidate_keys=("nupl", "value", "v"),
                api_token=bgeometrics_token,
            )
        except ProviderError as exc:
            bg_exc = exc

        nupl_series, nupl_source, bg_nupl, needs_cm_nupl = _evaluate_bg_nupl_candidate(
            raw_bg_nupl,
            bg_exc,
            ref_day,
            max_stale_days,
        )

        raw_cm_nupl: pd.Series | None = None
        cm_exc: Exception | None = None
        if needs_cm_nupl:
            try:
                raw_cm_nupl = fetch_coinmetrics_derived_nupl(client)
            except ProviderError as exc:
                cm_exc = exc

        raw_sth: pd.Series | None = None
        sth_exc: Exception | None = None
        try:
            raw_sth = fetch_bgeometrics_metric(
                client,
                endpoint_slug="sth-realized-price",
                candidate_keys=("sthRealizedPrice", "sth_realized_price", "sth-realized-price", "value", "v"),
                api_token=bgeometrics_token,
            )
        except ProviderError as exc:
            sth_exc = exc

        return _finalize_onchain_metrics(
            ref_day=ref_day,
            nupl_series=nupl_series,
            nupl_source=nupl_source,
            bg_nupl=bg_nupl,
            raw_cm_nupl=raw_cm_nupl,
            cm_exc=cm_exc,
            raw_sth=raw_sth,
            sth_exc=sth_exc,
            max_stale_days=max_stale_days,
        )

    # Modo paralelo en vivo: 1 carril para BGeometrics (sin 429) + 1 carril para CoinMetrics en simultáneo
    executor = ThreadPoolExecutor(max_workers=2, thread_name_prefix="onchain")
    try:
        fut_bg = executor.submit(
            lambda: _fetch_bgeometrics_pair_single_lane(
                ref_day_hint=ref_day,
                bgeometrics_token=bgeometrics_token,
                max_stale_days=max_stale_days,
            )
        )
        fut_cm_nupl = executor.submit(lambda: fetch_coinmetrics_derived_nupl(HttpClient()))

        raw_bg_nupl, bg_exc, raw_sth, sth_exc = fut_bg.result()

        nupl_series, nupl_source, bg_nupl, needs_cm_nupl = _evaluate_bg_nupl_candidate(
            raw_bg_nupl,
            bg_exc,
            ref_day,
            max_stale_days,
        )

        raw_cm_nupl, cm_exc = _unpack_optional_future(fut_cm_nupl) if needs_cm_nupl else (None, None)

        return _finalize_onchain_metrics(
            ref_day=ref_day,
            nupl_series=nupl_series,
            nupl_source=nupl_source,
            bg_nupl=bg_nupl,
            raw_cm_nupl=raw_cm_nupl,
            cm_exc=cm_exc,
            raw_sth=raw_sth,
            sth_exc=sth_exc,
            max_stale_days=max_stale_days,
        )
    finally:
        executor.shutdown(wait=False, cancel_futures=True)


def fetch_market_inputs(
    client: HttpClient | None = None,
    *,
    seed_path: Path = SEED_CSV_PATH,
    persist_seed: bool = True,
    bgeometrics_token: str | None = None,
    max_stale_days: int = STH_MAX_STALE_DAYS,
) -> tuple[PriceHistoryResult, BlockHeightResult, OnChainMetricsResult]:
    """Obtiene simultáneamente Capa 1 (OHLCV + altura de bloque) y Capa 2 (NUPL + STH) en paralelo."""
    if client is not None:
        price_res = fetch_unified_price_history(client, seed_path=seed_path, persist_seed=persist_seed)
        latest_date = price_res.df["date"].max()
        block_res = fetch_block_height(client)
        onchain_res = fetch_onchain_metrics(
            latest_date,
            client,
            bgeometrics_token=bgeometrics_token,
            max_stale_days=max_stale_days,
        )
        return price_res, block_res, onchain_res

    t0 = time.perf_counter()
    utc_today_hint = pd.Timestamp(datetime.now(timezone.utc)).floor("D").tz_localize(None)
    executor = ThreadPoolExecutor(max_workers=4, thread_name_prefix="btc-provider")
    try:
        fut_price = executor.submit(
            lambda: fetch_unified_price_history(
                HttpClient(),
                seed_path=seed_path,
                persist_seed=persist_seed,
            )
        )
        fut_block = executor.submit(lambda: fetch_block_height(HttpClient()))
        fut_bg = executor.submit(
            lambda: _fetch_bgeometrics_pair_single_lane(
                ref_day_hint=utc_today_hint,
                bgeometrics_token=bgeometrics_token,
                max_stale_days=max_stale_days,
            )
        )
        fut_cm_nupl = executor.submit(lambda: fetch_coinmetrics_derived_nupl(HttpClient()))

        price_res = fut_price.result()
        block_res = fut_block.result()

        ref_day = pd.Timestamp(price_res.df["date"].max()).floor("D")
        if ref_day.tzinfo is not None:
            ref_day = ref_day.tz_localize(None)

        raw_bg_nupl, bg_exc, raw_sth, sth_exc = fut_bg.result()

        nupl_series, nupl_source, bg_nupl, needs_cm_nupl = _evaluate_bg_nupl_candidate(
            raw_bg_nupl,
            bg_exc,
            ref_day,
            max_stale_days,
        )
        raw_cm_nupl, cm_exc = _unpack_optional_future(fut_cm_nupl) if needs_cm_nupl else (None, None)

        onchain_res = _finalize_onchain_metrics(
            ref_day=ref_day,
            nupl_series=nupl_series,
            nupl_source=nupl_source,
            bg_nupl=bg_nupl,
            raw_cm_nupl=raw_cm_nupl,
            cm_exc=cm_exc,
            raw_sth=raw_sth,
            sth_exc=sth_exc,
            max_stale_days=max_stale_days,
        )
        logger.info("Descarga paralela de Capa 1 + Capa 2 completada en %.2fs.", time.perf_counter() - t0)
        return price_res, block_res, onchain_res
    finally:
        executor.shutdown(wait=False, cancel_futures=True)
