"""Servidor web local (100% Python stdlib) para el Dashboard visual en PC de btc-watcher-v1."""

from __future__ import annotations

import argparse
import csv
import gzip
import json
import logging
import mimetypes
import shutil
import socket
import sys
import threading
import time
import webbrowser
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

import numpy as np
import pandas as pd
from dotenv import load_dotenv

from src.config import (
    HALVING_INTERVAL_BLOCKS,
    HISTORY_CSV_PATH,
    MODEL_VERSION,
    PROJECT_ROOT,
    RISK_BANDS,
    SEED_CSV_PATH,
    SPIRAL_PEAK_PROGRESS,
    SPIRAL_TROUGH_PROGRESS,
    STATE_JSON_PATH,
)
from src.dca_plan import (
    build_capital_deployment_plan,
    build_dca_plan,
    evaluate_alert_decision,
    get_dca_base_usd,
)
from src.main import build_history_record, configure_runtime
from src.notifier import format_telegram_report, interpret_agreement_level, interpret_nupl_zone
from src.providers import (
    HttpClient,
    fetch_block_height,
    fetch_onchain_metrics,
    fetch_unified_price_history,
)
from src.risk_engine import build_historical_dashboard_timeseries, evaluate_market_risk
from src.storage import append_history_row, load_state, save_state

logger = logging.getLogger("btc_watcher.dashboard")

WEB_DIR: Path = PROJECT_ROOT / "web"
DEFAULT_DASHBOARD_PORT: int = 8789
CACHE_TTL_SECONDS: float = 900.0  # 15 minutos de caché en memoria (o refresco instantáneo con el botón Actualizar)


def _clean_num(val: Any, digits: int = 2) -> float | None:
    """Convierte floats/NumPy a float JSON válido o None si es NaN/inf."""
    if val is None:
        return None
    try:
        f = float(val)
    except (TypeError, ValueError):
        return None
    if not np.isfinite(f):
        return None
    return round(f, digits)


def _read_local_history_rows(history_path: Path = HISTORY_CSV_PATH, limit: int = 90) -> list[dict[str, str]]:
    """Lee las últimas filas guardadas en `data/history_v1.csv` para mostrarlas en la tabla local."""
    if not history_path.exists() or history_path.stat().st_size == 0:
        return []
    rows: list[dict[str, str]] = []
    with open(history_path, mode="r", encoding="utf-8", newline="") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            rows.append(dict(row))
    return list(reversed(rows[-limit:]))


