"""Plan de DCA dinámico, recorte por divergencia y reglas de disparo de alertas con histéresis."""

from __future__ import annotations

import os
from dataclasses import dataclass, replace
from datetime import date, datetime

import pandas as pd

from src.config import (
    ALERT_HYSTERESIS_POINTS,
    DEFAULT_DCA_BASE_USD,
    DIVERGENCE_BUY_CUT_FACTOR,
    EXTREME_HIGH_THRESHOLD,
    EXTREME_LOW_THRESHOLD,
    EXTREME_TOP_THRESHOLD,
    RISK_BANDS,
    SUNDAY_WEEKDAY_UTC,
    RiskBandSpec,
)
from src.storage import WatcherState


@dataclass(frozen=True)
class DcaPlanResult:
    """Resultado operativo del plan DCA para el score actual."""

    band_key: str
    phase: str
    climate_label: str
    emoji: str
    is_buy: bool
    is_extreme_band: bool
    base_usd: float
    raw_multiplier: float
    effective_multiplier: float
    amount_usd: float
    divergence_cut_applied: bool
    trend_veto_applied: bool
    action_text: str


@dataclass(frozen=True)
class CapitalDeploymentResult:
    """Asesor para quien entra hoy con un capital disponible ($X): cuánto comprar hoy vs reservar."""

    band_key: str
    phase: str
    emoji: str
    available_usd: float
    should_buy: bool
    verdict_badge: str
    base_buy_pct: float
    buy_now_pct: float
    reserve_pct: float
    buy_now_usd: float
    reserve_usd: float
    tranche_weeks: int
    weekly_tranche_usd: float
    divergence_cut_applied: bool
    trend_veto_applied: bool
    guidance_text: str
    holder_note: str


@dataclass(frozen=True)
class AlertEvaluationResult:
    """Decisión de envío de notificación y transición del estado persistente."""

    should_notify: bool
    is_immediate_alert: bool
    is_weekly_summary: bool
    is_forced_report: bool
    alert_header: str
    reason: str
    updated_state: WatcherState


def get_dca_base_usd(explicit_base_usd: float | None = None) -> float:
    """Obtiene `DCA_BASE_USD` desde argumento explícito o entorno (por defecto 100 USD)."""
    if explicit_base_usd is not None:
        if explicit_base_usd < 0:
            raise ValueError("DCA_BASE_USD no puede ser negativo.")
        return float(explicit_base_usd)

    raw_env = os.getenv("DCA_BASE_USD", "").strip()
    if not raw_env:
        return DEFAULT_DCA_BASE_USD

    try:
        parsed = float(raw_env)
    except ValueError as exc:
        raise ValueError(f"Valor inválido para DCA_BASE_USD='{raw_env}'") from exc

    if parsed < 0:
        raise ValueError(f"DCA_BASE_USD debe ser >= 0; recibido {parsed}")
    return parsed


def resolve_risk_band(risk_score: float, *, trend_veto: bool = False) -> tuple[RiskBandSpec, bool]:
    """Asigna la banda operativa según `risk_score` (0–100) respetando el veto de tendencia.

    Si `trend_veto` está activo y `risk_score >= 70`, el circuit breaker impide clasificar
    el mercado como euforia alcista y lo degrada a cautela estructural (`Mercado caliente`).
    """
    clamped = max(0.0, min(100.0, float(risk_score)))

    matched: RiskBandSpec = RISK_BANDS[-1]
    for idx, spec in enumerate(RISK_BANDS):
        is_last = idx == len(RISK_BANDS) - 1
        if is_last:
            if clamped >= spec.lower:
                matched = spec
                break
        elif spec.lower <= clamped < spec.upper:
            matched = spec
            break

    veto_capped = False
    if trend_veto and clamped >= EXTREME_HIGH_THRESHOLD:
        # El circuit breaker bloquea clasificación de euforia alcista (>= 70)
        hot_band = next(b for b in RISK_BANDS if b.key == "caliente")
        matched = replace(
            hot_band,
            climate_label="Cautela estructural (veto bajista semanal)",
        )
        veto_capped = True
    elif trend_veto:
        matched = replace(
            matched,
            climate_label=f"{matched.climate_label} · Cautela estructural",
        )

    return matched, veto_capped


def _format_multiplier(mult: float) -> str:
    """Formatea multiplicador sin ceros superfluos conservando al menos un decimal (ej. 2.5x, 1.25x)."""
    if abs(mult - round(mult, 1)) < 1e-9:
        return f"{mult:.1f}x"
    return f"{mult:.2f}x".rstrip("0") if not f"{mult:.2f}".endswith("0") else f"{mult:.1f}x"


