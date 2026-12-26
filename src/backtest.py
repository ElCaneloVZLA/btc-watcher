"""Motor de Backtest estrictamente causal (anti-retrofitting): BTC Watcher vs. DCA Fijo.

Compara ambas estrategias bajo EXACTAMENTE el mismo presupuesto mensual acumulado
(modelo autofinanciado con alcancía de efectivo, sin capital infinito ficticio).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Literal

import pandas as pd

from src.config import DIVERGENCE_BUY_CUT_FACTOR, HIGH_DIVERGENCE_THRESHOLD
from src.dca_plan import resolve_risk_band

BacktestMode = Literal["accumulate", "full_cycle"]

# Tasas de toma de ganancias mensual en modo ciclo completo (punto medio de las bandas 5-10% y 15-25%)
PROFIT_TAKE_OVERBOUGHT_FRAC: float = 0.075
PROFIT_TAKE_EXTREME_FRAC: float = 0.20


@dataclass(frozen=True)
class StrategySummary:
    """Métricas agregadas de desempeño de una estrategia en el período simulado."""

    total_budget_usd: float
    usd_invested: float
    btc_accumulated: float
    avg_buy_price_usd: float | None
    cash_reserve_usd: float
    final_value_usd: float
    roi_pct: float
    max_drawdown_pct: float
    buys_count: int
    paused_months: int
    sells_count: int

    def to_dict(self) -> dict[str, Any]:
        return {
            "total_budget_usd": self.total_budget_usd,
            "usd_invested": self.usd_invested,
            "btc_accumulated": self.btc_accumulated,
            "avg_buy_price_usd": self.avg_buy_price_usd,
            "cash_reserve_usd": self.cash_reserve_usd,
            "final_value_usd": self.final_value_usd,
            "roi_pct": self.roi_pct,
            "max_drawdown_pct": self.max_drawdown_pct,
            "buys_count": self.buys_count,
            "paused_months": self.paused_months,
            "sells_count": self.sells_count,
        }


@dataclass(frozen=True)
class BacktestComparisonResult:
    """Resultado comparativo completo entre BTC Watcher Dinámico y DCA Fijo."""

    start_date: str
    end_date: str
    months_count: int
    monthly_budget_usd: float
    mode: BacktestMode
    end_price_usd: float
    watcher: StrategySummary
    fixed_dca: StrategySummary
    value_advantage_pct: float
    btc_advantage_pct: float
    avg_cost_discount_pct: float | None
    curve_dates: list[str]
    watcher_equity: list[float]
    fixed_equity: list[float]
    budget_curve: list[float]

    def to_dict(self) -> dict[str, Any]:
        return {
            "start_date": self.start_date,
            "end_date": self.end_date,
            "months_count": self.months_count,
            "monthly_budget_usd": self.monthly_budget_usd,
            "mode": self.mode,
            "end_price_usd": self.end_price_usd,
            "watcher": self.watcher.to_dict(),
            "fixed_dca": self.fixed_dca.to_dict(),
            "value_advantage_pct": self.value_advantage_pct,
            "btc_advantage_pct": self.btc_advantage_pct,
            "avg_cost_discount_pct": self.avg_cost_discount_pct,
            "curve_dates": self.curve_dates,
            "watcher_equity": self.watcher_equity,
            "fixed_equity": self.fixed_equity,
            "budget_curve": self.budget_curve,
        }


def _compute_row_dispersion(
    score_pl: float | None,
    score_nupl: float | None,
    score_mom: float | None,
    score_spiral: float | None,
) -> float:
    vals = [float(v) for v in (score_pl, score_nupl, score_mom, score_spiral) if v is not None]
    if len(vals) < 2:
        return 0.0
    return max(vals) - min(vals)


def run_causal_dca_backtest(
    series: dict[str, list[Any]],
    *,
    start_date: str | None = None,
    monthly_budget_usd: float = 100.0,
    mode: BacktestMode = "accumulate",
) -> BacktestComparisonResult:
    """Simula mensualmente BTC Watcher Dinámico vs. DCA Fijo sobre la serie histórica causal.

    Reglas estrictamente causales y autofinanciadas:
    - El primer día disponible de cada mes calendario se acredita `monthly_budget_usd`.
    - DCA Fijo compra `monthly_budget_usd` en BTC cada mes sin mirar el score.
    - BTC Watcher acumula el presupuesto en `cash_reserve_usd`:
      * Si la banda es de compra (`0-55`), compra `min(cash_reserve, budget * mult_efectivo)`
        aplicando el recorte de 50% cuando la dispersión entre pilares supera 35 pts.
      * Si la banda es `>= 55`, pausa compras (`0x`) guardando efectivo en reserva.
      * En modo `full_cycle`, si la banda efectiva es `sobrecompra` (`70-85`) vende 7.5% del BTC
        a la reserva; si es `extremo_ciclo` (`85-100`) vende 20% del BTC a la reserva.
      * Respeta el Veto de Tendencia Semanal (2 cierres de domingo consecutivos bajo ref. momentum).
    """
    if monthly_budget_usd <= 0:
        raise ValueError("monthly_budget_usd debe ser > 0.")

    dates = series.get("dates") or []
    prices = series.get("price_usd") or []
    scores = series.get("risk_score") or []
    s_pl = series.get("score_power_law") or []
    s_nupl = series.get("score_nupl") or []
    s_mom = series.get("score_momentum") or []
    s_spi = series.get("score_spiral") or []
    mom_ref = series.get("momentum_ref_usd") or []

    n = len(dates)
    if n == 0:
        raise ValueError("La serie histórica está vacía para ejecutar el backtest.")

    # Track consecutive Sunday closes below momentum_ref causally across the full series
    sunday_below_flags: list[bool] = []
    trend_veto_by_idx: list[bool] = [False] * n
    for i in range(n):
        ts = pd.Timestamp(dates[i])
        p = prices[i]
        m = mom_ref[i] if i < len(mom_ref) else None
        if ts.dayofweek == 6 and p is not None and m is not None and p > 0 and m > 0:
            sunday_below_flags.append(float(p) < float(m))
            if len(sunday_below_flags) > 2:
                sunday_below_flags.pop(0)
        trend_veto_by_idx[i] = len(sunday_below_flags) == 2 and all(sunday_below_flags)

    start_idx = 0
    if start_date:
        for i, d in enumerate(dates):
            if d >= start_date:
                start_idx = i
                break
        else:
            start_idx = max(0, n - 1)

    fixed_btc = 0.0
    fixed_spent = 0.0
    fixed_buys = 0

    watcher_btc = 0.0
    watcher_cash = 0.0
    watcher_spent = 0.0
    watcher_buys = 0
    watcher_paused = 0
    watcher_sells = 0

    total_budget = 0.0
    months_count = 0
    last_month_key = ""

    fixed_peak = 0.0
    fixed_max_dd = 0.0
    watcher_peak = 0.0
    watcher_max_dd = 0.0

    curve_dates: list[str] = []
    watcher_equity: list[float] = []
    fixed_equity: list[float] = []
    budget_curve: list[float] = []

    valid_start_date = dates[start_idx]
    last_valid_price = float(prices[-1])

    for i in range(start_idx, n):
        p = prices[i]
        sc = scores[i]
        if p is None or p <= 0 or sc is None:
            continue

        price = float(p)
        score = float(sc)
        last_valid_price = price
        date_str = str(dates[i])
        month_key = date_str[:7]

        is_rebalance_day = month_key != last_month_key
        if is_rebalance_day:
            last_month_key = month_key
            months_count += 1
            total_budget += monthly_budget_usd

            # 1. Fixed Blind DCA
            fixed_btc += monthly_budget_usd / price
            fixed_spent += monthly_budget_usd
            fixed_buys += 1

            # 2. BTC Watcher Dynamic DCA (same total budget via cash reserve)
            watcher_cash += monthly_budget_usd
            disp = _compute_row_dispersion(
                s_pl[i] if i < len(s_pl) else None,
                s_nupl[i] if i < len(s_nupl) else None,
                s_mom[i] if i < len(s_mom) else None,
                s_spi[i] if i < len(s_spi) else None,
            )
            high_div = disp > HIGH_DIVERGENCE_THRESHOLD
            veto = trend_veto_by_idx[i]
            band, _ = resolve_risk_band(score, trend_veto=veto)

            if band.is_buy and band.multiplier > 0.0:
                eff_mult = band.multiplier * DIVERGENCE_BUY_CUT_FACTOR if high_div else band.multiplier
                desired_buy = monthly_budget_usd * eff_mult
                actual_buy = min(watcher_cash, desired_buy)
                if actual_buy > 0.0:
                    watcher_btc += actual_buy / price
                    watcher_cash -= actual_buy
                    watcher_spent += actual_buy
                    watcher_buys += 1
            else:
                watcher_paused += 1
                if mode == "full_cycle" and watcher_btc > 0.0:
                    sell_frac = 0.0
                    if band.key == "sobrecompra":
                        sell_frac = PROFIT_TAKE_OVERBOUGHT_FRAC
                    elif band.key == "extremo_ciclo":
                        sell_frac = PROFIT_TAKE_EXTREME_FRAC
                    if sell_frac > 0.0:
                        btc_sold = watcher_btc * sell_frac
                        watcher_btc -= btc_sold
                        watcher_cash += btc_sold * price
                        watcher_sells += 1

        # Daily equity and peak-to-trough drawdown tracking
        f_eq = fixed_btc * price
        w_eq = watcher_btc * price + watcher_cash

        if f_eq > fixed_peak:
            fixed_peak = f_eq
        if fixed_peak > 0.0:
            f_dd = ((f_eq - fixed_peak) / fixed_peak) * 100.0
            if f_dd < fixed_max_dd:
                fixed_max_dd = f_dd

        if w_eq > watcher_peak:
            watcher_peak = w_eq
        if watcher_peak > 0.0:
            w_dd = ((w_eq - watcher_peak) / watcher_peak) * 100.0
            if w_dd < watcher_max_dd:
                watcher_max_dd = w_dd

        # Sample curve at rebalance dates + final day for compact visualization
        if is_rebalance_day or i == n - 1:
            curve_dates.append(date_str)
            watcher_equity.append(round(w_eq, 2))
            fixed_equity.append(round(f_eq, 2))
            budget_curve.append(round(total_budget, 2))

    if months_count == 0 or total_budget <= 0.0:
        raise ValueError("No hubo observaciones válidas en el rango seleccionado para backtest.")

    fixed_final = fixed_btc * last_valid_price
    watcher_final = watcher_btc * last_valid_price + watcher_cash

    fixed_roi = ((fixed_final - total_budget) / total_budget) * 100.0
    watcher_roi = ((watcher_final - total_budget) / total_budget) * 100.0

    fixed_avg = (fixed_spent / fixed_btc) if fixed_btc > 0 else None
    watcher_avg = (watcher_spent / watcher_btc) if watcher_btc > 0 else None

    value_adv = ((watcher_final / fixed_final) - 1.0) * 100.0 if fixed_final > 0 else 0.0
    btc_adv = ((watcher_btc / fixed_btc) - 1.0) * 100.0 if fixed_btc > 0 else 0.0
    avg_cost_discount = (
        ((fixed_avg - watcher_avg) / fixed_avg) * 100.0
        if (fixed_avg and watcher_avg and fixed_avg > 0)
        else None
    )

    watcher_summary = StrategySummary(
        total_budget_usd=round(total_budget, 2),
        usd_invested=round(watcher_spent, 2),
        btc_accumulated=round(watcher_btc, 6),
        avg_buy_price_usd=round(watcher_avg, 2) if watcher_avg is not None else None,
        cash_reserve_usd=round(watcher_cash, 2),
        final_value_usd=round(watcher_final, 2),
        roi_pct=round(watcher_roi, 2),
        max_drawdown_pct=round(watcher_max_dd, 2),
        buys_count=watcher_buys,
        paused_months=watcher_paused,
        sells_count=watcher_sells,
    )
    fixed_summary = StrategySummary(
        total_budget_usd=round(total_budget, 2),
        usd_invested=round(fixed_spent, 2),
        btc_accumulated=round(fixed_btc, 6),
        avg_buy_price_usd=round(fixed_avg, 2) if fixed_avg is not None else None,
        cash_reserve_usd=0.0,
        final_value_usd=round(fixed_final, 2),
        roi_pct=round(fixed_roi, 2),
        max_drawdown_pct=round(fixed_max_dd, 2),
        buys_count=fixed_buys,
        paused_months=0,
        sells_count=0,
    )

    return BacktestComparisonResult(
        start_date=valid_start_date,
        end_date=str(dates[-1]),
        months_count=months_count,
        monthly_budget_usd=round(monthly_budget_usd, 2),
        mode=mode,
        end_price_usd=round(last_valid_price, 2),
        watcher=watcher_summary,
        fixed_dca=fixed_summary,
        value_advantage_pct=round(value_adv, 2),
        btc_advantage_pct=round(btc_adv, 2),
        avg_cost_discount_pct=round(avg_cost_discount, 2) if avg_cost_discount is not None else None,
        curve_dates=curve_dates,
        watcher_equity=watcher_equity,
        fixed_equity=fixed_equity,
        budget_curve=budget_curve,
    )
