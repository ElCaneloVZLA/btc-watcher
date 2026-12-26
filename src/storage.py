"""Persistencia local: registro histórico estrictamente append-only y estado JSON."""

from __future__ import annotations

import csv
import json
import logging
import math
import os
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

from src.config import HISTORY_COLUMNS, HISTORY_CSV_PATH, MODEL_VERSION, STATE_JSON_PATH

logger = logging.getLogger(__name__)


@dataclass
class WatcherState:
    """Estado persistente entre ejecuciones diarias para control de alertas e histéresis."""

    model_version: str = MODEL_VERSION
    last_run_date_utc: str | None = None
    last_alerted_score: float | None = None
    last_alerted_band: str | None = None
    last_alert_date_utc: str | None = None
    last_weekly_report_date_utc: str | None = None

    @classmethod
    def from_dict(cls, payload: dict[str, Any]) -> WatcherState:
        raw_score = payload.get("last_alerted_score")
        parsed_score: float | None = None
        if raw_score is not None:
            try:
                val = float(raw_score)
                if not math.isnan(val):
                    parsed_score = val
            except (TypeError, ValueError):
                parsed_score = None

        raw_band = payload.get("last_alerted_band")
        parsed_band = str(raw_band) if raw_band not in (None, "") else None

        return cls(
            model_version=str(payload.get("model_version") or MODEL_VERSION),
            last_run_date_utc=payload.get("last_run_date_utc") or None,
            last_alerted_score=parsed_score,
            last_alerted_band=parsed_band,
            last_alert_date_utc=payload.get("last_alert_date_utc") or None,
            last_weekly_report_date_utc=payload.get("last_weekly_report_date_utc") or None,
        )

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def _format_csv_value(value: Any) -> str:
    """Formatea valores para serialización limpia y determinista en CSV."""
    if value is None:
        return ""
    if isinstance(value, bool):
        return "True" if value else "False"
    if isinstance(value, int):
        return str(value)
    if isinstance(value, float):
        if math.isnan(value) or math.isinf(value):
            return ""
        return f"{value:.6f}".rstrip("0").rstrip(".") if abs(value) < 10 else f"{value:.4f}".rstrip("0").rstrip(".")
    return str(value)


def read_existing_dates(history_path: Path = HISTORY_CSV_PATH) -> set[str]:
    """Lee únicamente la columna `date_utc` existente sin modificar el archivo."""
    if not history_path.exists() or history_path.stat().st_size == 0:
        return set()

    dates: set[str] = set()
    with open(history_path, mode="r", encoding="utf-8", newline="") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            date_val = (row.get("date_utc") or "").strip()
            if date_val:
                dates.add(date_val)
    return dates


def append_history_row(
    record: dict[str, Any],
    history_path: Path = HISTORY_CSV_PATH,
) -> bool:
    """Agrega una nueva fila diaria a `history_v1.csv` en modo estrictamente append-only.

    Si ya existe un registro para `record['date_utc']`, no escribe ni sobrescribe nada
    y devuelve `False`. Si escribe la nueva fila, devuelve `True`.
    """
    missing_cols = [col for col in HISTORY_COLUMNS if col not in record]
    if missing_cols:
        raise ValueError(f"Faltan columnas obligatorias para history_v1.csv: {missing_cols}")

    target_date = str(record["date_utc"]).strip()
    if not target_date:
        raise ValueError("El campo 'date_utc' no puede estar vacío.")

    history_path.parent.mkdir(parents=True, exist_ok=True)
    existing_dates = read_existing_dates(history_path)
    if target_date in existing_dates:
        logger.info(
            "Registro histórico para %s ya existe en %s; se omite escritura (append-only).",
            target_date,
            history_path,
        )
        return False

    needs_header = not history_path.exists() or history_path.stat().st_size == 0
    serialized_row = {col: _format_csv_value(record[col]) for col in HISTORY_COLUMNS}

    # Apertura estrictamente en modo 'a' (append-only): jamás trunca filas previas
    with open(history_path, mode="a", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=list(HISTORY_COLUMNS))
        if needs_header:
            writer.writeheader()
        writer.writerow(serialized_row)

    logger.info("Fila histórica agregada en %s para date_utc=%s.", history_path, target_date)
    return True


def load_state(state_path: Path = STATE_JSON_PATH) -> WatcherState:
    """Carga `data/state.json` o devuelve un estado inicial limpio si no existe."""
    if not state_path.exists() or state_path.stat().st_size == 0:
        return WatcherState()

    try:
        with open(state_path, mode="r", encoding="utf-8") as fh:
            data = json.load(fh)
        if not isinstance(data, dict):
            logger.warning("Formato inválido en %s; inicializando estado por defecto.", state_path)
            return WatcherState()
        return WatcherState.from_dict(data)
    except (OSError, json.JSONDecodeError) as exc:
        logger.warning("No se pudo leer %s (%s); usando estado inicial.", state_path, exc)
        return WatcherState()


def save_state(state: WatcherState, state_path: Path = STATE_JSON_PATH) -> None:
    """Persiste `data/state.json` de forma atómica mediante archivo temporal."""
    state_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = state_path.with_suffix(".json.tmp")
    payload = state.to_dict()

    with open(tmp_path, mode="w", encoding="utf-8") as fh:
        json.dump(payload, fh, indent=2, ensure_ascii=False, sort_keys=True)
        fh.write("\n")

    os.replace(tmp_path, state_path)
    logger.info("Estado actualizado en %s.", state_path)