def build_dca_plan(
    *,
    risk_score: float,
    high_divergence: bool,
    trend_veto: bool = False,
    dca_base_usd: float | None = None,
) -> DcaPlanResult:
    """Construye la recomendación operativa DCA, monto en USD y recorte por divergencia."""
    base_usd = get_dca_base_usd(dca_base_usd)
    band, veto_capped = resolve_risk_band(risk_score, trend_veto=trend_veto)

    raw_mult = band.multiplier
    divergence_cut = bool(high_divergence and band.is_buy and raw_mult > 0.0)
    eff_mult = raw_mult * DIVERGENCE_BUY_CUT_FACTOR if divergence_cut else raw_mult
    amount_usd = round(base_usd * eff_mult, 2)

    if divergence_cut:
        base_action_name = band.action_text.split("(")[0].strip()
        action_text = f"{base_action_name} recortada 50% por divergencia ({_format_multiplier(eff_mult)})"
    else:
        action_text = band.action_text

    return DcaPlanResult(
        band_key=band.key,
        phase=band.phase,
        climate_label=band.climate_label,
        emoji=band.emoji,
        is_buy=band.is_buy,
        is_extreme_band=band.is_extreme,
        base_usd=base_usd,
        raw_multiplier=raw_mult,
        effective_multiplier=eff_mult,
        amount_usd=amount_usd,
        divergence_cut_applied=divergence_cut,
        trend_veto_applied=trend_veto or veto_capped,
        action_text=action_text,
    )


# Tabla base de despliegue para quien empieza hoy con un capital único ($X):
# (base_buy_pct_normal, base_buy_pct_con_veto_semanal, semanas_reserva, veredicto)
_CAPITAL_DEPLOYMENT_SPECS: dict[str, tuple[float, float, int, str]] = {
    "capitulacion": (75.0, 50.0, 4, "SÍ, COMPRAR · ZONA DE OFERTA"),
    "acumulacion": (40.0, 30.0, 4, "SÍ, ENTRAR ESCALONADO"),
    "neutra": (20.0, 15.0, 6, "SÍ, PERO POCO A POCO"),
    "caliente": (0.0, 0.0, 0, "NO COMPRAR HOY · ESPERAR"),
    "sobrecompra": (0.0, 0.0, 0, "NO COMPRAR · RIESGO ALTO"),
    "extremo_ciclo": (0.0, 0.0, 0, "NO COMPRAR · ZONA DE BURBUJA"),
}