class DashboardStateCache:
    """Gestiona la descarga, evaluación cuantitativa, persistencia local y caché del Dashboard."""

    def __init__(
        self,
        *,
        seed_path: Path = SEED_CSV_PATH,
        history_path: Path = HISTORY_CSV_PATH,
        state_path: Path = STATE_JSON_PATH,
        persist_disk: bool = True,
        client: HttpClient | None = None,
    ) -> None:
        self.seed_path = seed_path
        self.history_path = history_path
        self.state_path = state_path
        self.persist_disk = persist_disk
        self.client = client
        self._lock = threading.Lock()
        self._cached_bundle: dict[str, Any] | None = None
        self._cached_at_monotonic: float = 0.0

    def get_payload(
        self,
        *,
        force_refresh: bool = False,
        dca_base_usd: float | None = None,
        capital_usd: float | None = None,
    ) -> dict[str, Any]:
        with self._lock:
            now_mono = time.monotonic()
            needs_compute = (
                force_refresh
                or self._cached_bundle is None
                or (now_mono - self._cached_at_monotonic) > CACHE_TTL_SECONDS
            )
            if needs_compute:
                self._cached_bundle = self._compute_fresh_bundle()
                self._cached_at_monotonic = time.monotonic()

            bundle = self._cached_bundle
            assert bundle is not None
            return self._render_payload_with_dca(
                bundle,
                dca_base_usd=dca_base_usd,
                capital_usd=capital_usd,
            )

    def _compute_fresh_bundle(self) -> dict[str, Any]:
        logger.info("Calculando instantánea cuantitativa y series históricas para el Dashboard PC...")
        http = self.client or HttpClient()

        price_res = fetch_unified_price_history(
            http,
            seed_path=self.seed_path,
            persist_seed=self.persist_disk,
        )
        latest_date = price_res.df["date"].max()
        block_res = fetch_block_height(http)
        onchain_res = fetch_onchain_metrics(latest_date, http)

        snapshot = evaluate_market_risk(
            price_res.df,
            block_height=block_res.block_height,
            nupl_series=onchain_res.nupl_series,
            nupl_source=onchain_res.nupl_source,
            nupl_fallback_used=onchain_res.nupl_fallback_used,
            sth_realized_price_series=onchain_res.sth_realized_price_series,
            sth_fallback_used=onchain_res.sth_fallback_used,
        )

        hist_df = build_historical_dashboard_timeseries(
            price_res.df,
            block_height=block_res.block_height,
            nupl_series=onchain_res.nupl_series,
            nupl_fallback_used=snapshot.nupl_fallback,
            sth_realized_price_series=onchain_res.sth_realized_price_series,
            sth_fallback_used=snapshot.sth_fallback,
        )

        # Persistencia local automática en PC (history_v1.csv append-only + state.json)
        default_dca = build_dca_plan(
            risk_score=snapshot.risk_score,
            high_divergence=snapshot.high_divergence,
            trend_veto=snapshot.trend_veto,
        )
        state = load_state(self.state_path)
        alert = evaluate_alert_decision(
            risk_score=snapshot.risk_score,
            date_utc=snapshot.date_utc,
            state=state,
            trend_veto=snapshot.trend_veto,
        )

        if self.persist_disk:
            record = build_history_record(snapshot, default_dca)
            append_history_row(record, history_path=self.history_path)
            save_state(alert.updated_state, state_path=self.state_path)

        # Extraer los últimos 2 cierres semanales (domingo) para mostrar evidencia del veto de tendencia
        sunday_rows = hist_df.loc[hist_df.index.dayofweek == 6].dropna(subset=["price_usd", "momentum_ref_usd"]).tail(2)
        weekly_checks = [
            {
                "date": str(row["date"]),
                "close_usd": _clean_num(row["price_usd"], 0),
                "ref_usd": _clean_num(row["momentum_ref_usd"], 0),
                "below_ref": bool(float(row["price_usd"]) < float(row["momentum_ref_usd"])),
            }
            for _, row in sunday_rows.iterrows()
        ]

        # Serializar serie histórica compacta por columnas para carga instantánea en el navegador
        valid_hist = hist_df.dropna(subset=["fair_value_usd", "risk_score"]).copy()
        series_payload = {
            "dates": valid_hist["date"].tolist(),
            "price_usd": [_clean_num(v, 2) for v in valid_hist["price_usd"]],
            "fair_value_usd": [_clean_num(v, 2) for v in valid_hist["fair_value_usd"]],
            "band_m15_usd": [_clean_num(v, 2) for v in valid_hist["band_m15_usd"]],
            "band_m08_usd": [_clean_num(v, 2) for v in valid_hist["band_m08_usd"]],
            "band_m02_usd": [_clean_num(v, 2) for v in valid_hist["band_m02_usd"]],
            "band_p04_usd": [_clean_num(v, 2) for v in valid_hist["band_p04_usd"]],
            "band_p10_usd": [_clean_num(v, 2) for v in valid_hist["band_p10_usd"]],
            "band_p16_usd": [_clean_num(v, 2) for v in valid_hist["band_p16_usd"]],
            "momentum_ref_usd": [_clean_num(v, 2) for v in valid_hist["momentum_ref_usd"]],
            "nupl_pct": [_clean_num(v, 2) for v in valid_hist["nupl_pct"]],
            "risk_score": [_clean_num(v, 1) for v in valid_hist["risk_score"]],
            "score_power_law": [_clean_num(v, 1) for v in valid_hist["score_power_law"]],
            "score_nupl": [_clean_num(v, 1) for v in valid_hist["score_nupl"]],
            "score_momentum": [_clean_num(v, 1) for v in valid_hist["score_momentum"]],
            "score_spiral": [_clean_num(v, 1) for v in valid_hist["score_spiral"]],
            "rainbow_band": valid_hist["rainbow_band"].astype(str).tolist(),
        }

        fetched_at_utc = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
        return {
            "snapshot": snapshot,
            "alert": alert,
            "sources": {
                "seed_source": price_res.seed_source,
                "price_source": price_res.recent_source,
                "block_source": block_res.source,
                "nupl_source": snapshot.nupl_source,
                "momentum_source": snapshot.momentum_source,
            },
            "weekly_checks": weekly_checks,
            "series": series_payload,
            "fetched_at_utc": fetched_at_utc,
            "total_history_days": int(len(price_res.df)),
            "history_start_date": price_res.df["date"].min().strftime("%Y-%m-%d"),
        }

    def _render_payload_with_dca(
        self,
        bundle: dict[str, Any],
        *,
        dca_base_usd: float | None = None,
        capital_usd: float | None = None,
    ) -> dict[str, Any]:
        snapshot = bundle["snapshot"]
        alert = bundle["alert"]
        resolved_base = get_dca_base_usd(dca_base_usd)
        resolved_capital = 1_000.0 if capital_usd is None else max(0.0, float(capital_usd))

        dca = build_dca_plan(
            risk_score=snapshot.risk_score,
            high_divergence=snapshot.high_divergence,
            trend_veto=snapshot.trend_veto,
            dca_base_usd=resolved_base,
        )
        cap_plan = build_capital_deployment_plan(
            available_usd=resolved_capital,
            risk_score=snapshot.risk_score,
            high_divergence=snapshot.high_divergence,
            trend_veto=snapshot.trend_veto,
        )
        text_report = format_telegram_report(snapshot, dca, alert)

        blocks_into_cycle = snapshot.block_height % HALVING_INTERVAL_BLOCKS
        blocks_remaining = HALVING_INTERVAL_BLOCKS - blocks_into_cycle
        approx_days_to_next_halving = int(round(blocks_remaining / 144.0))
        halving_epoch = snapshot.block_height // HALVING_INTERVAL_BLOCKS

        bands_table = []
        for spec in RISK_BANDS:
            eff_mult = (
                spec.multiplier * 0.5
                if (snapshot.high_divergence and spec.is_buy and spec.multiplier > 0)
                else spec.multiplier
            )
            mid_score = (spec.lower + spec.upper) / 2.0
            sim_cap = build_capital_deployment_plan(
                available_usd=resolved_capital,
                risk_score=mid_score,
                high_divergence=snapshot.high_divergence,
                trend_veto=snapshot.trend_veto if mid_score < 70.0 else False,
            )
            bands_table.append(
                {
                    "key": spec.key,
                    "range_label": f"{int(spec.lower)} – {int(spec.upper)}",
                    "lower": spec.lower,
                    "upper": spec.upper,
                    "phase": spec.phase,
                    "emoji": spec.emoji,
                    "base_multiplier": spec.multiplier,
                    "effective_multiplier": eff_mult,
                    "simulated_usd": round(resolved_base * eff_mult, 2),
                    "action_text": spec.action_text,
                    "cap_verdict": sim_cap.verdict_badge,
                    "cap_buy_pct": sim_cap.buy_now_pct,
                    "cap_reserve_pct": sim_cap.reserve_pct,
                    "cap_buy_usd": sim_cap.buy_now_usd,
                    "cap_reserve_usd": sim_cap.reserve_usd,
                    "cap_weeks": sim_cap.tranche_weeks,
                    "is_active": spec.key == dca.band_key,
                }
            )

        nupl_pct = round(snapshot.nupl_raw * 100.0, 2) if snapshot.nupl_raw is not None else None
        nupl_reading = interpret_nupl_zone(snapshot.nupl_raw) if snapshot.nupl_raw is not None else "fallback activo"

        return {
            "model_version": MODEL_VERSION,
            "fetched_at_utc": bundle["fetched_at_utc"],
            "date_utc": snapshot.date_utc,
            "history_start_date": bundle["history_start_date"],
            "total_history_days": bundle["total_history_days"],
            "sources": bundle["sources"],
            "summary": {
                "price_usd": round(snapshot.price_usd, 2),
                "risk_score": round(snapshot.risk_score, 1),
                "risk_score_int": int(round(snapshot.risk_score)),
                "phase": dca.phase,
                "band_key": dca.band_key,
                "climate_label": dca.climate_label,
                "emoji": dca.emoji,
                "dispersion": round(snapshot.dispersion, 1),
                "dispersion_int": int(round(snapshot.dispersion)),
                "high_divergence": snapshot.high_divergence,
                "agreement_label": interpret_agreement_level(snapshot.dispersion, snapshot.high_divergence),
                "trend_veto": snapshot.trend_veto,
                "nupl_fallback": snapshot.nupl_fallback,
                "sth_fallback": snapshot.sth_fallback,
                "alert_header": alert.alert_header,
                "alert_reason": alert.reason,
                "is_immediate_alert": alert.is_immediate_alert,
            },
            "dca": {
                "base_usd": dca.base_usd,
                "raw_multiplier": dca.raw_multiplier,
                "effective_multiplier": dca.effective_multiplier,
                "amount_usd": dca.amount_usd,
                "divergence_cut_applied": dca.divergence_cut_applied,
                "trend_veto_applied": dca.trend_veto_applied,
                "action_text": dca.action_text,
                "bands_table": bands_table,
            },
            "capital_plan": {
                "available_usd": cap_plan.available_usd,
                "should_buy": cap_plan.should_buy,
                "verdict_badge": cap_plan.verdict_badge,
                "base_buy_pct": cap_plan.base_buy_pct,
                "buy_now_pct": cap_plan.buy_now_pct,
                "reserve_pct": cap_plan.reserve_pct,
                "buy_now_usd": cap_plan.buy_now_usd,
                "reserve_usd": cap_plan.reserve_usd,
                "tranche_weeks": cap_plan.tranche_weeks,
                "weekly_tranche_usd": cap_plan.weekly_tranche_usd,
                "divergence_cut_applied": cap_plan.divergence_cut_applied,
                "trend_veto_applied": cap_plan.trend_veto_applied,
                "guidance_text": cap_plan.guidance_text,
                "holder_note": cap_plan.holder_note,
            },
            "pillars": {
                "power_law": {
                    "name": "Valoración estructural (Power Law)",
                    "weight_pct": round(snapshot.active_weights.get("power_law", 0.0) * 100.0, 1),
                    "score": round(snapshot.score_power_law, 1),
                    "score_int": int(round(snapshot.score_power_law)),
                    "fair_value_usd": round(snapshot.fair_value_usd, 2),
                    "rainbow_band": snapshot.rainbow_band,
                    "dist_fair_pct": round(snapshot.dist_fair_pct, 2),
                    "z_sigma": round(snapshot.residual_z_sigma, 2),
                },
                "nupl": {
                    "name": "Ganancias en red (NUPL)",
                    "weight_pct": round(snapshot.active_weights.get("nupl", 0.0) * 100.0, 1),
                    "active": not snapshot.nupl_fallback,
                    "score": round(snapshot.score_nupl, 1) if snapshot.score_nupl is not None else None,
                    "score_int": int(round(snapshot.score_nupl)) if snapshot.score_nupl is not None else None,
                    "nupl_pct": nupl_pct,
                    "reading": nupl_reading,
                    "source": snapshot.nupl_source,
                },
                "momentum": {
                    "name": "Impulso corto/medio",
                    "weight_pct": round(snapshot.active_weights.get("momentum", 0.0) * 100.0, 1),
                    "score": round(snapshot.score_momentum, 1),
                    "score_int": int(round(snapshot.score_momentum)),
                    "ref_usd": round(snapshot.momentum_ref_usd, 2),
                    "source": snapshot.momentum_source,
                    "source_label": "MM200 diaria (fallback local)" if snapshot.sth_fallback else "STH Realized Price",
                    "dist_pct": round(snapshot.dist_momentum_pct, 2),
                    "weekly_checks": bundle["weekly_checks"],
                },
                "spiral": {
                    "name": "Ciclo temporal (Espiral Halving)",
                    "weight_pct": round(snapshot.active_weights.get("spiral", 0.0) * 100.0, 1),
                    "score": round(snapshot.score_spiral, 1),
                    "score_int": int(round(snapshot.score_spiral)),
                    "block_height": snapshot.block_height,
                    "halving_epoch": halving_epoch,
                    "blocks_into_cycle": blocks_into_cycle,
                    "blocks_remaining": blocks_remaining,
                    "cycle_progress_pct": round(snapshot.cycle_progress_pct, 2),
                    "approx_days_since_halving": snapshot.approx_days_since_halving,
                    "approx_days_to_next_halving": approx_days_to_next_halving,
                    "peak_progress_pct": round(SPIRAL_PEAK_PROGRESS * 100.0, 1),
                    "trough_progress_pct": round(SPIRAL_TROUGH_PROGRESS * 100.0, 1),
                },
            },
            "text_report": text_report,
            "local_log": _read_local_history_rows(self.history_path, limit=60),
            "series": bundle["series"],
        }


