"""Pruebas unitarias para plan DCA, recorte por divergencia, histéresis ±3, storage y Telegram."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import pytest

from src.config import HISTORY_COLUMNS, MODEL_VERSION
from src.dca_plan import build_capital_deployment_plan, build_dca_plan, evaluate_alert_decision
from src.notifier import NotificationError, format_telegram_report, send_telegram_message
from src.providers import HttpClient, ProviderError
from src.risk_engine import RiskEvaluationSnapshot
from src.storage import WatcherState, append_history_row, load_state, save_state


def _sample_snapshot(
    *,
    risk_score: float = 28.4,
    dispersion: float = 18.2,
    high_divergence: bool = False,
    trend_veto: bool = False,
    nupl_fallback: bool = False,
    momentum_source: str = "STH_RP",
    date_utc: str = "2026-12-27",
) -> RiskEvaluationSnapshot:
    return RiskEvaluationSnapshot(
        date_utc=date_utc,
        model_version=MODEL_VERSION,
        price_usd=84_250.0,
        fair_value_usd=91_000.0,
        rainbow_band="Zona de valor",
        dist_fair_pct=-7.4176,
        residual_z_sigma=-0.42,
        nupl_raw=None if nupl_fallback else 0.384,
        nupl_source="FALLBACK_DISABLED" if nupl_fallback else "coinmetrics_mvrv_derived",
        nupl_fallback=nupl_fallback,
        momentum_ref_usd=88_500.0,
        momentum_source=momentum_source,
        sth_fallback=(momentum_source == "MM200"),
        dist_momentum_pct=-4.8023,
        block_height=981_448,
        cycle_progress_pct=67.3562,
        approx_days_since_halving=982,
        score_power_law=31.2,
        score_nupl=None if nupl_fallback else 34.8,
        score_momentum=22.1,
        score_spiral=16.6,
        active_weights={"power_law": 0.35, "nupl": 0.35, "momentum": 0.20, "spiral": 0.10},
        risk_score=risk_score,
        dispersion=dispersion,
        high_divergence=high_divergence,
        trend_veto=trend_veto,
    )


@pytest.mark.parametrize(
    ("score", "expected_phase", "expected_mult", "expected_usd"),
    [
        (0.0, "Capitulación / Valor extremo", 2.5, 500.0),
        (19.9, "Capitulación / Valor extremo", 2.5, 500.0),
        (20.0, "Acumulación", 1.5, 300.0),
        (34.9, "Acumulación", 1.5, 300.0),
        (35.0, "Zona neutra / Expansión", 1.0, 200.0),
        (54.9, "Zona neutra / Expansión", 1.0, 200.0),
        (55.0, "Mercado caliente", 0.0, 0.0),
        (69.9, "Mercado caliente", 0.0, 0.0),
        (70.0, "Sobrecompra / Euforia inicial", 0.0, 0.0),
        (84.9, "Sobrecompra / Euforia inicial", 0.0, 0.0),
        (85.0, "Extremo de ciclo", 0.0, 0.0),
        (100.0, "Extremo de ciclo", 0.0, 0.0),
    ],
)
def test_dca_phase_multipliers_and_usd_amounts(
    score: float,
    expected_phase: str,
    expected_mult: float,
    expected_usd: float,
) -> None:
    """Verifica toda la tabla de fases DCA y cálculo con DCA_BASE_USD=200."""
    plan = build_dca_plan(
        risk_score=score,
        high_divergence=False,
        trend_veto=False,
        dca_base_usd=200.0,
    )
    assert plan.phase == expected_phase
    assert plan.effective_multiplier == pytest.approx(expected_mult)
    assert plan.amount_usd == pytest.approx(expected_usd)
    assert plan.divergence_cut_applied is False


def test_high_divergence_halves_buy_multipliers_only() -> None:
    """Cuando high_divergence=True, recorta compras al 50% sin alterar bandas de pausa o venta."""
    buy_plan = build_dca_plan(
        risk_score=14.0,  # Base 2.5x -> recortado a 1.25x
        high_divergence=True,
        dca_base_usd=100.0,
    )
    assert buy_plan.raw_multiplier == pytest.approx(2.5)
    assert buy_plan.effective_multiplier == pytest.approx(1.25)
    assert buy_plan.amount_usd == pytest.approx(125.0)
    assert buy_plan.divergence_cut_applied is True
    assert "recortada 50% por divergencia" in buy_plan.action_text

    sell_plan = build_dca_plan(
        risk_score=78.0,  # Toma de ganancias (0.0x)
        high_divergence=True,
        dca_base_usd=100.0,
    )
    assert sell_plan.effective_multiplier == pytest.approx(0.0)
    assert sell_plan.amount_usd == pytest.approx(0.0)
    assert sell_plan.divergence_cut_applied is False
    assert "5%–10%" in sell_plan.action_text


def test_trend_veto_prevents_bullish_euphoria_classification() -> None:
    """El circuit breaker impide clasificar el mercado como euforia alcista incluso si score >= 70."""
    plan = build_dca_plan(
        risk_score=76.0,
        high_divergence=False,
        trend_veto=True,
        dca_base_usd=100.0,
    )
    assert plan.phase == "Mercado caliente"
    assert plan.is_extreme_band is False
    assert "Cautela estructural" in plan.climate_label

    alert = evaluate_alert_decision(
        risk_score=76.0,
        date_utc="2026-12-24",  # Jueves
        state=WatcherState(),
        trend_veto=True,
    )
    assert alert.is_immediate_alert is False
    assert alert.should_notify is False


def test_sunday_weekly_cadence_and_force_report() -> None:
    """Valida envío dominical único en UTC, silencio entre semana y override con --force-report."""
    clean_state = WatcherState()

    # Jueves en zona neutra: no envía nada
    thursday = evaluate_alert_decision(risk_score=42.0, date_utc="2026-12-24", state=clean_state)
    assert thursday.should_notify is False
    assert thursday.is_weekly_summary is False

    # Jueves con --force-report: fuerza envío
    forced = evaluate_alert_decision(
        risk_score=42.0,
        date_utc="2026-12-24",
        state=clean_state,
        force_report=True,
    )
    assert forced.should_notify is True
    assert forced.is_forced_report is True

    # Domingo UTC: envía resumen semanal y registra last_weekly_report_date_utc
    sunday_1 = evaluate_alert_decision(risk_score=42.0, date_utc="2026-12-27", state=clean_state)
    assert sunday_1.should_notify is True
    assert sunday_1.is_weekly_summary is True
    assert sunday_1.updated_state.last_weekly_report_date_utc == "2026-12-27"

    # Re-ejecución el mismo domingo: no duplica envío semanal
    sunday_2 = evaluate_alert_decision(
        risk_score=43.0,
        date_utc="2026-12-27",
        state=sunday_1.updated_state,
    )
    assert sunday_2.should_notify is False


def test_extreme_alert_hysteresis_plus_minus_3_points() -> None:
    """Comprueba histéresis de ±3 puntos al entrar, oscilar y cambiar entre bandas extremas."""
    state = WatcherState()

    # 1. Martes: cruce inicial a Capitulación (< 20) -> dispara alerta inmediata
    a1 = evaluate_alert_decision(risk_score=19.0, date_utc="2026-12-22", state=state)
    assert a1.is_immediate_alert is True
    assert a1.should_notify is True
    state = a1.updated_state
    assert state.last_alerted_band == "Capitulación / Valor extremo"
    assert state.last_alerted_score == pytest.approx(19.0)

    # 2. Miércoles: continúa en Capitulación (17.8) -> sin duplicar alerta
    a2 = evaluate_alert_decision(risk_score=17.8, date_utc="2026-12-23", state=state)
    assert a2.should_notify is False
    state = a2.updated_state

    # 3. Jueves: rebote leve a 21.8 (< 20 + 3 = 23.0) -> no libera el cerrojo de histéresis
    a3 = evaluate_alert_decision(risk_score=21.8, date_utc="2026-12-24", state=state)
    assert a3.should_notify is False
    state = a3.updated_state
    assert state.last_alerted_band == "Capitulación / Valor extremo"

    # 4. Viernes: recae a 19.2 -> bloqueado por histéresis (evita ping-pong alrededor de 20)
    a4 = evaluate_alert_decision(risk_score=19.2, date_utc="2026-12-25", state=state)
    assert a4.is_immediate_alert is False
    assert a4.should_notify is False
    state = a4.updated_state

    # 5. Sábado: sube a 23.5 (>= 23.0) -> libera oficialmente el cerrojo de capitulación
    a5 = evaluate_alert_decision(risk_score=23.5, date_utc="2026-12-26", state=state)
    assert a5.should_notify is False
    state = a5.updated_state
    assert state.last_alerted_band is None
    assert state.last_alerted_score is None

    # 6. Lunes siguiente: vuelve a caer a 18.5 -> nueva alerta legítima
    a6 = evaluate_alert_decision(risk_score=18.5, date_utc="2026-12-28", state=state)
    assert a6.is_immediate_alert is True

    # 7. Transición entre bandas extremas superiores (70-85 <-> 85-100) con histéresis ±3
    high_state = WatcherState(
        last_alerted_band="Sobrecompra / Euforia inicial",
        last_alerted_score=84.0,
        last_alert_date_utc="2026-12-21",
    )
    # Subida marginal a 85.5 (+1.5 < 3.0 pts) -> retenida por histéresis
    h1 = evaluate_alert_decision(risk_score=85.5, date_utc="2026-12-22", state=high_state)
    assert h1.is_immediate_alert is False

    # Subida confirmada a 87.5 (+3.5 >= 3.0 pts) -> dispara alerta de Extremo de ciclo
    h2 = evaluate_alert_decision(risk_score=87.5, date_utc="2026-12-23", state=high_state)
    assert h2.is_immediate_alert is True
    assert h2.updated_state.last_alerted_band == "Extremo de ciclo"

    # Retroceso leve a 83.5 (> 85 - 3 = 82.0) -> no desescala todavía
    h3 = evaluate_alert_decision(risk_score=83.5, date_utc="2026-12-24", state=h2.updated_state)
    assert h3.is_immediate_alert is False

    # Retroceso confirmado a 81.5 (<= 82.0 y delta 6.0 >= 3.0) -> alerta cambio a Sobrecompra
    h4 = evaluate_alert_decision(risk_score=81.5, date_utc="2026-12-25", state=h2.updated_state)
    assert h4.is_immediate_alert is True
    assert h4.updated_state.last_alerted_band == "Sobrecompra / Euforia inicial"


def test_storage_append_only_immutability_and_state_roundtrip(tmp_path: Path) -> None:
    """Garantiza que history_v1.csv jamás sobrescriba bytes previos ni duplique fechas UTC."""
    history_csv = tmp_path / "data" / "history_v1.csv"
    state_json = tmp_path / "data" / "state.json"

    base_row: dict[str, Any] = {col: 0 for col in HISTORY_COLUMNS}
    base_row.update(
        {
            "date_utc": "2026-12-23",
            "model_version": MODEL_VERSION,
            "price_usd": 82_000.0,
            "fair_value_usd": 90_000.0,
            "rainbow_band": "Zona de valor",
            "nupl_raw": 0.35,
            "momentum_ref_usd": 86_000.0,
            "momentum_source": "STH_RP",
            "block_height": 981_300,
            "cycle_progress_pct": 67.28,
            "score_power_law": 30.0,
            "score_nupl": 34.0,
            "score_momentum": 25.0,
            "score_spiral": 17.0,
            "risk_score": 29.1,
            "dispersion": 17.0,
            "high_divergence": False,
            "trend_veto": False,
            "nupl_fallback": False,
            "dca_phase": "Acumulación",
            "dca_multiplier": 1.5,
            "dca_amount_usd": 150.0,
        }
    )

    assert append_history_row(base_row, history_path=history_csv) is True
    initial_bytes = history_csv.read_bytes()

    # Intento de duplicar o mutar la misma fecha UTC: debe rechazarse sin tocar un solo byte
    mutated_same_day = dict(base_row, price_usd=999_999.0)
    assert append_history_row(mutated_same_day, history_path=history_csv) is False
    assert history_csv.read_bytes() == initial_bytes

    # Nueva fecha UTC: los bytes anteriores se conservan intactos como prefijo exacto
    next_day = dict(base_row, date_utc="2026-12-24", price_usd=84_250.0)
    assert append_history_row(next_day, history_path=history_csv) is True
    after_append_bytes = history_csv.read_bytes()
    assert after_append_bytes.startswith(initial_bytes)
    assert len(after_append_bytes) > len(initial_bytes)

    # Roundtrip atómico de state.json
    st = WatcherState(
        last_run_date_utc="2026-12-24",
        last_alerted_score=18.75,
        last_alerted_band="Capitulación / Valor extremo",
        last_alert_date_utc="2026-12-22",
        last_weekly_report_date_utc="2026-12-20",
    )
    save_state(st, state_path=state_json)
    loaded = load_state(state_json)
    assert loaded == st


def test_spanish_telegram_report_formatting_and_token_redaction() -> None:
    """Valida el formato legible en español con scores enteros y sanitización de token en errores."""
    snap = _sample_snapshot(
        risk_score=28.6,
        dispersion=41.8,
        high_divergence=True,
        trend_veto=True,
        nupl_fallback=False,
        momentum_source="MM200",
    )
    dca = build_dca_plan(
        risk_score=snap.risk_score,
        high_divergence=snap.high_divergence,
        trend_veto=snap.trend_veto,
        dca_base_usd=100.0,
    )
    alert = evaluate_alert_decision(
        risk_score=snap.risk_score,
        date_utc=snap.date_utc,
        state=WatcherState(),
        trend_veto=snap.trend_veto,
    )

    msg = format_telegram_report(snap, dca, alert)

    assert "🔵 RESUMEN SEMANAL BTC — ACUMULACIÓN" in msg
    assert "Fecha: 2026-12-27 UTC | Precio: $84,250" in msg
    assert "📊 Nivel de riesgo: 29 / 100" in msg
    assert "💰 Acción DCA: Compra reforzada recortada 50% por divergencia (0.75x) → $75 (base:$100)" in msg
    assert "🤝 Acuerdo entre señales: Divergencia alta ⚠️ (brecha máx. de 42 pts)" in msg
    assert '• Tendencia (Power Law):   31 / 100 → Banda "Zona de valor" (-7.4% vs valor justo $91,000)' in msg
    assert "• Ganancias en red (NUPL): 35 / 100 → NUPL 38.4% (optimismo saludable)" in msg
    assert "• Impulso corto (MM200): 22 / 100 → Ref. $88,500 (-4.8%)" in msg
    assert "• Ciclo Halving (Espiral): 17 / 100 → 67.4% del ciclo (bloque #981,448)" in msg
    assert "⚠️ Recorte por divergencia:" in msg
    assert "🛡️ Veto de tendencia activo:" in msg

    # También valida línea de NUPL en modo fallback y redacción de token ante fallo HTTP
    snap_no_nupl = _sample_snapshot(nupl_fallback=True)
    msg_no_nupl = format_telegram_report(snap_no_nupl, dca, alert)
    assert "Pilar en fallback temporal" in msg_no_nupl

    class FailingTelegramClient(HttpClient):
        def __init__(self) -> None:
            pass

        def post_json(self, url: str, payload: dict[str, Any], **kwargs: Any) -> Any:
            raise ProviderError(f"Error de red hacia {url}")

    secret_token = "999888777:SUPER_SECRET_TOKEN_XYZ"
    with pytest.raises(NotificationError) as exc_info:
        send_telegram_message(
            msg,
            bot_token=secret_token,
            chat_id="12345",
            client=FailingTelegramClient(),
        )
    assert secret_token not in str(exc_info.value)
    assert "<REDACTED_BOT_TOKEN>" in str(exc_info.value)


def test_capital_deployment_plan_for_person_starting_today() -> None:
    """Garantiza que el modo 'Tengo $X hoy' nunca supere el 100% del capital y respete el escudo semanal."""
    # 1. Oferta histórica (< 20) con escudo semanal activo (2 domingos bajo MM200): 50% hoy + 50% en 4 semanas
    cap_veto = build_capital_deployment_plan(
        available_usd=1_000.0,
        risk_score=9.0,
        high_divergence=False,
        trend_veto=True,
    )
    assert cap_veto.should_buy is True
    assert cap_veto.buy_now_pct == pytest.approx(50.0)
    assert cap_veto.reserve_pct == pytest.approx(50.0)
    assert cap_veto.buy_now_usd == pytest.approx(500.0)
    assert cap_veto.reserve_usd == pytest.approx(500.0)
    assert cap_veto.buy_now_usd + cap_veto.reserve_usd == pytest.approx(1_000.0)
    assert cap_veto.tranche_weeks == 4
    assert cap_veto.weekly_tranche_usd == pytest.approx(125.0)

    # 2. Oferta histórica sin veto semanal pero con divergencia alta (> 35 pts): 75% * 0.5 = 37.5% hoy
    cap_div = build_capital_deployment_plan(
        available_usd=1_000.0,
        risk_score=12.0,
        high_divergence=True,
        trend_veto=False,
    )
    assert cap_div.buy_now_pct == pytest.approx(37.5)
    assert cap_div.buy_now_usd == pytest.approx(375.0)
    assert cap_div.reserve_usd == pytest.approx(625.0)

    # 3. Mercado caliente / sobrecompra (>= 55): 0% compra hoy, 100% conservado en reserva
    for hot_score in (60.0, 78.0, 92.0):
        no_buy = build_capital_deployment_plan(
            available_usd=1_000.0,
            risk_score=hot_score,
            high_divergence=False,
            trend_veto=False,
        )
        assert no_buy.should_buy is False
        assert no_buy.buy_now_usd == pytest.approx(0.0)
        assert no_buy.reserve_usd == pytest.approx(1_000.0)


def test_dashboard_disk_snapshot_instant_startup_and_swr(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    """Garantiza arranque <0.1s desde instantánea en disco y revalidación asíncrona sin bloqueo."""
    import time as _time
    import pandas as pd
    from src.dashboard import DashboardStateCache
    from src.providers import BlockHeightResult, OnChainMetricsResult, PriceHistoryResult

    dates = pd.date_range("2011-01-01", periods=500, freq="D")
    base_df = pd.DataFrame(
        {
            "date": dates,
            "open": 1_000.0,
            "high": 1_050.0,
            "low": 950.0,
            "close": 1_020.0,
            "volume": 50.0,
        }
    )
    nupl_s = pd.Series(0.25, index=dates)
    sth_s = pd.Series(980.0, index=dates)

    call_counter = {"count": 0, "price": 1_020.0, "delay_s": 0.0}

    def fake_fetch_market_inputs(*args: Any, **kwargs: Any) -> tuple[PriceHistoryResult, BlockHeightResult, OnChainMetricsResult]:
        if call_counter["delay_s"] > 0:
            _time.sleep(call_counter["delay_s"])
        call_counter["count"] += 1
        df = base_df.copy()
        df.loc[df.index[-1], "close"] = call_counter["price"]
        return (
            PriceHistoryResult(df=df, seed_source="local_seed_csv", recent_source="binance_api"),
            BlockHeightResult(block_height=890_000, source="mempool_space"),
            OnChainMetricsResult(
                nupl_series=nupl_s,
                nupl_source="coinmetrics_mvrv_derived",
                nupl_fallback_used=False,
                sth_realized_price_series=sth_s,
                sth_source="MM200",
                sth_fallback_used=True,
            ),
        )

    monkeypatch.setattr("src.dashboard.fetch_market_inputs", fake_fetch_market_inputs)

    snap_file = tmp_path / "dashboard_snapshot.json"
    hist_file = tmp_path / "history_v1.csv"
    state_file = tmp_path / "state.json"

    # 1. Primera instancia construye y persiste dashboard_snapshot.json en disco
    cache_seed = DashboardStateCache(
        history_path=hist_file,
        state_path=state_file,
        snapshot_path=snap_file,
        persist_disk=True,
    )
    p1 = cache_seed.get_payload(force_refresh=True, dca_base_usd=200.0, capital_usd=2_000.0)
    assert snap_file.is_file()
    assert p1["summary"]["price_usd"] == pytest.approx(1_020.0)
    assert p1["is_cached_snapshot"] is False
    assert call_counter["count"] == 1

    # 2. Nuevo arranque en frío (simulando apertura del repo con API lenta de 0.35s)
    call_counter["price"] = 1_450.0
    call_counter["delay_s"] = 0.35

    cache_boot = DashboardStateCache(
        history_path=hist_file,
        state_path=state_file,
        snapshot_path=snap_file,
        persist_disk=True,
    )
    assert cache_boot.get_status()["has_snapshot"] is True

    t0 = _time.perf_counter()
    instant_payload = cache_boot.get_payload(force_refresh=False, dca_base_usd=300.0, capital_usd=5_000.0)
    elapsed_ms = (_time.perf_counter() - t0) * 1000.0

    # Respuesta inmediata (< 100 ms, sin esperar los 350 ms de red) con recálculo dinámico de montos
    assert elapsed_ms < 100.0
    assert instant_payload["summary"]["price_usd"] == pytest.approx(1_020.0)
    assert instant_payload["dca"]["base_usd"] == pytest.approx(300.0)
    assert instant_payload["capital_plan"]["available_usd"] == pytest.approx(5_000.0)
    assert instant_payload["is_cached_snapshot"] is True
    assert instant_payload["refreshing_in_background"] is True

    # 3. Esperar a que concluya el hilo en segundo plano y verificar swap transparente a datos nuevos
    deadline = _time.perf_counter() + 3.0
    while cache_boot.get_status()["refreshing"] and _time.perf_counter() < deadline:
        _time.sleep(0.03)

    st = cache_boot.get_status()
    assert st["refreshing"] is False
    assert st["generation"] == 2

    refreshed_payload = cache_boot.get_payload(force_refresh=False)
    assert refreshed_payload["summary"]["price_usd"] == pytest.approx(1_450.0)
    assert refreshed_payload["is_cached_snapshot"] is False
    assert refreshed_payload["refreshing_in_background"] is False


def test_private_dca_journal_roundtrip_and_sanitization(tmp_path: Path) -> None:
    """Verifica guardado atómico, orden manual preservado, orden automático por fecha y sanitización."""
    from src.dashboard import load_dca_journal, save_dca_journal

    journal_file = tmp_path / "my_dca_purchases.json"
    assert load_dca_journal(journal_file) == []

    # 1. Preserva el orden manual personalizado (subir/bajar filas) y descarta filas inválidas
    saved_manual = save_dca_journal(
        [
            {"id": "p1", "date": "2024-06-15", "usd": 200, "price_usd": 66000, "note": "Compra mensual"},
            {"id": "p2", "date": "2026-12-27", "usd": 500, "price_usd": 50000, "note": "Zona de oferta"},
            {"id": "bad1", "date": "not-a-date", "usd": 100, "price_usd": 50000},
            {"id": "bad2", "date": "2025-01-01", "usd": -50, "price_usd": 90000},
        ],
        journal_path=journal_file,
    )
    assert len(saved_manual) == 2
    assert [r["id"] for r in saved_manual] == ["p1", "p2"]
    assert saved_manual[1]["btc"] == pytest.approx(0.01, rel=1e-6)
    assert load_dca_journal(journal_file) == saved_manual

    # 2. Acomodado automático por fecha (más reciente primero)
    saved_sorted = save_dca_journal(saved_manual, journal_path=journal_file, sort_by_date=True)
    assert [r["date"] for r in saved_sorted] == ["2026-12-27", "2024-06-15"]
    assert load_dca_journal(journal_file) == saved_sorted