def build_capital_deployment_plan(
    *,
    available_usd: float,
    risk_score: float,
    high_divergence: bool,
    trend_veto: bool = False,
) -> CapitalDeploymentResult:
    """Responde 'Tengo $X disponibles hoy, ¿debería comprar?' sin exceder jamás el 100% del capital."""
    if available_usd < 0:
        raise ValueError("El capital disponible no puede ser negativo.")

    total = round(float(available_usd), 2)
    band, veto_capped = resolve_risk_band(risk_score, trend_veto=trend_veto)
    normal_pct, veto_pct, weeks, verdict = _CAPITAL_DEPLOYMENT_SPECS[band.key]

    base_pct = veto_pct if trend_veto else normal_pct
    divergence_cut = bool(high_divergence and base_pct > 0.0)
    eff_buy_pct = round(base_pct * DIVERGENCE_BUY_CUT_FACTOR, 1) if divergence_cut else round(base_pct, 1)
    eff_reserve_pct = round(100.0 - eff_buy_pct, 1)

    buy_now_usd = round(total * (eff_buy_pct / 100.0), 2)
    reserve_usd = round(max(0.0, total - buy_now_usd), 2)
    should_buy = eff_buy_pct > 0.0
    weekly_tranche = round(reserve_usd / weeks, 2) if (should_buy and weeks > 0 and reserve_usd > 0) else 0.0

    if band.key == "capitulacion":
        if trend_veto:
            guidance = (
                f"Bitcoin está en precio de oferta histórica: asegura hoy el {eff_buy_pct:g}% "
                f"y reparte el {eff_reserve_pct:g}% restante en {weeks} compras semanales, "
                "ya que la tendencia semanal sigue bajo la MM200 y el piso puede tardar semanas."
            )
        else:
            guidance = (
                f"Descuento extremo con tendencia recuperándose: despliega hoy el {eff_buy_pct:g}% "
                f"y deja {eff_reserve_pct:g}% para rematar en {weeks} semanas."
            )
        holder_note = "Si ya tienes BTC: mantener posición firme; prohibido vender en pánico."
    elif band.key == "acumulacion":
        guidance = (
            f"Buen precio de entrada: compra hoy el {eff_buy_pct:g}% de tu capital y distribuye el "
            f"{eff_reserve_pct:g}% restante durante las próximas {weeks} semanas por si baja un escalón más."
        )
        holder_note = "Si ya tienes BTC: mantener y acumular con calma."
    elif band.key == "neutra":
        guidance = (
            f"Precio razonable pero sin ganga: entra hoy solo con el {eff_buy_pct:g}% para tener exposición "
            f"y guarda el {eff_reserve_pct:g}% para ir entrando en {weeks} semanas o aprovechar caídas."
        )
        holder_note = "Si ya tienes BTC: mantener posición sin cambios."
    elif band.key == "caliente":
        guidance = (
            "El mercado ya corrió bastante. Si estás empezando hoy, evita comprar arriba: "
            "conserva el 100% en liquidez esperando un retroceso hacia niveles < 50."
        )
        holder_note = "Si ya tienes BTC: mantener lo acumulado, pero pausar compras nuevas."
    elif band.key == "sobrecompra":
        guidance = (
            "Zona peligrosa para dinero nuevo: entrar aquí suele atraparte antes de caídas fuertes. "
            "Mantén el 100% de tu efectivo a salvo."
        )
        holder_note = "Si ya tienes BTC: considera cobrar entre 5% y 10% de ganancias por tramo."
    else:
        guidance = (
            "Euforia extrema de ciclo: máximo riesgo de desplome. No compres ahora; "
            "protege el 100% de tu capital en liquidez."
        )
        holder_note = "Si ya tienes BTC: zona de desriesgue fuerte (retirar 15% a 25% por tramo)."

    if divergence_cut:
        guidance += " (Entrada de hoy reducida a la mitad por desacuerdo > 35 pts entre indicadores)."

    return CapitalDeploymentResult(
        band_key=band.key,
        phase=band.phase,
        emoji=band.emoji,
        available_usd=total,
        should_buy=should_buy,
        verdict_badge=verdict,
        base_buy_pct=normal_pct,
        buy_now_pct=eff_buy_pct,
        reserve_pct=eff_reserve_pct,
        buy_now_usd=buy_now_usd,
        reserve_usd=reserve_usd,
        tranche_weeks=weeks if should_buy else 0,
        weekly_tranche_usd=weekly_tranche,
        divergence_cut_applied=divergence_cut,
        trend_veto_applied=trend_veto or veto_capped,
        guidance_text=guidance,
        holder_note=holder_note,
    )


def _canonical_extreme_key(band_identifier: str | None) -> str | None:
    """Normaliza claves o nombres de fase guardados en `state.json` hacia claves extremas canónicas."""
    if not band_identifier:
        return None
    norm = band_identifier.strip().lower()
    for spec in RISK_BANDS:
        if norm in (spec.key.lower(), spec.phase.lower()):
            return spec.key if spec.is_extreme else None
    return None


