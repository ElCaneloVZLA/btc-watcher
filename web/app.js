/* Interactive Frontend for BTC Watcher v1.0 (Local Server + Auto-Updated GitHub Pages PWA) */

(() => {
  "use strict";

  const STORAGE_DCA_KEY = "btc_watcher_v1_dca_base_usd";
  const STORAGE_CAP_KEY = "btc_watcher_v1_capital_usd";
  const STORAGE_MODE_KEY = "btc_watcher_v1_advisor_mode";
  const STORAGE_LANG_KEY = "btc_watcher_v1_lang";
  const STORAGE_BT_BUDGET_KEY = "btc_watcher_v1_bt_budget";

  function detectInitialLang() {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    if (saved === "es" || saved === "en") return saved;
    const nav = (navigator.language || "es").toLowerCase();
    return nav.startsWith("es") ? "es" : "en";
  }

  const I18N = {
    es: {
      brandSubtitle: "Monitor Cuantitativo & On-Chain de Riesgo Relativo · 100% Open Source & Anti-Retrofitting",
      btnShareCard: "📸 Tarjeta X",
      btnBluepaper: "📘 Bluepaper",
      btnExportCsv: "⬇ CSV",
      btnRefresh: "↻ Actualizar",
      cardRiskTitle: "NIVEL DE RIESGO COMPUESTO",
      cardPulseTitle: "PULSO DE MERCADO & FILTROS ESTRUCTURALES",
      lblSpotPrice: "Precio Bitcoin (Spot UTC)",
      lblFairValueShort: "Valor Justo (Power Law)",
      lblBlockHeight: "Bloque Actual",
      lblPillarConsensus: "🤝 Acuerdo entre los 4 pilares",
      lblTrendVeto: "🛡️ Veto de Tendencia Semanal (2 Domingos)",
      cardAdvisorTitle: "ASESOR DE COMPRA INTELIGENTE",
      tabCapital: "💡 Tengo $X hoy",
      tabPeriodic: "📅 Ahorro mensual",
      lblCapInput: "¿Cuánto dinero tienes disponible hoy? ($ USD)",
      btnShouldBuy: "¿Compro?",
      lblBuyToday: "Comprar Hoy",
      lblInReserve: "En Reserva",
      lblDcaInput: "Tu cuota normal de ahorro periódico ($ USD)",
      btnCalculate: "Calcular",
      lblSuggestedTranche: "Monto sugerido para este tramo",
      pillarsHeading: "Desglose de los 4 Pilares Cuantitativos (Escala 0–100 sin sesgo de futuro)",
      p1Tag: "PILAR 1 · VALORACIÓN",
      p1Title: "Tendencia Power Law & Rainbow",
      p1Fair: "Valor justo hoy:",
      p1Dist: "Desviación vs valor justo:",
      p1Sigma: "Residuo histórico (σ):",
      p2Tag: "PILAR 2 · RED ON-CHAIN",
      p2Title: "Ganancias No Realizadas (NUPL)",
      p2Raw: "NUPL crudo actual:",
      p2Source: "Fuente activa:",
      p2Status: "Estado del pilar:",
      p3Tag: "PILAR 3 · MOMENTUM",
      p3Title: "Precio vs Coste Base / MM200",
      p3Ref: "Referencia activa:",
      p3Dist: "Distancia del precio:",
      p3Source: "Fuente utilizada:",
      p4Tag: "PILAR 4 · CICLO TEMPORAL",
      p4Title: "Espiral de Halving (210k bloques)",
      p4Epoch: "Época / Días post-halving:",
      p4Rem: "Bloques restantes:",
      p4Next: "Próx. Halving estimado:",
      chartsHeading: "Valuación Histórica Power Law + Bandas Rainbow & Nivel de Riesgo (0–100)",
      chartsSubtitle: "Pasa el cursor o desliza el dedo sobre los gráficos para inspeccionar cada día histórico sin retrofitting",
      rng1y: "1A",
      rng3y: "3A",
      rng8y: "8A",
      rngAll: "TODO",
      scaleLinear: "Lineal",
      legPrice: "Precio BTC",
      legBubble: "Burbuja (>+1.6σ)",
      legOver: "Sobrecompra (+1.0σ)",
      legFair: "Valor Justo (OLS)",
      legAccum: "Acumulación (-0.8σ)",
      legFire: "Liquidación (-1.5σ)",
      subchartTitle: "HISTORIAL DEL SCORE DE RIESGO COMPUESTO (0–100) Y ZONAS EXTREMAS (<20 COMPRA AGRESIVA | ≥70 TOMA DE GANANCIAS)",
      chkSubscores: "Mostrar sub-scores de los 4 pilares",
      btTitle: "Simulador Histórico (Backtest Anti-Retrofitting): BTC Watcher vs. DCA Fijo",
      btHonestyBadge: "✓ Mismo presupuesto · Cero datos futuros",
      btSubtitle: "Compara cuánto habrías acumulado invirtiendo el mismo presupuesto mensual en DCA ciego vs. siguiendo las reglas causales de BTC Watcher con reserva de efectivo.",
      btFromLabel: "Desde:",
      btPeak2021: "2021 Techo",
      bt4y: "4A",
      btModeLabel: "Estrategia:",
      btModeAcc: "Solo Compras",
      btModeFull: "Ciclo Completo (+≥70)",
      btBudgetLabel: "Presupuesto/mes:",
      btKpiVal: "Valor Final (BTC + Caja)",
      btKpiBtc: "BTC Acumulado",
      btKpiAvg: "Precio Promedio Compra",
      btKpiDd: "Drawdown Máximo",
      btLegWatcher: "BTC Watcher Dinámico",
      btLegFixed: "DCA Fijo (ciego)",
      btLegBudget: "Capital Acumulado",
      spiralTitle: "RELOJ CIRCULAR DEL CICLO DE HALVING",
      spiralSub: "del ciclo",
      reportTitle: "REPORTE EJECUTIVO & BITÁCORA AUDITABLE (history_v1.csv)",
      btnCopyReport: "Copiar resumen",
      copied: "✓ Copiado",
      logTitle: "ÚLTIMOS REGISTROS DIARIOS",
      colDate: "Fecha UTC",
      colPrice: "Precio",
      colScore: "Score",
      colPhase: "Fase DCA",
      colAmount: "Monto",
      footerMit: "100% Open Source (MIT) · Construido en público por",
      footerDisclaimer: "Herramienta estadística educativa. No constituye asesoramiento financiero.",
      statusLoadingLive: "Consultando APIs on-chain y de mercado...",
      statusLoadingSnap: "Cargando instantánea cuantitativa...",
      statusLivePrefix: "En vivo",
      statusDailyPrefix: "Auto-actualizado diario",
      statusConnErr: "Error de conexión",
      vetoActive: "ACTIVO · CAUTELA",
      vetoInactive: "INACTIVO · TENDENCIA OK",
      belowRef: "🔻 Bajo ref.",
      aboveRef: "✅ Sobre ref.",
      sunPrefix: "Dom",
      closeLabel: "cierre",
      vsRef: "vs ref.",
      noSundays: "Sin cierres dominicales recientes.",
      buyTodaySub: "Comprar hoy mismo",
      noBuySub: "No entrar ahora",
      reserveWait: "100% en espera / liquidez",
      buyTodayBadge: "HOY",
      waitBadge: "ESPERAR",
      nuplActiveStatus: "Activo (sin retrofitting)",
      nuplFallbackStatus: "Reponderado 54/31/15%",
      daysWord: "días",
      blocksWord: "bloques",
      epochWord: "Época",
      cycleSuffix: "del ciclo",
      rowsLabel: "fila(s)",
      cardSavedToast: "📸 Tarjeta PNG (1200×675) descargada — lista para subir a X",
      phases: {
        capitulacion: "Capitulación / Valor extremo",
        acumulacion: "Acumulación",
        neutra: "Zona neutra / Expansión",
        caliente: "Mercado caliente",
        sobrecompra: "Sobrecompra / Euforia inicial",
        extremo_ciclo: "Extremo de ciclo",
      },
      climates: {
        capitulacion: "Frío extremo / Oportunidad histórica",
        acumulacion: "Descuento estructural",
        neutra: "Equilibrio / Tendencia saludable",
        caliente: "Optimismo elevado / Precaución",
        sobrecompra: "Euforia alcista inicial",
        extremo_ciclo: "Euforia extrema / Riesgo máximo",
      },
      verdicts: {
        capitulacion: "SÍ, COMPRAR · ZONA DE OFERTA",
        acumulacion: "SÍ, ENTRAR ESCALONADO",
        neutra: "SÍ, PERO POCO A POCO",
        caliente: "NO COMPRAR HOY · ESPERAR",
        sobrecompra: "NO COMPRAR · RIESGO ALTO",
        extremo_ciclo: "NO COMPRAR · ZONA DE BURBUJA",
      },
      rainbow: {
        "Liquidación extrema": "Liquidación extrema",
        "Acumulación fuerte": "Acumulación fuerte",
        "Zona de valor": "Zona de valor",
        "Valor justo": "Valor justo",
        "Expansión alcista": "Expansión alcista",
        "Sobrecompra": "Sobrecompra",
        "Burbuja extrema": "Burbuja extrema",
      },
      nuplZones: {
        "capitulación / pérdidas netas": "capitulación / pérdidas netas",
        "esperanza / recuperación": "esperanza / recuperación",
        "optimismo saludable": "optimismo saludable",
        "creencia / ganancias elevadas": "creencia / ganancias elevadas",
        "euforia / codicia extrema": "euforia / codicia extrema",
        "fallback activo": "fallback activo",
      },
    },
    en: {
      brandSubtitle: "Quantitative & On-Chain Bitcoin Relative Risk Monitor · 100% Open Source & Anti-Retrofitting",
      btnShareCard: "📸 X Card",
      btnBluepaper: "📘 Bluepaper",
      btnExportCsv: "⬇ CSV",
      btnRefresh: "↻ Refresh",
      cardRiskTitle: "COMPOSITE RISK SCORE",
      cardPulseTitle: "MARKET PULSE & SAFETY BRAKES",
      lblSpotPrice: "Bitcoin Spot Price (UTC)",
      lblFairValueShort: "Power Law Fair Value",
      lblBlockHeight: "Current Block",
      lblPillarConsensus: "🤝 4-Pillar Consensus",
      lblTrendVeto: "🛡️ Weekly Trend Veto (2 Sundays)",
      cardAdvisorTitle: "SMART DEPLOYMENT ADVISOR",
      tabCapital: "💡 I have $X today",
      tabPeriodic: "📅 Monthly DCA",
      lblCapInput: "How much capital do you have today? ($ USD)",
      btnShouldBuy: "Should I buy?",
      lblBuyToday: "Buy Today",
      lblInReserve: "In Reserve",
      lblDcaInput: "Your base periodic savings budget ($ USD)",
      btnCalculate: "Calculate",
      lblSuggestedTranche: "Suggested buy for this tranche",
      pillarsHeading: "4 Quantitative & On-Chain Pillars (0–100 Strictly Causal Scale)",
      p1Tag: "PILLAR 1 · VALUATION",
      p1Title: "Power Law Trend & Rainbow",
      p1Fair: "Fair value today:",
      p1Dist: "Distance vs fair value:",
      p1Sigma: "Historical residual (σ):",
      p2Tag: "PILLAR 2 · ON-CHAIN NETWORK",
      p2Title: "Net Unrealized Profit/Loss (NUPL)",
      p2Raw: "Current raw NUPL:",
      p2Source: "Active source:",
      p2Status: "Pillar status:",
      p3Tag: "PILLAR 3 · MOMENTUM",
      p3Title: "Price vs Cost Basis / 200D MA",
      p3Ref: "Active reference:",
      p3Dist: "Distance from price:",
      p3Source: "Data source:",
      p4Tag: "PILLAR 4 · CYCLE CLOCK",
      p4Title: "Halving Spiral (210k blocks)",
      p4Epoch: "Epoch / Days post-halving:",
      p4Rem: "Blocks remaining:",
      p4Next: "Est. next Halving:",
      chartsHeading: "Historical Power Law Valuation + Rainbow Corridors & Risk Score (0–100)",
      chartsSubtitle: "Hover or drag across either chart to inspect every historical day with zero look-ahead bias",
      rng1y: "1Y",
      rng3y: "3Y",
      rng8y: "8Y",
      rngAll: "ALL",
      scaleLinear: "Linear",
      legPrice: "BTC Price",
      legBubble: "Bubble (>+1.6σ)",
      legOver: "Overbought (+1.0σ)",
      legFair: "Fair Value (OLS)",
      legAccum: "Accumulation (-0.8σ)",
      legFire: "Fire Sale (-1.5σ)",
      subchartTitle: "HISTORICAL COMPOSITE RISK SCORE (0–100) & EXTREME ZONES (<20 AGGRESSIVE BUY | ≥70 TAKE PROFIT)",
      chkSubscores: "Overlay 4 pillar sub-scores",
      btTitle: "Causal Backtest Simulator (Anti-Retrofitting): BTC Watcher vs. Fixed DCA",
      btHonestyBadge: "✓ Identical budget · Zero look-ahead bias",
      btSubtitle: "Compare blind fixed monthly DCA against BTC Watcher's strictly causal cash-reserve rules using the exact same monthly budget.",
      btFromLabel: "Start:",
      btPeak2021: "2021 Top",
      bt4y: "4Y",
      btModeLabel: "Strategy:",
      btModeAcc: "Accumulate Only",
      btModeFull: "Full Cycle (+≥70 Trim)",
      btBudgetLabel: "Monthly budget:",
      btKpiVal: "Final Value (BTC + Cash)",
      btKpiBtc: "BTC Accumulated",
      btKpiAvg: "Avg. Buy Price",
      btKpiDd: "Max Drawdown",
      btLegWatcher: "Dynamic BTC Watcher",
      btLegFixed: "Blind Fixed DCA",
      btLegBudget: "Cumulative Budget",
      spiralTitle: "HALVING CYCLE CIRCULAR CLOCK",
      spiralSub: "of cycle",
      reportTitle: "EXECUTIVE BRIEF & AUDITABLE DAILY LOG (history_v1.csv)",
      btnCopyReport: "Copy summary",
      copied: "✓ Copied",
      logTitle: "LATEST DAILY SNAPSHOTS",
      colDate: "UTC Date",
      colPrice: "Price",
      colScore: "Score",
      colPhase: "DCA Phase",
      colAmount: "Amount",
      footerMit: "100% Open Source (MIT) · Built in public by",
      footerDisclaimer: "Educational quantitative tool. Not financial advice.",
      statusLoadingLive: "Fetching on-chain & market APIs...",
      statusLoadingSnap: "Loading quantitative snapshot...",
      statusLivePrefix: "Live",
      statusDailyPrefix: "Daily auto-updated",
      statusConnErr: "Connection error",
      vetoActive: "ACTIVE · CAUTION",
      vetoInactive: "INACTIVE · TREND OK",
      belowRef: "🔻 Below ref.",
      aboveRef: "✅ Above ref.",
      sunPrefix: "Sun",
      closeLabel: "close",
      vsRef: "vs ref.",
      noSundays: "No recent Sunday closes.",
      buyTodaySub: "Deploy immediately",
      noBuySub: "Stay patient",
      reserveWait: "100% waiting in cash",
      buyTodayBadge: "TODAY",
      waitBadge: "WAIT",
      nuplActiveStatus: "Active (causal)",
      nuplFallbackStatus: "Reweighted 54/31/15%",
      daysWord: "days",
      blocksWord: "blocks",
      epochWord: "Epoch",
      cycleSuffix: "of cycle",
      rowsLabel: "row(s)",
      cardSavedToast: "📸 X Share Card PNG (1200×675) downloaded — ready to post!",
      phases: {
        capitulacion: "Capitulation / Deep Value",
        acumulacion: "Accumulation",
        neutra: "Neutral / Expansion",
        caliente: "Heated Market",
        sobrecompra: "Overbought / Early Euphoria",
        extremo_ciclo: "Cycle Extreme",
      },
      climates: {
        capitulacion: "Deep Freeze / Historic Opportunity",
        acumulacion: "Structural Discount",
        neutra: "Equilibrium / Healthy Trend",
        caliente: "Elevated Optimism / Caution",
        sobrecompra: "Early Bull Euphoria",
        extremo_ciclo: "Extreme Euphoria / Peak Risk",
      },
      verdicts: {
        capitulacion: "YES, BUY · DEEP VALUE ZONE",
        acumulacion: "YES, SCALE IN",
        neutra: "YES, GRADUALLY",
        caliente: "DO NOT BUY TODAY · WAIT",
        sobrecompra: "DO NOT BUY · HIGH RISK",
        extremo_ciclo: "DO NOT BUY · BUBBLE ZONE",
      },
      rainbow: {
        "Liquidación extrema": "Fire Sale",
        "Acumulación fuerte": "Strong Accumulation",
        "Zona de valor": "Value Zone",
        "Valor justo": "Fair Value",
        "Expansión alcista": "Bull Expansion",
        "Sobrecompra": "Overbought",
        "Burbuja extrema": "Extreme Bubble",
      },
      nuplZones: {
        "capitulación / pérdidas netas": "capitulation / net loss",
        "esperanza / recuperación": "hope / recovery",
        "optimismo saludable": "healthy optimism",
        "creencia / ganancias elevadas": "belief / high unrealized profit",
        "euforia / codicia extrema": "euphoria / extreme greed",
        "fallback activo": "fallback active",
      },
    },
  };

  const state = {
    lang: detectInitialLang(),
    payload: null,
    isStaticMode: false,
    advisorMode: localStorage.getItem(STORAGE_MODE_KEY) === "periodic" ? "periodic" : "capital",
    rangeDays: 2920,
    priceScale: "log",
    showSubscores: false,
    hoverIndex: null,
    btStart: "2020-01-01",
    btMode: "accumulate",
    btBudget: parseFloat(localStorage.getItem(STORAGE_BT_BUDGET_KEY) || "100") || 100,
    btResult: null,
    btHoverIdx: null,
  };

  const fmtUsd0 = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });

  const fmtUsd2 = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  const fmtInt = new Intl.NumberFormat("en-US");

  function el(id) {
    return document.getElementById(id);
  }

  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.es[key] || key;
  }

  function isLocalhost() {
    const h = window.location.hostname;
    return h === "localhost" || h === "127.0.0.1" || h === "::1";
  }

  function scoreColor(score) {
    if (score < 20) return "#10b981";
    if (score < 35) return "#06b6d4";
    if (score < 55) return "#94a3b8";
    if (score < 70) return "#eab308";
    if (score < 85) return "#f97316";
    return "#ef4444";
  }

  function polarToCartesian(cx, cy, r, score0to100) {
    const rad = Math.PI - (score0to100 / 100) * Math.PI;
    return {
      x: cx + r * Math.cos(rad),
      y: cy - r * Math.sin(rad),
    };
  }

  function buildArcPath(cx, cy, r, startScore, endScore) {
    const p1 = polarToCartesian(cx, cy, r, startScore);
    const p2 = polarToCartesian(cx, cy, r, endScore);
    return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }

  function initGaugeSegments() {
    const bounds = [
      [0, 19.3, "arcSeg0"],
      [20.7, 34.3, "arcSeg1"],
      [35.7, 54.3, "arcSeg2"],
      [55.7, 69.3, "arcSeg3"],
      [70.7, 84.3, "arcSeg4"],
      [85.7, 100, "arcSeg5"],
    ];
    for (const [s, e, id] of bounds) {
      const node = el(id);
      if (node) node.setAttribute("d", buildArcPath(130, 130, 96, s, e));
    }
  }

  function showToast(msg) {
    const box = el("toastBanner");
    if (!box) return;
    box.textContent = msg;
    box.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => box.classList.add("hidden"), 3200);
  }

  function applyStaticTranslations() {
    document.documentElement.lang = state.lang;
    for (const node of document.querySelectorAll("[data-i18n]")) {
      const key = node.getAttribute("data-i18n");
      if (key && I18N[state.lang][key]) {
        node.textContent = I18N[state.lang][key];
      }
    }
    for (const btn of el("langSelector").querySelectorAll(".seg-btn")) {
      btn.classList.toggle("active", btn.dataset.lang === state.lang);
    }
    const scSub = el("spiralCenterSub");
    if (scSub) scSub.textContent = t("spiralSub");
  }

  function getSavedDcaBase() {
    const saved = localStorage.getItem(STORAGE_DCA_KEY);
    if (saved !== null) {
      const parsed = parseFloat(saved);
      if (!Number.isNaN(parsed) && parsed >= 0) return parsed;
    }
    return null;
  }

  function getSavedCapitalUsd() {
    const saved = localStorage.getItem(STORAGE_CAP_KEY);
    if (saved !== null) {
      const parsed = parseFloat(saved);
      if (!Number.isNaN(parsed) && parsed >= 0) return parsed;
    }
    return null;
  }

  function applyClientOverrides(data) {
    const savedCap = getSavedCapitalUsd();
    if (savedCap !== null && data.capital_plan) {
      recalcCapitalInPlace(data, savedCap);
    }
    const savedDca = getSavedDcaBase();
    if (savedDca !== null && data.dca) {
      recalcDcaInPlace(data, savedDca);
    }
  }

  function recalcCapitalInPlace(data, val) {
    const cap = data.capital_plan;
    if (!cap) return;
    cap.available_usd = Math.round(val * 100) / 100;
    cap.buy_now_usd = Math.round(val * (cap.buy_now_pct / 100) * 100) / 100;
    cap.reserve_usd = Math.round(Math.max(0, cap.available_usd - cap.buy_now_usd) * 100) / 100;
    cap.weekly_tranche_usd =
      cap.should_buy && cap.tranche_weeks > 0 && cap.reserve_usd > 0
        ? Math.round((cap.reserve_usd / cap.tranche_weeks) * 100) / 100
        : 0;

    if (data.dca && data.dca.bands_table) {
      for (const b of data.dca.bands_table) {
        b.cap_buy_usd = Math.round(val * (b.cap_buy_pct / 100) * 100) / 100;
        b.cap_reserve_usd = Math.round(Math.max(0, val - b.cap_buy_usd) * 100) / 100;
      }
    }
  }

  function recalcDcaInPlace(data, val) {
    const dca = data.dca;
    if (!dca) return;
    const oldBaseFmt = fmtUsd0.format(dca.base_usd);
    const oldAmtFmt = fmtUsd0.format(dca.amount_usd);

    dca.base_usd = val;
    dca.amount_usd = Math.round(val * dca.effective_multiplier * 100) / 100;
    for (const b of dca.bands_table || []) {
      b.simulated_usd = Math.round(val * b.effective_multiplier * 100) / 100;
    }

    if (typeof data.text_report === "string") {
      const newBaseFmt = fmtUsd0.format(dca.base_usd);
      const newAmtFmt = fmtUsd0.format(dca.amount_usd);
      data.text_report = data.text_report.replace(
        `→ ${oldAmtFmt} (base:${oldBaseFmt})`,
        `→ ${newAmtFmt} (base:${newBaseFmt})`
      );
    }
  }

  async function fetchDashboardPayload({ forceRefresh = false, customBaseUsd = null, customCapitalUsd = null } = {}) {
    if (isLocalhost()) {
      try {
        const params = new URLSearchParams();
        if (forceRefresh) params.set("refresh", "1");
        const baseToUse = customBaseUsd !== null ? customBaseUsd : getSavedDcaBase();
        const capToUse = customCapitalUsd !== null ? customCapitalUsd : getSavedCapitalUsd();
        if (baseToUse !== null) params.set("base_usd", String(baseToUse));
        if (capToUse !== null) params.set("capital_usd", String(capToUse));

        const resp = await fetch(`/api/dashboard?${params.toString()}`, { cache: "no-store" });
        if (resp.ok) {
          const data = await resp.json();
          if (!data.error) {
            state.isStaticMode = Boolean(data.static_mode);
            return data;
          }
        }
      } catch (_) {
        // Fallback smoothly to static JSON if running a static preview on localhost
      }
    }

    const qs = forceRefresh ? `?t=${Date.now()}` : "";
    const resp = await fetch(`./data/dashboard.json${qs}`, { cache: "no-store" });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} loading ./data/dashboard.json`);
    }
    const data = await resp.json();
    state.isStaticMode = true;
    applyClientOverrides(data);
    return data;
  }

  async function loadDashboard(opts = {}) {
    const dot = el("statusDot");
    const statusText = el("statusText");
    const btnRefresh = el("btnRefresh");
    const errBanner = el("errorBanner");

    dot.classList.add("loading");
    btnRefresh.disabled = true;
    statusText.textContent = opts.forceRefresh ? t("statusLoadingLive") : t("statusLoadingSnap");
    errBanner.classList.add("hidden");

    try {
      const data = await fetchDashboardPayload(opts);
      state.payload = data;
      renderAll(data);
      const prefix = state.isStaticMode ? t("statusDailyPrefix") : t("statusLivePrefix");
      statusText.textContent = `${prefix} · ${data.date_utc} UTC`;
    } catch (err) {
      errBanner.textContent = `${t("statusConnErr")}: ${err.message}`;
      errBanner.classList.remove("hidden");
      statusText.textContent = t("statusConnErr");
    } finally {
      dot.classList.remove("loading");
      btnRefresh.disabled = false;
    }
  }

  function localizedPhase(bandKey, fallback) {
    return (I18N[state.lang].phases && I18N[state.lang].phases[bandKey]) || fallback;
  }

  function localizedClimate(bandKey, trendVeto, fallback) {
    if (state.lang === "es") return fallback;
    const base = (I18N.en.climates && I18N.en.climates[bandKey]) || fallback;
    return trendVeto ? `${base} · Structural Caution` : base;
  }

  function localizedVerdict(bandKey, fallback) {
    return (I18N[state.lang].verdicts && I18N[state.lang].verdicts[bandKey]) || fallback;
  }

  function localizedRainbow(label) {
    return (I18N[state.lang].rainbow && I18N[state.lang].rainbow[label]) || label;
  }

  function localizedNuplZone(label) {
    return (I18N[state.lang].nuplZones && I18N[state.lang].nuplZones[label]) || label;
  }

  function localizedAgreement(dispersion, highDiv) {
    if (state.lang === "es") {
      if (highDiv) return "Divergencia alta ⚠️";
      if (dispersion <= 15) return "Consenso fuerte";
      return "Acuerdo moderado";
    }
    if (highDiv) return "High divergence ⚠️";
    if (dispersion <= 15) return "Strong consensus";
    return "Moderate agreement";
  }

  function localizedAlertHeader(header) {
    if (state.lang === "es") return header;
    const map = {
      "ALERTA EXTREMA": "EXTREME ALERT",
      "RESUMEN SEMANAL": "WEEKLY SUMMARY",
      "REPORTE FORZADO": "MANUAL REPORT",
      "MONITOREO DIARIO": "DAILY MONITOR",
    };
    return map[header] || header;
  }

  function localizedGuidance(cap, bandKey, trendVeto) {
    if (state.lang === "es") return { guidance: cap.guidance_text, holder: cap.holder_note };
    const buyP = cap.buy_now_pct;
    const resP = cap.reserve_pct;
    const wks = cap.tranche_weeks;
    let g = "";
    let h = "";
    if (bandKey === "capitulacion") {
      g = trendVeto
        ? `Bitcoin is in historic deep-value territory: deploy ${buyP}% today and spread the remaining ${resP}% across ${wks} weekly buys while weekly trend stays under 200D MA.`
        : `Extreme discount with improving trend: deploy ${buyP}% today and scale the remaining ${resP}% over ${wks} weeks.`;
      h = "Existing holders: stay firm; do not panic-sell at cycle lows.";
    } else if (bandKey === "acumulacion") {
      g = `Attractive entry zone: buy ${buyP}% today and deploy the remaining ${resP}% over the next ${wks} weeks in case price dips lower.`;
      h = "Existing holders: hold and accumulate steadily.";
    } else if (bandKey === "neutra") {
      g = `Fair valuation but no deep bargain: start light with ${buyP}% today and spread ${resP}% over ${wks} weeks or buy pullbacks.`;
      h = "Existing holders: maintain core position.";
    } else if (bandKey === "caliente") {
      g = "Market has run hot. If starting today, avoid chasing highs: keep 100% in cash waiting for risk < 50.";
      h = "Existing holders: hold accumulated BTC, pause new buys.";
    } else if (bandKey === "sobrecompra") {
      g = "High-risk zone for fresh capital: keep 100% of new cash on the sidelines.";
      h = "Existing holders: consider taking 5%–10% profit per tranche.";
    } else {
      g = "Cycle euphoria extreme: peak crash risk. Do not buy here; keep 100% cash protected.";
      h = "Existing holders: strong de-risking zone (trim 15%–25% per tranche).";
    }
    if (cap.divergence_cut_applied) {
      g += " (Today's buy cut by 50% due to >35 pt pillar divergence.)";
    }
    return { guidance: g, holder: h };
  }

  function localizedDcaAction(bandKey, effMult, divCut, fallback) {
    if (state.lang === "es") return fallback;
    const baseMap = {
      capitulacion: "Aggressive buy",
      acumulacion: "Boosted buy",
      neutra: "Standard DCA",
      caliente: "Pause buys & accumulate cash (0.0x)",
      sobrecompra: "Staged profit-taking (trim 5%–10% per tranche)",
      extremo_ciclo: "Heavy de-risking (trim 15%–25% per tranche)",
    };
    const base = baseMap[bandKey] || fallback;
    if (bandKey === "capitulacion" || bandKey === "acumulacion" || bandKey === "neutra") {
      return divCut ? `${base} cut 50% by divergence (${effMult}x)` : `${base} (${effMult}x)`;
    }
    return base;
  }

  function buildExecutiveReport(data) {
    if (state.lang === "es") return data.text_report;
    const { summary, dca, pillars } = data;
    const phase = localizedPhase(summary.band_key, summary.phase).toUpperCase();
    const climate = localizedClimate(summary.band_key, summary.trend_veto, summary.climate_label);
    const agreement = localizedAgreement(summary.dispersion, summary.high_divergence);
    const pl = pillars.power_law;
    const nu = pillars.nupl;
    const mo = pillars.momentum;
    const sp = pillars.spiral;
    const act = localizedDcaAction(summary.band_key, dca.effective_multiplier, dca.divergence_cut_applied, dca.action_text);

    const nuLine = nu.active && nu.score_int !== null
      ? `• Network Profit (NUPL):  ${nu.score_int} / 100 → NUPL ${nu.nupl_pct.toFixed(1)}% (${localizedNuplZone(nu.reading)})`
      : "• Network Profit (NUPL):  N/A → Fallback active (reweighted 54% / 31% / 15%)";

    const lines = [
      `${summary.emoji} ${localizedAlertHeader(summary.alert_header)} BTC — ${phase}`,
      `Date: ${data.date_utc} UTC | Price: ${fmtUsd0.format(summary.price_usd)}`,
      "",
      `📊 Risk Score: ${summary.risk_score_int} / 100 (${climate})`,
      `💰 DCA Action: ${act} → ${fmtUsd0.format(dca.amount_usd)} (base:${fmtUsd0.format(dca.base_usd)})`,
      `🤝 Pillar Consensus: ${agreement} (max spread ${summary.dispersion_int} pts)`,
      "",
      `Why it reads ${summary.risk_score_int} / 100:`,
      `• Trend (Power Law):      ${pl.score_int} / 100 → "${localizedRainbow(pl.rainbow_band)}" (${pl.dist_fair_pct >= 0 ? "+" : ""}${pl.dist_fair_pct.toFixed(1)}% vs fair ${fmtUsd0.format(pl.fair_value_usd)})`,
      nuLine,
      `• Momentum (${mo.source}):       ${mo.score_int} / 100 → Ref ${fmtUsd0.format(mo.ref_usd)} (${mo.dist_pct >= 0 ? "+" : ""}${mo.dist_pct.toFixed(1)}%)`,
      `• Halving Cycle (Spiral): ${sp.score_int} / 100 → ${sp.cycle_progress_pct.toFixed(1)}% of cycle (block #${fmtInt.format(sp.block_height)})`,
    ];
    if (summary.trend_veto) {
      lines.push("", `🛡️ Weekly Trend Veto ACTIVE: last 2 Sunday closes below ${mo.source}. Bull euphoria readings blocked.`);
    }
    return lines.join("\n");
  }

  function renderAll(data) {
    applyStaticTranslations();
    const { summary, dca, pillars, sources } = data;
    const col = scoreColor(summary.risk_score);

    el("modelVersion").textContent = data.model_version;
    el("evalDateUtc").textContent = `${data.date_utc} UTC`;

    // Gauge
    const angleDeg = -90 + (Math.max(0, Math.min(100, summary.risk_score)) / 100) * 180;
    el("gaugeNeedleGroup").setAttribute("transform", `translate(130, 130) rotate(${angleDeg.toFixed(1)})`);
    el("riskScoreInt").textContent = summary.risk_score_int;
    el("riskScoreInt").style.color = col;

    const phaseBanner = el("phaseBanner");
    phaseBanner.textContent = `${summary.emoji} ${localizedPhase(summary.band_key, summary.phase)}`;
    phaseBanner.style.background = `${col}22`;
    phaseBanner.style.color = col;
    phaseBanner.style.border = `1px solid ${col}66`;

    el("climateLabel").textContent = localizedClimate(summary.band_key, summary.trend_veto, summary.climate_label);
    el("alertHeaderBadge").textContent = localizedAlertHeader(summary.alert_header);
    el("alertHeaderBadge").style.color = summary.is_immediate_alert ? col : "#cbd5e1";

    // Market pulse
    el("btcPriceUsd").textContent = fmtUsd0.format(summary.price_usd);
    el("heroFairValue").textContent = fmtUsd0.format(pillars.power_law.fair_value_usd);
    el("heroBlockHeight").textContent = `#${fmtInt.format(pillars.spiral.block_height)}`;

    el("agreementBadge").textContent = localizedAgreement(summary.dispersion, summary.high_divergence);
    el("agreementBadge").style.color = summary.high_divergence ? "#f59e0b" : "#10b981";
    const dispPct = Math.min(100, (summary.dispersion / 70) * 100);
    el("dispersionBar").style.width = `${dispPct.toFixed(1)}%`;
    el("dispersionBar").style.background = summary.high_divergence ? "#f59e0b" : "#10b981";
    el("dispersionCaption").textContent =
      state.lang === "es"
        ? `Brecha máxima entre pilares: ${summary.dispersion_int} pts (umbral de divergencia alta: > 35 pts)`
        : `Max spread across pillars: ${summary.dispersion_int} pts (high-divergence cut threshold: > 35 pts)`;

    // Weekly trend veto
    const vetoBox = el("vetoBox");
    const vetoBadge = el("vetoBadge");
    if (summary.trend_veto) {
      vetoBox.classList.add("veto-active");
      vetoBadge.textContent = t("vetoActive");
      vetoBadge.style.color = "#fbbf24";
    } else {
      vetoBox.classList.remove("veto-active");
      vetoBadge.textContent = t("vetoInactive");
      vetoBadge.style.color = "#10b981";
    }

    const closesContainer = el("weeklyClosesList");
    const checks = pillars.momentum.weekly_checks || [];
    if (checks.length === 0) {
      closesContainer.textContent = t("noSundays");
    } else {
      closesContainer.innerHTML = checks
        .map((c) => {
          const icon = c.below_ref ? t("belowRef") : t("aboveRef");
          return `<div>${t("sunPrefix")} ${c.date}: ${t("closeLabel")} <strong>${fmtUsd0.format(c.close_usd)}</strong> ${t("vsRef")} ${fmtUsd0.format(c.ref_usd)} (${icon})</div>`;
        })
        .join("");
    }

    syncAdvisorTabsUI();

    // Mode 1: Capital Today
    const cap = data.capital_plan;
    if (cap) {
      el("capitalAvailableInput").value = cap.available_usd;
      const vBanner = el("capVerdictBanner");
      vBanner.textContent = `${summary.emoji} ${localizedVerdict(summary.band_key, cap.verdict_badge)}`;
      const vColor = cap.should_buy ? col : summary.risk_score >= 70 ? "#ef4444" : "#eab308";
      vBanner.style.background = `${vColor}20`;
      vBanner.style.borderColor = `${vColor}66`;
      vBanner.style.color = vColor;

      el("capSplitBarBuy").style.width = `${cap.buy_now_pct}%`;
      el("capBuyPct").textContent = `${cap.buy_now_pct}%`;
      el("capReservePct").textContent = `${cap.reserve_pct}%`;
      el("capBuyUsd").textContent = fmtUsd2.format(cap.buy_now_usd);
      el("capBuyUsd").style.color = cap.buy_now_usd > 0 ? "#10b981" : "#94a3b8";
      el("capReserveUsd").textContent = fmtUsd2.format(cap.reserve_usd);
      el("capBuySub").textContent = cap.should_buy ? t("buyTodaySub") : t("noBuySub");
      el("capWeeklyPlan").textContent =
        cap.should_buy && cap.tranche_weeks > 0 && cap.reserve_usd > 0
          ? state.lang === "es"
            ? `${cap.tranche_weeks} compras de ${fmtUsd2.format(cap.weekly_tranche_usd)}/sem`
            : `${cap.tranche_weeks} buys of ${fmtUsd2.format(cap.weekly_tranche_usd)}/wk`
          : t("reserveWait");
      const { guidance, holder } = localizedGuidance(cap, summary.band_key, summary.trend_veto);
      el("capGuidanceText").textContent = guidance;
      el("capHolderNote").textContent = holder;
    }

    // Mode 2: Periodic DCA
    el("dcaBaseInput").value = dca.base_usd;
    if (state.advisorMode === "capital" && cap) {
      el("dcaMultBadge").textContent = cap.should_buy ? `${cap.buy_now_pct}% ${t("buyTodayBadge")}` : t("waitBadge");
      el("dcaMultBadge").style.color = cap.should_buy ? "#10b981" : "#eab308";
    } else {
      el("dcaMultBadge").textContent = `${dca.effective_multiplier}x`;
      el("dcaMultBadge").style.color = col;
    }
    el("dcaAmountUsd").textContent = fmtUsd2.format(dca.amount_usd);
    el("dcaAmountUsd").style.color = dca.amount_usd > 0 ? "#10b981" : "#f59e0b";
    el("dcaActionText").textContent = localizedDcaAction(
      summary.band_key,
      dca.effective_multiplier,
      dca.divergence_cut_applied,
      dca.action_text
    );

    const notesContainer = el("operationalAlerts");
    const notesHtml = [];
    if (dca.divergence_cut_applied) {
      notesHtml.push(
        state.lang === "es"
          ? `<div class="op-note">⚠️ <strong>Recorte del 50% activo:</strong> la dispersión (${summary.dispersion_int} pts) supera 35 pts. Multiplicador ajustado de ${dca.raw_multiplier}x a ${dca.effective_multiplier}x.</div>`
          : `<div class="op-note">⚠️ <strong>50% Divergence Cut Active:</strong> pillar spread (${summary.dispersion_int} pts) exceeds 35 pts. Multiplier halved from ${dca.raw_multiplier}x to ${dca.effective_multiplier}x.</div>`
      );
    }
    if (summary.trend_veto) {
      notesHtml.push(
        state.lang === "es"
          ? `<div class="op-note">🛡️ <strong>Circuit breaker semanal:</strong> 2 cierres dominicales bajo ${pillars.momentum.source}. Se bloquea cualquier lectura de euforia alcista.</div>`
          : `<div class="op-note">🛡️ <strong>Weekly Circuit Breaker:</strong> 2 consecutive Sunday closes below ${pillars.momentum.source}. Bullish euphoria classifications are blocked.</div>`
      );
    }
    notesContainer.innerHTML = notesHtml.join("");

    // History coverage
    el("historyCoverageHint").textContent =
      state.lang === "es"
        ? `Serie continua: ${data.history_start_date} → ${data.date_utc} (${fmtInt.format(data.total_history_days)} días · Precio: ${sources.price_source})`
        : `Continuous series: ${data.history_start_date} → ${data.date_utc} (${fmtInt.format(data.total_history_days)} days · Price: ${sources.price_source})`;

    // Pillar 1: Power Law
    const pl = pillars.power_law;
    el("wPowerLaw").textContent = `${pl.weight_pct}%`;
    el("sPowerLaw").textContent = pl.score_int;
    el("pRainbowBand").textContent = localizedRainbow(pl.rainbow_band);
    el("barPowerLaw").style.width = `${pl.score}%`;
    el("barPowerLaw").style.background = scoreColor(pl.score);
    el("pFairValue").textContent = fmtUsd0.format(pl.fair_value_usd);
    el("pDistFair").textContent = `${pl.dist_fair_pct >= 0 ? "+" : ""}${pl.dist_fair_pct.toFixed(1)}%`;
    el("pZSigma").textContent = `${pl.z_sigma >= 0 ? "+" : ""}${pl.z_sigma.toFixed(2)}σ`;

    // Pillar 2: NUPL
    const nu = pillars.nupl;
    el("wNupl").textContent = nu.active ? `${nu.weight_pct}%` : "Fallback";
    el("sNupl").textContent = nu.active && nu.score_int !== null ? nu.score_int : "N/A";
    el("pNuplZone").textContent = localizedNuplZone(nu.reading);
    el("barNupl").style.width = `${nu.active && nu.score !== null ? nu.score : 0}%`;
    el("barNupl").style.background = nu.active && nu.score !== null ? scoreColor(nu.score) : "#475569";
    el("pNuplPct").textContent = nu.nupl_pct !== null ? `${nu.nupl_pct.toFixed(1)}%` : "N/A";
    el("pNuplSource").textContent = nu.source;
    el("pNuplStatus").textContent = nu.active ? t("nuplActiveStatus") : t("nuplFallbackStatus");

    // Pillar 3: Momentum
    const mo = pillars.momentum;
    el("wMomentum").textContent = `${mo.weight_pct}%`;
    el("sMomentum").textContent = mo.score_int;
    el("pMomSourceChip").textContent = mo.source;
    el("barMomentum").style.width = `${mo.score}%`;
    el("barMomentum").style.background = scoreColor(mo.score);
    el("pMomRefUsd").textContent = fmtUsd0.format(mo.ref_usd);
    el("pMomDistPct").textContent = `${mo.dist_pct >= 0 ? "+" : ""}${mo.dist_pct.toFixed(1)}%`;
    el("pMomSourceFull").textContent =
      state.lang === "es"
        ? mo.source_label
        : mo.source === "MM200"
        ? "200-Day Moving Average (local fallback)"
        : "STH Realized Price";

    // Pillar 4: Halving Spiral
    const sp = pillars.spiral;
    el("wSpiral").textContent = `${sp.weight_pct}%`;
    el("sSpiral").textContent = sp.score_int;
    el("pCyclePctChip").textContent = `${sp.cycle_progress_pct.toFixed(1)}% ${t("cycleSuffix")}`;
    el("barSpiral").style.width = `${sp.score}%`;
    el("barSpiral").style.background = scoreColor(sp.score);
    el("pEpochDays").textContent = `${t("epochWord")} #${sp.halving_epoch} · ~${fmtInt.format(sp.approx_days_since_halving)}d`;
    el("pBlocksRem").textContent = `${fmtInt.format(sp.blocks_remaining)} ${t("blocksWord")}`;
    el("pNextHalvingDays").textContent = `~${fmtInt.format(sp.approx_days_to_next_halving)} ${t("daysWord")}`;

    // Master Bands Table & Spiral Clock
    renderMasterBandsTable(data);
    renderSpiralClock(sp);

    // Executive Report & Daily Log
    el("textReportPre").textContent = buildExecutiveReport(data);
    const logs = data.local_log || [];
    el("localLogCount").textContent = `${logs.length} ${t("rowsLabel")}`;
    const logTbody = el("localHistoryTable").querySelector("tbody");
    logTbody.innerHTML = logs
      .map((r) => {
        const p = r.price_usd ? fmtUsd0.format(parseFloat(r.price_usd)) : "--";
        const sc = r.risk_score ? Math.round(parseFloat(r.risk_score)) : "--";
        const amt = r.dca_amount_usd ? fmtUsd2.format(parseFloat(r.dca_amount_usd)) : "--";
        return `<tr>
          <td>${r.date_utc || "--"}</td>
          <td>${p}</td>
          <td><strong>${sc}</strong> / 100</td>
          <td>${r.dca_phase || "--"}</td>
          <td>${amt}</td>
        </tr>`;
      })
      .join("");

    // Charts & Interactive Backtest
    drawCharts();
    runAndRenderBacktest();
  }

  function renderSpiralClock(sp) {
    const r = 58;
    const circ = 2 * Math.PI * r;
    const progFrac = Math.max(0, Math.min(1, sp.cycle_progress_pct / 100));
    el("spiralProgressCircle").setAttribute("stroke-dasharray", `${(progFrac * circ).toFixed(1)} ${circ.toFixed(1)}`);
    el("spiralCenterPct").textContent = `${sp.cycle_progress_pct.toFixed(1)}%`;

    function posOnDial(frac) {
      const theta = -Math.PI / 2 + frac * 2 * Math.PI;
      return { x: 80 + r * Math.cos(theta), y: 80 + r * Math.sin(theta) };
    }

    const peakPos = posOnDial(sp.peak_progress_pct / 100);
    el("spiralPeakMarker").setAttribute("cx", peakPos.x.toFixed(1));
    el("spiralPeakMarker").setAttribute("cy", peakPos.y.toFixed(1));

    const troughPos = posOnDial(sp.trough_progress_pct / 100);
    el("spiralTroughMarker").setAttribute("cx", troughPos.x.toFixed(1));
    el("spiralTroughMarker").setAttribute("cy", troughPos.y.toFixed(1));

    const currPos = posOnDial(progFrac);
    el("spiralCurrentMarker").setAttribute("cx", currPos.x.toFixed(1));
    el("spiralCurrentMarker").setAttribute("cy", currPos.y.toFixed(1));

    el("spiralNarrative").textContent =
      state.lang === "es"
        ? `Bloque #${fmtInt.format(sp.block_height)} (${fmtInt.format(sp.blocks_into_cycle)} / 210,000). El punto rojo marca el techo estadístico del ciclo (${sp.peak_progress_pct}%) y el punto verde la zona histórica de suelo bajista (${sp.trough_progress_pct}%).`
        : `Block #${fmtInt.format(sp.block_height)} (${fmtInt.format(sp.blocks_into_cycle)} / 210,000). The red marker indicates the statistical cycle peak (${sp.peak_progress_pct}%) and the green marker the historical bear trough (${sp.trough_progress_pct}%).`;
  }

  /* ================== INTERACTIVE CAUSAL BACKTEST ENGINE (1:1 parity with src/backtest.py) ================== */
  function resolveBandClient(score, trendVeto) {
    const s = Math.max(0, Math.min(100, score));
    let band;
    if (s < 20) band = { key: "capitulacion", isBuy: true, mult: 2.5 };
    else if (s < 35) band = { key: "acumulacion", isBuy: true, mult: 1.5 };
    else if (s < 55) band = { key: "neutra", isBuy: true, mult: 1.0 };
    else if (s < 70) band = { key: "caliente", isBuy: false, mult: 0.0 };
    else if (s < 85) band = { key: "sobrecompra", isBuy: false, mult: 0.0 };
    else band = { key: "extremo_ciclo", isBuy: false, mult: 0.0 };

    if (trendVeto && s >= 70) {
      return { key: "caliente", isBuy: false, mult: 0.0 };
    }
    return band;
  }

  function computeCausalBacktest(series, startSpec, monthlyBudget, mode) {
    const { dates, price_usd: prices, risk_score: scores, score_power_law: sPl, score_nupl: sNu, score_momentum: sMo, score_spiral: sSp, momentum_ref_usd: mRef } = series;
    const n = dates.length;
    if (!n || monthlyBudget <= 0) return null;

    // Causal Sunday trend veto tracking across full history
    const sunFlags = [];
    const vetoArr = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const dt = new Date(`${dates[i]}T00:00:00Z`);
      const p = prices[i];
      const m = mRef[i];
      if (dt.getUTCDay() === 0 && p > 0 && m > 0) {
        sunFlags.push(p < m);
        if (sunFlags.length > 2) sunFlags.shift();
      }
      vetoArr[i] = sunFlags.length === 2 && sunFlags[0] && sunFlags[1] ? 1 : 0;
    }

    let targetStartDate = startSpec;
    if (startSpec === "4Y") {
      const lastDt = new Date(`${dates[n - 1]}T00:00:00Z`);
      lastDt.setUTCFullYear(lastDt.getUTCFullYear() - 4);
      targetStartDate = lastDt.toISOString().slice(0, 10);
    }

    let startIdx = 0;
    for (let i = 0; i < n; i++) {
      if (dates[i] >= targetStartDate) {
        startIdx = i;
        break;
      }
    }

    let fixedBtc = 0, fixedSpent = 0, fixedBuys = 0;
    let watcherBtc = 0, watcherCash = 0, watcherSpent = 0;
    let watcherBuys = 0, watcherPaused = 0, watcherSells = 0;
    let totalBudget = 0, monthsCount = 0;
    let lastMonth = "";

    let fixedPeak = 0, fixedMaxDd = 0;
    let watcherPeak = 0, watcherMaxDd = 0;

    const curveDates = [];
    const watcherEquity = [];
    const fixedEquity = [];
    const budgetCurve = [];
    let lastPrice = prices[n - 1] || 0;

    for (let i = startIdx; i < n; i++) {
      const price = prices[i];
      const score = scores[i];
      if (price === null || price <= 0 || score === null) continue;
      lastPrice = price;
      const dStr = dates[i];
      const mKey = dStr.slice(0, 7);
      const isRebal = mKey !== lastMonth;

      if (isRebal) {
        lastMonth = mKey;
        monthsCount++;
        totalBudget += monthlyBudget;

        fixedBtc += monthlyBudget / price;
        fixedSpent += monthlyBudget;
        fixedBuys++;

        watcherCash += monthlyBudget;
        const vals = [sPl[i], sNu[i], sMo[i], sSp[i]].filter((v) => v !== null && v !== undefined);
        const disp = vals.length >= 2 ? Math.max(...vals) - Math.min(...vals) : 0;
        const highDiv = disp > 35.0;
        const band = resolveBandClient(score, vetoArr[i] === 1);

        if (band.isBuy && band.mult > 0) {
          const effMult = highDiv ? band.mult * 0.5 : band.mult;
          const actualBuy = Math.min(watcherCash, monthlyBudget * effMult);
          if (actualBuy > 0) {
            watcherBtc += actualBuy / price;
            watcherCash -= actualBuy;
            watcherSpent += actualBuy;
            watcherBuys++;
          }
        } else {
          watcherPaused++;
          if (mode === "full_cycle" && watcherBtc > 0) {
            const sellFrac = band.key === "sobrecompra" ? 0.075 : band.key === "extremo_ciclo" ? 0.2 : 0;
            if (sellFrac > 0) {
              const sold = watcherBtc * sellFrac;
              watcherBtc -= sold;
              watcherCash += sold * price;
              watcherSells++;
            }
          }
        }
      }

      const fEq = fixedBtc * price;
      const wEq = watcherBtc * price + watcherCash;

      if (fEq > fixedPeak) fixedPeak = fEq;
      if (fixedPeak > 0) {
        const dd = ((fEq - fixedPeak) / fixedPeak) * 100;
        if (dd < fixedMaxDd) fixedMaxDd = dd;
      }
      if (wEq > watcherPeak) watcherPeak = wEq;
      if (watcherPeak > 0) {
        const dd = ((wEq - watcherPeak) / watcherPeak) * 100;
        if (dd < watcherMaxDd) watcherMaxDd = dd;
      }

      if (isRebal || i === n - 1) {
        curveDates.push(dStr);
        watcherEquity.push(wEq);
        fixedEquity.push(fEq);
        budgetCurve.push(totalBudget);
      }
    }

    if (monthsCount === 0) return null;

    const fixedFinal = fixedBtc * lastPrice;
    const watcherFinal = watcherBtc * lastPrice + watcherCash;
    const fixedAvg = fixedBtc > 0 ? fixedSpent / fixedBtc : 0;
    const watcherAvg = watcherBtc > 0 ? watcherSpent / watcherBtc : 0;
    const valAdvPct = fixedFinal > 0 ? ((watcherFinal / fixedFinal) - 1) * 100 : 0;
    const btcAdvPct = fixedBtc > 0 ? ((watcherBtc / fixedBtc) - 1) * 100 : 0;
    const avgDiscPct = fixedAvg > 0 && watcherAvg > 0 ? ((fixedAvg - watcherAvg) / fixedAvg) * 100 : 0;

    return {
      startDate: dates[startIdx],
      endDate: dates[n - 1],
      monthsCount,
      totalBudget,
      watcher: {
        finalVal: watcherFinal,
        roiPct: ((watcherFinal - totalBudget) / totalBudget) * 100,
        btc: watcherBtc,
        avgPrice: watcherAvg,
        cash: watcherCash,
        maxDd: watcherMaxDd,
        buys: watcherBuys,
        paused: watcherPaused,
        sells: watcherSells,
      },
      fixed: {
        finalVal: fixedFinal,
        roiPct: ((fixedFinal - totalBudget) / totalBudget) * 100,
        btc: fixedBtc,
        avgPrice: fixedAvg,
        maxDd: fixedMaxDd,
        buys: fixedBuys,
      },
      valAdvPct,
      btcAdvPct,
      avgDiscPct,
      curveDates,
      watcherEquity,
      fixedEquity,
      budgetCurve,
    };
  }

  function setAdvPill(node, text, isPositive) {
    node.textContent = text;
    node.classList.remove("pos", "neg");
    node.classList.add(isPositive ? "pos" : "neg");
  }

  function runAndRenderBacktest() {
    if (!state.payload || !state.payload.series) return;
    const bt = computeCausalBacktest(state.payload.series, state.btStart, state.btBudget, state.btMode);
    state.btResult = bt;
    if (!bt) return;

    const fixedLbl = state.lang === "es" ? "DCA Fijo" : "Fixed DCA";
    el("btWatcherVal").textContent = fmtUsd0.format(bt.watcher.finalVal);
    el("btFixedVal").textContent = `${fixedLbl}: ${fmtUsd0.format(bt.fixed.finalVal)} (${bt.fixed.roiPct >= 0 ? "+" : ""}${bt.fixed.roiPct.toFixed(0)}% ROI)`;
    setAdvPill(
      el("btValAdvBadge"),
      `${bt.valAdvPct >= 0 ? "+" : ""}${bt.valAdvPct.toFixed(1)}% vs DCA`,
      bt.valAdvPct >= 0
    );

    el("btWatcherBtc").textContent = `${bt.watcher.btc.toFixed(4)} BTC`;
    el("btFixedBtc").textContent = `${fixedLbl}: ${bt.fixed.btc.toFixed(4)} BTC`;
    setAdvPill(
      el("btBtcAdvBadge"),
      `${bt.btcAdvPct >= 0 ? "+" : ""}${bt.btcAdvPct.toFixed(1)}% BTC`,
      bt.btcAdvPct >= 0
    );

    el("btWatcherAvg").textContent = bt.watcher.avgPrice > 0 ? fmtUsd0.format(bt.watcher.avgPrice) : "--";
    el("btFixedAvg").textContent = `${fixedLbl}: ${fmtUsd0.format(bt.fixed.avgPrice)}`;
    setAdvPill(
      el("btAvgAdvBadge"),
      state.lang === "es"
        ? `${bt.avgDiscPct >= 0 ? "-" : "+"}${Math.abs(bt.avgDiscPct).toFixed(1)}% costo`
        : `${bt.avgDiscPct >= 0 ? "-" : "+"}${Math.abs(bt.avgDiscPct).toFixed(1)}% cost`,
      bt.avgDiscPct >= 0
    );

    el("btWatcherDd").textContent = `${bt.watcher.maxDd.toFixed(1)}%`;
    el("btFixedDd").textContent = `${fixedLbl}: ${bt.fixed.maxDd.toFixed(1)}%`;
    const ddSaved = bt.watcher.maxDd - bt.fixed.maxDd; // positive means shallower drawdown
    setAdvPill(
      el("btDdAdvBadge"),
      state.lang === "es"
        ? `${ddSaved >= 0 ? "+" : ""}${ddSaved.toFixed(1)} pts menor`
        : `${ddSaved >= 0 ? "+" : ""}${ddSaved.toFixed(1)} pts less`,
      ddSaved >= 0
    );

    el("btFootnote").textContent =
      state.lang === "es"
        ? `Período ${bt.startDate} → ${bt.endDate} (${bt.monthsCount} meses · Presupuesto idéntico: ${fmtUsd0.format(bt.totalBudget)} en ambas estrategias). BTC Watcher ROI: ${bt.watcher.roiPct >= 0 ? "+" : ""}${bt.watcher.roiPct.toFixed(1)}% · Compras: ${bt.watcher.buys} · Meses pausados (>55): ${bt.watcher.paused} · Tramos vendidos (≥70): ${bt.watcher.sells} · Caja en reserva actual: ${fmtUsd0.format(bt.watcher.cash)}.`
        : `Period ${bt.startDate} → ${bt.endDate} (${bt.monthsCount} months · Identical budget: ${fmtUsd0.format(bt.totalBudget)} in both strategies). BTC Watcher ROI: ${bt.watcher.roiPct >= 0 ? "+" : ""}${bt.watcher.roiPct.toFixed(1)}% · Buys: ${bt.watcher.buys} · Paused months (>55): ${bt.watcher.paused} · Profit trims (≥70): ${bt.watcher.sells} · Cash reserve remaining: ${fmtUsd0.format(bt.watcher.cash)}.`;

    drawBacktestChart();
  }

  function drawBacktestChart() {
    const bt = state.btResult;
    const canvas = el("backtestCanvas");
    const tooltip = el("backtestTooltip");
    if (!bt || !canvas) return;

    const { ctx, width, height } = prepareCanvas(canvas);
    ctx.clearRect(0, 0, width, height);
    const pad = { top: 16, right: 72, bottom: 26, left: 16 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    if (plotW <= 20 || plotH <= 20) return;

    const n = bt.curveDates.length;
    let maxVal = 1;
    for (let i = 0; i < n; i++) {
      if (bt.watcherEquity[i] > maxVal) maxVal = bt.watcherEquity[i];
      if (bt.fixedEquity[i] > maxVal) maxVal = bt.fixedEquity[i];
      if (bt.budgetCurve[i] > maxVal) maxVal = bt.budgetCurve[i];
    }
    maxVal *= 1.07;

    const xAt = (idx) => pad.left + (idx / Math.max(1, n - 1)) * plotW;
    const yAt = (val) => pad.top + (1 - val / maxVal) * plotH;

    // Horizontal grid
    ctx.strokeStyle = "rgba(51, 65, 85, 0.35)";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#64748b";
    ctx.font = "11px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "left";

    for (let g = 0; g <= 4; g++) {
      const ratio = g / 4;
      const y = pad.top + ratio * plotH;
      const v = maxVal * (1 - ratio);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();

      const lbl = v >= 1000 ? `$${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : `$${Math.round(v)}`;
      ctx.fillText(lbl, pad.left + plotW + 6, y + 4);
    }

    drawDateAxis(ctx, bt.curveDates, 0, n - 1, xAt, height - 7, plotW);

    function drawLine(arr, color, lineW, dash = []) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineW;
      ctx.setLineDash(dash);
      for (let i = 0; i < n; i++) {
        const x = xAt(i);
        const y = yAt(arr[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawLine(bt.budgetCurve, "#64748b", 1.3, [4, 4]);
    drawLine(bt.fixedEquity, "#38bdf8", 1.9);
    drawLine(bt.watcherEquity, "#f59e0b", 2.4);

    if (state.btHoverIdx !== null && state.btHoverIdx >= 0 && state.btHoverIdx < n) {
      const hi = state.btHoverIdx;
      const hx = xAt(hi);
      const hy = yAt(bt.watcherEquity[hi]);

      ctx.save();
      ctx.strokeStyle = "rgba(248, 250, 252, 0.4)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hx, pad.top);
      ctx.lineTo(hx, pad.top + plotH);
      ctx.stroke();

      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.arc(hx, hy, 4.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(hx, yAt(bt.fixedEquity[hi]), 4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();

      const wLbl = state.lang === "es" ? "BTC Watcher" : "BTC Watcher";
      const fLbl = state.lang === "es" ? "DCA Fijo" : "Fixed DCA";
      const bLbl = state.lang === "es" ? "Presupuesto" : "Budget";
      tooltip.innerHTML = `
        <div class="tt-date">${bt.curveDates[hi]}</div>
        <div class="tt-row"><span>${wLbl}:</span><strong style="color:#fbbf24">${fmtUsd0.format(bt.watcherEquity[hi])}</strong></div>
        <div class="tt-row"><span>${fLbl}:</span><strong style="color:#38bdf8">${fmtUsd0.format(bt.fixedEquity[hi])}</strong></div>
        <div class="tt-row"><span>${bLbl}:</span><strong>${fmtUsd0.format(bt.budgetCurve[hi])}</strong></div>
      `;
      positionTooltip(tooltip, hx, hy, width, height);
    } else {
      tooltip.classList.add("hidden");
    }
  }

  /* ================== SHAREABLE X CARD PNG EXPORTER (1200x675) ================== */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function exportShareCardPng() {
    if (!state.payload) return;
    const { summary, pillars, capital_plan: cap, date_utc: dateUtc, model_version: ver } = state.payload;
    const W = 1200;
    const H = 675;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Dark obsidian gradient background
    const bg = ctx.createRadialGradient(980, 60, 40, 600, 340, 820);
    bg.addColorStop(0, "#172542");
    bg.addColorStop(0.55, "#0b1120");
    bg.addColorStop(1, "#070a12");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle outer border frame
    roundRect(ctx, 20, 20, W - 40, H - 40, 22);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Header row
    roundRect(ctx, 48, 44, 52, 52, 14);
    const badgeGrad = ctx.createLinearGradient(48, 44, 100, 96);
    badgeGrad.addColorStop(0, "#f59e0b");
    badgeGrad.addColorStop(1, "#ea580c");
    ctx.fillStyle = badgeGrad;
    ctx.fill();

    ctx.fillStyle = "#090d16";
    ctx.font = "900 32px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("₿", 74, 81);

    ctx.textAlign = "left";
    ctx.fillStyle = "#f8fafc";
    ctx.font = "900 28px Inter, Segoe UI, sans-serif";
    ctx.fillText(`BTC WATCHER ${ver}`, 116, 68);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 15px Inter, Segoe UI, sans-serif";
    ctx.fillText(
      state.lang === "es"
        ? "MONITOR CUANTITATIVO & ON-CHAIN · CERO RETROFITTING"
        : "QUANTITATIVE & ON-CHAIN RISK ENGINE · ZERO LOOK-AHEAD BIAS",
      116,
      92
    );

    // Date pill top-right
    roundRect(ctx, W - 260, 50, 212, 38, 19);
    ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
    ctx.fill();
    ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = "#fbbf24";
    ctx.font = "700 15px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${dateUtc} UTC`, W - 154, 74);

    // Left panel: Gauge + Price
    roundRect(ctx, 48, 120, 500, 466, 18);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fill();
    ctx.strokeStyle = "rgba(51, 65, 85, 0.65)";
    ctx.stroke();

    const cx = 298;
    const cy = 308;
    const r = 132;
    const segs = [
      [0, 19.3, "#10b981"],
      [20.7, 34.3, "#06b6d4"],
      [35.7, 54.3, "#94a3b8"],
      [55.7, 69.3, "#eab308"],
      [70.7, 84.3, "#f97316"],
      [85.7, 100, "#ef4444"],
    ];
    for (const [s, e, color] of segs) {
      const a1 = Math.PI + (s / 100) * Math.PI;
      const a2 = Math.PI + (e / 100) * Math.PI;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a1, a2, false);
      ctx.strokeStyle = color;
      ctx.lineWidth = 24;
      ctx.stroke();
    }

    // Needle
    const score = Math.max(0, Math.min(100, summary.risk_score));
    const col = scoreColor(score);
    const nAng = Math.PI + (score / 100) * Math.PI;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(nAng + Math.PI / 2);
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(0, -112);
    ctx.lineTo(6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#f59e0b";
    ctx.fill();
    ctx.restore();

    // Big Score
    ctx.textAlign = "center";
    ctx.fillStyle = col;
    ctx.font = "900 72px Inter, Segoe UI, sans-serif";
    ctx.fillText(`${summary.risk_score_int}`, cx - 28, 396);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 28px Inter, Segoe UI, sans-serif";
    ctx.fillText("/ 100", cx + 48, 392);

    // Phase pill
    const phaseTxt = `${localizedPhase(summary.band_key, summary.phase).toUpperCase()}`;
    roundRect(ctx, 88, 418, 420, 40, 20);
    ctx.fillStyle = `${col}28`;
    ctx.fill();
    ctx.strokeStyle = `${col}88`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.font = "800 16px Inter, Segoe UI, sans-serif";
    ctx.fillText(phaseTxt, cx, 444);

    // Spot vs Fair Value strip
    ctx.strokeStyle = "rgba(51, 65, 85, 0.5)";
    ctx.beginPath();
    ctx.moveTo(78, 484);
    ctx.lineTo(518, 484);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 14px Inter, Segoe UI, sans-serif";
    ctx.fillText(state.lang === "es" ? "PRECIO SPOT BTC" : "BTC SPOT PRICE", 82, 514);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 32px Inter, Segoe UI, sans-serif";
    ctx.fillText(fmtUsd0.format(summary.price_usd), 82, 554);

    ctx.textAlign = "right";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 14px Inter, Segoe UI, sans-serif";
    ctx.fillText(state.lang === "es" ? "VALOR JUSTO POWER LAW" : "POWER LAW FAIR VALUE", 514, 514);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "800 28px Inter, Segoe UI, sans-serif";
    ctx.fillText(fmtUsd0.format(pillars.power_law.fair_value_usd), 514, 554);

    // Right Panel: 4 Pillars + Safety Brakes + Verdict
    roundRect(ctx, 572, 120, 580, 466, 18);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fill();
    ctx.strokeStyle = "rgba(51, 65, 85, 0.65)";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "800 14px Inter, Segoe UI, sans-serif";
    ctx.fillText(
      state.lang === "es" ? "4 PILARES CAUSALES (0–100)" : "4 CAUSAL PILLARS (0–100)",
      604,
      158
    );

    const pillarRows = [
      {
        name: state.lang === "es" ? "Power Law & Rainbow (35%)" : "Power Law & Rainbow (35%)",
        val: pillars.power_law.score_int,
        sub: `${localizedRainbow(pillars.power_law.rainbow_band)} (${pillars.power_law.dist_fair_pct >= 0 ? "+" : ""}${pillars.power_law.dist_fair_pct.toFixed(0)}%)`,
      },
      {
        name: state.lang === "es" ? "Ganancias en Red · NUPL (35%)" : "Network Profit · NUPL (35%)",
        val: pillars.nupl.active && pillars.nupl.score_int !== null ? pillars.nupl.score_int : null,
        sub: pillars.nupl.nupl_pct !== null ? `NUPL ${pillars.nupl.nupl_pct.toFixed(1)}%` : "Fallback",
      },
      {
        name: `Momentum · ${pillars.momentum.source} (20%)`,
        val: pillars.momentum.score_int,
        sub: `Ref ${fmtUsd0.format(pillars.momentum.ref_usd)} (${pillars.momentum.dist_pct >= 0 ? "+" : ""}${pillars.momentum.dist_pct.toFixed(0)}%)`,
      },
      {
        name: state.lang === "es" ? "Espiral de Halving (10%)" : "Halving Cycle Spiral (10%)",
        val: pillars.spiral.score_int,
        sub: `${pillars.spiral.cycle_progress_pct.toFixed(1)}% · #${fmtInt.format(pillars.spiral.block_height)}`,
      },
    ];

    let ry = 196;
    for (const pr of pillarRows) {
      const pCol = pr.val !== null ? scoreColor(pr.val) : "#64748b";
      ctx.textAlign = "left";
      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 16px Inter, Segoe UI, sans-serif";
      ctx.fillText(pr.name, 604, ry);

      ctx.textAlign = "right";
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 14px Inter, Segoe UI, sans-serif";
      ctx.fillText(pr.sub, 1054, ry);

      ctx.fillStyle = pCol;
      ctx.font = "900 18px Inter, Segoe UI, sans-serif";
      ctx.fillText(pr.val !== null ? `${pr.val}` : "N/A", 1120, ry);

      // Bar track
      roundRect(ctx, 604, ry + 11, 516, 12, 6);
      ctx.fillStyle = "#0b1120";
      ctx.fill();
      if (pr.val !== null) {
        roundRect(ctx, 604, ry + 11, Math.max(12, (516 * pr.val) / 100), 12, 6);
        ctx.fillStyle = pCol;
        ctx.fill();
      }
      ry += 62;
    }

    // Verdict box at bottom-right
    const vText = cap ? localizedVerdict(summary.band_key, cap.verdict_badge) : phaseTxt;
    const vDetail = cap
      ? cap.should_buy
        ? state.lang === "es"
          ? `Plan Capital Hoy: ${cap.buy_now_pct}% hoy + ${cap.reserve_pct}% en ${cap.tranche_weeks} semanas`
          : `Capital Plan: ${cap.buy_now_pct}% today + ${cap.reserve_pct}% over ${cap.tranche_weeks} weeks`
        : state.lang === "es"
        ? "Plan Capital Hoy: 0% hoy · 100% en reserva de liquidez"
        : "Capital Plan: 0% today · 100% in cash reserve"
      : "";

    roundRect(ctx, 604, 456, 516, 104, 14);
    ctx.fillStyle = `${col}18`;
    ctx.fill();
    ctx.strokeStyle = `${col}77`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = col;
    ctx.font = "900 20px Inter, Segoe UI, sans-serif";
    ctx.fillText(vText, 626, 492);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 15px Inter, Segoe UI, sans-serif";
    ctx.fillText(vDetail, 626, 520);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 13px Inter, Segoe UI, sans-serif";
    const vetoLine = summary.trend_veto
      ? state.lang === "es"
        ? `Veto semanal: ACTIVO (< ${pillars.momentum.source}) · Consenso: ${localizedAgreement(summary.dispersion, summary.high_divergence)}`
        : `Weekly Veto: ACTIVE (< ${pillars.momentum.source}) · Consensus: ${localizedAgreement(summary.dispersion, summary.high_divergence)}`
      : state.lang === "es"
      ? `Veto semanal: OK · Consenso: ${localizedAgreement(summary.dispersion, summary.high_divergence)}`
      : `Weekly Veto: OK · Consensus: ${localizedAgreement(summary.dispersion, summary.high_divergence)}`;
    ctx.fillText(vetoLine, 626, 544);

    // Bottom branding strip
    ctx.textAlign = "left";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 15px Inter, Segoe UI, sans-serif";
    ctx.fillText("100% Open Source (MIT)  ·  elcanelovzla.github.io/btc-watcher", 48, 628);

    ctx.textAlign = "right";
    ctx.fillStyle = "#f59e0b";
    ctx.font = "800 16px Inter, Segoe UI, sans-serif";
    ctx.fillText("Built in public by @ElCaneloVZLA", W - 48, 628);

    // Download PNG
    const link = document.createElement("a");
    link.download = `btc-watcher-card-${dateUtc}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast(t("cardSavedToast"));
  }

  /* ================== EXISTING CHARTS (WITH TOUCH + I18N SUPPORT) ================== */
  function getVisibleSlice() {
    if (!state.payload || !state.payload.series) return null;
    const s = state.payload.series;
    const total = s.dates.length;
    if (total === 0) return null;
    const startIdx = state.rangeDays > 0 ? Math.max(0, total - state.rangeDays) : 0;
    return { s, startIdx, endIdx: total - 1, count: total - startIdx };
  }

  function prepareCanvas(canvas) {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(300, Math.floor(rect.width * dpr));
    canvas.height = Math.max(160, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width: rect.width, height: rect.height };
  }

  function drawCharts() {
    const slice = getVisibleSlice();
    if (!slice) return;
    drawPriceRainbowChart(slice);
    drawRiskScoreChart(slice);
  }

  function drawPriceRainbowChart(slice) {
    const canvas = el("priceRainbowCanvas");
    const tooltip = el("priceTooltip");
    const { ctx, width, height } = prepareCanvas(canvas);
    const { s, startIdx, endIdx, count } = slice;

    ctx.clearRect(0, 0, width, height);
    const pad = { top: 18, right: 68, bottom: 28, left: 16 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    if (plotW <= 20 || plotH <= 20) return;

    const useLog = state.priceScale === "log";
    const tx = (val) => (useLog ? Math.log10(Math.max(0.01, val)) : val);

    let minV = Infinity;
    let maxV = -Infinity;
    const seriesToBound = [s.price_usd, s.band_m15_usd, s.band_p16_usd, s.fair_value_usd];

    for (let i = startIdx; i <= endIdx; i++) {
      for (const arr of seriesToBound) {
        const v = arr[i];
        if (v !== null && v > 0) {
          const tv = tx(v);
          if (tv < minV) minV = tv;
          if (tv > maxV) maxV = tv;
        }
      }
    }
    if (!Number.isFinite(minV) || !Number.isFinite(maxV)) return;
    const span = Math.max(1e-6, maxV - minV);
    minV -= span * 0.05;
    maxV += span * 0.05;

    const xAt = (idx) => pad.left + ((idx - startIdx) / Math.max(1, count - 1)) * plotW;
    const yAt = (val) => pad.top + (1 - (tx(val) - minV) / (maxV - minV)) * plotH;

    ctx.strokeStyle = "rgba(51, 65, 85, 0.35)";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#64748b";
    ctx.font = "11px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "left";

    for (let g = 0; g <= 5; g++) {
      const ratio = g / 5;
      const y = pad.top + ratio * plotH;
      const rawT = maxV - ratio * (maxV - minV);
      const priceVal = useLog ? Math.pow(10, rawT) : rawT;

      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();

      const lbl =
        priceVal >= 1000
          ? `$${(priceVal / 1000).toFixed(priceVal >= 10000 ? 0 : 1)}k`
          : `$${priceVal.toFixed(priceVal >= 10 ? 0 : 2)}`;
      ctx.fillText(lbl, pad.left + plotW + 6, y + 4);
    }

    drawDateAxis(ctx, s.dates, startIdx, endIdx, xAt, height - 8, plotW);

    const corridors = [
      [s.band_m15_usd, s.band_m08_usd, "rgba(16, 185, 129, 0.13)"],
      [s.band_m08_usd, s.band_m02_usd, "rgba(6, 182, 212, 0.12)"],
      [s.band_m02_usd, s.band_p04_usd, "rgba(234, 179, 8, 0.11)"],
      [s.band_p04_usd, s.band_p10_usd, "rgba(249, 115, 22, 0.12)"],
      [s.band_p10_usd, s.band_p16_usd, "rgba(239, 68, 68, 0.14)"],
    ];

    const step = Math.max(1, Math.floor(count / 900));
    for (const [lowArr, highArr, fillStyle] of corridors) {
      ctx.beginPath();
      let started = false;
      const validIndices = [];
      for (let i = startIdx; i <= endIdx; i += step) {
        if (lowArr[i] && highArr[i]) {
          validIndices.push(i);
          const x = xAt(i);
          const y = yAt(highArr[i]);
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
      }
      if (endIdx % step !== 0 && lowArr[endIdx] && highArr[endIdx]) {
        validIndices.push(endIdx);
        ctx.lineTo(xAt(endIdx), yAt(highArr[endIdx]));
      }
      for (let k = validIndices.length - 1; k >= 0; k--) {
        const idx = validIndices[k];
        ctx.lineTo(xAt(idx), yAt(lowArr[idx]));
      }
      if (validIndices.length > 1) {
        ctx.closePath();
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
    }

    function strokeSeries(arr, color, lineWidth = 1.4, dash = []) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.setLineDash(dash);
      let moved = false;
      for (let i = startIdx; i <= endIdx; i += step) {
        const v = arr[i];
        if (v !== null && v > 0) {
          const x = xAt(i);
          const y = yAt(v);
          if (!moved) {
            ctx.moveTo(x, y);
            moved = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
      }
      if (s.price_usd[endIdx] && arr[endIdx]) {
        ctx.lineTo(xAt(endIdx), yAt(arr[endIdx]));
      }
      ctx.stroke();
      ctx.restore();
    }

    strokeSeries(s.band_m15_usd, "rgba(16, 185, 129, 0.75)", 1.1);
    strokeSeries(s.band_m08_usd, "rgba(6, 182, 212, 0.65)", 1.0);
    strokeSeries(s.fair_value_usd, "#eab308", 1.7);
    strokeSeries(s.band_p10_usd, "rgba(249, 115, 22, 0.65)", 1.0);
    strokeSeries(s.band_p16_usd, "rgba(239, 68, 68, 0.8)", 1.2);
    strokeSeries(s.momentum_ref_usd, "#38bdf8", 1.35, [5, 4]);
    strokeSeries(s.price_usd, "#f8fafc", 2.0);

    if (state.hoverIndex !== null && state.hoverIndex >= startIdx && state.hoverIndex <= endIdx) {
      const hi = state.hoverIndex;
      const hx = xAt(hi);
      const hy = yAt(s.price_usd[hi]);

      ctx.save();
      ctx.strokeStyle = "rgba(248, 250, 252, 0.4)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hx, pad.top);
      ctx.lineTo(hx, pad.top + plotH);
      ctx.stroke();

      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.arc(hx, hy, 4.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();

      const fv = s.fair_value_usd[hi];
      const mom = s.momentum_ref_usd[hi];
      tooltip.innerHTML = `
        <div class="tt-date">${s.dates[hi]} UTC</div>
        <div class="tt-row"><span>${state.lang === "es" ? "Precio BTC:" : "BTC Price:"}</span><strong>${fmtUsd0.format(s.price_usd[hi])}</strong></div>
        <div class="tt-row"><span>${state.lang === "es" ? "Valor Justo OLS:" : "OLS Fair Value:"}</span><strong>${fv ? fmtUsd0.format(fv) : "--"}</strong></div>
        <div class="tt-row"><span>${state.lang === "es" ? "Banda Rainbow:" : "Rainbow Band:"}</span><strong>${localizedRainbow(s.rainbow_band[hi])}</strong></div>
        <div class="tt-row"><span>${state.lang === "es" ? "Ref. Momentum:" : "Momentum Ref:"}</span><strong>${mom ? fmtUsd0.format(mom) : "--"}</strong></div>
      `;
      positionTooltip(tooltip, hx, hy, width, height);
    } else {
      tooltip.classList.add("hidden");
    }
  }

  function drawRiskScoreChart(slice) {
    const canvas = el("riskHistoryCanvas");
    const tooltip = el("riskTooltip");
    const { ctx, width, height } = prepareCanvas(canvas);
    const { s, startIdx, endIdx, count } = slice;

    ctx.clearRect(0, 0, width, height);
    const pad = { top: 14, right: 68, bottom: 26, left: 16 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    if (plotW <= 20 || plotH <= 20) return;

    const xAt = (idx) => pad.left + ((idx - startIdx) / Math.max(1, count - 1)) * plotW;
    const yAt = (score) => pad.top + (1 - score / 100) * plotH;

    ctx.fillStyle = "rgba(239, 68, 68, 0.11)";
    ctx.fillRect(pad.left, yAt(100), plotW, yAt(85) - yAt(100));
    ctx.fillStyle = "rgba(249, 115, 22, 0.09)";
    ctx.fillRect(pad.left, yAt(85), plotW, yAt(70) - yAt(85));
    ctx.fillStyle = "rgba(16, 185, 129, 0.12)";
    ctx.fillRect(pad.left, yAt(20), plotW, yAt(0) - yAt(20));

    ctx.font = "11px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "left";
    for (const lvl of [0, 20, 50, 70, 85, 100]) {
      const y = yAt(lvl);
      ctx.strokeStyle = lvl === 20 || lvl === 70 ? "rgba(245, 158, 11, 0.4)" : "rgba(51, 65, 85, 0.35)";
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();

      ctx.fillStyle = "#64748b";
      ctx.fillText(`${lvl}`, pad.left + plotW + 6, y + 4);
    }

    drawDateAxis(ctx, s.dates, startIdx, endIdx, xAt, height - 7, plotW);

    const step = Math.max(1, Math.floor(count / 900));
    function strokeScoreLine(arr, color, widthPx) {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
      let started = false;
      for (let i = startIdx; i <= endIdx; i += step) {
        const v = arr[i];
        if (v !== null) {
          const x = xAt(i);
          const y = yAt(v);
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
      }
      if (arr[endIdx] !== null) ctx.lineTo(xAt(endIdx), yAt(arr[endIdx]));
      ctx.stroke();
    }

    if (state.showSubscores) {
      strokeScoreLine(s.score_power_law, "rgba(234, 179, 8, 0.55)", 1.1);
      strokeScoreLine(s.score_nupl, "rgba(168, 85, 247, 0.55)", 1.1);
      strokeScoreLine(s.score_momentum, "rgba(56, 189, 248, 0.55)", 1.1);
      strokeScoreLine(s.score_spiral, "rgba(16, 185, 129, 0.55)", 1.1);
    }

    strokeScoreLine(s.risk_score, "#f59e0b", 2.1);

    if (state.hoverIndex !== null && state.hoverIndex >= startIdx && state.hoverIndex <= endIdx) {
      const hi = state.hoverIndex;
      const sc = s.risk_score[hi];
      const hx = xAt(hi);
      const hy = yAt(sc);

      ctx.save();
      ctx.strokeStyle = "rgba(248, 250, 252, 0.4)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hx, pad.top);
      ctx.lineTo(hx, pad.top + plotH);
      ctx.stroke();

      ctx.fillStyle = scoreColor(sc);
      ctx.beginPath();
      ctx.arc(hx, hy, 4.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();

      const nuTxt = s.score_nupl[hi] !== null ? `${Math.round(s.score_nupl[hi])}/100` : "N/A";
      tooltip.innerHTML = `
        <div class="tt-date">${s.dates[hi]} · Score ${Math.round(sc)} / 100</div>
        <div class="tt-row"><span>Power Law:</span><strong>${Math.round(s.score_power_law[hi])}/100</strong></div>
        <div class="tt-row"><span>NUPL:</span><strong>${nuTxt}</strong></div>
        <div class="tt-row"><span>Momentum:</span><strong>${Math.round(s.score_momentum[hi])}/100</strong></div>
        <div class="tt-row"><span>${state.lang === "es" ? "Espiral Halving:" : "Halving Spiral:"}</span><strong>${Math.round(s.score_spiral[hi])}/100</strong></div>
      `;
      positionTooltip(tooltip, hx, hy, width, height);
    } else {
      tooltip.classList.add("hidden");
    }
  }

  function drawDateAxis(ctx, dates, startIdx, endIdx, xAt, yText, plotW) {
    ctx.fillStyle = "#64748b";
    ctx.font = "11px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    const ticks = Math.min(7, Math.max(3, Math.floor(plotW / 140)));
    for (let tIdx = 0; tIdx <= ticks; tIdx++) {
      const idx = Math.round(startIdx + (tIdx / ticks) * (endIdx - startIdx));
      const d = dates[idx];
      if (d) ctx.fillText(d.slice(0, 7), xAt(idx), yText);
    }
  }

  function positionTooltip(node, hx, hy, boxW, boxH) {
    node.classList.remove("hidden");
    const tw = node.offsetWidth || 215;
    const th = node.offsetHeight || 105;
    let left = hx + 14;
    if (left + tw > boxW - 72) left = hx - tw - 14;
    const top = Math.max(8, Math.min(boxH - th - 8, hy - th / 2));
    node.style.left = `${Math.max(8, left)}px`;
    node.style.top = `${top}px`;
  }

  function bindChartPointer(canvasId, onMoveIndex, onLeave) {
    const canvas = el(canvasId);
    if (!canvas) return;
    const handleClientX = (clientX) => {
      const rect = canvas.getBoundingClientRect();
      const padLeft = 16;
      const padRight = canvasId === "backtestCanvas" ? 72 : 68;
      const plotW = Math.max(1, rect.width - padLeft - padRight);
      const rel = Math.max(0, Math.min(1, (clientX - rect.left - padLeft) / plotW));
      onMoveIndex(rel);
    };
    canvas.addEventListener("mousemove", (ev) => handleClientX(ev.clientX));
    canvas.addEventListener("mouseleave", onLeave);
    canvas.addEventListener(
      "touchstart",
      (ev) => {
        if (ev.touches.length) handleClientX(ev.touches[0].clientX);
      },
      { passive: true }
    );
    canvas.addEventListener(
      "touchmove",
      (ev) => {
        if (ev.touches.length) handleClientX(ev.touches[0].clientX);
      },
      { passive: true }
    );
    canvas.addEventListener("touchend", onLeave);
  }

  function syncAdvisorTabsUI() {
    const isCap = state.advisorMode === "capital";
    el("panelCapitalMode").classList.toggle("hidden", !isCap);
    el("panelPeriodicMode").classList.toggle("hidden", isCap);
    for (const btn of el("advisorModeTabs").querySelectorAll(".adv-tab")) {
      btn.classList.toggle("active", btn.dataset.mode === state.advisorMode);
    }
  }

  function renderMasterBandsTable(data) {
    const thead = el("dcaBandsThead");
    const tbody = el("dcaBandsTable").querySelector("tbody");
    const titleNode = el("masterTableTitle");
    const { dca, capital_plan: cap } = data;

    if (state.advisorMode === "capital" && cap) {
      titleNode.textContent =
        state.lang === "es"
          ? `TABLA MAESTRA: ¿QUÉ HACER CON TUS ${fmtUsd0.format(cap.available_usd)} EN CADA ZONA DE RIESGO?`
          : `MASTER PLAYBOOK: WHAT TO DO WITH ${fmtUsd0.format(cap.available_usd)} IN EVERY RISK ZONE`;
      thead.innerHTML =
        state.lang === "es"
          ? `<tr><th>Riesgo</th><th>Fase de Mercado</th><th>¿Debería comprar?</th><th>Comprar Hoy</th><th>En Reserva</th></tr>`
          : `<tr><th>Risk</th><th>Market Phase</th><th>Verdict</th><th>Buy Today</th><th>In Reserve</th></tr>`;
      tbody.innerHTML = dca.bands_table
        .map((b) => {
          const cls = b.is_active ? 'class="active-band-row"' : "";
          const buyCell =
            b.cap_buy_pct > 0
              ? `${fmtUsd2.format(b.cap_buy_usd)} <small>(${b.cap_buy_pct}%)</small>`
              : `$0 <small>(0%)</small>`;
          const resCell =
            b.cap_buy_pct > 0 && b.cap_weeks > 0
              ? state.lang === "es"
                ? `${fmtUsd2.format(b.cap_reserve_usd)} <small>(${b.cap_reserve_pct}% en ${b.cap_weeks} sem)</small>`
                : `${fmtUsd2.format(b.cap_reserve_usd)} <small>(${b.cap_reserve_pct}% over ${b.cap_weeks} wks)</small>`
              : state.lang === "es"
              ? `${fmtUsd2.format(b.cap_reserve_usd)} <small>(100% esperar)</small>`
              : `${fmtUsd2.format(b.cap_reserve_usd)} <small>(100% wait)</small>`;
          return `<tr ${cls}>
            <td>${b.range_label}</td>
            <td>${b.emoji} ${localizedPhase(b.key, b.phase)}</td>
            <td>${localizedVerdict(b.key, b.cap_verdict)}</td>
            <td>${buyCell}</td>
            <td>${resCell}</td>
          </tr>`;
        })
        .join("");
    } else {
      titleNode.textContent =
        state.lang === "es"
          ? `TABLA MAESTRA DE AHORRO PERIÓDICO (CUOTA BASE ${fmtUsd0.format(dca.base_usd)})`
          : `MASTER PERIODIC DCA TABLE (BASE BUDGET ${fmtUsd0.format(dca.base_usd)})`;
      thead.innerHTML =
        state.lang === "es"
          ? `<tr><th>Riesgo</th><th>Fase de Mercado</th><th>Mult.</th><th>Monto Tramo</th><th>Regla Operativa</th></tr>`
          : `<tr><th>Risk</th><th>Market Phase</th><th>Mult.</th><th>Tranche USD</th><th>Action Rule</th></tr>`;
      tbody.innerHTML = dca.bands_table
        .map((b) => {
          const cls = b.is_active ? 'class="active-band-row"' : "";
          const multTxt =
            b.effective_multiplier !== b.base_multiplier
              ? `${b.effective_multiplier}x <small>(base ${b.base_multiplier}x)</small>`
              : `${b.effective_multiplier}x`;
          return `<tr ${cls}>
            <td>${b.range_label}</td>
            <td>${b.emoji} ${localizedPhase(b.key, b.phase)}</td>
            <td>${multTxt}</td>
            <td>${fmtUsd2.format(b.simulated_usd)}</td>
            <td>${localizedDcaAction(b.key, b.effective_multiplier, b.effective_multiplier !== b.base_multiplier, b.action_text)}</td>
          </tr>`;
        })
        .join("");
    }
  }

  function applyCustomCapitalAvailable() {
    const val = parseFloat(el("capitalAvailableInput").value);
    if (Number.isNaN(val) || val < 0) return;
    localStorage.setItem(STORAGE_CAP_KEY, String(val));
    if (state.payload && state.payload.capital_plan) {
      recalcCapitalInPlace(state.payload, val);
      el("errorBanner").classList.add("hidden");
      renderAll(state.payload);
      return;
    }
    loadDashboard({ forceRefresh: false, customCapitalUsd: val });
  }

  function applyCustomDcaBase() {
    const val = parseFloat(el("dcaBaseInput").value);
    if (Number.isNaN(val) || val < 0) return;
    localStorage.setItem(STORAGE_DCA_KEY, String(val));
    if (state.payload && state.payload.dca) {
      recalcDcaInPlace(state.payload, val);
      el("errorBanner").classList.add("hidden");
      renderAll(state.payload);
      return;
    }
    loadDashboard({ forceRefresh: false, customBaseUsd: val });
  }

  function bindEvents() {
    el("langSelector").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      state.lang = btn.dataset.lang === "en" ? "en" : "es";
      localStorage.setItem(STORAGE_LANG_KEY, state.lang);
      if (state.payload) {
        renderAll(state.payload);
        const prefix = state.isStaticMode ? t("statusDailyPrefix") : t("statusLivePrefix");
        el("statusText").textContent = `${prefix} · ${state.payload.date_utc} UTC`;
      } else {
        applyStaticTranslations();
      }
    });

    el("btnShareCard").addEventListener("click", exportShareCardPng);
    el("btnRefresh").addEventListener("click", () => loadDashboard({ forceRefresh: true }));
    el("btnDownloadBluepaper").addEventListener("click", () => {
      window.open("./bluepaper.html", "_blank", "noopener");
    });
    el("btnExportCsv").addEventListener("click", () => {
      window.location.href = state.isStaticMode ? "./data/history_v1.csv" : "/api/history.csv";
    });

    el("advisorModeTabs").addEventListener("click", (ev) => {
      const tab = ev.target.closest(".adv-tab");
      if (!tab) return;
      state.advisorMode = tab.dataset.mode;
      localStorage.setItem(STORAGE_MODE_KEY, state.advisorMode);
      syncAdvisorTabsUI();
      if (state.payload) renderAll(state.payload);
    });

    el("btnApplyCapital").addEventListener("click", applyCustomCapitalAvailable);
    el("capitalAvailableInput").addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") applyCustomCapitalAvailable();
    });

    el("btnApplyDca").addEventListener("click", applyCustomDcaBase);
    el("dcaBaseInput").addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") applyCustomDcaBase();
    });

    el("rangeSelector").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      for (const b of el("rangeSelector").querySelectorAll(".seg-btn")) b.classList.remove("active");
      btn.classList.add("active");
      state.rangeDays = parseInt(btn.dataset.days, 10);
      state.hoverIndex = null;
      drawCharts();
    });

    el("scaleSelector").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      for (const b of el("scaleSelector").querySelectorAll(".seg-btn")) b.classList.remove("active");
      btn.classList.add("active");
      state.priceScale = btn.dataset.scale;
      drawCharts();
    });

    el("chkShowSubscores").addEventListener("change", (ev) => {
      state.showSubscores = ev.target.checked;
      drawCharts();
    });

    // Backtest controls
    el("btBudgetInput").value = state.btBudget;
    el("btStartSelector").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      for (const b of el("btStartSelector").querySelectorAll(".seg-btn")) b.classList.remove("active");
      btn.classList.add("active");
      state.btStart = btn.dataset.start;
      state.btHoverIdx = null;
      runAndRenderBacktest();
    });

    el("btModeSelector").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-btn");
      if (!btn) return;
      for (const b of el("btModeSelector").querySelectorAll(".seg-btn")) b.classList.remove("active");
      btn.classList.add("active");
      state.btMode = btn.dataset.mode;
      runAndRenderBacktest();
    });

    el("btBudgetInput").addEventListener("input", () => {
      const v = parseFloat(el("btBudgetInput").value);
      if (!Number.isNaN(v) && v >= 1) {
        state.btBudget = v;
        localStorage.setItem(STORAGE_BT_BUDGET_KEY, String(v));
        runAndRenderBacktest();
      }
    });

    el("btnCopyReport").addEventListener("click", async () => {
      if (!state.payload) return;
      try {
        await navigator.clipboard.writeText(buildExecutiveReport(state.payload));
        const btn = el("btnCopyReport");
        btn.textContent = t("copied");
        setTimeout(() => {
          btn.textContent = t("btnCopyReport");
        }, 1600);
      } catch (_) {}
    });

    // Chart hover + touch scrubbing
    const onMainChartMove = (rel) => {
      const slice = getVisibleSlice();
      if (!slice) return;
      const idx = Math.round(slice.startIdx + rel * (slice.count - 1));
      state.hoverIndex = Math.max(slice.startIdx, Math.min(slice.endIdx, idx));
      drawCharts();
    };
    const onMainChartLeave = () => {
      state.hoverIndex = null;
      drawCharts();
    };
    bindChartPointer("priceRainbowCanvas", onMainChartMove, onMainChartLeave);
    bindChartPointer("riskHistoryCanvas", onMainChartMove, onMainChartLeave);

    bindChartPointer(
      "backtestCanvas",
      (rel) => {
        if (!state.btResult) return;
        const n = state.btResult.curveDates.length;
        state.btHoverIdx = Math.max(0, Math.min(n - 1, Math.round(rel * (n - 1))));
        drawBacktestChart();
      },
      () => {
        state.btHoverIdx = null;
        drawBacktestChart();
      }
    );

    window.addEventListener("resize", () => {
      drawCharts();
      drawBacktestChart();
    });
  }

  // Register PWA service worker (skip on localhost dev server so edits reload cleanly)
  if ("serviceWorker" in navigator && !isLocalhost() && window.location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  applyStaticTranslations();
  initGaugeSegments();
  bindEvents();
  loadDashboard({ forceRefresh: false });
})();