def create_request_handler(cache: DashboardStateCache, web_dir: Path = WEB_DIR) -> type[BaseHTTPRequestHandler]:
    """Crea la clase manejadora HTTP enlazada al estado del Dashboard."""

    class DashboardHTTPHandler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, fmt: str, *args: Any) -> None:
            logger.debug("HTTP %s - " + fmt, self.address_string(), *args)

        def _write_bytes(self, status: int, content_type: str, raw: bytes, extra_headers: dict[str, str] | None = None) -> None:
            accept_enc = self.headers.get("Accept-Encoding", "")
            use_gzip = "gzip" in accept_enc and len(raw) > 1024
            payload = gzip.compress(raw, compresslevel=6) if use_gzip else raw

            self.send_response(status)
            self.send_header("Content-Type", content_type)
            if use_gzip:
                self.send_header("Content-Encoding", "gzip")
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Connection", "keep-alive")
            if extra_headers:
                for hk, hv in extra_headers.items():
                    self.send_header(hk, hv)
            self.end_headers()

            # Escritura por bloques de 32 KB para evitar desbordes/RST en buffers Winsock de Windows
            mv = memoryview(payload)
            chunk_size = 32_768
            for offset in range(0, len(payload), chunk_size):
                self.wfile.write(mv[offset : offset + chunk_size])
            self.wfile.flush()

        def _send_json(self, status: int, data: dict[str, Any]) -> None:
            body = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
            self._write_bytes(
                status,
                "application/json; charset=utf-8",
                body,
                extra_headers={"Cache-Control": "no-store"},
            )

        def _serve_static(self, rel_path: str) -> None:
            target = (web_dir / rel_path).resolve()
            if not str(target).startswith(str(web_dir.resolve())) or not target.is_file():
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "Recurso no encontrado"})
                return

            if target.suffix.lower() == ".woff2":
                content_type = "font/woff2"
            else:
                content_type, _ = mimetypes.guess_type(str(target))
                if not content_type:
                    content_type = "application/octet-stream"
                if content_type.startswith("text/") or content_type in ("application/javascript", "application/json"):
                    content_type = f"{content_type}; charset=utf-8"

            raw = target.read_bytes()
            self._write_bytes(
                HTTPStatus.OK,
                content_type,
                raw,
                extra_headers={"Cache-Control": "no-cache"},
            )

        def do_GET(self) -> None:  # noqa: N802
            parsed = urlparse(self.path)
            route = parsed.path

            if route in ("/api/dashboard", "/api/refresh"):
                qs = parse_qs(parsed.query)
                force = route == "/api/refresh" or qs.get("refresh", ["0"])[0] in ("1", "true")
                base_param = qs.get("base_usd", [None])[0]
                cap_param = qs.get("capital_usd", [None])[0]
                dca_base: float | None = None
                cap_usd: float | None = None
                if base_param is not None:
                    try:
                        val = float(base_param)
                        if 0.0 <= val <= 10_000_000.0:
                            dca_base = val
                    except ValueError:
                        pass
                if cap_param is not None:
                    try:
                        cval = float(cap_param)
                        if 0.0 <= cval <= 100_000_000.0:
                            cap_usd = cval
                    except ValueError:
                        pass

                try:
                    payload = cache.get_payload(
                        force_refresh=force,
                        dca_base_usd=dca_base,
                        capital_usd=cap_usd,
                    )
                    self._send_json(HTTPStatus.OK, payload)
                except Exception as exc:
                    logger.exception("Error generando payload del dashboard.")
                    self._send_json(
                        HTTPStatus.INTERNAL_SERVER_ERROR,
                        {"error": f"No se pudieron obtener los datos de mercado: {exc}"},
                    )
                return

            if route == "/api/bluepaper":
                bp_html = web_dir / "bluepaper.html"
                if bp_html.is_file():
                    raw_bp = bp_html.read_bytes()
                    self._write_bytes(
                        HTTPStatus.OK,
                        "text/html; charset=utf-8",
                        raw_bp,
                        extra_headers={
                            "Content-Disposition": 'attachment; filename="BTC_Watcher_v1_Bluepaper.html"',
                            "Cache-Control": "no-cache",
                        },
                    )
                else:
                    self._send_json(HTTPStatus.NOT_FOUND, {"error": "No se encontró web/bluepaper.html"})
                return

            if route == "/api/history.csv":
                if cache.history_path.exists():
                    raw_csv = cache.history_path.read_bytes()
                    self.send_response(HTTPStatus.OK)
                    self.send_header("Content-Type", "text/csv; charset=utf-8")
                    self.send_header("Content-Disposition", 'attachment; filename="btc_watcher_history_v1.csv"')
                    self.send_header("Content-Length", str(len(raw_csv)))
                    self.end_headers()
                    self.wfile.write(raw_csv)
                else:
                    self._send_json(HTTPStatus.NOT_FOUND, {"error": "Aún no existe data/history_v1.csv"})
                return

            if route == "/api/health":
                self._send_json(HTTPStatus.OK, {"status": "ok", "model_version": MODEL_VERSION})
                return

            if route in ("/", "/index.html"):
                self._serve_static("index.html")
                return

            self._serve_static(route.lstrip("/"))

    return DashboardHTTPHandler


