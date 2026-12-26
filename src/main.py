"""Punto de entrada CLI para btc-watcher-v1."""

from __future__ import annotations

import argparse
import logging
import os
import sys
import time
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

from src.config import HISTORY_CSV_PATH, MIN_HISTORY_START_DATE, SEED_CSV_PATH, STATE_JSON_PATH
from src.dca_plan import AlertEvaluationResult, DcaPlanResult, build_dca_plan, evaluate_alert_decision
from src.notifier import NotificationError, format_telegram_report, send_telegram_message
from src.providers import (
    HttpClient,
    ProviderError,
    fetch_block_height,
    fetch_onchain_metrics,
    fetch_unified_price_history,
)
from src.risk_engine import RiskEvaluationSnapshot, evaluate_market_risk
from src.storage import append_history_row, load_state, save_state

logger = logging.getLogger("btc_watcher")


def configure_runtime(log_level: str | None = None) -> None:
    """Configura codificación UTF-8 en consola y logging estructurado en UTC."""
    for stream in (sys.stdout, sys.stderr):
        reconfigure = getattr(stream, "reconfigure", None)
        if callable(reconfigure):
            try:
                reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass

    resolved_level_name = (log_level or os.getenv("LOG_LEVEL", "INFO")).strip().upper()
    resolved_level = getattr(logging, resolved_level_name, logging.INFO)

    formatter = logging.Formatter(
        fmt="%(asctime)sZ | %(levelname)-8s | %(name)s | %(message)s",
        datefmt="%Y-%m-%dT%H:%M:%S",
    )
    formatter.converter = time.gmtime

    handler = logging.StreamHandler(sys.stderr)
    handler.setFormatter(formatter)

    root = logging.getLogger()
    root.handlers.clear()
    root.setLevel(resolved_level)
    root.addHandler(handler)


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    """Define y parsea argumentos de línea de comandos."""
    parser = argparse.ArgumentParser(
        prog="btc-watcher-v1",
        description="Vigilante automatizado de riesgo relativo de Bitcoin (on-chain + cuantitativo).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Ejecuta todos los cálculos e imprime el reporte en consola sin enviar a Telegram ni escribir en disco.",
    )
    parser.add_argument(
        "--force-report",
        action="store_true",
        help="Fuerza el envío del reporte a Telegram aunque no sea domingo ni haya cruce extremo.",
    )
    parser.add_argument(
        "--seed-check",
        action="store_true",
        help="Verifica la integridad y continuidad del historial desde >= 2011-01-01 y el estado de los proveedores.",
    )
    parser.add_argument(
        "--dashboard",
        action="store_true",
        help="Inicia el Dashboard visual interactivo en tu navegador local (PC).",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=8789,
        help="Puerto local para --dashboard (por defecto: 8789).",
    )
    parser.add_argument(
        "--no-browser",
        action="store_true",
        help="Con --dashboard, evita abrir el navegador automáticamente.",
    )
    return parser.parse_args(argv)


def build_history_record(
    snapshot: RiskEvaluationSnapshot,
    dca: DcaPlanResult,
) -> dict[str, Any]:
    """Empaqueta las columnas inmutables requeridas por `data/history_v1.csv`."""
    return {
        "date_utc": snapshot.date_utc,
        "model_version": snapshot.model_version,
        "price_usd": round(snapshot.price_usd, 2),
        "fair_value_usd": round(snapshot.fair_value_usd, 2),
        "rainbow_band": snapshot.rainbow_band,
        "nupl_raw": round(snapshot.nupl_raw, 6) if snapshot.nupl_raw is not None else None,
        "momentum_ref_usd": round(snapshot.momentum_ref_usd, 2),
        "momentum_source": snapshot.momentum_source,
        "block_height": snapshot.block_height,
        "cycle_progress_pct": round(snapshot.cycle_progress_pct, 4),
        "score_power_law": round(snapshot.score_power_law, 4),
        "score_nupl": round(snapshot.score_nupl, 4) if snapshot.score_nupl is not None else None,
        "score_momentum": round(snapshot.score_momentum, 4),
        "score_spiral": round(snapshot.score_spiral, 4),
        "risk_score": round(snapshot.risk_score, 4),
        "dispersion": round(snapshot.dispersion, 4),
        "high_divergence": snapshot.high_divergence,
        "trend_veto": snapshot.trend_veto,
        "nupl_fallback": snapshot.nupl_fallback,
        "dca_phase": dca.phase,
        "dca_multiplier": round(dca.effective_multiplier, 4),
        "dca_amount_usd": round(dca.amount_usd, 2),
    }


