/* Frontend minimalista por sustracción para BTC Watcher v1.0 (Local + GitHub Pages PWA) */

(() => {
  "use strict";

  const STORAGE_DCA_KEY = "btc_watcher_v1_dca_base_usd";
  const STORAGE_CAP_KEY = "btc_watcher_v1_capital_usd";
  const STORAGE_MODE_KEY = "btc_watcher_v1_advisor_mode";
  const STORAGE_LANG_KEY = "btc_watcher_v1_lang";
  const STORAGE_DCA_DATE_KEY = "btc_watcher_v1_dca_date";
  const STORAGE_JOURNAL_KEY = "btc_watcher_v1_user_dca_journal";
  const STORAGE_BT_BUDGET_KEY = "btc_watcher_v1_bt_budget";

  const DIAL_CX = 130;
  const DIAL_CY = 120;
  const DIAL_R = 86;
  const DIAL_START_DEG = 150;
  const DIAL_SWEEP_DEG = 240;

  function detectInitialLang() {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    if (saved === "es" || saved === "en") return saved;
    const nav = (navigator.language || "es").toLowerCase();
    return nav.startsWith("es") ? "es" : "en";
  }

  const I18N = {
    es: {
      btnShareCard: "Tarjeta X",
      btnRefresh: "Actualizar",
      riskLabel: "Nivel de riesgo compuesto",
      lblSpot: "Precio actual",
      lblFair: "Precio justo histórico",
      lblVeto: "Tendencia semanal",
      tabCapital: "Capital hoy",
      tabPeriodic: "Ahorro mensual",
      lblDcaDate: "Fecha de compra DCA",
      btnToday: "Hoy",
      lblCapInput: "Capital disponible hoy (USD)",
      btnEvaluate: "Evaluar",
      lblBuyNow: "Comprar hoy",
      lblReserve: "En reserva",
      lblDcaInput: "Cuota periódica base (USD)",
      btnCalculate: "Calcular",
      lblSuggested: "Monto sugerido para esta compra",
      sensorsTitle: "Por qué marca este nivel hoy (los 4 indicadores)",
      tPowerLaw: "Valor de largo plazo",
      mBand: "Zona actual",
      mDev: "Precio justo hoy",
      mRes: "Diferencia",
      tNupl: "Ganancias de los hodlers",
      mNupl: "Balance promedio",
      mRead: "Sentimiento",
      mSource: "Riesgo de ventas",
      tMom: "Precio vs últimos meses",
      mRef: "Promedio 200 días",
      mDist: "Posición hoy",
      mSeries: "Temperatura",
      tSpiral: "Ciclo del Halving (4 años)",
      mProg: "Etapa actual",
      mEpoch: "Último recorte",
      mNext: "Próximo recorte",
      chartsTitle: "Historial causal de valoración y riesgo",
      chartsSub: "Cálculo punto a punto sin sesgo de futuro",
      r1y: "1A",
      r3y: "3A",
      r8y: "8A",
      rAll: "Todo",
      scLin: "Lineal",
      legBtc: "Precio BTC",
      legFair: "Precio justo",
      legRef: "Promedio 200d / STH",
      rb1: "Liquidación",
      rb2: "Acumulación",
      rb3: "Zona de valor",
      rb4: "Valor justo",
      rb5: "Expansión",
      rb6: "Sobrecompra",
      rb7: "Burbuja",
      subChartLbl: "Score compuesto (0–100) · Umbrales 20 y 70",
      chk4: "Ver los 4 indicadores",
      btTitle: "Simulador causal: BTC Watcher vs. DCA fijo",
      btSub: "Mismo presupuesto mensual acumulado · Modelo autofinanciado con reserva de efectivo y cero datos futuros",
      btHonest: "Anti-retrofitting · Presupuesto idéntico",
      btFrom: "Desde",
      btPeak: "2021 Techo",
      bt4y: "4A",
      btStrat: "Estrategia",
      btAcc: "Solo compras",
      btFull: "Ciclo completo (≥70)",
      btBudget: "Mensual",
      btVal: "Valor final · BTC + caja",
      btBtc: "BTC acumulado",
      btAvg: "Precio promedio",
      btDd: "Drawdown máximo",
      btLegW: "BTC Watcher dinámico",
      btLegF: "DCA fijo (ciego)",
      btLegB: "Presupuesto acumulado",
      cycleTitle: "Ciclo de 210,000 bloques",
      cycleSub: "ciclo",
      briefToggle: "Ver desglose técnico avanzado",
      briefTitle: "Ficha técnica completa",
      btnCopy: "Copiar",
      copied: "Copiado",
      logTitle: "Registro diario del mercado",
      jTitle: "Mi bitácora de compras DCA",
      jSub: "Registra compras pasadas o actualiza tu historial real · guardado solo en tu PC",
      jSortDate: "Ordenar por fecha",
      jFillToday: "Usar compra de hoy",
      jImport: "Importar CSV",
      jExport: "Exportar CSV",
      jKpiInvested: "Total invertido",
      jKpiBtc: "BTC acumulado",
      jKpiAvg: "Precio promedio",
      jKpiVal: "Valor actual",
      jDate: "Fecha",
      jUsd: "Invertido (USD)",
      jPrice: "Precio BTC (USD)",
      jNote: "Nota (opcional)",
      jNoteCol: "Nota",
      jActions: "Acciones",
      jAddBtn: "Agregar compra",
      jSaveBtn: "Guardar cambios",
      jCancelBtn: "Cancelar",
      jEditBtn: "Editar",
      jDelBtn: "Eliminar",
      jEmpty: "Aún no has registrado compras. Agrega tus compras pasadas o pulsa 'Usar compra de hoy' para comenzar tu bitácora.",
      jSavedToast: "Compra guardada en tu bitácora DCA.",
      jUpdatedToast: "Compra actualizada en tu bitácora DCA.",
      jImportedToast: "Historial CSV importado correctamente.",
      cDate: "Fecha",
      cPrice: "Precio",
      cRisk: "Riesgo",
      cPhase: "Fase",
      cTranche: "Tramo",
      fMit: "Código Visible (PolyForm Shield)",
      fDisc: "Herramienta cuantitativa educativa. No constituye asesoramiento financiero.",
      statusSync: "Sincronizando...",
      statusBgSync: "Caché local · Actualizando en vivo...",
      statusNet: "Consultando red y mercado...",
      statusLive: "En vivo",
      statusDaily: "Actualizado diario",
      statusErr: "Sin conexión",
      vetoOn: "Bajista",
      vetoOff: "Alcista",
      buyNowNote: "Ejecución inmediata",
      noBuyNote: "Sin compra hoy",
      liqNote: "100% en liquidez",
      rowsWord: "fila(s)",
      cardToast: "Tarjeta PNG (1200×675) descargada — lista para publicar en X.",
      phases: {
        capitulacion: "Capitulación · Valor extremo",
        acumulacion: "Acumulación",
        neutra: "Zona neutra · Expansión",
        caliente: "Mercado caliente",
        sobrecompra: "Sobrecompra · Euforia inicial",
        extremo_ciclo: "Extremo de ciclo",
      },
      climates: {
        capitulacion: "Frío extremo · Oportunidad histórica",
        acumulacion: "Descuento estructural",
        neutra: "Equilibrio · Tendencia saludable",
        caliente: "Optimismo elevado · Precaución",
        sobrecompra: "Euforia alcista inicial",
        extremo_ciclo: "Euforia extrema · Riesgo máximo",
      },
      verdicts: {
        capitulacion: "Sí, comprar — zona de oferta",
        acumulacion: "Sí, entrar escalonado",
        neutra: "Sí, poco a poco",
        caliente: "No comprar hoy — esperar",
        sobrecompra: "No comprar — riesgo alto",
        extremo_ciclo: "No comprar — zona de burbuja",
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
      btnShareCard: "X Card",
      btnRefresh: "Refresh",
      riskLabel: "Composite risk score",
      lblSpot: "Current price",
      lblFair: "Historic fair price",
      lblVeto: "Weekly trend",
      tabCapital: "Capital today",
      tabPeriodic: "Monthly DCA",
      lblDcaDate: "DCA purchase date",
      btnToday: "Today",
      lblCapInput: "Available capital today (USD)",
      btnEvaluate: "Evaluate",
      lblBuyNow: "Buy today",
      lblReserve: "In reserve",
      lblDcaInput: "Base periodic budget (USD)",
      btnCalculate: "Calculate",
      lblSuggested: "Suggested amount for this buy",
      sensorsTitle: "Why it marks this score today (the 4 indicators)",
      tPowerLaw: "Long-term value",
      mBand: "Current zone",
      mDev: "Fair price today",
      mRes: "Vs. fair price",
      tNupl: "Hodler profit / loss",
      mNupl: "Average balance",
      mRead: "Sentiment",
      mSource: "Sell pressure",
      tMom: "Recent price trend",
      mRef: "200-day average",
      mDist: "Position today",
      mSeries: "Recent pace",
      tSpiral: "Halving cycle (4 years)",
      mProg: "Halving stage",
      mEpoch: "Last supply cut",
      mNext: "Next supply cut",
      chartsTitle: "Causal valuation & risk history",
      chartsSub: "Point-in-time calculation with zero look-ahead bias",
      r1y: "1Y",
      r3y: "3Y",
      r8y: "8Y",
      rAll: "All",
      scLin: "Linear",
      legBtc: "BTC price",
      legFair: "Fair price",
      legRef: "200d / STH avg",
      rb1: "Fire sale",
      rb2: "Accumulate",
      rb3: "Value zone",
      rb4: "Fair value",
      rb5: "Expansion",
      rb6: "Overbought",
      rb7: "Bubble",
      subChartLbl: "Composite score (0–100) · Thresholds 20 and 70",
      chk4: "Overlay 4 indicators",
      btTitle: "Causal backtest: BTC Watcher vs. fixed DCA",
      btSub: "Identical monthly budget · Self-funded cash-reserve model with zero look-ahead bias",
      btHonest: "Anti-retrofitting · Equal budget",
      btFrom: "Start",
      btPeak: "2021 Top",
      bt4y: "4Y",
      btStrat: "Strategy",
      btAcc: "Accumulate only",
      btFull: "Full cycle (≥70)",
      btBudget: "Monthly",
      btVal: "Final value · BTC + cash",
      btBtc: "BTC accumulated",
      btAvg: "Average buy price",
      btDd: "Max drawdown",
      btLegW: "Dynamic BTC Watcher",
      btLegF: "Blind fixed DCA",
      btLegB: "Cumulative budget",
      cycleTitle: "210,000-block Halving cycle",
      cycleSub: "cycle",
      briefToggle: "View technical breakdown",
      briefTitle: "Full technical brief",
      btnCopy: "Copy",
      copied: "Copied",
      logTitle: "Daily market log",
      jTitle: "My DCA purchase journal",
      jSub: "Log past purchases or update your real history · stored privately on your PC",
      jSortDate: "Sort by date",
      jFillToday: "Use today's buy",
      jImport: "Import CSV",
      jExport: "Export CSV",
      jKpiInvested: "Total invested",
      jKpiBtc: "BTC accumulated",
      jKpiAvg: "Average price",
      jKpiVal: "Current value",
      jDate: "Date",
      jUsd: "Invested (USD)",
      jPrice: "BTC price (USD)",
      jNote: "Note (optional)",
      jNoteCol: "Note",
      jActions: "Actions",
      jAddBtn: "Add purchase",
      jSaveBtn: "Save changes",
      jCancelBtn: "Cancel",
      jEditBtn: "Edit",
      jDelBtn: "Delete",
      jEmpty: "No purchases logged yet. Add past buys or click 'Use today's buy' to start tracking your DCA.",
      jSavedToast: "Purchase saved to your DCA journal.",
      jUpdatedToast: "Purchase updated in your DCA journal.",
      jImportedToast: "CSV history imported successfully.",
      cDate: "Date",
      cPrice: "Price",
      cRisk: "Risk",
      cPhase: "Phase",
      cTranche: "Tranche",
      fMit: "Source-Available (PolyForm Shield)",
      fDisc: "Educational quantitative tool. Not financial advice.",
      statusSync: "Syncing...",
      statusBgSync: "Local cache · Refreshing live...",
      statusNet: "Fetching network & market...",
      statusLive: "Live",
      statusDaily: "Auto-updated daily",
      statusErr: "Offline",
      vetoOn: "Bearish",
      vetoOff: "Bullish",
      buyNowNote: "Immediate deployment",
      noBuyNote: "Hold cash today",
      liqNote: "100% in cash",
      rowsWord: "row(s)",
      cardToast: "PNG Share Card (1200×675) downloaded — ready to post on X.",
      phases: {
        capitulacion: "Capitulation · Deep value",
        acumulacion: "Accumulation",
        neutra: "Neutral · Expansion",
        caliente: "Heated market",
        sobrecompra: "Overbought · Early euphoria",
        extremo_ciclo: "Cycle extreme",
      },
      climates: {
        capitulacion: "Deep freeze · Historic opportunity",
        acumulacion: "Structural discount",
        neutra: "Equilibrium · Healthy trend",
        caliente: "Elevated optimism · Caution",
        sobrecompra: "Early bull euphoria",
        extremo_ciclo: "Extreme euphoria · Peak risk",
      },
      verdicts: {
        capitulacion: "Yes, buy — deep value zone",
        acumulacion: "Yes, scale in",
        neutra: "Yes, gradually",
        caliente: "Do not buy today — wait",
        sobrecompra: "Do not buy — high risk",
        extremo_ciclo: "Do not buy — bubble zone",
      },
      rainbow: {
        "Liquidación extrema": "Fire sale",
        "Acumulación fuerte": "Strong accumulation",
        "Zona de valor": "Value zone",
        "Valor justo": "Fair value",
        "Expansión alcista": "Bull expansion",
        "Sobrecompra": "Overbought",
        "Burbuja extrema": "Extreme bubble",
      },
      nuplZones: {
        "capitulación / pérdidas netas": "capitulation / net loss",
        "esperanza / recuperación": "hope / recovery",
        "optimismo saludable": "healthy optimism",
        "creencia / ganancias elevadas": "belief / high profit",
        "euforia / codicia extrema": "euphoria / extreme greed",
        "fallback activo": "fallback active",
      },
    },
  };

  function todayLocalYmd() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function parseLocalYmd(ymd) {
    if (!ymd || typeof ymd !== "string") return null;
    const parts = ymd.split("-").map((n) => parseInt(n, 10));
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function formatYmd(dt) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const d = String(dt.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function addDaysLocal(ymd, days) {
    const dt = parseLocalYmd(ymd) || new Date();
    dt.setDate(dt.getDate() + days);
    return formatYmd(dt);
  }

  function addMonthsLocal(ymd, months) {
    const dt = parseLocalYmd(ymd) || new Date();
    const origDay = dt.getDate();
    dt.setDate(1);
    dt.setMonth(dt.getMonth() + months);
    const maxDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
    dt.setDate(Math.min(origDay, maxDay));
    return formatYmd(dt);
  }

  function diffCalendarDays(targetYmd, baseYmd) {
    const a = parseLocalYmd(targetYmd);
    const b = parseLocalYmd(baseYmd);
    if (!a || !b) return 0;
    return Math.round((a.getTime() - b.getTime()) / 86400000);
  }

  function formatShortDate(ymd, lang) {
    const dt = parseLocalYmd(ymd);
    if (!dt) return ymd || "";
    const monthsEs = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    const monthsEn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const day = dt.getDate();
    const mon = (lang === "es" ? monthsEs : monthsEn)[dt.getMonth()];
    return lang === "es" ? `${day} ${mon}` : `${mon} ${day}`;
  }

  function loadInitialDcaDate() {
    const saved = localStorage.getItem(STORAGE_DCA_DATE_KEY);
    if (saved && /^\d{4}-\d{2}-\d{2}$/.test(saved)) return saved;
    return todayLocalYmd();
  }

  function loadLocalJournal() {
    try {
      const raw = localStorage.getItem(STORAGE_JOURNAL_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  const state = {
    lang: detectInitialLang(),
    payload: null,
    isStaticMode: false,
    advisorMode: localStorage.getItem(STORAGE_MODE_KEY) === "periodic" ? "periodic" : "capital",
    dcaDate: loadInitialDcaDate(),
    journalEntries: loadLocalJournal(),
    journalSortMode: "date-desc", // "date-desc" | "date-asc" | "manual"
    editingJournalId: null,
    journalLoadedFromServer: false,
    rangeDays: 2920,
    priceScale: "log",
    showSubscores: false,
    hoverIndex: null,
    btStart: "2020-01-01",
    btMode: "accumulate",
    btBudget: parseFloat(localStorage.getItem(STORAGE_BT_BUDGET_KEY) || "100") || 100,
    btResult: null,
    btHoverIdx: null,
    bgPollTimer: null,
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

  function cleanText(raw) {
    if (!raw) return "";
    return String(raw)
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function toSentenceCase(label) {
    const cleaned = cleanText(label);
    if (!cleaned) return "";
    const lower = cleaned.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }

  function formatHumanDurationDays(days) {
    const d = Math.max(0, Math.round(days));
    if (d < 45) return `${d} días`;
    const totalMonths = Math.round(d / 30.44);
    if (totalMonths < 12) return `~${totalMonths} meses`;
    const years = Math.floor(totalMonths / 12);
    const remMonths = totalMonths % 12;
    const yTxt = years === 1 ? "1 año" : `${years} años`;
    if (remMonths === 0) return `~${yTxt}`;
    return `~${yTxt} y ${remMonths}m`;
  }

  function humanRainbowZone(band) {
    const map = {
      "Liquidación extrema": "Muy barato (liquidación)",
      "Acumulación fuerte": "Muy barato (descuento)",
      "Zona de valor": "Barato (buen precio)",
      "Valor justo": "Precio normal",
      "Expansión alcista": "Subiendo fuerte",
      "Sobrecompra": "Caro (sobrecompra)",
      "Burbuja extrema": "Muy caro (burbuja)",
    };
    return map[band] || band;
  }

  function humanNuplMood(nuplPct) {
    if (nuplPct === null) return "Sin datos";
    if (nuplPct < 0) return "Capitulación (en pérdidas)";
    if (nuplPct < 15) return "Sin euforia (calma)";
    if (nuplPct < 45) return "Optimismo sano";
    if (nuplPct < 68) return "Ganancias altas";
    return "Euforia extrema";
  }

  function humanSellPressure(score) {
    if (score === null) return "Desactivado";
    if (score < 25) return "Muy bajo";
    if (score < 60) return "Moderado";
    if (score < 80) return "Alto";
    return "Muy alto (peligro)";
  }

  function humanCycleStage(progressPct, daysSinceHalving) {
    const yr = Math.min(4, Math.max(1, Math.floor((daysSinceHalving || 0) / 365.25) + 1));
    if (progressPct < 15) return `Año ${yr}/4 · Arranque`;
    if (progressPct < 42) return `Año ${yr}/4 · Alcista`;
    if (progressPct < 62) return `Año ${yr}/4 · Enfriando`;
    if (progressPct < 88) return `Año ${yr}/4 · Piso`;
    return `Año ${yr}/4 · Pre-Halving`;
  }

  function meterColor(score) {
    if (score < 20) return "#22c55e";
    if (score >= 70) return "#ef4444";
    return "#fafafa";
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
    for (const btn of el("langSelector").querySelectorAll(".seg-tab")) {
      btn.classList.toggle("active", btn.dataset.lang === state.lang);
    }
    const sub = el("spiralCenterSub");
    if (sub) sub.textContent = t("cycleSub");
  }

  function dialPoint(score0to100, radius = DIAL_R, cx = DIAL_CX, cy = DIAL_CY) {
    const clamped = Math.max(0, Math.min(100, score0to100));
    const deg = DIAL_START_DEG + (clamped / 100) * DIAL_SWEEP_DEG;
    const rad = (deg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  }

  function describeDialArc(startScore, endScore, radius = DIAL_R) {
    const s = Math.max(0, Math.min(100, startScore));
    const e = Math.max(s + 0.35, Math.min(100, endScore));
    const p1 = dialPoint(s, radius);
    const p2 = dialPoint(e, radius);
    const sweepDeg = ((e - s) / 100) * DIAL_SWEEP_DEG;
    const largeArc = sweepDeg > 180 ? 1 : 0;
    return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }

  function initDialGeometry() {
    el("dialTrackArc").setAttribute("d", describeDialArc(0, 100));
    el("dialLowZoneArc").setAttribute("d", describeDialArc(0, 20));
    el("dialRedlineArc").setAttribute("d", describeDialArc(70, 100));

    const ticksGroup = el("dialTicksGroup");
    const fragments = [];
    const labeled = new Set([0, 20, 50, 70, 100]);

    for (let sc = 0; sc <= 100; sc += 10) {
      const isMajor = sc === 0 || sc === 20 || sc === 50 || sc === 70 || sc === 100;
      const pIn = dialPoint(sc, 94);
      const pOut = dialPoint(sc, isMajor ? 100 : 97);
      let stroke = "#27272a";
      if (sc === 20) stroke = "#22c55e";
      if (sc === 70) stroke = "#ef4444";

      fragments.push(
        `<line x1="${pIn.x.toFixed(1)}" y1="${pIn.y.toFixed(1)}" x2="${pOut.x.toFixed(1)}" y2="${pOut.y.toFixed(1)}" stroke="${stroke}" stroke-width="1.2" />`
      );

      if (labeled.has(sc)) {
        const pLbl = dialPoint(sc, 111);
        fragments.push(
          `<text x="${pLbl.x.toFixed(1)}" y="${(pLbl.y + 3).toFixed(1)}" text-anchor="middle" class="dial-tick-label">${sc}</text>`
        );
      }
    }
    ticksGroup.innerHTML = fragments.join("");
  }

  function getSavedNumber(key) {
    const saved = localStorage.getItem(key);
    if (saved !== null) {
      const parsed = parseFloat(saved);
      if (!Number.isNaN(parsed) && parsed >= 0) return parsed;
    }
    return null;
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
    for (const b of data.dca.bands_table || []) {
      b.cap_buy_usd = Math.round(val * (b.cap_buy_pct / 100) * 100) / 100;
      b.cap_reserve_usd = Math.round(Math.max(0, val - b.cap_buy_usd) * 100) / 100;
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
      data.text_report = data.text_report.replace(
        `→ ${oldAmtFmt} (base:${oldBaseFmt})`,
        `→ ${fmtUsd0.format(dca.amount_usd)} (base:${fmtUsd0.format(dca.base_usd)})`
      );
    }
  }

  async function fetchDashboardPayload({ forceRefresh = false, customBaseUsd = null, customCapitalUsd = null } = {}) {
    if (isLocalhost()) {
      try {
        const params = new URLSearchParams();
        if (forceRefresh) params.set("refresh", "1");
        const baseToUse = customBaseUsd !== null ? customBaseUsd : getSavedNumber(STORAGE_DCA_KEY);
        const capToUse = customCapitalUsd !== null ? customCapitalUsd : getSavedNumber(STORAGE_CAP_KEY);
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
        // Fallback smoothly to static JSON
      }
    }

    const qs = forceRefresh ? `?t=${Date.now()}` : "";
    const resp = await fetch(`./data/dashboard.json${qs}`, { cache: "no-store" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ./data/dashboard.json`);
    const data = await resp.json();
    state.isStaticMode = true;
    const savedCap = getSavedNumber(STORAGE_CAP_KEY);
    if (savedCap !== null) recalcCapitalInPlace(data, savedCap);
    const savedDca = getSavedNumber(STORAGE_DCA_KEY);
    if (savedDca !== null) recalcDcaInPlace(data, savedDca);
    return data;
  }

  function stopBackgroundPoll() {
    if (state.bgPollTimer !== null) {
      clearTimeout(state.bgPollTimer);
      state.bgPollTimer = null;
    }
  }

  function scheduleBackgroundPoll(initialGen, attempt = 0) {
    stopBackgroundPoll();
    if (!isLocalhost() || attempt >= 25) return;

    state.bgPollTimer = setTimeout(async () => {
      state.bgPollTimer = null;
      try {
        const resp = await fetch("/api/status", { cache: "no-store" });
        if (!resp.ok) return;
        const st = await resp.json();
        if (!st.refreshing) {
          if (typeof st.generation === "number" && st.generation > initialGen) {
            await loadDashboard({ forceRefresh: false, silentSwap: true });
          } else {
            el("statusDot").classList.remove("loading");
            if (state.payload) {
              el("statusText").textContent = `${t("statusLive")} · ${state.payload.date_utc} UTC`;
            }
          }
          return;
        }
        scheduleBackgroundPoll(initialGen, attempt + 1);
      } catch (_) {
        el("statusDot").classList.remove("loading");
      }
    }, 700);
  }

  async function loadDashboard(opts = {}) {
    const dot = el("statusDot");
    const statusText = el("statusText");
    const btnRefresh = el("btnRefresh");
    const errBanner = el("errorBanner");
    const isSilent = Boolean(opts.silentSwap);

    stopBackgroundPoll();
    dot.classList.add("loading");
    if (!isSilent) {
      btnRefresh.disabled = true;
      statusText.textContent = opts.forceRefresh ? t("statusNet") : t("statusSync");
    }
    errBanner.classList.add("hidden");

    let keepUpdatingDot = false;
    try {
      const data = await fetchDashboardPayload(opts);
      state.payload = data;
      renderAll(data);

      const isBgRefreshing = Boolean(data.refreshing_in_background) && !state.isStaticMode;
      if (isBgRefreshing) {
        keepUpdatingDot = true;
        statusText.textContent = t("statusBgSync");
        scheduleBackgroundPoll(data.cache_generation || 0, 0);
      } else {
        const prefix = state.isStaticMode ? t("statusDaily") : t("statusLive");
        statusText.textContent = `${prefix} · ${data.date_utc} UTC`;
      }
    } catch (err) {
      if (!isSilent) {
        errBanner.textContent = `${t("statusErr")}: ${err.message}`;
        errBanner.classList.remove("hidden");
        statusText.textContent = t("statusErr");
      }
    } finally {
      if (!keepUpdatingDot) {
        dot.classList.remove("loading");
      }
      btnRefresh.disabled = false;
    }
  }

  function locPhase(bandKey, fallback) {
    return (I18N[state.lang].phases && I18N[state.lang].phases[bandKey]) || cleanText(fallback).replace(" / ", " · ");
  }

  function locClimate(bandKey, veto, fallback) {
    if (state.lang === "es") return cleanText(fallback);
    const base = (I18N.en.climates && I18N.en.climates[bandKey]) || cleanText(fallback);
    return veto ? `${base} · Structural caution` : base;
  }

  function locVerdict(bandKey, fallback) {
    return (I18N[state.lang].verdicts && I18N[state.lang].verdicts[bandKey]) || toSentenceCase(fallback);
  }

  function locRainbow(label) {
    return (I18N[state.lang].rainbow && I18N[state.lang].rainbow[label]) || label;
  }

  function locNuplZone(label) {
    return (I18N[state.lang].nuplZones && I18N[state.lang].nuplZones[label]) || cleanText(label);
  }

  function locAgreement(disp, highDiv) {
    if (state.lang === "es") {
      if (highDiv) return "Divergencia alta";
      if (disp <= 15) return "Consenso fuerte";
      return "Acuerdo moderado";
    }
    if (highDiv) return "High divergence";
    if (disp <= 15) return "Strong consensus";
    return "Moderate agreement";
  }

  function locGuidance(cap, bandKey, trendVeto) {
    if (state.lang === "es") return { guidance: cleanText(cap.guidance_text), holder: cleanText(cap.holder_note) };
    const buyP = cap.buy_now_pct;
    const resP = cap.reserve_pct;
    const wks = cap.tranche_weeks;
    let g = "";
    let h = "";
    if (bandKey === "capitulacion") {
      g = trendVeto
        ? `Bitcoin is in historic deep-value territory: deploy ${buyP}% today and spread the remaining ${resP}% across ${wks} weekly tranches while weekly trend stays below 200D MA.`
        : `Extreme discount with improving trend: deploy ${buyP}% today and scale the remaining ${resP}% over ${wks} weeks.`;
      h = "Existing holders: stay firm; avoid panic-selling at cycle lows.";
    } else if (bandKey === "acumulacion") {
      g = `Attractive entry zone: buy ${buyP}% today and distribute the remaining ${resP}% across ${wks} weeks in case price dips lower.`;
      h = "Existing holders: hold and accumulate steadily.";
    } else if (bandKey === "neutra") {
      g = `Fair valuation without deep discount: start with ${buyP}% today and spread ${resP}% over ${wks} weeks or pullbacks.`;
      h = "Existing holders: maintain core position.";
    } else if (bandKey === "caliente") {
      g = "Market is heated. Keep 100% in cash waiting for risk < 50.";
      h = "Existing holders: hold BTC, pause new buys.";
    } else if (bandKey === "sobrecompra") {
      g = "High-risk zone for fresh capital: keep 100% of new cash on the sidelines.";
      h = "Existing holders: consider trimming 5%–10% per tranche.";
    } else {
      g = "Cycle euphoria extreme: peak drawdown risk. Keep 100% cash protected.";
      h = "Existing holders: heavy de-risking zone (trim 15%–25% per tranche).";
    }
    if (cap.divergence_cut_applied) g += " (Today's entry halved due to >35 pt pillar spread.)";
    return { guidance: g, holder: h };
  }

  function locDcaAction(bandKey, effMult, divCut, fallback) {
    if (state.lang === "es") return cleanText(fallback);
    const map = {
      capitulacion: "Aggressive buy",
      acumulacion: "Boosted buy",
      neutra: "Standard DCA",
      caliente: "Pause buys & hold cash (0.0x)",
      sobrecompra: "Staged profit-taking (trim 5%–10%)",
      extremo_ciclo: "Heavy de-risking (trim 15%–25%)",
    };
    const base = map[bandKey] || cleanText(fallback);
    if (bandKey === "capitulacion" || bandKey === "acumulacion" || bandKey === "neutra") {
      return divCut ? `${base} halved by divergence (${effMult}x)` : `${base} (${effMult}x)`;
    }
    return base;
  }

  function buildBriefText(data) {
    if (state.lang === "es") {
      return cleanText(data.text_report)
        ? data.text_report
            .split("\n")
            .map((line) => line.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").trimStart())
            .join("\n")
        : "";
    }
    const { summary, dca, pillars } = data;
    const pl = pillars.power_law;
    const nu = pillars.nupl;
    const mo = pillars.momentum;
    const sp = pillars.spiral;
    const nuLine =
      nu.active && nu.score_int !== null
        ? `• Network profit (NUPL):  ${nu.score_int} / 100 -> NUPL ${nu.nupl_pct.toFixed(1)}% (${locNuplZone(nu.reading)})`
        : "• Network profit (NUPL):  N/A -> Fallback active (54% / 31% / 15%)";
    const lines = [
      `BTC WATCHER — ${locPhase(summary.band_key, summary.phase).toUpperCase()}`,
      `Date: ${data.date_utc} UTC | Spot: ${fmtUsd0.format(summary.price_usd)}`,
      "",
      `Risk score: ${summary.risk_score_int} / 100 (${locClimate(summary.band_key, summary.trend_veto, summary.climate_label)})`,
      `DCA action: ${locDcaAction(summary.band_key, dca.effective_multiplier, dca.divergence_cut_applied, dca.action_text)} -> ${fmtUsd0.format(dca.amount_usd)} (base: ${fmtUsd0.format(dca.base_usd)})`,
      `Consensus:  ${locAgreement(summary.dispersion, summary.high_divergence)} (max spread ${summary.dispersion_int} pts)`,
      "",
      `4-Pillar breakdown:`,
      `• Power Law OLS:          ${pl.score_int} / 100 -> "${locRainbow(pl.rainbow_band)}" (${pl.dist_fair_pct >= 0 ? "+" : ""}${pl.dist_fair_pct.toFixed(1)}% vs ${fmtUsd0.format(pl.fair_value_usd)})`,
      nuLine,
      `• Momentum (${mo.source}):       ${mo.score_int} / 100 -> Ref ${fmtUsd0.format(mo.ref_usd)} (${mo.dist_pct >= 0 ? "+" : ""}${mo.dist_pct.toFixed(1)}%)`,
      `• Halving spiral:         ${sp.score_int} / 100 -> ${sp.cycle_progress_pct.toFixed(1)}% of cycle (block #${fmtInt.format(sp.block_height)})`,
    ];
    if (summary.trend_veto) {
      lines.push("", `Weekly veto ACTIVE: last 2 Sunday closes below ${mo.source}. Bull euphoria blocked.`);
    }
    return lines.join("\n");
  }

  function renderAll(data) {
    applyStaticTranslations();
    const { summary, dca, pillars, sources } = data;
    const activeColor = meterColor(summary.risk_score);

    el("modelVersion").textContent = data.model_version;
    el("evalDateUtc").textContent = `${data.date_utc} · UTC`;

    // 240° Open Dial
    const clampedScore = Math.max(0, Math.min(100, summary.risk_score));
    const activeArc = el("dialActiveArc");
    activeArc.setAttribute("d", describeDialArc(0, Math.max(0.6, clampedScore)));
    activeArc.setAttribute("stroke", activeColor);

    const tipPos = dialPoint(clampedScore);
    const tipDot = el("dialTipDot");
    tipDot.setAttribute("cx", tipPos.x.toFixed(2));
    tipDot.setAttribute("cy", tipPos.y.toFixed(2));
    tipDot.setAttribute("fill", activeColor);

    const scoreNode = el("riskScoreInt");
    scoreNode.textContent = summary.risk_score_int;
    scoreNode.style.color = activeColor;

    el("phaseBanner").textContent = locPhase(summary.band_key, summary.phase);
    el("climateLabel").textContent = locClimate(summary.band_key, summary.trend_veto, summary.climate_label);

    // Borderless 4-metric strip (plain human language)
    el("btcPriceUsd").textContent = fmtUsd0.format(summary.price_usd);
    el("heroFairValue").textContent = fmtUsd0.format(pillars.power_law.fair_value_usd);

    let agreeWord = state.lang === "es" ? "Media" : "Medium";
    if (summary.high_divergence) agreeWord = state.lang === "es" ? "Baja" : "Low";
    else if (summary.dispersion <= 15) agreeWord = state.lang === "es" ? "Alta" : "High";
    el("dispersionNum").textContent = agreeWord;
    el("agreementBadge").textContent = state.lang === "es" ? "Certeza del puntaje" : "Score certainty";
    el("agreementDot").style.background = summary.high_divergence ? "#ef4444" : "#22c55e";

    el("vetoShortState").textContent = summary.trend_veto ? t("vetoOn") : t("vetoOff");
    el("vetoDot").style.background = summary.trend_veto ? "#f7931a" : "#22c55e";

    const checks = pillars.momentum.weekly_checks || [];
    if (checks.length > 0) {
      const sunTag = state.lang === "es" ? "Dom" : "Sun";
      const summaryChecks = checks
        .map((c) => `${sunTag} ${c.date.slice(5)}: ${fmtUsd0.format(c.close_usd)} vs ${fmtUsd0.format(c.ref_usd)}`)
        .join("  |  ");
      el("weeklyClosesInline").textContent =
        state.lang === "es"
          ? `Cierres semanales (${pillars.momentum.source}): ${summaryChecks}`
          : `Weekly closes (${pillars.momentum.source}): ${summaryChecks}`;
    } else {
      el("weeklyClosesInline").textContent = "";
    }

    syncAdvisorTabsUI();

    // Sincronización de fecha de compra DCA entre Capital hoy (Comprar hoy) y Ahorro mensual
    const todayYmd = todayLocalYmd();
    const dcaYmd = state.dcaDate || todayYmd;
    const deltaDays = diffCalendarDays(dcaYmd, todayYmd);
    const isDcaToday = deltaDays === 0;
    const shortDcaDate = formatShortDate(dcaYmd, state.lang);
    const dcaInputNode = el("dcaDateInput");
    if (dcaInputNode && document.activeElement !== dcaInputNode) {
      dcaInputNode.value = dcaYmd;
    }

    const dcaStatusDot = el("dcaDateStatusDot");
    const dcaStatusText = el("dcaDateStatusText");
    if (dcaStatusDot && dcaStatusText) {
      if (isDcaToday) {
        dcaStatusDot.style.background = "#22c55e";
        dcaStatusText.textContent =
          state.lang === "es" ? `Coincide con hoy (${shortDcaDate})` : `Matches today (${shortDcaDate})`;
      } else if (deltaDays > 0) {
        dcaStatusDot.style.background = "#f7931a";
        dcaStatusText.textContent =
          state.lang === "es"
            ? deltaDays === 1 ? "Mañana" : `En ${deltaDays} días (${shortDcaDate})`
            : deltaDays === 1 ? "Tomorrow" : `In ${deltaDays} days (${shortDcaDate})`;
      } else {
        const ago = Math.abs(deltaDays);
        dcaStatusDot.style.background = "#ef4444";
        dcaStatusText.textContent =
          state.lang === "es"
            ? ago === 1 ? "Venció ayer" : `Venció hace ${ago} días`
            : ago === 1 ? "1 day overdue" : `${ago} days overdue`;
      }
    }

    const cap = data.capital_plan;
    if (cap) {
      if (document.activeElement !== el("capitalAvailableInput")) {
        el("capitalAvailableInput").value = cap.available_usd;
      }
      el("capVerdictBanner").textContent = locVerdict(summary.band_key, cap.verdict_badge);
      el("capVerdictDot").style.background = cap.should_buy ? "#22c55e" : "#ef4444";

      el("capSplitBarBuy").style.width = `${cap.buy_now_pct}%`;
      el("capSplitBarBuy").style.background = cap.should_buy ? "#22c55e" : "#ef4444";

      const buyLabelNode = el("capBuyLabel");
      if (buyLabelNode) {
        if (isDcaToday) {
          buyLabelNode.textContent = t("lblBuyNow");
        } else if (deltaDays > 0) {
          buyLabelNode.textContent =
            state.lang === "es" ? `Comprar el ${shortDcaDate}` : `Buy on ${shortDcaDate}`;
        } else {
          buyLabelNode.textContent = t("lblBuyNow");
        }
      }

      el("capBuyPct").textContent = `${cap.buy_now_pct}%`;
      el("capReservePct").textContent = `${cap.reserve_pct}%`;
      el("capBuyUsd").textContent = fmtUsd2.format(cap.buy_now_usd);
      el("capBuyUsd").style.color = cap.buy_now_usd > 0 ? "#fafafa" : "#71717a";
      el("capReserveUsd").textContent = fmtUsd2.format(cap.reserve_usd);

      const capBuySubNode = el("capBuySub");
      capBuySubNode.classList.remove("alloc-note-match", "alloc-note-wait");
      if (!cap.should_buy) {
        capBuySubNode.textContent = isDcaToday
          ? state.lang === "es"
            ? "Fecha DCA hoy · Mejor esperar"
            : "DCA date is today · Wait"
          : t("noBuyNote");
      } else if (isDcaToday) {
        capBuySubNode.classList.add("alloc-note-match");
        capBuySubNode.textContent =
          state.lang === "es" ? `Coincide con tu DCA (${shortDcaDate})` : `Matches your DCA (${shortDcaDate})`;
      } else if (deltaDays > 0) {
        capBuySubNode.classList.add("alloc-note-wait");
        capBuySubNode.textContent =
          state.lang === "es"
            ? `En ${deltaDays} ${deltaDays === 1 ? "día" : "días"} · No coincide con hoy`
            : `In ${deltaDays} ${deltaDays === 1 ? "day" : "days"} · Not today`;
      } else {
        capBuySubNode.classList.add("alloc-note-wait");
        capBuySubNode.textContent =
          state.lang === "es"
            ? `Fecha DCA pasada (${shortDcaDate}) · Pulsa Hoy`
            : `Past DCA date (${shortDcaDate}) · Click Today`;
      }

      if (cap.should_buy && cap.tranche_weeks > 0 && cap.reserve_usd > 0) {
        const anchorYmd = deltaDays >= 0 ? dcaYmd : todayYmd;
        const nextDates = [];
        for (let w = 1; w <= Math.min(cap.tranche_weeks, 4); w++) {
          nextDates.push(formatShortDate(addDaysLocal(anchorYmd, w * 7), state.lang));
        }
        const datesPreview = nextDates.join(" · ");
        el("capWeeklyPlan").textContent =
          state.lang === "es"
            ? `${cap.tranche_weeks} compras de ${fmtUsd2.format(cap.weekly_tranche_usd)}/sem (${datesPreview})`
            : `${cap.tranche_weeks} buys of ${fmtUsd2.format(cap.weekly_tranche_usd)}/wk (${datesPreview})`;
      } else {
        el("capWeeklyPlan").textContent = t("liqNote");
      }
      const { guidance, holder } = locGuidance(cap, summary.band_key, summary.trend_veto);
      el("capGuidanceText").textContent = guidance;
      el("capHolderNote").textContent = holder;
    }

    // Periodic DCA mode
    if (document.activeElement !== el("dcaBaseInput")) {
      el("dcaBaseInput").value = dca.base_usd;
    }
    if (state.advisorMode === "capital" && cap) {
      el("dcaMultBadge").textContent =
        state.lang === "es"
          ? !cap.should_buy
            ? "0% hoy"
            : isDcaToday
            ? `${cap.buy_now_pct}% hoy · DCA hoy`
            : `${cap.buy_now_pct}% · ${shortDcaDate}`
          : !cap.should_buy
          ? "0% today"
          : isDcaToday
          ? `${cap.buy_now_pct}% today · DCA today`
          : `${cap.buy_now_pct}% · ${shortDcaDate}`;
    } else {
      el("dcaMultBadge").textContent = isDcaToday
        ? state.lang === "es"
          ? `${dca.effective_multiplier}x · Hoy`
          : `${dca.effective_multiplier}x · Today`
        : `${dca.effective_multiplier}x · ${shortDcaDate}`;
    }

    const periodicDot = el("periodicDateDot");
    const periodicVerdict = el("periodicDateVerdict");
    const nextMonthlyDate = formatShortDate(addMonthsLocal(dcaYmd, 1), state.lang);
    if (periodicDot && periodicVerdict) {
      if (isDcaToday) {
        if (dca.effective_multiplier > 0) {
          periodicDot.style.background = "#22c55e";
          periodicVerdict.textContent =
            state.lang === "es"
              ? `Hoy toca compra DCA (${shortDcaDate})`
              : `DCA buy day is today (${shortDcaDate})`;
        } else {
          periodicDot.style.background = "#ef4444";
          periodicVerdict.textContent =
            state.lang === "es"
              ? `Hoy toca fecha DCA (${shortDcaDate}), pero toca pausar`
              : `DCA date is today (${shortDcaDate}), pause buys`;
        }
      } else if (deltaDays > 0) {
        periodicDot.style.background = "#f7931a";
        periodicVerdict.textContent =
          state.lang === "es"
            ? `Próxima compra DCA: ${shortDcaDate} (en ${deltaDays} ${deltaDays === 1 ? "día" : "días"})`
            : `Next DCA buy: ${shortDcaDate} (in ${deltaDays} ${deltaDays === 1 ? "day" : "days"})`;
      } else {
        periodicDot.style.background = "#ef4444";
        periodicVerdict.textContent =
          state.lang === "es"
            ? `Compra DCA vencida (${shortDcaDate}) — pulsa "Hoy" si compras hoy`
            : `Overdue DCA buy (${shortDcaDate}) — click "Today" to execute`;
      }
    }

    el("dcaAmountUsd").textContent = fmtUsd2.format(dca.amount_usd);
    el("dcaActionText").textContent = locDcaAction(
      summary.band_key,
      dca.effective_multiplier,
      dca.divergence_cut_applied,
      dca.action_text
    );
    const nextNoteNode = el("dcaNextDateNote");
    if (nextNoteNode) {
      nextNoteNode.textContent = isDcaToday
        ? state.lang === "es"
          ? `Siguiente ciclo mensual estimado: ${nextMonthlyDate}`
          : `Next estimated monthly cycle: ${nextMonthlyDate}`
        : deltaDays > 0
        ? state.lang === "es"
          ? `Hoy no toca compra programada · Monto estimado para el ${shortDcaDate}`
          : `No scheduled buy today · Estimated amount for ${shortDcaDate}`
        : state.lang === "es"
        ? `Siguiente ciclo sugerido si compras hoy: ${formatShortDate(addMonthsLocal(todayYmd, 1), state.lang)}`
        : `Next cycle if bought today: ${formatShortDate(addMonthsLocal(todayYmd, 1), state.lang)}`;
    }

    const notesHtml = [];
    if (dca.divergence_cut_applied) {
      notesHtml.push(
        state.lang === "es"
          ? `<div>Recorte 50% por divergencia (${summary.dispersion_int} pts > 35): multiplicador ajustado de ${dca.raw_multiplier}x a ${dca.effective_multiplier}x.</div>`
          : `<div>50% divergence cut (${summary.dispersion_int} pts > 35): multiplier halved from ${dca.raw_multiplier}x to ${dca.effective_multiplier}x.</div>`
      );
    }
    if (summary.trend_veto) {
      notesHtml.push(
        state.lang === "es"
          ? `<div>Veto semanal activo: 2 domingos consecutivos bajo ${pillars.momentum.source}. Se bloquea lectura de euforia alcista.</div>`
          : `<div>Weekly veto active: 2 consecutive Sunday closes below ${pillars.momentum.source}. Bull euphoria classification blocked.</div>`
      );
    }
    el("operationalAlerts").innerHTML = notesHtml.join("");

    // History coverage
    el("historyCoverageHint").textContent =
      state.lang === "es"
        ? `Datos desde ${data.history_start_date.slice(0, 4)} · ${fmtInt.format(data.total_history_days)} días analizados`
        : `Data since ${data.history_start_date.slice(0, 4)} · ${fmtInt.format(data.total_history_days)} days analyzed`;

    // 4 Sensors grid (plain everyday language)
    const isEs = state.lang === "es";
    const pl = pillars.power_law;
    el("wPowerLaw").textContent = isEs ? `Peso ${Math.round(pl.weight_pct)}%` : `Weight ${Math.round(pl.weight_pct)}%`;
    el("sPowerLaw").textContent = pl.score_int;
    el("dotPowerLaw").style.background = meterColor(pl.score);
    el("barPowerLaw").style.width = `${pl.score}%`;
    el("barPowerLaw").style.background = meterColor(pl.score);
    el("pRainbowBand").textContent = isEs ? humanRainbowZone(pl.rainbow_band) : locRainbow(pl.rainbow_band);
    el("pZSigma").textContent = fmtUsd0.format(pl.fair_value_usd);
    const absFair = Math.abs(pl.dist_fair_pct).toFixed(0);
    el("pDistFair").textContent =
      pl.dist_fair_pct < -0.5
        ? isEs ? `${absFair}% más barato` : `${absFair}% cheaper`
        : pl.dist_fair_pct > 0.5
        ? isEs ? `${absFair}% más caro` : `${absFair}% pricier`
        : isEs ? "En su precio justo" : "At fair price";

    const nu = pillars.nupl;
    el("wNupl").textContent = nu.active
      ? isEs ? `Peso ${Math.round(nu.weight_pct)}%` : `Weight ${Math.round(nu.weight_pct)}%`
      : isEs ? "En pausa" : "Paused";
    el("sNupl").textContent = nu.active && nu.score_int !== null ? nu.score_int : "N/A";
    const nuCol = nu.active && nu.score !== null ? meterColor(nu.score) : "#52525b";
    el("dotNupl").style.background = nuCol;
    el("barNupl").style.width = `${nu.active && nu.score !== null ? nu.score : 0}%`;
    el("barNupl").style.background = nuCol;
    if (nu.nupl_pct === null) {
      el("pNuplPct").textContent = isEs ? "Sin datos hoy" : "No data";
    } else if (Math.abs(nu.nupl_pct) < 3) {
      el("pNuplPct").textContent = isEs
        ? `Casi en cero (${nu.nupl_pct >= 0 ? "+" : ""}${nu.nupl_pct.toFixed(1)}%)`
        : `Near zero (${nu.nupl_pct >= 0 ? "+" : ""}${nu.nupl_pct.toFixed(1)}%)`;
    } else if (nu.nupl_pct < 0) {
      el("pNuplPct").textContent = isEs ? `En pérdidas (${nu.nupl_pct.toFixed(1)}%)` : `At a loss (${nu.nupl_pct.toFixed(1)}%)`;
    } else {
      el("pNuplPct").textContent = isEs ? `Ganando (+${nu.nupl_pct.toFixed(0)}%)` : `In profit (+${nu.nupl_pct.toFixed(0)}%)`;
    }
    el("pNuplZone").textContent = isEs
      ? humanNuplMood(nu.nupl_pct)
      : nu.nupl_pct === null ? "No data" : nu.nupl_pct < 0 ? "Fear (net loss)" : nu.nupl_pct < 15 ? "Calm (no euphoria)" : nu.nupl_pct < 45 ? "Healthy optimism" : nu.nupl_pct < 68 ? "Large profits" : "High euphoria";
    el("pNuplSource").textContent = isEs
      ? humanSellPressure(nu.score)
      : nu.score === null ? "Disabled" : nu.score < 25 ? "Very low" : nu.score < 60 ? "Moderate" : nu.score < 80 ? "High" : "Very high";

    const mo = pillars.momentum;
    el("wMomentum").textContent = isEs ? `Peso ${Math.round(mo.weight_pct)}%` : `Weight ${Math.round(mo.weight_pct)}%`;
    el("sMomentum").textContent = mo.score_int;
    el("dotMomentum").style.background = meterColor(mo.score);
    el("barMomentum").style.width = `${mo.score}%`;
    el("barMomentum").style.background = meterColor(mo.score);
    el("pMomSourceChip").textContent = mo.source;
    const momLblNode = el("pMomRefLabel");
    if (momLblNode) {
      momLblNode.textContent = mo.source === "MM200"
        ? isEs ? "Promedio 200 días" : "200-day average"
        : isEs ? "Costo últimos 5 meses" : "5-month cost basis";
    }
    el("pMomRefUsd").textContent = fmtUsd0.format(mo.ref_usd);
    const absMom = Math.abs(mo.dist_pct).toFixed(0);
    el("pMomDistPct").textContent =
      mo.dist_pct < -0.5
        ? isEs ? `${absMom}% por debajo` : `${absMom}% below avg`
        : mo.dist_pct > 0.5
        ? isEs ? `${absMom}% por encima` : `${absMom}% above avg`
        : isEs ? "Igual al promedio" : "At average";
    el("pMomSourceFull").textContent =
      mo.score < 30
        ? isEs ? "Mercado frío" : "Cool market"
        : mo.score < 68
        ? isEs ? "Ritmo normal" : "Normal pace"
        : isEs ? "Recalentado" : "Overheated";

    const sp = pillars.spiral;
    el("wSpiral").textContent = isEs ? `Peso ${Math.round(sp.weight_pct)}%` : `Weight ${Math.round(sp.weight_pct)}%`;
    el("sSpiral").textContent = sp.score_int;
    el("dotSpiral").style.background = meterColor(sp.score);
    el("barSpiral").style.width = `${sp.score}%`;
    el("barSpiral").style.background = meterColor(sp.score);
    el("heroBlockHeight").textContent = `#${fmtInt.format(sp.block_height)}`;
    const pctRound = sp.cycle_progress_pct.toFixed(0);
    const yrNum = Math.min(4, Math.max(1, Math.floor((sp.approx_days_since_halving || 0) / 365.25) + 1));
    if (isEs) {
      const stg = humanCycleStage(sp.cycle_progress_pct, sp.approx_days_since_halving);
      el("pCyclePctChip").textContent = `${stg} (${pctRound}%)`;
      el("pEpochDays").textContent = `Hace ${formatHumanDurationDays(sp.approx_days_since_halving)}`;
      el("pNextHalvingDays").textContent = `En ${formatHumanDurationDays(sp.approx_days_to_next_halving)}`;
    } else {
      const stgEn = sp.cycle_progress_pct < 15 ? "Early phase" : sp.cycle_progress_pct < 42 ? "Bull expansion" : sp.cycle_progress_pct < 62 ? "Cooldown" : sp.cycle_progress_pct < 88 ? "Bear trough" : "Pre-Halving";
      el("pCyclePctChip").textContent = `Yr ${yrNum}/4 · ${stgEn} (${pctRound}%)`;
      const mAgo = Math.round(sp.approx_days_since_halving / 30.44);
      const mRem = Math.round(sp.approx_days_to_next_halving / 30.44);
      el("pEpochDays").textContent = mAgo >= 12 ? `~${Math.floor(mAgo / 12)}y ${mAgo % 12}m ago` : `~${mAgo}m ago`;
      el("pNextHalvingDays").textContent = mRem >= 12 ? `In ~${Math.floor(mRem / 12)}y ${mRem % 12}m` : `In ~${mRem}m`;
    }

    renderMasterBandsTable(data);
    renderSpiralClock(sp);
    const jPriceInit = el("journalPriceInput");
    const jDateInit = el("journalDateInput");
    if (jPriceInit && !jPriceInit.value && document.activeElement !== jPriceInit && !state.editingJournalId) {
      const refPrice = lookupHistoricalBtcPrice(jDateInit ? jDateInit.value : todayYmd);
      if (refPrice) jPriceInit.value = String(Math.round(refPrice));
    }
    renderDcaJournal();
    updateJournalBtcPreview();

    el("textReportPre").textContent = buildBriefText(data);

    const logs = data.local_log || [];
    el("localLogCount").textContent = `${logs.length} ${t("rowsWord")}`;
    el("localHistoryTable").querySelector("tbody").innerHTML = logs
      .map((r) => {
        const p = r.price_usd ? fmtUsd0.format(parseFloat(r.price_usd)) : "--";
        const sc = r.risk_score ? Math.round(parseFloat(r.risk_score)) : "--";
        return `<tr>
          <td>${r.date_utc || "--"}</td>
          <td>${p}</td>
          <td>${sc} / 100</td>
          <td>${cleanText(r.dca_phase) || "--"}</td>
        </tr>`;
      })
      .join("");
  }

  function syncAdvisorTabsUI() {
    const isCap = state.advisorMode === "capital";
    el("panelCapitalMode").classList.toggle("hidden", !isCap);
    el("panelPeriodicMode").classList.toggle("hidden", isCap);
    for (const btn of el("advisorModeTabs").querySelectorAll(".seg-tab")) {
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
        state.lang === "es" ? "Zonas de riesgo y decisión" : "Risk zones & decisions";
      thead.innerHTML =
        state.lang === "es"
          ? `<tr><th>Riesgo</th><th>Fase</th><th>Decisión</th></tr>`
          : `<tr><th>Risk</th><th>Phase</th><th>Decision</th></tr>`;
      tbody.innerHTML = dca.bands_table
        .map((b) => {
          const cls = b.is_active ? 'class="active-band-row"' : "";
          const shortDec = locVerdict(b.key, b.cap_verdict).split("—")[0].trim();
          return `<tr ${cls}>
            <td>${b.range_label}</td>
            <td>${locPhase(b.key, b.phase)}</td>
            <td>${shortDec}</td>
          </tr>`;
        })
        .join("");
    } else {
      titleNode.textContent =
        state.lang === "es" ? "Zonas de riesgo (Ahorro mensual)" : "Risk zones (Monthly DCA)";
      thead.innerHTML =
        state.lang === "es"
          ? `<tr><th>Riesgo</th><th>Fase</th><th>Mult.</th><th>Regla</th></tr>`
          : `<tr><th>Risk</th><th>Phase</th><th>Mult.</th><th>Rule</th></tr>`;
      tbody.innerHTML = dca.bands_table
        .map((b) => {
          const cls = b.is_active ? 'class="active-band-row"' : "";
          return `<tr ${cls}>
            <td>${b.range_label}</td>
            <td>${locPhase(b.key, b.phase)}</td>
            <td>${b.effective_multiplier}x</td>
            <td>${locDcaAction(b.key, b.effective_multiplier, b.effective_multiplier !== b.base_multiplier, b.action_text)}</td>
          </tr>`;
        })
        .join("");
    }
  }

  function renderSpiralClock(sp) {
    const cx = 60;
    const cy = 60;
    const r = 46;
    const circ = 2 * Math.PI * r;
    const progFrac = Math.max(0, Math.min(1, sp.cycle_progress_pct / 100));
    el("spiralProgressCircle").setAttribute("stroke-dasharray", `${(progFrac * circ).toFixed(1)} ${circ.toFixed(1)}`);
    el("spiralCenterPct").textContent = `${sp.cycle_progress_pct.toFixed(1)}%`;

    function posOnRing(frac) {
      const theta = -Math.PI / 2 + frac * 2 * Math.PI;
      return { x: cx + r * Math.cos(theta), y: cy + r * Math.sin(theta) };
    }

    const peakPos = posOnRing(sp.peak_progress_pct / 100);
    el("spiralPeakMarker").setAttribute("cx", peakPos.x.toFixed(1));
    el("spiralPeakMarker").setAttribute("cy", peakPos.y.toFixed(1));

    const troughPos = posOnRing(sp.trough_progress_pct / 100);
    el("spiralTroughMarker").setAttribute("cx", troughPos.x.toFixed(1));
    el("spiralTroughMarker").setAttribute("cy", troughPos.y.toFixed(1));

    const currPos = posOnRing(progFrac);
    el("spiralCurrentMarker").setAttribute("cx", currPos.x.toFixed(1));
    el("spiralCurrentMarker").setAttribute("cy", currPos.y.toFixed(1));

    el("spiralNarrative").textContent =
      state.lang === "es"
        ? `Bloque #${fmtInt.format(sp.block_height)} (${fmtInt.format(sp.blocks_into_cycle)} de 210,000). Techo estadístico en ${sp.peak_progress_pct}% (rojo) y zona de suelo en ${sp.trough_progress_pct}% (verde).`
        : `Block #${fmtInt.format(sp.block_height)} (${fmtInt.format(sp.blocks_into_cycle)} of 210,000). Statistical peak at ${sp.peak_progress_pct}% (red) and trough zone at ${sp.trough_progress_pct}% (green).`;
  }

  /* ================== SWISS MINIMALIST 1200x675 X SHARE CARD PNG ================== */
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
    const font = '"Satoshi", -apple-system, "Segoe UI", sans-serif';

    // Matte obsidian Swiss background
    ctx.fillStyle = "#080809";
    ctx.fillRect(0, 0, W, H);

    // Top bar
    ctx.textAlign = "left";
    ctx.fillStyle = "#f7931a";
    ctx.font = `400 22px ${font}`;
    ctx.fillText("₿", 52, 64);

    ctx.fillStyle = "#fafafa";
    ctx.font = `400 22px ${font}`;
    ctx.fillText("BTC Watcher", 74, 64);

    ctx.fillStyle = "#71717a";
    ctx.font = `300 17px ${font}`;
    ctx.fillText(ver, 212, 64);

    // Date capsule top-right
    roundRect(ctx, W - 234, 38, 182, 34, 17);
    ctx.fillStyle = "#111113";
    ctx.fill();
    ctx.strokeStyle = "#1f1f23";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#d4d4d8";
    ctx.font = `300 14px ${font}`;
    ctx.textAlign = "center";
    ctx.fillText(`${dateUtc} · UTC`, W - 143, 60);

    // Left surface card: 240° Open Dial + 4 telemetry strip
    roundRect(ctx, 52, 94, 526, 496, 14);
    ctx.fillStyle = "#111113";
    ctx.fill();
    ctx.strokeStyle = "#1f1f23";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#71717a";
    ctx.font = `300 14px ${font}`;
    ctx.fillText(t("riskLabel"), 80, 128);

    const dCx = 315;
    const dCy = 294;
    const dR = 118;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const score = Math.max(0, Math.min(100, summary.risk_score));
    const col = meterColor(score);

    // Radial ticks
    for (let sc = 0; sc <= 100; sc += 10) {
      const isMaj = sc === 0 || sc === 20 || sc === 50 || sc === 70 || sc === 100;
      const rad = toRad(DIAL_START_DEG + (sc / 100) * DIAL_SWEEP_DEG);
      const rIn = dR + 11;
      const rOut = dR + (isMaj ? 19 : 15);
      ctx.beginPath();
      ctx.moveTo(dCx + rIn * Math.cos(rad), dCy + rIn * Math.sin(rad));
      ctx.lineTo(dCx + rOut * Math.cos(rad), dCy + rOut * Math.sin(rad));
      ctx.strokeStyle = sc === 20 ? "#22c55e" : sc === 70 ? "#ef4444" : "#27272a";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Track arc
    ctx.lineCap = "round";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(dCx, dCy, dR, toRad(150), toRad(390));
    ctx.strokeStyle = "#1e1e22";
    ctx.stroke();

    // Green 0-20 zone & redline 70-100 zone
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.arc(dCx, dCy, dR, toRad(150), toRad(150 + 0.2 * 240));
    ctx.strokeStyle = "rgba(34, 197, 94, 0.30)";
    ctx.stroke();

    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(dCx, dCy, dR, toRad(150 + 0.7 * 240), toRad(390));
    ctx.strokeStyle = "rgba(239, 68, 68, 0.48)";
    ctx.stroke();

    // Active progress arc + tip dot
    const endDeg = 150 + (Math.max(0.8, score) / 100) * 240;
    ctx.beginPath();
    ctx.arc(dCx, dCy, dR, toRad(150), toRad(endDeg));
    ctx.strokeStyle = col;
    ctx.stroke();

    const tipRad = toRad(150 + (score / 100) * 240);
    ctx.beginPath();
    ctx.arc(dCx + dR * Math.cos(tipRad), dCy + dR * Math.sin(tipRad), 5.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();

    // Ultralight score readout
    ctx.textAlign = "center";
    ctx.fillStyle = col;
    ctx.font = `200 84px ${font}`;
    ctx.fillText(`${summary.risk_score_int}`, dCx, 314);
    ctx.fillStyle = "#71717a";
    ctx.font = `300 16px ${font}`;
    ctx.fillText("/ 100", dCx, 342);

    ctx.fillStyle = "#fafafa";
    ctx.font = `400 19px ${font}`;
    ctx.fillText(locPhase(summary.band_key, summary.phase), dCx, 412);
    ctx.fillStyle = "#71717a";
    ctx.font = `300 14px ${font}`;
    ctx.fillText(locClimate(summary.band_key, summary.trend_veto, summary.climate_label), dCx, 438);

    // Bottom borderless telemetry strip on left card
    const stripY = 516;
    const cols = [
      { val: fmtUsd0.format(summary.price_usd), lbl: state.lang === "es" ? "Precio spot" : "Spot price", dot: "#f7931a" },
      { val: fmtUsd0.format(pillars.power_law.fair_value_usd), lbl: state.lang === "es" ? "Valor justo OLS" : "OLS fair value", dot: "#71717a" },
      { val: summary.trend_veto ? t("vetoOn") : t("vetoOff"), lbl: t("lblVeto"), dot: summary.trend_veto ? "#f7931a" : "#22c55e" },
    ];
    cols.forEach((c, idx) => {
      const x = 82 + idx * 164;
      ctx.textAlign = "left";
      ctx.fillStyle = "#fafafa";
      ctx.font = `200 26px ${font}`;
      ctx.fillText(c.val, x, stripY);
      ctx.beginPath();
      ctx.arc(x + 4, stripY + 20, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = c.dot;
      ctx.fill();
      ctx.fillStyle = "#71717a";
      ctx.font = `300 13px ${font}`;
      ctx.fillText(c.lbl, x + 13, stripY + 24);
    });

    // Right surface card: 4 Sensors + Verdict
    roundRect(ctx, 602, 94, 546, 496, 14);
    ctx.fillStyle = "#111113";
    ctx.fill();
    ctx.strokeStyle = "#1f1f23";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#71717a";
    ctx.font = `300 14px ${font}`;
    ctx.fillText(
      state.lang === "es" ? "Indicadores causales (0–100 · cero sesgo de futuro)" : "Causal indicators (0–100 · zero look-ahead bias)",
      632,
      128
    );

    const rows = [
      {
        name: "Power Law · Rainbow (35%)",
        val: pillars.power_law.score_int,
        sub: `${locRainbow(pillars.power_law.rainbow_band)} · ${pillars.power_law.dist_fair_pct >= 0 ? "+" : ""}${pillars.power_law.dist_fair_pct.toFixed(0)}%`,
      },
      {
        name: state.lang === "es" ? "NUPL · Red on-chain (35%)" : "NUPL · On-chain (35%)",
        val: pillars.nupl.active && pillars.nupl.score_int !== null ? pillars.nupl.score_int : null,
        sub: pillars.nupl.nupl_pct !== null ? `NUPL ${pillars.nupl.nupl_pct.toFixed(1)}%` : "Fallback",
      },
      {
        name: `Momentum · ${pillars.momentum.source} (20%)`,
        val: pillars.momentum.score_int,
        sub: `Ref ${fmtUsd0.format(pillars.momentum.ref_usd)} · ${pillars.momentum.dist_pct >= 0 ? "+" : ""}${pillars.momentum.dist_pct.toFixed(0)}%`,
      },
      {
        name: state.lang === "es" ? "Ciclo Halving (10%)" : "Halving Cycle (10%)",
        val: pillars.spiral.score_int,
        sub: `${pillars.spiral.cycle_progress_pct.toFixed(1)}% · #${fmtInt.format(pillars.spiral.block_height)}`,
      },
    ];

    let ry = 178;
    for (const pr of rows) {
      const pCol = pr.val !== null ? meterColor(pr.val) : "#52525b";
      ctx.beginPath();
      ctx.arc(637, ry - 5, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = pCol;
      ctx.fill();

      ctx.textAlign = "left";
      ctx.fillStyle = "#fafafa";
      ctx.font = `350 16px ${font}`;
      ctx.fillText(pr.name, 650, ry);

      ctx.textAlign = "right";
      ctx.fillStyle = "#71717a";
      ctx.font = `300 14px ${font}`;
      ctx.fillText(pr.sub, 1054, ry);

      ctx.fillStyle = pCol;
      ctx.font = `200 22px ${font}`;
      ctx.fillText(pr.val !== null ? `${pr.val}` : "N/A", 1116, ry);

      // 2px hairline progress bar
      ctx.fillStyle = "#1f1f23";
      ctx.fillRect(632, ry + 14, 484, 2);
      if (pr.val !== null) {
        ctx.fillStyle = pCol;
        ctx.fillRect(632, ry + 14, Math.max(8, (484 * pr.val) / 100), 2);
      }
      ry += 68;
    }

    // Minimal verdict divider & copy
    ctx.fillStyle = "#1f1f23";
    ctx.fillRect(632, 456, 484, 1);

    const vCol = cap && cap.should_buy ? "#22c55e" : "#ef4444";
    ctx.beginPath();
    ctx.arc(638, 492, 4, 0, Math.PI * 2);
    ctx.fillStyle = vCol;
    ctx.fill();

    ctx.textAlign = "left";
    ctx.fillStyle = "#fafafa";
    ctx.font = `400 20px ${font}`;
    ctx.fillText(cap ? locVerdict(summary.band_key, cap.verdict_badge) : "", 652, 499);

    const vSub = cap
      ? cap.should_buy
        ? state.lang === "es"
          ? `Asignación sugerida: ${cap.buy_now_pct}% hoy + ${cap.reserve_pct}% en ${cap.tranche_weeks} tramos semanales`
          : `Suggested split: ${cap.buy_now_pct}% today + ${cap.reserve_pct}% across ${cap.tranche_weeks} weekly tranches`
        : state.lang === "es"
        ? "Asignación sugerida: 0% hoy · 100% en reserva de liquidez"
        : "Suggested split: 0% today · 100% in cash reserve"
      : "";
    ctx.fillStyle = "#a1a1aa";
    ctx.font = `300 15px ${font}`;
    ctx.fillText(vSub, 632, 530);

    ctx.fillStyle = "#71717a";
    ctx.font = `300 13px ${font}`;
    ctx.fillText(
      `${locAgreement(summary.dispersion, summary.high_divergence)} (${summary.dispersion_int} pts)  ·  ${
        state.lang === "es" ? "Actualizado diario gratis en GitHub Pages" : "Auto-updated daily on GitHub Pages"
      }`,
      632,
      558
    );

    // Footer bar
    ctx.textAlign = "left";
    ctx.fillStyle = "#71717a";
    ctx.font = `300 14px ${font}`;
    ctx.fillText("Source-Available (PolyForm Shield)  ·  elcanelovzla.github.io/btc-watcher", 52, 634);

    ctx.textAlign = "right";
    ctx.fillStyle = "#f7931a";
    ctx.font = `400 15px ${font}`;
    ctx.fillText("@ElCaneloVZLA", W - 52, 634);

    const link = document.createElement("a");
    link.download = `btc-watcher-card-${dateUtc}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast(t("cardToast"));
  }

  function lookupHistoricalBtcPrice(ymd) {
    if (!state.payload) return null;
    const spot = state.payload.summary ? state.payload.summary.price_usd : null;
    if (!ymd) return spot;
    if (ymd >= (state.payload.date_utc || "")) return spot;
    const s = state.payload.series;
    if (!s || !Array.isArray(s.dates) || !Array.isArray(s.price_usd) || s.dates.length === 0) return spot;

    // Búsqueda binaria sobre fechas ordenadas ascendentemente
    let lo = 0;
    let hi = s.dates.length - 1;
    let best = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (s.dates[mid] === ymd) {
        best = mid;
        break;
      }
      if (s.dates[mid] < ymd) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    if (best >= 0 && s.price_usd[best] > 0) return Math.round(s.price_usd[best] * 100) / 100;
    return spot;
  }

  function escapeHtml(raw) {
    return String(raw || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function sortJournalEntries(entries, mode = "date-desc") {
    const asc = mode === "date-asc";
    return [...entries].sort((a, b) => {
      if (a.date !== b.date) {
        return asc ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date);
      }
      return asc
        ? String(a.id || "").localeCompare(String(b.id || ""))
        : String(b.id || "").localeCompare(String(a.id || ""));
    });
  }

  async function persistDcaJournal(entries, { applyAutoSort = true } = {}) {
    const nextList =
      applyAutoSort && state.journalSortMode !== "manual"
        ? sortJournalEntries(entries, state.journalSortMode)
        : [...entries];
    state.journalEntries = nextList;
    try {
      localStorage.setItem(STORAGE_JOURNAL_KEY, JSON.stringify(nextList));
    } catch (_) {}

    if (isLocalhost() && !state.isStaticMode) {
      try {
        const resp = await fetch("/api/dca-journal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ entries: nextList }),
        });
        if (resp.ok) {
          const data = await resp.json();
          if (Array.isArray(data.entries)) {
            state.journalEntries = data.entries;
            try {
              localStorage.setItem(STORAGE_JOURNAL_KEY, JSON.stringify(data.entries));
            } catch (_) {}
          }
        }
      } catch (_) {}
    }
    renderDcaJournal();
  }

  function detectOrderMode(entries) {
    if (!entries || entries.length < 2) return "date-desc";
    let isDesc = true;
    let isAsc = true;
    for (let i = 1; i < entries.length; i++) {
      if (entries[i - 1].date < entries[i].date) isDesc = false;
      if (entries[i - 1].date > entries[i].date) isAsc = false;
    }
    if (isDesc) return "date-desc";
    if (isAsc) return "date-asc";
    return "manual";
  }

  async function moveJournalEntry(entryId, delta) {
    const list = [...state.journalEntries];
    const idx = list.findIndex((e) => e.id === entryId);
    if (idx < 0) return;
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);
    state.journalSortMode = "manual";
    await persistDcaJournal(list, { applyAutoSort: false });
  }

  async function reorderJournalByIds(sourceId, targetId) {
    if (!sourceId || !targetId || sourceId === targetId) return;
    const list = [...state.journalEntries];
    const fromIdx = list.findIndex((e) => e.id === sourceId);
    const toIdx = list.findIndex((e) => e.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    state.journalSortMode = "manual";
    await persistDcaJournal(list, { applyAutoSort: false });
  }

  async function toggleSortJournalByDate() {
    if (state.journalSortMode === "date-desc") {
      state.journalSortMode = "date-asc";
    } else {
      state.journalSortMode = "date-desc";
    }
    await persistDcaJournal(state.journalEntries, { applyAutoSort: true });
  }

  async function syncJournalFromServer() {
    if (!isLocalhost() || state.journalLoadedFromServer) return;
    state.journalLoadedFromServer = true;
    try {
      const resp = await fetch("/api/dca-journal", { cache: "no-store" });
      if (!resp.ok) return;
      const data = await resp.json();
      if (!Array.isArray(data.entries)) return;
      if (data.entries.length > 0) {
        state.journalEntries = [...data.entries];
        state.journalSortMode = detectOrderMode(state.journalEntries);
        try {
          localStorage.setItem(STORAGE_JOURNAL_KEY, JSON.stringify(state.journalEntries));
        } catch (_) {}
        renderDcaJournal();
      } else if (state.journalEntries.length > 0) {
        // Migra entradas previas de localStorage al archivo privado en disco
        await persistDcaJournal(state.journalEntries, { applyAutoSort: false });
      }
    } catch (_) {}
  }

  function updateJournalBtcPreview() {
    const prevNode = el("journalBtcPreview");
    if (!prevNode) return;
    const usd = parseFloat(el("journalUsdInput") && el("journalUsdInput").value);
    const price = parseFloat(el("journalPriceInput") && el("journalPriceInput").value);
    const dateVal = el("journalDateInput") && el("journalDateInput").value;
    const isEs = state.lang === "es";

    if (usd > 0 && price > 0) {
      const btc = usd / price;
      const histP = lookupHistoricalBtcPrice(dateVal);
      const histHint =
        histP && dateVal
          ? isEs
            ? ` · Ref. BTC (${formatShortDate(dateVal, "es")}): ${fmtUsd0.format(histP)}`
            : ` · BTC ref (${formatShortDate(dateVal, "en")}): ${fmtUsd0.format(histP)}`
          : "";
      prevNode.textContent = isEs
        ? `Equivale a ${btc.toFixed(6)} BTC${histHint}`
        : `Equals ${btc.toFixed(6)} BTC${histHint}`;
    } else if (dateVal) {
      const histP = lookupHistoricalBtcPrice(dateVal);
      prevNode.textContent = histP
        ? isEs
          ? `Precio histórico BTC el ${dateVal}: ${fmtUsd0.format(histP)} (puedes ajustarlo a tu precio exacto)`
          : `Historical BTC price on ${dateVal}: ${fmtUsd0.format(histP)} (editable to your exact fill)`
        : "—";
    } else {
      prevNode.textContent = "—";
    }
  }

  function resetJournalForm() {
    state.editingJournalId = null;
    const dateEl = el("journalDateInput");
    const usdEl = el("journalUsdInput");
    const priceEl = el("journalPriceInput");
    const noteEl = el("journalNoteInput");
    const saveBtn = el("btnJournalSave");
    const cancelBtn = el("btnJournalCancel");

    const defDate = state.dcaDate || todayLocalYmd();
    if (dateEl) dateEl.value = defDate;
    if (usdEl) usdEl.value = "";
    if (priceEl) {
      const refP = lookupHistoricalBtcPrice(defDate);
      priceEl.value = refP ? String(Math.round(refP)) : "";
    }
    if (noteEl) noteEl.value = "";
    if (saveBtn) saveBtn.textContent = t("jAddBtn");
    if (cancelBtn) cancelBtn.classList.add("hidden");
    updateJournalBtcPreview();
    renderDcaJournal();
  }

  function startEditJournalEntry(entryId) {
    const found = state.journalEntries.find((e) => e.id === entryId);
    if (!found) return;
    state.editingJournalId = found.id;
    el("journalDateInput").value = found.date;
    el("journalUsdInput").value = String(found.usd);
    el("journalPriceInput").value = String(found.price_usd);
    el("journalNoteInput").value = found.note || "";
    el("btnJournalSave").textContent = t("jSaveBtn");
    el("btnJournalCancel").classList.remove("hidden");
    updateJournalBtcPreview();
    renderDcaJournal();
    el("journalUsdInput").focus();
  }

  function fillTodayPurchaseIntoForm() {
    state.editingJournalId = null;
    const today = todayLocalYmd();
    const spot = state.payload && state.payload.summary ? state.payload.summary.price_usd : null;
    let suggestedUsd = "";
    if (state.payload) {
      if (state.advisorMode === "capital" && state.payload.capital_plan && state.payload.capital_plan.buy_now_usd > 0) {
        suggestedUsd = String(state.payload.capital_plan.buy_now_usd);
      } else if (state.payload.dca && state.payload.dca.amount_usd > 0) {
        suggestedUsd = String(state.payload.dca.amount_usd);
      }
    }
    el("journalDateInput").value = today;
    el("journalUsdInput").value = suggestedUsd;
    el("journalPriceInput").value = spot ? String(Math.round(spot * 100) / 100) : "";
    el("journalNoteInput").value =
      state.lang === "es"
        ? state.advisorMode === "capital" ? "Compra hoy" : "Compra DCA"
        : state.advisorMode === "capital" ? "Today's buy" : "DCA buy";
    el("btnJournalSave").textContent = t("jAddBtn");
    el("btnJournalCancel").classList.add("hidden");
    updateJournalBtcPreview();
    el("journalUsdInput").focus();
  }

  function exportJournalCsv() {
    const header = "date,usd,price_usd,btc,note";
    const lines = state.journalEntries.map((e) => {
      const safeNote = String(e.note || "").replace(/"/g, '""');
      return `${e.date},${e.usd},${e.price_usd},${e.btc},"${safeNote}"`;
    });
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mi_bitacora_dca.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importJournalCsvText(text) {
    const lines = String(text || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const imported = [];
    for (let i = 0; i < lines.length; i++) {
      const sep = lines[i].includes(";") && !lines[i].includes(",") ? ";" : ",";
      const cols = lines[i].split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
      const rawDate = cols[0] || "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) continue;
      const usd = parseFloat(cols[1]);
      let priceUsd = parseFloat(cols[2]);
      if (!(priceUsd > 0)) {
        const hist = lookupHistoricalBtcPrice(rawDate);
        priceUsd = hist || 0;
      }
      if (!(usd > 0) || !(priceUsd > 0)) continue;
      const btc = cols[3] && parseFloat(cols[3]) > 0 ? parseFloat(cols[3]) : usd / priceUsd;
      const note = cols.slice(4).join(" ").trim().slice(0, 120);
      imported.push({
        id: `imp-${rawDate}-${Date.now()}-${i}`,
        date: rawDate,
        usd: Math.round(usd * 100) / 100,
        price_usd: Math.round(priceUsd * 100) / 100,
        btc: Math.round(btc * 1e8) / 1e8,
        note,
      });
    }

    if (imported.length > 0) {
      persistDcaJournal([...state.journalEntries, ...imported]);
      showToast(`${t("jImportedToast")} (+${imported.length})`);
    }
  }

  function renderDcaJournal() {
    const table = el("dcaJournalTable");
    if (!table) return;
    const tbody = table.querySelector("tbody");
    const entries = state.journalEntries || [];
    const spot = state.payload && state.payload.summary ? state.payload.summary.price_usd : null;
    const isEs = state.lang === "es";

    let totalUsd = 0;
    let totalBtc = 0;
    for (const e of entries) {
      totalUsd += Number(e.usd) || 0;
      totalBtc += Number(e.btc) || 0;
    }

    el("jTotalInvested").textContent = fmtUsd2.format(totalUsd);
    el("jTotalBtc").textContent = `${totalBtc.toFixed(5)} BTC`;
    el("jAvgPrice").textContent = totalBtc > 0 ? fmtUsd0.format(totalUsd / totalBtc) : "--";

    const valNode = el("jCurrentVal");
    const pnlNode = el("jPnlPct");
    const dotNode = el("jPnlDot");
    if (totalBtc > 0 && spot) {
      const curVal = totalBtc * spot;
      const pnlPct = totalUsd > 0 ? ((curVal - totalUsd) / totalUsd) * 100 : 0;
      valNode.textContent = fmtUsd2.format(curVal);
      pnlNode.textContent = `${pnlPct >= 0 ? "+" : ""}${pnlPct.toFixed(1)}%`;
      const col = pnlPct >= 0 ? "#22c55e" : "#ef4444";
      pnlNode.style.color = col;
      dotNode.style.background = col;
    } else {
      valNode.textContent = "$0";
      pnlNode.textContent = "";
      dotNode.style.background = "#52525b";
    }

    const countEl = el("journalCountLabel");
    if (countEl) {
      countEl.textContent = isEs
        ? `${entries.length} ${entries.length === 1 ? "compra" : "compras"}`
        : `${entries.length} ${entries.length === 1 ? "buy" : "buys"}`;
    }

    const saveBtn = el("btnJournalSave");
    if (saveBtn) {
      saveBtn.textContent = state.editingJournalId ? t("jSaveBtn") : t("jAddBtn");
    }

    const sortBtn = el("btnSortJournalDate");
    const sortInd = el("jDateSortIndicator");
    if (sortBtn) {
      const baseLbl = t("jSortDate");
      if (state.journalSortMode === "date-desc") {
        sortBtn.textContent = `${baseLbl} ↓`;
        sortBtn.classList.add("pill-sort-active");
      } else if (state.journalSortMode === "date-asc") {
        sortBtn.textContent = `${baseLbl} ↑`;
        sortBtn.classList.add("pill-sort-active");
      } else {
        sortBtn.textContent = isEs ? "Acomodar por fecha" : "Auto-sort by date";
        sortBtn.classList.remove("pill-sort-active");
      }
    }
    if (sortInd) {
      sortInd.textContent =
        state.journalSortMode === "date-desc" ? "↓" : state.journalSortMode === "date-asc" ? "↑" : "↕";
    }

    if (entries.length === 0) {
      tbody.innerHTML = `<tr class="journal-empty-row"><td colspan="6">${escapeHtml(t("jEmpty"))}</td></tr>`;
      return;
    }

    const upLabel = isEs ? "Subir" : "Move up";
    const downLabel = isEs ? "Bajar" : "Move down";
    tbody.innerHTML = entries
      .map((e, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === entries.length - 1;
        const clsList = ["journal-draggable"];
        if (e.id === state.editingJournalId) clsList.push("editing-journal-row");
        return `<tr class="${clsList.join(" ")}" draggable="true" data-j-row="${escapeHtml(e.id)}">
          <td>${escapeHtml(e.date)}</td>
          <td>${fmtUsd2.format(e.usd)}</td>
          <td>${fmtUsd0.format(e.price_usd)}</td>
          <td>${Number(e.btc).toFixed(6)}</td>
          <td>${escapeHtml(e.note || "—")}</td>
          <td class="col-actions">
            <span class="row-move-group">
              <button type="button" class="row-move-btn" data-j-up="${escapeHtml(e.id)}" title="${upLabel}" aria-label="${upLabel}" ${isFirst ? "disabled" : ""}>↑</button>
              <button type="button" class="row-move-btn" data-j-down="${escapeHtml(e.id)}" title="${downLabel}" aria-label="${downLabel}" ${isLast ? "disabled" : ""}>↓</button>
            </span>
            <button type="button" class="row-action-btn" data-j-edit="${escapeHtml(e.id)}">${escapeHtml(t("jEditBtn"))}</button>
            <button type="button" class="row-action-btn row-action-del" data-j-del="${escapeHtml(e.id)}">${escapeHtml(t("jDelBtn"))}</button>
          </td>
        </tr>`;
      })
      .join("");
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
      const btn = ev.target.closest(".seg-tab");
      if (!btn) return;
      state.lang = btn.dataset.lang === "en" ? "en" : "es";
      localStorage.setItem(STORAGE_LANG_KEY, state.lang);
      if (state.payload) {
        renderAll(state.payload);
        const prefix = state.isStaticMode ? t("statusDaily") : t("statusLive");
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
      const tab = ev.target.closest(".seg-tab");
      if (!tab) return;
      state.advisorMode = tab.dataset.mode;
      localStorage.setItem(STORAGE_MODE_KEY, state.advisorMode);
      syncAdvisorTabsUI();
      if (state.payload) renderAll(state.payload);
    });

    el("btnApplyCapital").addEventListener("click", applyCustomCapitalAvailable);
    el("capitalAvailableInput").addEventListener("keydown", (ev) => { if (ev.key === "Enter") applyCustomCapitalAvailable(); });
    el("btnApplyDca").addEventListener("click", applyCustomDcaBase);
    el("dcaBaseInput").addEventListener("keydown", (ev) => { if (ev.key === "Enter") applyCustomDcaBase(); });

    const applyDcaDate = (rawYmd) => {
      if (!rawYmd || !/^\d{4}-\d{2}-\d{2}$/.test(rawYmd)) return;
      state.dcaDate = rawYmd;
      localStorage.setItem(STORAGE_DCA_DATE_KEY, rawYmd);
      if (state.payload) renderAll(state.payload);
    };

    const dcaDateInput = el("dcaDateInput");
    if (dcaDateInput) {
      dcaDateInput.addEventListener("change", (ev) => applyDcaDate(ev.target.value));
      dcaDateInput.addEventListener("input", (ev) => applyDcaDate(ev.target.value));
    }
    const btnDcaToday = el("btnDcaToday");
    if (btnDcaToday) {
      btnDcaToday.addEventListener("click", () => {
        const today = todayLocalYmd();
        if (dcaDateInput) dcaDateInput.value = today;
        applyDcaDate(today);
      });
    }

    // Eventos de Mi bitácora de compras DCA
    const jDateInput = el("journalDateInput");
    const jUsdInput = el("journalUsdInput");
    const jPriceInput = el("journalPriceInput");
    if (jDateInput) {
      jDateInput.value = state.dcaDate || todayLocalYmd();
      jDateInput.addEventListener("change", () => {
        if (!state.editingJournalId) {
          const histP = lookupHistoricalBtcPrice(jDateInput.value);
          if (histP && jPriceInput) jPriceInput.value = String(Math.round(histP));
        }
        updateJournalBtcPreview();
      });
    }
    if (jUsdInput) jUsdInput.addEventListener("input", updateJournalBtcPreview);
    if (jPriceInput) jPriceInput.addEventListener("input", updateJournalBtcPreview);

    const jForm = el("journalForm");
    if (jForm) {
      jForm.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const dateVal = (jDateInput && jDateInput.value) || "";
        const usdVal = parseFloat(jUsdInput && jUsdInput.value);
        const priceVal = parseFloat(jPriceInput && jPriceInput.value);
        const noteVal = ((el("journalNoteInput") && el("journalNoteInput").value) || "").trim().slice(0, 120);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal) || !(usdVal > 0) || !(priceVal > 0)) return;

        const btcVal = Math.round((usdVal / priceVal) * 1e8) / 1e8;
        const wasEditing = Boolean(state.editingJournalId);
        let nextEntries;
        if (wasEditing) {
          nextEntries = state.journalEntries.map((item) =>
            item.id === state.editingJournalId
              ? { ...item, date: dateVal, usd: Math.round(usdVal * 100) / 100, price_usd: Math.round(priceVal * 100) / 100, btc: btcVal, note: noteVal }
              : item
          );
        } else {
          nextEntries = [
            {
              id: `dca-${dateVal}-${Date.now()}`,
              date: dateVal,
              usd: Math.round(usdVal * 100) / 100,
              price_usd: Math.round(priceVal * 100) / 100,
              btc: btcVal,
              note: noteVal,
            },
            ...state.journalEntries,
          ];
        }
        await persistDcaJournal(nextEntries, { applyAutoSort: true });
        resetJournalForm();
        showToast(wasEditing ? t("jUpdatedToast") : t("jSavedToast"));
      });
    }

    const btnSortDate = el("btnSortJournalDate");
    if (btnSortDate) btnSortDate.addEventListener("click", toggleSortJournalByDate);
    const thJournalDate = el("thJournalDate");
    if (thJournalDate) thJournalDate.addEventListener("click", toggleSortJournalByDate);

    const btnCancel = el("btnJournalCancel");
    if (btnCancel) btnCancel.addEventListener("click", resetJournalForm);

    const btnFillToday = el("btnFillTodayBuy");
    if (btnFillToday) btnFillToday.addEventListener("click", fillTodayPurchaseIntoForm);

    const btnExportJ = el("btnExportJournalCsv");
    if (btnExportJ) btnExportJ.addEventListener("click", exportJournalCsv);

    const btnImportJ = el("btnImportJournalCsv");
    const csvFileInput = el("journalCsvFile");
    if (btnImportJ && csvFileInput) {
      btnImportJ.addEventListener("click", () => csvFileInput.click());
      csvFileInput.addEventListener("change", (ev) => {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => importJournalCsvText(reader.result);
        reader.readAsText(file);
        csvFileInput.value = "";
      });
    }

    const jTable = el("dcaJournalTable");
    if (jTable) {
      jTable.addEventListener("click", async (ev) => {
        const upBtn = ev.target.closest("[data-j-up]");
        if (upBtn) {
          await moveJournalEntry(upBtn.getAttribute("data-j-up"), -1);
          return;
        }
        const downBtn = ev.target.closest("[data-j-down]");
        if (downBtn) {
          await moveJournalEntry(downBtn.getAttribute("data-j-down"), 1);
          return;
        }
        const editBtn = ev.target.closest("[data-j-edit]");
        if (editBtn) {
          startEditJournalEntry(editBtn.getAttribute("data-j-edit"));
          return;
        }
        const delBtn = ev.target.closest("[data-j-del]");
        if (delBtn) {
          const id = delBtn.getAttribute("data-j-del");
          if (state.editingJournalId === id) state.editingJournalId = null;
          const remaining = state.journalEntries.filter((e) => e.id !== id);
          await persistDcaJournal(remaining, { applyAutoSort: false });
        }
      });

      let draggingRowId = null;
      jTable.addEventListener("dragstart", (ev) => {
        const tr = ev.target.closest("tr[data-j-row]");
        if (!tr) return;
        draggingRowId = tr.getAttribute("data-j-row");
        tr.classList.add("journal-dragging");
        if (ev.dataTransfer) {
          ev.dataTransfer.effectAllowed = "move";
          ev.dataTransfer.setData("text/plain", draggingRowId);
        }
      });
      jTable.addEventListener("dragover", (ev) => {
        const tr = ev.target.closest("tr[data-j-row]");
        if (!tr || !draggingRowId) return;
        ev.preventDefault();
        for (const r of jTable.querySelectorAll("tr.journal-drag-over")) r.classList.remove("journal-drag-over");
        if (tr.getAttribute("data-j-row") !== draggingRowId) tr.classList.add("journal-drag-over");
      });
      jTable.addEventListener("dragleave", (ev) => {
        const tr = ev.target.closest("tr[data-j-row]");
        if (tr) tr.classList.remove("journal-drag-over");
      });
      jTable.addEventListener("drop", async (ev) => {
        const tr = ev.target.closest("tr[data-j-row]");
        if (!tr || !draggingRowId) return;
        ev.preventDefault();
        const targetId = tr.getAttribute("data-j-row");
        for (const r of jTable.querySelectorAll("tr.journal-drag-over, tr.journal-dragging")) {
          r.classList.remove("journal-drag-over", "journal-dragging");
        }
        const src = draggingRowId;
        draggingRowId = null;
        await reorderJournalByIds(src, targetId);
      });
      jTable.addEventListener("dragend", () => {
        draggingRowId = null;
        for (const r of jTable.querySelectorAll("tr.journal-drag-over, tr.journal-dragging")) {
          r.classList.remove("journal-drag-over", "journal-dragging");
        }
      });
    }

    el("btnCopyReport").addEventListener("click", async () => {
      const txt = el("textReportPre").textContent;
      if (!txt) return;
      try {
        await navigator.clipboard.writeText(txt);
        const btn = el("btnCopyReport");
        btn.textContent = t("copied");
        setTimeout(() => { btn.textContent = t("btnCopy"); }, 1500);
      } catch (_) {}
    });
  }

  if ("serviceWorker" in navigator && !isLocalhost() && window.location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  applyStaticTranslations();
  initDialGeometry();
  bindEvents();
  renderDcaJournal();
  syncJournalFromServer();
  loadDashboard({ forceRefresh: false });
})();
