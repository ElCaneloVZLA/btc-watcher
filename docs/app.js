/* Frontend minimalista por sustracción para BTC Watcher v1.0 (Local + GitHub Pages PWA) */

(() => {
  "use strict";

  const STORAGE_DCA_KEY = "btc_watcher_v1_dca_base_usd";
  const STORAGE_CAP_KEY = "btc_watcher_v1_capital_usd";
  const STORAGE_MODE_KEY = "btc_watcher_v1_advisor_mode";
  const STORAGE_LANG_KEY = "btc_watcher_v1_lang";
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
      lblSpot: "Precio spot · USD",
      lblFair: "Valor justo · OLS",
      lblVeto: "Veto 2 domingos",
      tabCapital: "Capital hoy",
      tabPeriodic: "Ahorro mensual",
      lblCapInput: "Capital disponible hoy (USD)",
      btnEvaluate: "Evaluar",
      lblBuyNow: "Comprar hoy",
      lblReserve: "En reserva",
      lblDcaInput: "Cuota periódica base (USD)",
      btnCalculate: "Calcular",
      lblSuggested: "Monto sugerido para este tramo",
      sensorsTitle: "Sensores del modelo",
      mBand: "Banda",
      mDev: "Desviación",
      mRes: "Residuo",
      tNupl: "NUPL · Red on-chain",
      mNupl: "NUPL neto",
      mRead: "Lectura",
      mSource: "Fuente",
      mRef: "Referencia",
      mDist: "Distancia",
      mSeries: "Serie",
      tSpiral: "Ciclo Halving",
      mProg: "Progreso",
      mEpoch: "Época",
      mNext: "Restante",
      chartsTitle: "Historial causal de valoración y riesgo",
      chartsSub: "Cálculo punto a punto sin sesgo de futuro",
      r1y: "1A",
      r3y: "3A",
      r8y: "8A",
      rAll: "Todo",
      scLin: "Lineal",
      legBtc: "Precio BTC",
      legFair: "Valor justo OLS",
      legRef: "Referencia 200d / STH",
      legTop: "Banda superior (+1.6σ)",
      legBot: "Banda inferior (-1.5σ)",
      subChartLbl: "Score compuesto (0–100) · Umbrales 20 y 70",
      chk4: "Ver 4 sensores",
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
      briefTitle: "Resumen técnico",
      btnCopy: "Copiar",
      copied: "Copiado",
      logTitle: "Historial auditable · history_v1.csv",
      cDate: "Fecha",
      cPrice: "Precio",
      cRisk: "Riesgo",
      cPhase: "Fase",
      cTranche: "Tramo",
      fMit: "100% Open Source (MIT)",
      fDisc: "Herramienta cuantitativa educativa. No constituye asesoramiento financiero.",
      statusSync: "Sincronizando...",
      statusNet: "Consultando red y mercado...",
      statusLive: "En vivo",
      statusDaily: "Actualizado diario",
      statusErr: "Sin conexión",
      vetoOn: "Activo",
      vetoOff: "Inactivo",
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
      lblSpot: "Spot price · USD",
      lblFair: "Fair value · OLS",
      lblVeto: "2-Sunday veto",
      tabCapital: "Capital today",
      tabPeriodic: "Monthly DCA",
      lblCapInput: "Available capital today (USD)",
      btnEvaluate: "Evaluate",
      lblBuyNow: "Buy today",
      lblReserve: "In reserve",
      lblDcaInput: "Base periodic budget (USD)",
      btnCalculate: "Calculate",
      lblSuggested: "Suggested buy for this tranche",
      sensorsTitle: "Model sensors",
      mBand: "Band",
      mDev: "Deviation",
      mRes: "Residual",
      tNupl: "NUPL · On-chain",
      mNupl: "Raw NUPL",
      mRead: "Reading",
      mSource: "Source",
      mRef: "Reference",
      mDist: "Distance",
      mSeries: "Series",
      tSpiral: "Halving cycle",
      mProg: "Progress",
      mEpoch: "Epoch",
      mNext: "Remaining",
      chartsTitle: "Causal valuation & risk history",
      chartsSub: "Point-in-time calculation with zero look-ahead bias",
      r1y: "1Y",
      r3y: "3Y",
      r8y: "8Y",
      rAll: "All",
      scLin: "Linear",
      legBtc: "BTC price",
      legFair: "OLS fair value",
      legRef: "200d / STH reference",
      legTop: "Upper band (+1.6σ)",
      legBot: "Lower band (-1.5σ)",
      subChartLbl: "Composite score (0–100) · Thresholds 20 and 70",
      chk4: "Overlay 4 sensors",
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
      briefTitle: "Technical brief",
      btnCopy: "Copy",
      copied: "Copied",
      logTitle: "Auditable log · history_v1.csv",
      cDate: "Date",
      cPrice: "Price",
      cRisk: "Risk",
      cPhase: "Phase",
      cTranche: "Tranche",
      fMit: "100% Open Source (MIT)",
      fDisc: "Educational quantitative tool. Not financial advice.",
      statusSync: "Syncing...",
      statusNet: "Fetching network & market...",
      statusLive: "Live",
      statusDaily: "Auto-updated daily",
      statusErr: "Offline",
      vetoOn: "Active",
      vetoOff: "Inactive",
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

  async function loadDashboard(opts = {}) {
    const dot = el("statusDot");
    const statusText = el("statusText");
    const btnRefresh = el("btnRefresh");
    const errBanner = el("errorBanner");

    dot.classList.add("loading");
    btnRefresh.disabled = true;
    statusText.textContent = opts.forceRefresh ? t("statusNet") : t("statusSync");
    errBanner.classList.add("hidden");

    try {
      const data = await fetchDashboardPayload(opts);
      state.payload = data;
      renderAll(data);
      const prefix = state.isStaticMode ? t("statusDaily") : t("statusLive");
      statusText.textContent = `${prefix} · ${data.date_utc} UTC`;
    } catch (err) {
      errBanner.textContent = `${t("statusErr")}: ${err.message}`;
      errBanner.classList.remove("hidden");
      statusText.textContent = t("statusErr");
    } finally {
      dot.classList.remove("loading");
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

    // Borderless 4-metric strip
    el("btcPriceUsd").textContent = fmtUsd0.format(summary.price_usd);
    el("heroFairValue").textContent = fmtUsd0.format(pillars.power_law.fair_value_usd);
    el("dispersionNum").textContent = summary.dispersion_int;

    el("agreementBadge").textContent = locAgreement(summary.dispersion, summary.high_divergence);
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

    const cap = data.capital_plan;
    if (cap) {
      el("capitalAvailableInput").value = cap.available_usd;
      el("capVerdictBanner").textContent = locVerdict(summary.band_key, cap.verdict_badge);
      el("capVerdictDot").style.background = cap.should_buy ? "#22c55e" : "#ef4444";

      el("capSplitBarBuy").style.width = `${cap.buy_now_pct}%`;
      el("capSplitBarBuy").style.background = cap.should_buy ? "#22c55e" : "#ef4444";

      el("capBuyPct").textContent = `${cap.buy_now_pct}%`;
      el("capReservePct").textContent = `${cap.reserve_pct}%`;
      el("capBuyUsd").textContent = fmtUsd2.format(cap.buy_now_usd);
      el("capBuyUsd").style.color = cap.buy_now_usd > 0 ? "#fafafa" : "#71717a";
      el("capReserveUsd").textContent = fmtUsd2.format(cap.reserve_usd);
      el("capBuySub").textContent = cap.should_buy ? t("buyNowNote") : t("noBuyNote");
      el("capWeeklyPlan").textContent =
        cap.should_buy && cap.tranche_weeks > 0 && cap.reserve_usd > 0
          ? state.lang === "es"
            ? `${cap.tranche_weeks} tramos de ${fmtUsd2.format(cap.weekly_tranche_usd)}/sem`
            : `${cap.tranche_weeks} tranches of ${fmtUsd2.format(cap.weekly_tranche_usd)}/wk`
          : t("liqNote");
      const { guidance, holder } = locGuidance(cap, summary.band_key, summary.trend_veto);
      el("capGuidanceText").textContent = guidance;
      el("capHolderNote").textContent = holder;
    }

    // Periodic DCA mode
    el("dcaBaseInput").value = dca.base_usd;
    if (state.advisorMode === "capital" && cap) {
      el("dcaMultBadge").textContent =
        state.lang === "es"
          ? cap.should_buy ? `${cap.buy_now_pct}% hoy` : "0% hoy"
          : cap.should_buy ? `${cap.buy_now_pct}% today` : "0% today";
    } else {
      el("dcaMultBadge").textContent = `${dca.effective_multiplier}x`;
    }
    el("dcaAmountUsd").textContent = fmtUsd2.format(dca.amount_usd);
    el("dcaActionText").textContent = locDcaAction(
      summary.band_key,
      dca.effective_multiplier,
      dca.divergence_cut_applied,
      dca.action_text
    );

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
        ? `${data.history_start_date} a ${data.date_utc} · ${fmtInt.format(data.total_history_days)} días · ${sources.price_source}`
        : `${data.history_start_date} to ${data.date_utc} · ${fmtInt.format(data.total_history_days)} days · ${sources.price_source}`;

    // 4 Sensors grid
    const pl = pillars.power_law;
    el("wPowerLaw").textContent = `${pl.weight_pct}%`;
    el("sPowerLaw").textContent = pl.score_int;
    el("dotPowerLaw").style.background = meterColor(pl.score);
    el("barPowerLaw").style.width = `${pl.score}%`;
    el("barPowerLaw").style.background = meterColor(pl.score);
    el("pRainbowBand").textContent = locRainbow(pl.rainbow_band);
    el("pDistFair").textContent = `${pl.dist_fair_pct >= 0 ? "+" : ""}${pl.dist_fair_pct.toFixed(1)}%`;
    el("pZSigma").textContent = `${pl.z_sigma >= 0 ? "+" : ""}${pl.z_sigma.toFixed(2)}σ`;

    const nu = pillars.nupl;
    el("wNupl").textContent = nu.active ? `${nu.weight_pct}%` : "Fallback";
    el("sNupl").textContent = nu.active && nu.score_int !== null ? nu.score_int : "N/A";
    const nuCol = nu.active && nu.score !== null ? meterColor(nu.score) : "#52525b";
    el("dotNupl").style.background = nuCol;
    el("barNupl").style.width = `${nu.active && nu.score !== null ? nu.score : 0}%`;
    el("barNupl").style.background = nuCol;
    el("pNuplPct").textContent = nu.nupl_pct !== null ? `${nu.nupl_pct.toFixed(1)}%` : "N/A";
    el("pNuplZone").textContent = locNuplZone(nu.reading);
    el("pNuplSource").textContent = nu.source.replace("_mvrv_derived", "");

    const mo = pillars.momentum;
    el("wMomentum").textContent = `${mo.weight_pct}%`;
    el("sMomentum").textContent = mo.score_int;
    el("dotMomentum").style.background = meterColor(mo.score);
    el("barMomentum").style.width = `${mo.score}%`;
    el("barMomentum").style.background = meterColor(mo.score);
    el("pMomSourceChip").textContent = mo.source;
    el("pMomRefUsd").textContent = fmtUsd0.format(mo.ref_usd);
    el("pMomDistPct").textContent = `${mo.dist_pct >= 0 ? "+" : ""}${mo.dist_pct.toFixed(1)}%`;
    el("pMomSourceFull").textContent =
      mo.source === "MM200"
        ? state.lang === "es" ? "MM200 diaria" : "200D MA"
        : "STH Realized";

    const sp = pillars.spiral;
    el("wSpiral").textContent = `${sp.weight_pct}%`;
    el("sSpiral").textContent = sp.score_int;
    el("dotSpiral").style.background = meterColor(sp.score);
    el("barSpiral").style.width = `${sp.score}%`;
    el("barSpiral").style.background = meterColor(sp.score);
    el("heroBlockHeight").textContent = `#${fmtInt.format(sp.block_height)}`;
    el("pCyclePctChip").textContent = `${sp.cycle_progress_pct.toFixed(1)}%`;
    el("pEpochDays").textContent = `#${sp.halving_epoch} · ${fmtInt.format(sp.approx_days_since_halving)}d`;
    el("pNextHalvingDays").textContent = `~${fmtInt.format(sp.approx_days_to_next_halving)}d`;

    renderMasterBandsTable(data);
    renderSpiralClock(sp);

    el("textReportPre").textContent = buildBriefText(data);

    const logs = data.local_log || [];
    el("localLogCount").textContent = `${logs.length} ${t("rowsWord")}`;
    el("localHistoryTable").querySelector("tbody").innerHTML = logs
      .map((r) => {
        const p = r.price_usd ? fmtUsd0.format(parseFloat(r.price_usd)) : "--";
        const sc = r.risk_score ? Math.round(parseFloat(r.risk_score)) : "--";
        const amt = r.dca_amount_usd ? fmtUsd2.format(parseFloat(r.dca_amount_usd)) : "--";
        return `<tr>
          <td>${r.date_utc || "--"}</td>
          <td>${p}</td>
          <td>${sc} / 100</td>
          <td>${cleanText(r.dca_phase) || "--"}</td>
          <td>${amt}</td>
        </tr>`;
      })
      .join("");

    drawCharts();
    runAndRenderBacktest();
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
        state.lang === "es"
          ? `Asignación por zona para ${fmtUsd0.format(cap.available_usd)}`
          : `Zone allocation for ${fmtUsd0.format(cap.available_usd)}`;
      thead.innerHTML =
        state.lang === "es"
          ? `<tr><th>Riesgo</th><th>Fase</th><th>Decisión</th><th>Comprar hoy</th><th>Reserva</th></tr>`
          : `<tr><th>Risk</th><th>Phase</th><th>Decision</th><th>Buy today</th><th>Reserve</th></tr>`;
      tbody.innerHTML = dca.bands_table
        .map((b) => {
          const cls = b.is_active ? 'class="active-band-row"' : "";
          const buyCell = b.cap_buy_pct > 0 ? `${fmtUsd2.format(b.cap_buy_usd)} (${b.cap_buy_pct}%)` : `$0 (0%)`;
          const resCell =
            b.cap_buy_pct > 0 && b.cap_weeks > 0
              ? state.lang === "es"
                ? `${fmtUsd2.format(b.cap_reserve_usd)} (${b.cap_weeks} sem)`
                : `${fmtUsd2.format(b.cap_reserve_usd)} (${b.cap_weeks} wks)`
              : state.lang === "es"
              ? `${fmtUsd2.format(b.cap_reserve_usd)} (esperar)`
              : `${fmtUsd2.format(b.cap_reserve_usd)} (wait)`;
          const shortDec = locVerdict(b.key, b.cap_verdict).split("—")[0].trim();
          return `<tr ${cls}>
            <td>${b.range_label}</td>
            <td>${locPhase(b.key, b.phase)}</td>
            <td>${shortDec}</td>
            <td>${buyCell}</td>
            <td>${resCell}</td>
          </tr>`;
        })
        .join("");
    } else {
      titleNode.textContent =
        state.lang === "es"
          ? `Ahorro periódico (base ${fmtUsd0.format(dca.base_usd)})`
          : `Periodic DCA (base ${fmtUsd0.format(dca.base_usd)})`;
      thead.innerHTML =
        state.lang === "es"
          ? `<tr><th>Riesgo</th><th>Fase</th><th>Mult.</th><th>Tramo</th><th>Regla</th></tr>`
          : `<tr><th>Risk</th><th>Phase</th><th>Mult.</th><th>Tranche</th><th>Rule</th></tr>`;
      tbody.innerHTML = dca.bands_table
        .map((b) => {
          const cls = b.is_active ? 'class="active-band-row"' : "";
          return `<tr ${cls}>
            <td>${b.range_label}</td>
            <td>${locPhase(b.key, b.phase)}</td>
            <td>${b.effective_multiplier}x</td>
            <td>${fmtUsd2.format(b.simulated_usd)}</td>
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

  /* ================== CAUSAL BACKTEST ENGINE (1:1 parity with src/backtest.py) ================== */
  function resolveBandClient(score, trendVeto) {
    const s = Math.max(0, Math.min(100, score));
    let band;
    if (s < 20) band = { key: "capitulacion", isBuy: true, mult: 2.5 };
    else if (s < 35) band = { key: "acumulacion", isBuy: true, mult: 1.5 };
    else if (s < 55) band = { key: "neutra", isBuy: true, mult: 1.0 };
    else if (s < 70) band = { key: "caliente", isBuy: false, mult: 0.0 };
    else if (s < 85) band = { key: "sobrecompra", isBuy: false, mult: 0.0 };
    else band = { key: "extremo_ciclo", isBuy: false, mult: 0.0 };
    if (trendVeto && s >= 70) return { key: "caliente", isBuy: false, mult: 0.0 };
    return band;
  }

  function computeCausalBacktest(series, startSpec, monthlyBudget, mode) {
    const {
      dates,
      price_usd: prices,
      risk_score: scores,
      score_power_law: sPl,
      score_nupl: sNu,
      score_momentum: sMo,
      score_spiral: sSp,
      momentum_ref_usd: mRef,
    } = series;
    const n = dates.length;
    if (!n || monthlyBudget <= 0) return null;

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

    let fixedBtc = 0, fixedSpent = 0;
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
      },
      valAdvPct: fixedFinal > 0 ? ((watcherFinal / fixedFinal) - 1) * 100 : 0,
      btcAdvPct: fixedBtc > 0 ? ((watcherBtc / fixedBtc) - 1) * 100 : 0,
      avgDiscPct: fixedAvg > 0 && watcherAvg > 0 ? ((fixedAvg - watcherAvg) / fixedAvg) * 100 : 0,
      curveDates,
      watcherEquity,
      fixedEquity,
      budgetCurve,
    };
  }

  function setDelta(node, text, isPos) {
    node.textContent = text;
    node.classList.remove("pos", "neg");
    node.classList.add(isPos ? "pos" : "neg");
  }

  function runAndRenderBacktest() {
    if (!state.payload || !state.payload.series) return;
    const bt = computeCausalBacktest(state.payload.series, state.btStart, state.btBudget, state.btMode);
    state.btResult = bt;
    if (!bt) return;

    const fixedLbl = state.lang === "es" ? "DCA fijo" : "Fixed DCA";
    el("btWatcherVal").textContent = fmtUsd0.format(bt.watcher.finalVal);
    el("btFixedVal").textContent = `${fixedLbl}: ${fmtUsd0.format(bt.fixed.finalVal)} (${bt.fixed.roiPct >= 0 ? "+" : ""}${bt.fixed.roiPct.toFixed(0)}%)`;
    setDelta(el("btValAdvBadge"), `${bt.valAdvPct >= 0 ? "+" : ""}${bt.valAdvPct.toFixed(1)}%`, bt.valAdvPct >= 0);

    el("btWatcherBtc").textContent = `${bt.watcher.btc.toFixed(4)} BTC`;
    el("btFixedBtc").textContent = `${fixedLbl}: ${bt.fixed.btc.toFixed(4)} BTC`;
    setDelta(el("btBtcAdvBadge"), `${bt.btcAdvPct >= 0 ? "+" : ""}${bt.btcAdvPct.toFixed(1)}%`, bt.btcAdvPct >= 0);

    el("btWatcherAvg").textContent = bt.watcher.avgPrice > 0 ? fmtUsd0.format(bt.watcher.avgPrice) : "--";
    el("btFixedAvg").textContent = `${fixedLbl}: ${fmtUsd0.format(bt.fixed.avgPrice)}`;
    setDelta(
      el("btAvgAdvBadge"),
      `${bt.avgDiscPct >= 0 ? "-" : "+"}${Math.abs(bt.avgDiscPct).toFixed(1)}%`,
      bt.avgDiscPct >= 0
    );

    el("btWatcherDd").textContent = `${bt.watcher.maxDd.toFixed(1)}%`;
    el("btFixedDd").textContent = `${fixedLbl}: ${bt.fixed.maxDd.toFixed(1)}%`;
    const ddSaved = bt.watcher.maxDd - bt.fixed.maxDd;
    setDelta(el("btDdAdvBadge"), `${ddSaved >= 0 ? "+" : ""}${ddSaved.toFixed(1)} pts`, ddSaved >= 0);

    el("btFootnote").textContent =
      state.lang === "es"
        ? `${bt.startDate} a ${bt.endDate} · ${bt.monthsCount} meses · Presupuesto idéntico: ${fmtUsd0.format(bt.totalBudget)} · BTC Watcher ROI: ${bt.watcher.roiPct >= 0 ? "+" : ""}${bt.watcher.roiPct.toFixed(1)}% · Compras: ${bt.watcher.buys} · Pausados (>55): ${bt.watcher.paused} · Tramos vendidos (≥70): ${bt.watcher.sells} · Caja en reserva: ${fmtUsd0.format(bt.watcher.cash)}`
        : `${bt.startDate} to ${bt.endDate} · ${bt.monthsCount} months · Identical budget: ${fmtUsd0.format(bt.totalBudget)} · BTC Watcher ROI: ${bt.watcher.roiPct >= 0 ? "+" : ""}${bt.watcher.roiPct.toFixed(1)}% · Buys: ${bt.watcher.buys} · Paused (>55): ${bt.watcher.paused} · Profit trims (≥70): ${bt.watcher.sells} · Cash reserve: ${fmtUsd0.format(bt.watcher.cash)}`;

    drawBacktestChart();
  }

  function drawBacktestChart() {
    const bt = state.btResult;
    const canvas = el("backtestCanvas");
    const tooltip = el("backtestTooltip");
    if (!bt || !canvas) return;

    const { ctx, width, height } = prepareCanvas(canvas);
    ctx.clearRect(0, 0, width, height);
    const pad = { top: 16, right: 64, bottom: 26, left: 16 };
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

    ctx.strokeStyle = "#161619";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#52525b";
    ctx.font = '300 10.5px "SwissGrotesk", "Helvetica Neue", Arial, sans-serif';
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
      ctx.fillText(lbl, pad.left + plotW + 8, y + 3.5);
    }

    drawDateAxis(ctx, bt.curveDates, 0, n - 1, xAt, height - 7, plotW);

    function strokeCurve(arr, color, widthPx, dash = []) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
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

    strokeCurve(bt.budgetCurve, "#52525b", 1.0, [4, 4]);
    strokeCurve(bt.fixedEquity, "#a1a1aa", 1.35);
    strokeCurve(bt.watcherEquity, "#f7931a", 1.85);

    if (state.btHoverIdx !== null && state.btHoverIdx >= 0 && state.btHoverIdx < n) {
      const hi = state.btHoverIdx;
      const hx = xAt(hi);
      const hy = yAt(bt.watcherEquity[hi]);

      ctx.save();
      ctx.strokeStyle = "#3f3f46";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, pad.top);
      ctx.lineTo(hx, pad.top + plotH);
      ctx.stroke();

      ctx.fillStyle = "#f7931a";
      ctx.beginPath();
      ctx.arc(hx, hy, 3.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = "#a1a1aa";
      ctx.beginPath();
      ctx.arc(hx, yAt(bt.fixedEquity[hi]), 3, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();

      const fLbl = state.lang === "es" ? "DCA fijo" : "Fixed DCA";
      const bLbl = state.lang === "es" ? "Presupuesto" : "Budget";
      tooltip.innerHTML = `
        <div class="tt-date">${bt.curveDates[hi]}</div>
        <div class="tt-row"><span>BTC Watcher</span><strong style="color:#f7931a">${fmtUsd0.format(bt.watcherEquity[hi])}</strong></div>
        <div class="tt-row"><span>${fLbl}</span><strong>${fmtUsd0.format(bt.fixedEquity[hi])}</strong></div>
        <div class="tt-row"><span>${bLbl}</span><strong>${fmtUsd0.format(bt.budgetCurve[hi])}</strong></div>
      `;
      positionTooltip(tooltip, hx, hy, width, height);
    } else {
      tooltip.classList.add("hidden");
    }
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
    const font = '"SwissGrotesk", "Helvetica Neue", Arial, sans-serif';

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
      state.lang === "es" ? "Sensores causales (0–100 · cero sesgo de futuro)" : "Causal sensors (0–100 · zero look-ahead bias)",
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
    ctx.fillText("100% Open Source (MIT)  ·  elcanelovzla.github.io/btc-watcher", 52, 634);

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

  /* ================== MINIMALIST CHARTS + TOUCH SUPPORT ================== */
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
    canvas.height = Math.max(150, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width: rect.width, height: rect.height };
  }

  function drawCharts() {
    const slice = getVisibleSlice();
    if (!slice) return;
    drawPriceChartMinimal(slice);
    drawRiskChartMinimal(slice);
  }

  function drawPriceChartMinimal(slice) {
    const canvas = el("priceRainbowCanvas");
    const tooltip = el("priceTooltip");
    const { ctx, width, height } = prepareCanvas(canvas);
    const { s, startIdx, endIdx, count } = slice;

    ctx.clearRect(0, 0, width, height);
    const pad = { top: 18, right: 64, bottom: 28, left: 16 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    if (plotW <= 20 || plotH <= 20) return;

    const useLog = state.priceScale === "log";
    const tx = (val) => (useLog ? Math.log10(Math.max(0.01, val)) : val);

    let minV = Infinity;
    let maxV = -Infinity;
    for (let i = startIdx; i <= endIdx; i++) {
      for (const arr of [s.price_usd, s.band_m15_usd, s.band_p16_usd, s.fair_value_usd]) {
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

    ctx.strokeStyle = "#161619";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#52525b";
    ctx.font = '300 10.5px "SwissGrotesk", "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = "left";

    for (let g = 0; g <= 4; g++) {
      const ratio = g / 4;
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
      ctx.fillText(lbl, pad.left + plotW + 8, y + 3.5);
    }

    drawDateAxis(ctx, s.dates, startIdx, endIdx, xAt, height - 8, plotW);

    const step = Math.max(1, Math.floor(count / 900));
    function strokeLine(arr, color, widthPx = 1.0, dash = []) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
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
      if (arr[endIdx] !== null && arr[endIdx] > 0) {
        ctx.lineTo(xAt(endIdx), yAt(arr[endIdx]));
      }
      ctx.stroke();
      ctx.restore();
    }

    strokeLine(s.band_m08_usd, "#1f1f23", 0.8);
    strokeLine(s.band_p10_usd, "#1f1f23", 0.8);
    strokeLine(s.band_m15_usd, "rgba(34, 197, 94, 0.55)", 1.0);
    strokeLine(s.band_p16_usd, "rgba(239, 68, 68, 0.55)", 1.0);
    strokeLine(s.momentum_ref_usd, "#52525b", 1.1, [4, 4]);
    strokeLine(s.fair_value_usd, "#f7931a", 1.35);
    strokeLine(s.price_usd, "#fafafa", 1.65);

    if (state.hoverIndex !== null && state.hoverIndex >= startIdx && state.hoverIndex <= endIdx) {
      const hi = state.hoverIndex;
      const hx = xAt(hi);
      const hy = yAt(s.price_usd[hi]);

      ctx.save();
      ctx.strokeStyle = "#3f3f46";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, pad.top);
      ctx.lineTo(hx, pad.top + plotH);
      ctx.stroke();

      ctx.fillStyle = "#f7931a";
      ctx.beginPath();
      ctx.arc(hx, hy, 3.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();

      const fv = s.fair_value_usd[hi];
      const mom = s.momentum_ref_usd[hi];
      tooltip.innerHTML = `
        <div class="tt-date">${s.dates[hi]}</div>
        <div class="tt-row"><span>${state.lang === "es" ? "Precio" : "Price"}</span><strong>${fmtUsd0.format(s.price_usd[hi])}</strong></div>
        <div class="tt-row"><span>${state.lang === "es" ? "Valor justo" : "Fair value"}</span><strong>${fv ? fmtUsd0.format(fv) : "--"}</strong></div>
        <div class="tt-row"><span>${state.lang === "es" ? "Banda" : "Band"}</span><strong>${locRainbow(s.rainbow_band[hi])}</strong></div>
        <div class="tt-row"><span>Ref. 200d/STH</span><strong>${mom ? fmtUsd0.format(mom) : "--"}</strong></div>
      `;
      positionTooltip(tooltip, hx, hy, width, height);
    } else {
      tooltip.classList.add("hidden");
    }
  }

  function drawRiskChartMinimal(slice) {
    const canvas = el("riskHistoryCanvas");
    const tooltip = el("riskTooltip");
    const { ctx, width, height } = prepareCanvas(canvas);
    const { s, startIdx, endIdx, count } = slice;

    ctx.clearRect(0, 0, width, height);
    const pad = { top: 14, right: 64, bottom: 26, left: 16 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    if (plotW <= 20 || plotH <= 20) return;

    const xAt = (idx) => pad.left + ((idx - startIdx) / Math.max(1, count - 1)) * plotW;
    const yAt = (score) => pad.top + (1 - score / 100) * plotH;

    ctx.fillStyle = "rgba(239, 68, 68, 0.045)";
    ctx.fillRect(pad.left, yAt(100), plotW, yAt(70) - yAt(100));
    ctx.fillStyle = "rgba(34, 197, 94, 0.045)";
    ctx.fillRect(pad.left, yAt(20), plotW, yAt(0) - yAt(20));

    ctx.font = '300 10.5px "SwissGrotesk", "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = "left";
    for (const lvl of [0, 20, 50, 70, 100]) {
      const y = yAt(lvl);
      if (lvl === 20) ctx.strokeStyle = "rgba(34, 197, 94, 0.35)";
      else if (lvl === 70) ctx.strokeStyle = "rgba(239, 68, 68, 0.35)";
      else ctx.strokeStyle = "#161619";
      ctx.lineWidth = 1;

      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();

      ctx.fillStyle = "#52525b";
      ctx.fillText(`${lvl}`, pad.left + plotW + 8, y + 3.5);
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
      strokeScoreLine(s.score_power_law, "rgba(247, 147, 26, 0.45)", 1.0);
      strokeScoreLine(s.score_nupl, "rgba(212, 212, 216, 0.38)", 1.0);
      strokeScoreLine(s.score_momentum, "rgba(113, 113, 122, 0.45)", 1.0);
      strokeScoreLine(s.score_spiral, "rgba(82, 82, 91, 0.45)", 1.0);
    }

    strokeScoreLine(s.risk_score, "#fafafa", 1.65);

    if (state.hoverIndex !== null && state.hoverIndex >= startIdx && state.hoverIndex <= endIdx) {
      const hi = state.hoverIndex;
      const sc = s.risk_score[hi];
      const hx = xAt(hi);
      const hy = yAt(sc);

      ctx.save();
      ctx.strokeStyle = "#3f3f46";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, pad.top);
      ctx.lineTo(hx, pad.top + plotH);
      ctx.stroke();

      ctx.fillStyle = meterColor(sc);
      ctx.beginPath();
      ctx.arc(hx, hy, 3.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();

      const nuTxt = s.score_nupl[hi] !== null ? `${Math.round(s.score_nupl[hi])}` : "N/A";
      tooltip.innerHTML = `
        <div class="tt-date">${s.dates[hi]} · ${state.lang === "es" ? "Riesgo" : "Risk"} ${Math.round(sc)} / 100</div>
        <div class="tt-row"><span>Power Law</span><strong>${Math.round(s.score_power_law[hi])}</strong></div>
        <div class="tt-row"><span>NUPL</span><strong>${nuTxt}</strong></div>
        <div class="tt-row"><span>Momentum</span><strong>${Math.round(s.score_momentum[hi])}</strong></div>
        <div class="tt-row"><span>${state.lang === "es" ? "Ciclo Halving" : "Halving"}</span><strong>${Math.round(s.score_spiral[hi])}</strong></div>
      `;
      positionTooltip(tooltip, hx, hy, width, height);
    } else {
      tooltip.classList.add("hidden");
    }
  }

  function drawDateAxis(ctx, dates, startIdx, endIdx, xAt, yText, plotW) {
    ctx.fillStyle = "#52525b";
    ctx.font = '300 10.5px "SwissGrotesk", "Helvetica Neue", Arial, sans-serif';
    const ticks = Math.min(7, Math.max(3, Math.floor(plotW / 145)));
    for (let tIdx = 0; tIdx <= ticks; tIdx++) {
      ctx.textAlign = tIdx === 0 ? "left" : tIdx === ticks ? "right" : "center";
      const idx = Math.round(startIdx + (tIdx / ticks) * (endIdx - startIdx));
      const d = dates[idx];
      if (d) ctx.fillText(d.slice(0, 7), xAt(idx), yText);
    }
  }

  function positionTooltip(node, hx, hy, boxW, boxH) {
    node.classList.remove("hidden");
    const tw = node.offsetWidth || 195;
    const th = node.offsetHeight || 96;
    let left = hx + 14;
    if (left + tw > boxW - 68) left = hx - tw - 14;
    const top = Math.max(8, Math.min(boxH - th - 8, hy - th / 2));
    node.style.left = `${Math.max(8, left)}px`;
    node.style.top = `${top}px`;
  }

  function bindChartPointer(canvasId, onRel, onLeave) {
    const canvas = el(canvasId);
    if (!canvas) return;
    const handleX = (clientX) => {
      const rect = canvas.getBoundingClientRect();
      const padLeft = 16;
      const padRight = 64;
      const plotW = Math.max(1, rect.width - padLeft - padRight);
      const rel = Math.max(0, Math.min(1, (clientX - rect.left - padLeft) / plotW));
      onRel(rel);
    };
    canvas.addEventListener("mousemove", (ev) => handleX(ev.clientX));
    canvas.addEventListener("mouseleave", onLeave);
    canvas.addEventListener("touchstart", (ev) => { if (ev.touches.length) handleX(ev.touches[0].clientX); }, { passive: true });
    canvas.addEventListener("touchmove", (ev) => { if (ev.touches.length) handleX(ev.touches[0].clientX); }, { passive: true });
    canvas.addEventListener("touchend", onLeave);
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

    el("rangeSelector").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-tab");
      if (!btn) return;
      for (const b of el("rangeSelector").querySelectorAll(".seg-tab")) b.classList.remove("active");
      btn.classList.add("active");
      state.rangeDays = parseInt(btn.dataset.days, 10);
      state.hoverIndex = null;
      drawCharts();
    });

    el("scaleSelector").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-tab");
      if (!btn) return;
      for (const b of el("scaleSelector").querySelectorAll(".seg-tab")) b.classList.remove("active");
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
      const btn = ev.target.closest(".seg-tab");
      if (!btn) return;
      for (const b of el("btStartSelector").querySelectorAll(".seg-tab")) b.classList.remove("active");
      btn.classList.add("active");
      state.btStart = btn.dataset.start;
      state.btHoverIdx = null;
      runAndRenderBacktest();
    });

    el("btModeSelector").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".seg-tab");
      if (!btn) return;
      for (const b of el("btModeSelector").querySelectorAll(".seg-tab")) b.classList.remove("active");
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
      const txt = el("textReportPre").textContent;
      if (!txt) return;
      try {
        await navigator.clipboard.writeText(txt);
        const btn = el("btnCopyReport");
        btn.textContent = t("copied");
        setTimeout(() => { btn.textContent = t("btnCopy"); }, 1500);
      } catch (_) {}
    });

    const onMainRel = (rel) => {
      const slice = getVisibleSlice();
      if (!slice) return;
      const idx = Math.round(slice.startIdx + rel * (slice.count - 1));
      state.hoverIndex = Math.max(slice.startIdx, Math.min(slice.endIdx, idx));
      drawCharts();
    };
    const onMainLeave = () => { state.hoverIndex = null; drawCharts(); };
    bindChartPointer("priceRainbowCanvas", onMainRel, onMainLeave);
    bindChartPointer("riskHistoryCanvas", onMainRel, onMainLeave);

    bindChartPointer(
      "backtestCanvas",
      (rel) => {
        if (!state.btResult) return;
        const n = state.btResult.curveDates.length;
        state.btHoverIdx = Math.max(0, Math.min(n - 1, Math.round(rel * (n - 1))));
        drawBacktestChart();
      },
      () => { state.btHoverIdx = null; drawBacktestChart(); }
    );

    window.addEventListener("resize", () => {
      drawCharts();
      drawBacktestChart();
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
  loadDashboard({ forceRefresh: false });
})();