def run_seed_check(
    client: HttpClient,
    *,
    dry_run: bool,
    seed_path: Path = SEED_CSV_PATH,
) -> int:
    """Valida cobertura histórica desde <= 2011-01-01, continuidad diaria y conectores."""
    logger.info("Iniciando verificación de historial y fuentes (--seed-check, dry_run=%s)...", dry_run)
    price_res = fetch_unified_price_history(
        client,
        seed_path=seed_path,
        persist_seed=not dry_run,
    )
    df = price_res.df
    min_date = df["date"].min()
    max_date = df["date"].max()
    date_diffs = df["date"].diff().dt.days.dropna()
    max_gap_days = int(date_diffs.max()) if not date_diffs.empty else 0

    block_res = fetch_block_height(client)
    onchain_res = fetch_onchain_metrics(max_date, client)

    print("=== DIAGNÓSTICO DE SEMILLA E HISTORIAL (btc-watcher-v1) ===")
    print(f"Archivo seed local       : {seed_path} (existe={seed_path.exists()})")
    print(f"Fuente tramo temprano    : {price_res.seed_source}")
    print(f"Fuente velas recientes   : {price_res.recent_source}")
    print(f"Rango unificado OHLCV    : {min_date.strftime('%Y-%m-%d')} -> {max_date.strftime('%Y-%m-%d')}")
    print(f"Total días válidos       : {len(df):,}")
    print(f"Brecha diaria máxima     : {max_gap_days} día(s)")
    print(f"Altura de bloque actual  : #{block_res.block_height:,} (vía {block_res.source})")
    print(
        f"Estado NUPL              : fuente={onchain_res.nupl_source} | "
        f"fallback={onchain_res.nupl_fallback_used} | puntos={len(onchain_res.nupl_series):,}"
    )
    print(
        f"Estado Momentum / STH    : fuente={onchain_res.sth_source} | "
        f"fallback_mm200={onchain_res.sth_fallback_used} | puntos_sth={len(onchain_res.sth_realized_price_series):,}"
    )

    if min_date.strftime("%Y-%m-%d") > MIN_HISTORY_START_DATE:
        logger.error("Verificación fallida: el historial comienza después de %s.", MIN_HISTORY_START_DATE)
        return 1
    if max_gap_days > 5:
        logger.error("Verificación fallida: se detectó una brecha de %d días en la serie de precios.", max_gap_days)
        return 1

    print("Resultado                : OK (historial continuo y proveedores operativos)")
    return 0


def run_pipeline(
    *,
    dry_run: bool = False,
    force_report: bool = False,
    seed_check: bool = False,
    client: HttpClient | None = None,
    seed_path: Path = SEED_CSV_PATH,
    history_path: Path = HISTORY_CSV_PATH,
    state_path: Path = STATE_JSON_PATH,
) -> int:
    """Orquesta una ejecución diaria completa de `btc-watcher-v1`."""
    http = client or HttpClient()

    if seed_check:
        return run_seed_check(http, dry_run=dry_run, seed_path=seed_path)

    # 1. Capa 1: Precio diario unificado y altura de bloque
    price_res = fetch_unified_price_history(
        http,
        seed_path=seed_path,
        persist_seed=not dry_run,
    )
    latest_price_date = price_res.df["date"].max()
    block_res = fetch_block_height(http)

    # 2. Capa 2: Métricas on-chain con cadenas de fallback
    onchain_res = fetch_onchain_metrics(latest_price_date, http)

    # 3. Motor cuantitativo sin retrofitting
    snapshot: RiskEvaluationSnapshot = evaluate_market_risk(
        price_res.df,
        block_height=block_res.block_height,
        nupl_series=onchain_res.nupl_series,
        nupl_source=onchain_res.nupl_source,
        nupl_fallback_used=onchain_res.nupl_fallback_used,
        sth_realized_price_series=onchain_res.sth_realized_price_series,
        sth_fallback_used=onchain_res.sth_fallback_used,
    )

    # 4. Plan DCA dinámico y evaluación de alertas con histéresis
    dca: DcaPlanResult = build_dca_plan(
        risk_score=snapshot.risk_score,
        high_divergence=snapshot.high_divergence,
        trend_veto=snapshot.trend_veto,
    )
    current_state = load_state(state_path)
    alert: AlertEvaluationResult = evaluate_alert_decision(
        risk_score=snapshot.risk_score,
        date_utc=snapshot.date_utc,
        state=current_state,
        trend_veto=snapshot.trend_veto,
        force_report=force_report,
    )

    report_text = format_telegram_report(snapshot, dca, alert)

    if dry_run:
        print(report_text)
        print("\n--- [DRY-RUN: Diagnóstico de ejecución] ---")
        print(f"Notificaría Telegram : {alert.should_notify} ({alert.alert_header})")
        print(f"Motivo cadencia      : {alert.reason}")
        print(f"Fuentes              : precio={price_res.recent_source} | nupl={snapshot.nupl_source} | mom={snapshot.momentum_source}")
        print("Escritura en disco   : OMITIDA (--dry-run)")
        return 0

    # 5. Persistencia inmutable del registro diario y visualización en consola PC
    print(report_text)
    record = build_history_record(snapshot, dca)
    append_history_row(record, history_path=history_path)

    # 6. Envío opcional a Telegram únicamente si el usuario configuró credenciales explícitamente
    has_telegram_creds = bool(
        os.getenv("TELEGRAM_BOT_TOKEN", "").strip() and os.getenv("TELEGRAM_CHAT_ID", "").strip()
    )
    if alert.should_notify and has_telegram_creds:
        send_telegram_message(report_text, client=http)
    elif alert.should_notify:
        logger.info("Modo PC local: alerta activa (%s) mostrada en pantalla sin envío a Telegram.", alert.alert_header)
    else:
        logger.info("Monitoreo local registrado en disco (%s).", alert.reason)

    save_state(alert.updated_state, state_path=state_path)
    return 0


def main(argv: list[str] | None = None) -> int:
    """Entrypoint principal con manejo estructurado de excepciones."""
    load_dotenv()
    args = parse_args(argv)
    configure_runtime()

    try:
        if args.dashboard:
            from src.dashboard import run_dashboard_server

            return run_dashboard_server(
                port=args.port,
                open_browser=not args.no_browser,
                persist_disk=not args.dry_run,
            )

        return run_pipeline(
            dry_run=args.dry_run,
            force_report=args.force_report,
            seed_check=args.seed_check,
        )
    except (ProviderError, NotificationError, ValueError) as exc:
        logger.error("Ejecución abortada por error controlado: %s", exc)
        return 1
    except Exception:
        logger.exception("Fallo inesperado durante la ejecución de btc-watcher-v1.")
        return 2


if __name__ == "__main__":
    sys.exit(main())