def _find_available_port(preferred_port: int, host: str = "127.0.0.1") -> int:
    """Verifica si `preferred_port` está disponible o busca el siguiente puerto libre."""
    for candidate in range(preferred_port, preferred_port + 20):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                sock.bind((host, candidate))
                return candidate
            except OSError:
                continue
    return preferred_port


def run_dashboard_server(
    *,
    host: str = "127.0.0.1",
    port: int = DEFAULT_DASHBOARD_PORT,
    open_browser: bool = True,
    preload: bool = True,
    persist_disk: bool = True,
) -> int:
    """Inicia el servidor local del Dashboard PC y abre opcionalmente el navegador."""
    actual_port = _find_available_port(port, host=host)
    cache = DashboardStateCache(persist_disk=persist_disk)

    if preload:
        try:
            cache.get_payload(force_refresh=True)
        except Exception as exc:
            logger.warning("Precarga inicial con advertencia (%s); se reintentará al abrir el navegador.", exc)

    handler_cls = create_request_handler(cache)
    server = ThreadingHTTPServer((host, actual_port), handler_cls)
    url = f"http://localhost:{actual_port}"

    print("=" * 72)
    print(f"  BTC WATCHER {MODEL_VERSION} — DASHBOARD CUANTITATIVO LOCAL (PC)")
    print(f"  URL Activa : {url}")
    print("  Cierra esta ventana o presiona Ctrl+C para detener el servidor.")
    print("=" * 72, flush=True)

    if open_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        logger.info("Servidor detenido por el usuario.")
    finally:
        server.server_close()

    return 0