def evaluate_alert_decision(
    *,
    risk_score: float,
    date_utc: str | date | datetime | pd.Timestamp,
    state: WatcherState,
    trend_veto: bool = False,
    force_report: bool = False,
    hysteresis_points: float = ALERT_HYSTERESIS_POINTS,
) -> AlertEvaluationResult:
    """Evalúa cadencia semanal (domingos UTC) y alertas extremas con histéresis de ±3 puntos.

    Reglas de histéresis sobre `last_alerted_score` y `last_alerted_band`:
    1. Entrada a banda extrema (`< 20` o `>= 70`): dispara alerta inmediata si no había
       banda extrema activa en memoria (y si existe `last_alerted_score`, la variación es >= 3 pts).
    2. Permanencia o rebote menor alrededor del umbral (`< 20 + 3` tras capitulación, o
       `> 70 - 3` tras sobrecompra): mantiene el cerrojo de histéresis sin repetir alertas.
       El cerrojo solo se libera cuando el score se aleja al menos 3 puntos fuera del umbral
       (`>= 23.0` desde `< 20`, o `<= 67.0` desde `>= 70`).
    3. Cambio entre bandas extremas superiores (`70–85` <-> `85–100`): exige variación de al menos
       `±3` puntos respecto a `last_alerted_score` (y cruzar `<= 82.0` para desescalar de `Extremo de ciclo`).
    """
    ts = pd.Timestamp(date_utc).floor("D")
    date_str = ts.strftime("%Y-%m-%d")
    is_sunday = int(ts.dayofweek) == SUNDAY_WEEKDAY_UTC

    band, _ = resolve_risk_band(risk_score, trend_veto=trend_veto)
    curr_extreme = band.key if band.is_extreme else None
    prev_extreme = _canonical_extreme_key(state.last_alerted_band)
    prev_score = state.last_alerted_score

    is_immediate_alert = False
    new_alerted_band = state.last_alerted_band
    new_alerted_score = state.last_alerted_score
    new_alert_date = state.last_alert_date_utc
    reason = " Día hábil sin cruce extremo."

    if curr_extreme is None:
        # Fuera de zonas extremas: verificar si superó el margen de histéresis (±3 pts) para liberar el cerrojo
        if prev_extreme == "capitulacion" and risk_score >= (EXTREME_LOW_THRESHOLD + hysteresis_points):
            new_alerted_band = None
            new_alerted_score = None
            reason = f"Salida confirmada de capitulación con histéresis ({risk_score:.1f} >= {EXTREME_LOW_THRESHOLD + hysteresis_points:.1f})."
        elif prev_extreme in ("sobrecompra", "extremo_ciclo") and risk_score <= (
            EXTREME_HIGH_THRESHOLD - hysteresis_points
        ):
            new_alerted_band = None
            new_alerted_score = None
            reason = f"Salida confirmada de sobrecompra con histéresis ({risk_score:.1f} <= {EXTREME_HIGH_THRESHOLD - hysteresis_points:.1f})."
        else:
            reason = "Score en zona intermedia sin alerta inmediata."
    else:
        # Actualmente dentro de una banda extrema (< 20 o >= 70)
        already_alerted_today = state.last_alert_date_utc == date_str and prev_extreme == curr_extreme

        if not already_alerted_today:
            if prev_extreme is None:
                # Cruce hacia banda extrema desde estado normal
                if prev_score is None or abs(risk_score - prev_score) >= hysteresis_points:
                    is_immediate_alert = True
                    reason = f"Cruce hacia banda extrema '{band.phase}' (score={risk_score:.1f})."
                else:
                    reason = (
                        f"En banda extrema '{band.phase}', pero delta |{risk_score:.1f} - {prev_score:.1f}| "
                        f"< {hysteresis_points:.1f} pts de histéresis."
                    )
            elif curr_extreme == prev_extreme:
                reason = f"Permanece en banda extrema ya alertada ('{band.phase}')."
            else:
                # Transición entre dos bandas extremas distintas
                delta_ok = prev_score is None or abs(risk_score - prev_score) >= hysteresis_points
                if prev_extreme == "extremo_ciclo" and curr_extreme == "sobrecompra":
                    # Desescalada desde >= 85 hacia 70-85 requiere cruzar 85 - 3 = 82
                    boundary_ok = risk_score <= (EXTREME_TOP_THRESHOLD - hysteresis_points)
                else:
                    boundary_ok = True

                if delta_ok and boundary_ok:
                    is_immediate_alert = True
                    reason = (
                        f"Cambio de banda extrema ('{state.last_alerted_band}' -> '{band.phase}') "
                        f"superando histéresis de ±{hysteresis_points:.0f} pts."
                    )
                else:
                    reason = (
                        f"Cambio preliminar hacia '{band.phase}' retenido por histéresis "
                        f"(score={risk_score:.1f}, último={prev_score})."
                    )

        if is_immediate_alert:
            new_alerted_band = band.phase
            new_alerted_score = round(float(risk_score), 4)
            new_alert_date = date_str

    is_weekly_summary = bool(
        not is_immediate_alert
        and is_sunday
        and state.last_weekly_report_date_utc != date_str
    )
    is_forced_report = bool(not is_immediate_alert and not is_weekly_summary and force_report)
    should_notify = bool(is_immediate_alert or is_weekly_summary or is_forced_report)

    new_weekly_date = state.last_weekly_report_date_utc
    if is_sunday and should_notify:
        new_weekly_date = date_str

    if is_immediate_alert:
        alert_header = "ALERTA EXTREMA"
    elif is_weekly_summary:
        alert_header = "RESUMEN SEMANAL"
        reason = "Cadencia programada de domingo UTC."
    elif is_forced_report:
        alert_header = "REPORTE FORZADO"
        reason = "Envío manual forzado mediante --force-report."
    else:
        alert_header = "MONITOREO DIARIO"

    updated_state = WatcherState(
        model_version=state.model_version,
        last_run_date_utc=date_str,
        last_alerted_score=new_alerted_score,
        last_alerted_band=new_alerted_band,
        last_alert_date_utc=new_alert_date,
        last_weekly_report_date_utc=new_weekly_date,
    )

    return AlertEvaluationResult(
        should_notify=should_notify,
        is_immediate_alert=is_immediate_alert,
        is_weekly_summary=is_weekly_summary,
        is_forced_report=is_forced_report,
        alert_header=alert_header,
        reason=reason.strip(),
        updated_state=updated_state,
    )
