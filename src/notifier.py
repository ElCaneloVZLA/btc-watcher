"""Generación del reporte legible en español y envío seguro vía Telegram Bot API."""

from __future__ import annotations

import logging
import os

from src.dca_plan import AlertEvaluationResult, DcaPlanResult
from src.providers import HttpClient, ProviderError
from src.risk_engine import RiskEvaluationSnapshot

logger = logging.getLogger(__name__)


class NotificationError(RuntimeError):
    """Error al despachar el reporte hacia Telegram Bot API."""


def interpret_nupl_zone(nupl_raw: float) -> str:
    """Traduce el ratio NUPL crudo a una lectura psicológica/on-chain concisa en español."""
    if nupl_raw < 0.0:
        return "capitulación / pérdidas netas"
    if nupl_raw < 0.25:
        return "esperanza / recuperación"
    if nupl_raw < 0.50:
        return "optimismo saludable"
    if nupl_raw < 0.75:
        return "creencia / ganancias elevadas"
    return "euforia / codicia extrema"


def interpret_agreement_level(dispersion: float, high_divergence: bool) -> str:
    """Clasifica el grado de consenso entre pilares según la brecha máxima de sub-scores."""
    if high_divergence:
        return "Divergencia alta ⚠️"
    if dispersion <= 15.0:
        return "Consenso fuerte"
    return "Acuerdo moderado"


def format_telegram_report(
    snapshot: RiskEvaluationSnapshot,
    dca: DcaPlanResult,
    alert: AlertEvaluationResult,
) -> str:
    """Construye el mensaje en español siguiendo el formato oficial sin decimales en scores."""
    score_int = int(round(snapshot.risk_score))
    disp_int = int(round(snapshot.dispersion))
    s_pl = int(round(snapshot.score_power_law))
    s_mom = int(round(snapshot.score_momentum))
    s_esp = int(round(snapshot.score_spiral))

    agreement_label = interpret_agreement_level(snapshot.dispersion, snapshot.high_divergence)
    fase_upper = dca.phase.upper()

    if snapshot.nupl_fallback or snapshot.score_nupl is None or snapshot.nupl_raw is None:
        nupl_line = (
            "• Ganancias en red (NUPL): N/D → Pilar en fallback temporal "
            "(pesos reajustados 54% / 31% / 15%)"
        )
    else:
        s_nupl = int(round(snapshot.score_nupl))
        nupl_pct = snapshot.nupl_raw * 100.0
        lectura_nupl = interpret_nupl_zone(snapshot.nupl_raw)
        nupl_line = (
            f"• Ganancias en red (NUPL): {s_nupl} / 100 → "
            f"NUPL {nupl_pct:.1f}% ({lectura_nupl})"
        )

    fuente_mom = "MM200" if snapshot.momentum_source == "MM200" else "STH RP"

    lines = [
        f"{dca.emoji} {alert.alert_header} BTC — {fase_upper}",
        f"Fecha: {snapshot.date_utc} UTC | Precio: ${snapshot.price_usd:,.0f}",
        "",
        f"📊 Nivel de riesgo: {score_int} / 100 ({dca.climate_label})",
        f"💰 Acción DCA: {dca.action_text} → ${dca.amount_usd:,.0f} (base:${dca.base_usd:,.0f})",
        f"🤝 Acuerdo entre señales: {agreement_label} (brecha máx. de {disp_int} pts)",
        "",
        f"Por qué marca {score_int} / 100:",
        (
            f"• Tendencia (Power Law):   {s_pl} / 100 → Banda \"{snapshot.rainbow_band}\" "
            f"({snapshot.dist_fair_pct:+.1f}% vs valor justo ${snapshot.fair_value_usd:,.0f})"
        ),
        nupl_line,
        (
            f"• Impulso corto ({fuente_mom}): {s_mom} / 100 → "
            f"Ref. ${snapshot.momentum_ref_usd:,.0f} ({snapshot.dist_momentum_pct:+.1f}%)"
        ),
        (
            f"• Ciclo Halving (Espiral): {s_esp} / 100 → "
            f"{snapshot.cycle_progress_pct:.1f}% del ciclo (bloque #{snapshot.block_height:,})"
        ),
    ]

    notes: list[str] = []
    if dca.divergence_cut_applied:
        notes.append(
            f"⚠️ Recorte por divergencia: la dispersión entre pilares ({disp_int} pts) supera 35 pts; "
            f"el multiplicador de compra se redujo a la mitad ({dca.raw_multiplier:.2g}x → "
            f"{dca.effective_multiplier:.2g}x) para proteger liquidez."
        )
    if snapshot.trend_veto:
        notes.append(
            f"🛡️ Veto de tendencia activo: los últimos 2 cierres semanales (domingo) cerraron por debajo de "
            f"{fuente_mom} (${snapshot.momentum_ref_usd:,.0f}). Cautela estructural; se bloquea lectura de euforia alcista."
        )

    if notes:
        lines.append("")
        lines.extend(notes)

    return "\n".join(lines)


def send_telegram_message(
    message: str,
    *,
    bot_token: str | None = None,
    chat_id: str | None = None,
    client: HttpClient | None = None,
) -> dict[str, object]:
    """Envía el reporte de texto plano a Telegram Bot API sin exponer el token en logs."""
    token = (bot_token if bot_token is not None else os.getenv("TELEGRAM_BOT_TOKEN", "")).strip()
    target_chat = (chat_id if chat_id is not None else os.getenv("TELEGRAM_CHAT_ID", "")).strip()

    if not token or not target_chat:
        raise NotificationError(
            "Faltan credenciales TELEGRAM_BOT_TOKEN o TELEGRAM_CHAT_ID en las variables de entorno."
        )

    http = client or HttpClient()
    url = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = {
        "chat_id": target_chat,
        "text": message,
        "disable_web_page_preview": True,
    }

    try:
        resp = http.post_json(url, payload=payload)
    except ProviderError as exc:
        # Redactar el token secreto antes de registrar o propagar cualquier error
        safe_msg = str(exc).replace(token, "<REDACTED_BOT_TOKEN>")
        logger.error("Error enviando notificación a Telegram: %s", safe_msg)
        raise NotificationError(f"Fallo envío a Telegram Bot API: {safe_msg}") from None

    if not isinstance(resp, dict) or not resp.get("ok"):
        desc = resp.get("description", "respuesta desconocida") if isinstance(resp, dict) else str(resp)
        raise NotificationError(f"Telegram Bot API rechazó el mensaje: {desc}")

    logger.info("Reporte enviado exitosamente a Telegram (chat_id=%s).", target_chat)
    return resp
