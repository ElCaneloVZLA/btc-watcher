"""Servidor web local (100% Python stdlib) para el Dashboard visual en PC de btc-watcher-v1."""

from __future__ import annotations

import argparse
import csv
import gzip
import json
import logging
import mimetypes
import os
import shutil
import socket
import sys
import threading
import time
import webbrowser
from dataclasses import asdict
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

import numpy as np
from dotenv import load_dotenv

from src.config import (
    DASHBOARD_SNAPSHOT_PATH,
    DCA_JOURNAL_PATH,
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
    AlertEvaluationResult,
    build_capital_deployment_plan,
    build_dca_plan,
    evaluate_alert_decision,
    get_dca_base_usd,
)
from src.main import build_history_record, configure_runtime
from src.notifier import format_telegram_report, interpret_agreement_level, interpret_nupl_zone
from src.providers import (
    HttpClient,
    ProviderError,
    fetch_market_inputs,
)
from src.risk_engine import (
    RiskEvaluationSnapshot,
    build_historical_dashboard_timeseries,
    evaluate_market_risk,
)
from src.storage import WatcherState, append_history_row, load_state, save_state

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


def _serialize_bundle(bundle: dict[str, Any]) -> dict[str, Any]:
    """Serializa el bundle interno en un diccionario JSON puro para arranque instantáneo (<0.1s)."""
    alert_dict = asdict(bundle["alert"])
    alert_dict["updated_state"] = bundle["alert"].updated_state.to_dict()
    return {
        "schema_version": 1,
        "model_version": MODEL_VERSION,
        "snapshot": asdict(bundle["snapshot"]),
        "alert": alert_dict,
        "sources": bundle["sources"],
        "weekly_checks": bundle["weekly_checks"],
        "series": bundle["series"],
        "fetched_at_utc": bundle["fetched_at_utc"],
        "total_history_days": bundle["total_history_days"],
        "history_start_date": bundle["history_start_date"],
    }


def _deserialize_bundle(raw: dict[str, Any]) -> dict[str, Any]:
    """Reconstruye dataclasses tipados desde `data/dashboard_snapshot.json`."""
    snapshot = RiskEvaluationSnapshot(**dict(raw["snapshot"]))
    alert_raw = dict(raw["alert"])
    state_raw = alert_raw.pop("updated_state", None) or {}
    updated_state = WatcherState.from_dict(state_raw)
    alert = AlertEvaluationResult(**alert_raw, updated_state=updated_state)
    return {
        "snapshot": snapshot,
        "alert": alert,
        "sources": dict(raw["sources"]),
        "weekly_checks": list(raw["weekly_checks"]),
        "series": dict(raw["series"]),
        "fetched_at_utc": str(raw["fetched_at_utc"]),
        "total_history_days": int(raw["total_history_days"]),
        "history_start_date": str(raw["history_start_date"]),
    }