def export_static_site(
    output_dir: Path,
    *,
    cache: DashboardStateCache | None = None,
    web_dir: Path = WEB_DIR,
    dca_base_usd: float = 100.0,
    capital_usd: float = 1_000.0,
    persist_disk: bool = True,
) -> Path:
    """Exporta el Dashboard completo en modo estático listo para GitHub Pages (`docs/`).

    Copia los assets de `web/`, genera `data/dashboard.json` actualizado en vivo y
    expone `data/history_v1.csv` para que funcione 100% sin servidor backend.
    """
    out = Path(output_dir).resolve()
    data_out = out / "data"
    out.mkdir(parents=True, exist_ok=True)
    data_out.mkdir(parents=True, exist_ok=True)

    active_cache = cache or DashboardStateCache(persist_disk=persist_disk)
    payload = active_cache.get_payload(
        force_refresh=True,
        dca_base_usd=dca_base_usd,
        capital_usd=capital_usd,
    )
    payload["static_mode"] = True

    # Copiar archivos web manteniendo estructura (incluyendo manifest, sw e iconos PWA)
    for item in web_dir.rglob("*"):
        if item.is_file():
            rel = item.relative_to(web_dir)
            dest = out / rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(item, dest)

    # Evitar procesamiento Jekyll en GitHub Pages
    (out / ".nojekyll").write_text("", encoding="utf-8")

    # Escribir JSON compacto de instantánea diaria + series históricas completas
    json_path = data_out / "dashboard.json"
    json_path.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    # Copiar registro histórico CSV para que el botón Exportar CSV funcione en GitHub Pages
    if active_cache.history_path.exists():
        shutil.copy2(active_cache.history_path, data_out / "history_v1.csv")

    logger.info(
        "Sitio estático exportado en %s (dashboard.json=%.1f KB, fecha=%s UTC).",
        out,
        json_path.stat().st_size / 1024.0,
        payload.get("date_utc", "?"),
    )
    return out