class DashboardStateCache:
    """Gestiona la descarga paralela, instantánea en disco (<0.1s) y revalidación asíncrona del Dashboard."""

    def __init__(
        self,
        *,
        seed_path: Path = SEED_CSV_PATH,
        history_path: Path = HISTORY_CSV_PATH,
        state_path: Path = STATE_JSON_PATH,
        snapshot_path: Path | None = None,
        persist_disk: bool = True,
        client: HttpClient | None = None,
    ) -> None:
        self.seed_path = seed_path
        self.history_path = history_path
        self.state_path = state_path
        # Si se inyecta un cliente mock/stub en tests sin snapshot_path explícito, aislar de disco global
        if snapshot_path is not None:
            self.snapshot_path: Path | None = snapshot_path
        elif client is None:
            self.snapshot_path = DASHBOARD_SNAPSHOT_PATH
        else:
            self.snapshot_path = None
        self.persist_disk = persist_disk
        self.client = client

        self._cond = threading.Condition(threading.Lock())
        self._cached_bundle: dict[str, Any] | None = None
        self._cached_at_monotonic: float = 0.0
        self._generation: int = 0
        self._refresh_in_progress: bool = False
        self._last_refresh_error: str | None = None

        self._load_disk_snapshot()

    def _load_disk_snapshot(self) -> None:
        """Carga la última instantánea persistida en disco para servir la UI en < 0.05s al iniciar."""
        if self.snapshot_path is None or not self.snapshot_path.is_file():
            return
        try:
            t0 = time.perf_counter()
            raw = json.loads(self.snapshot_path.read_text(encoding="utf-8"))
            bundle = _deserialize_bundle(raw)
            self._cached_bundle = bundle
            self._cached_at_monotonic = 0.0  # Marca la caché como lista para revalidación en segundo plano
            self._generation = 1
            logger.info(
                "Instantánea local precargada desde %s en %.1f ms (fecha=%s UTC).",
                self.snapshot_path.name,
                (time.perf_counter() - t0) * 1000.0,
                bundle["snapshot"].date_utc,
            )
        except Exception as exc:
            logger.warning("No se pudo cargar instantánea inicial %s (%s).", self.snapshot_path, exc)

    def save_disk_snapshot(self, bundle: dict[str, Any] | None = None, target_path: Path | None = None) -> None:
        """Guarda atómicamente la instantánea serializada en disco para próximos arranques instantáneos."""
        out_path = target_path or self.snapshot_path
        active_bundle = bundle or self._cached_bundle
        if out_path is None or active_bundle is None:
            return
        try:
            out_path.parent.mkdir(parents=True, exist_ok=True)
            tmp_path = out_path.with_suffix(".json.tmp")
            serialized = json.dumps(_serialize_bundle(active_bundle), ensure_ascii=False, separators=(",", ":"))
            tmp_path.write_text(serialized, encoding="utf-8")
            os.replace(tmp_path, out_path)
        except OSError as exc:
            logger.warning("No se pudo persistir instantánea del dashboard en %s: %s", out_path, exc)

    def get_status(self) -> dict[str, Any]:
        """Devuelve metadatos ligeros (<100 bytes) del estado de revalidación en segundo plano."""
        with self._cond:
            fetched_at = self._cached_bundle["fetched_at_utc"] if self._cached_bundle is not None else None
            date_utc = self._cached_bundle["snapshot"].date_utc if self._cached_bundle is not None else None
            return {
                "status": "ok",
                "model_version": MODEL_VERSION,
                "generation": self._generation,
                "refreshing": self._refresh_in_progress,
                "has_snapshot": self._cached_bundle is not None,
                "is_live_fresh": self._cached_at_monotonic > 0.0
                and (time.monotonic() - self._cached_at_monotonic) <= CACHE_TTL_SECONDS,
                "fetched_at_utc": fetched_at,
                "date_utc": date_utc,
                "last_error": self._last_refresh_error,
            }

    def trigger_background_refresh(self) -> bool:
        """Dispara una actualización asíncrona sin bloquear la respuesta HTTP actual."""
        with self._cond:
            if self._refresh_in_progress:
                return False
            self._refresh_in_progress = True
            self._last_refresh_error = None

        self._spawn_refresh_thread()
        return True

    def _spawn_refresh_thread(self) -> None:
        worker = threading.Thread(
            target=self._background_refresh_worker,
            name="btc-watcher-bg-refresh",
            daemon=True,
        )
        worker.start()

    def _background_refresh_worker(self) -> None:
        t0 = time.perf_counter()
        try:
            fresh_bundle = self._compute_fresh_bundle()
        except Exception as exc:
            if "interpreter shutdown" in str(exc).lower():
                logger.debug("Cierre de intérprete durante revalidación en segundo plano.")
            else:
                logger.warning("Revalidación en segundo plano con error (%s); manteniendo caché local.", exc)
            with self._cond:
                self._refresh_in_progress = False
                self._last_refresh_error = str(exc)
                self._cond.notify_all()
            return

        elapsed = time.perf_counter() - t0
        with self._cond:
            self._cached_bundle = fresh_bundle
            self._cached_at_monotonic = time.monotonic()
            self._generation += 1
            self._refresh_in_progress = False
            self._last_refresh_error = None
            gen = self._generation
            self._cond.notify_all()
        logger.info("Instantánea en vivo actualizada en segundo plano en %.2fs (gen=%d).", elapsed, gen)

    def get_payload(
        self,
        *,
        force_refresh: bool = False,
        dca_base_usd: float | None = None,
        capital_usd: float | None = None,
    ) -> dict[str, Any]:
        should_spawn_bg = False

        with self._cond:
            now_mono = time.monotonic()
            is_stale = (
                self._cached_at_monotonic == 0.0
                or (now_mono - self._cached_at_monotonic) > CACHE_TTL_SECONDS
            )

            # Ruta rápida (< 0.05s, Stale-While-Revalidate): sirve caché de inmediato y refresca detrás
            if not force_refresh and self._cached_bundle is not None:
                if is_stale and not self._refresh_in_progress:
                    self._refresh_in_progress = True
                    self._last_refresh_error = None
                    should_spawn_bg = True

                bundle = self._cached_bundle
                gen = self._generation
                refreshing = self._refresh_in_progress
                cached_flag = is_stale
            else:
                # Arranque sin snapshot o botón Actualizar explícito: coalescer si ya hay un fetch en vuelo
                if self._refresh_in_progress:
                    gen_before = self._generation
                    self._cond.wait_for(lambda: not self._refresh_in_progress, timeout=45.0)
                    if self._cached_bundle is not None and (
                        self._generation > gen_before or self._last_refresh_error is None
                    ):
                        bundle = self._cached_bundle
                        gen = self._generation
                        refreshing = self._refresh_in_progress
                        cached_flag = False
                    elif self._last_refresh_error:
                        raise ProviderError(self._last_refresh_error)
                    else:
                        bundle = None
                else:
                    self._refresh_in_progress = True
                    self._last_refresh_error = None
                    bundle = None

        if should_spawn_bg:
            self._spawn_refresh_thread()

        if bundle is None:
            try:
                fresh_bundle = self._compute_fresh_bundle()
            except Exception as exc:
                with self._cond:
                    self._refresh_in_progress = False
                    self._last_refresh_error = str(exc)
                    self._cond.notify_all()
                raise

            with self._cond:
                self._cached_bundle = fresh_bundle
                self._cached_at_monotonic = time.monotonic()
                self._generation += 1
                self._refresh_in_progress = False
                self._last_refresh_error = None
                bundle = self._cached_bundle
                gen = self._generation
                refreshing = False
                cached_flag = False
                self._cond.notify_all()

        return self._render_payload_with_dca(
            bundle,
            dca_base_usd=dca_base_usd,
            capital_usd=capital_usd,
            cache_generation=gen,
            refreshing_in_background=refreshing,
            is_cached_snapshot=cached_flag,
        )

    def _compute_fresh_bundle(self) -> dict[str, Any]:
        logger.info("Calculando instantánea cuantitativa en paralelo para el Dashboard PC...")
        price_res, block_res, onchain_res = fetch_market_inputs(
            self.client,
            seed_path=self.seed_path,
            persist_seed=self.persist_disk,
        )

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

        # Persistencia local automática en PC (history_v1.csv append-only + state.json + snapshot instantáneo)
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
        fresh_bundle = {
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

        if self.persist_disk and self.snapshot_path is not None:
            self.save_disk_snapshot(fresh_bundle)

        return fresh_bundle

    def _render_payload_with_dca(
        self,
        bundle: dict[str, Any],
        *,
        dca_base_usd: float | None = None,
        capital_usd: float | None = None,
        cache_generation: int = 1,
        refreshing_in_background: bool = False,
        is_cached_snapshot: bool = False,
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
            "cache_generation": cache_generation,
            "refreshing_in_background": refreshing_in_background,
            "is_cached_snapshot": is_cached_snapshot,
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


def _sanitize_journal_entries(
    raw_entries: Any,
    *,
    sort_by_date: bool = False,
    ascending: bool = False,
) -> list[dict[str, Any]]:
    """Valida y normaliza entradas personales de la bitácora de compras DCA."""
    if not isinstance(raw_entries, list):
        raise ValueError("El campo 'entries' debe ser una lista.")

    cleaned: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    for idx, item in enumerate(raw_entries[:2000]):
        if not isinstance(item, dict):
            continue
        raw_date = str(item.get("date", "")).strip()
        if len(raw_date) != 10 or raw_date[4] != "-" or raw_date[7] != "-":
            continue
        try:
            datetime.strptime(raw_date, "%Y-%m-%d")
            usd = float(item.get("usd", 0.0))
            price_usd = float(item.get("price_usd", 0.0))
        except (TypeError, ValueError):
            continue
        if not (np.isfinite(usd) and np.isfinite(price_usd)) or usd <= 0.0 or price_usd <= 0.0:
            continue

        raw_btc = item.get("btc")
        try:
            btc = float(raw_btc) if raw_btc is not None else (usd / price_usd)
        except (TypeError, ValueError):
            btc = usd / price_usd
        if not np.isfinite(btc) or btc <= 0.0:
            btc = usd / price_usd

        entry_id = str(item.get("id") or f"dca-{raw_date}-{idx}").strip()[:64]
        while entry_id in seen_ids:
            entry_id = f"{entry_id}-{idx}"
        seen_ids.add(entry_id)

        note = str(item.get("note") or "").strip()[:140]
        cleaned.append(
            {
                "id": entry_id,
                "date": raw_date,
                "usd": round(usd, 2),
                "price_usd": round(price_usd, 2),
                "btc": round(btc, 8),
                "note": note,
            }
        )

    if sort_by_date:
        cleaned.sort(key=lambda r: (r["date"], r["id"]), reverse=not ascending)
    return cleaned


def load_dca_journal(journal_path: Path = DCA_JOURNAL_PATH) -> list[dict[str, Any]]:
    """Carga el historial privado de compras DCA del usuario desde disco local preservando el orden."""
    if not journal_path.is_file():
        return []
    try:
        raw = json.loads(journal_path.read_text(encoding="utf-8"))
        entries = raw.get("entries", []) if isinstance(raw, dict) else raw
        return _sanitize_journal_entries(entries, sort_by_date=False)
    except Exception as exc:
        logger.warning("No se pudo leer la bitácora DCA %s (%s).", journal_path, exc)
        return []


def save_dca_journal(
    entries: Any,
    journal_path: Path = DCA_JOURNAL_PATH,
    *,
    sort_by_date: bool = False,
    ascending: bool = False,
) -> list[dict[str, Any]]:
    """Persiste atómicamente el historial privado de compras DCA en disco local."""
    cleaned = _sanitize_journal_entries(entries, sort_by_date=sort_by_date, ascending=ascending)
    journal_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = journal_path.with_suffix(".json.tmp")
    payload = {
        "schema_version": 1,
        "updated_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
        "entries": cleaned,
    }
    tmp_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp_path, journal_path)
    return cleaned


def create_request_handler(
    cache: DashboardStateCache,
    web_dir: Path = WEB_DIR,
    journal_path: Path = DCA_JOURNAL_PATH,
) -> type[BaseHTTPRequestHandler]:
    """Crea la clase manejadora HTTP enlazada al estado del Dashboard."""

    class DashboardHTTPHandler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, fmt: str, *args: Any) -> None:
            logger.debug("HTTP %s - " + fmt, self.address_string(), *args)

        def _write_bytes(self, status: int, content_type: str, raw: bytes, extra_headers: dict[str, str] | None = None) -> None:
            accept_enc = self.headers.get("Accept-Encoding", "")
            use_gzip = "gzip" in accept_enc and len(raw) > 1024
            payload = gzip.compress(raw, compresslevel=4) if use_gzip else raw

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

            if route == "/api/dca-journal":
                self._send_json(HTTPStatus.OK, {"entries": load_dca_journal(journal_path)})
                return

            if route == "/api/status":
                self._send_json(HTTPStatus.OK, cache.get_status())
                return

            if route == "/api/health":
                self._send_json(HTTPStatus.OK, {"status": "ok", "model_version": MODEL_VERSION})
                return

            if route in ("/", "/index.html"):
                self._serve_static("index.html")
                return

            self._serve_static(route.lstrip("/"))

        def do_POST(self) -> None:  # noqa: N802
            parsed = urlparse(self.path)
            route = parsed.path

            if route == "/api/dca-journal":
                try:
                    raw_len = int(self.headers.get("Content-Length", "0"))
                except ValueError:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Content-Length inválido"})
                    return
                if raw_len <= 0 or raw_len > 262_144:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Tamaño de cuerpo fuera de rango"})
                    return

                try:
                    raw_body = self.rfile.read(raw_len).decode("utf-8")
                    body_json = json.loads(raw_body)
                    raw_entries = body_json.get("entries", []) if isinstance(body_json, dict) else body_json
                    saved = save_dca_journal(raw_entries, journal_path=journal_path)
                    self._send_json(HTTPStatus.OK, {"entries": saved})
                except (UnicodeDecodeError, ValueError) as exc:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"error": f"Datos inválidos: {exc}"})
                except Exception as exc:
                    logger.exception("Error guardando bitácora personal DCA.")
                    self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": f"No se pudo guardar: {exc}"})
                return

            self._send_json(HTTPStatus.NOT_FOUND, {"error": "Ruta POST no soportada"})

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

    handler_cls = create_request_handler(cache)
    server = ThreadingHTTPServer((host, actual_port), handler_cls)
    url = f"http://localhost:{actual_port}"

    # No bloquea el arranque del puerto HTTP: si preload está activo, actualiza en segundo plano
    if preload:
        cache.trigger_background_refresh()

    print("=" * 72)
    print(f"  BTC WATCHER {MODEL_VERSION} — DASHBOARD CUANTITATIVO LOCAL (PC)")
    print(f"  URL Activa : {url}")
    print("  Cierra esta ventana o presiona Ctrl+C para detener el servidor.")
    print("=" * 72, flush=True)

    if open_browser:
        threading.Timer(0.15, lambda: webbrowser.open(url)).start()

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
        force_refresh=(cache is None),
        dca_base_usd=dca_base_usd,
        capital_usd=capital_usd,
    )
    payload["static_mode"] = True
    payload["refreshing_in_background"] = False
    payload["is_cached_snapshot"] = False

    # Mantener actualizada la instantánea pre-sembrada del repositorio para arranques locales < 0.1s
    active_cache.save_disk_snapshot(target_path=DASHBOARD_SNAPSHOT_PATH)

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