def parse_dashboard_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="btc-watcher-dashboard",
        description="Dashboard visual interactivo en navegador local o exportación estática para btc-watcher.",
    )
    parser.add_argument("--host", default="127.0.0.1", help="Host local a escuchar (por defecto: 127.0.0.1).")
    parser.add_argument(
        "--port",
        type=int,
        default=DEFAULT_DASHBOARD_PORT,
        help=f"Puerto HTTP local (por defecto: {DEFAULT_DASHBOARD_PORT}).",
    )
    parser.add_argument(
        "--no-browser",
        action="store_true",
        help="Inicia el servidor sin abrir automáticamente una pestaña del navegador.",
    )
    parser.add_argument(
        "--no-preload",
        action="store_true",
        help="Arranca el puerto HTTP inmediatamente y carga los datos al entrar desde el navegador.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="No escribe data/history_v1.csv ni data/state.json en disco.",
    )
    parser.add_argument(
        "--export-static",
        type=str,
        default=None,
        metavar="DIR",
        help="Exporta el sitio estático completo con datos en vivo en DIR (ej. docs) y sale.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    load_dotenv()
    configure_runtime()
    args = parse_dashboard_args(argv)
    if args.export_static:
        export_static_site(
            Path(args.export_static),
            persist_disk=not args.dry_run,
        )
        return 0
    return run_dashboard_server(
        host=args.host,
        port=args.port,
        open_browser=not args.no_browser,
        preload=not args.no_preload,
        persist_disk=not args.dry_run,
    )


if __name__ == "__main__":
    sys.exit(main())
