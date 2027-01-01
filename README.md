# ₿ BTC Watcher — Anti-Retrofitting Quantitative Bitcoin Risk Engine

[![Live Dashboard](https://img.shields.io/badge/Live_Dashboard-Auto--Updated_Daily-f59e0b?style=for-the-badge)](https://elcanelovzla.github.io/btc-watcher/)
[![Python](https://img.shields.io/badge/Python-3.11%2B-3b82f6?style=for-the-badge)](https://www.python.org/)
[![Tests](https://img.shields.io/badge/Tests-43%2F43_Passing-22c55e?style=for-the-badge)](#running-tests)
[![License: PolyForm Shield 1.0.0](https://img.shields.io/badge/License-PolyForm_Shield_1.0.0-10b981?style=for-the-badge)](./LICENSE)

An **auditable source-available, strictly causal (anti-retrofitting)** quantitative & on-chain Bitcoin risk monitor (`0–100`), synchronized DCA & capital-deployment advisor, and private local DCA purchase journal. Designed with minimalist subtraction aesthetics (**Satoshi** variable typography on matte obsidian), instant `< 0.2 s` local startup, and **$0/month** daily updates on GitHub Pages — with zero paid API keys required.

<p align="center">
  <a href="https://elcanelovzla.github.io/btc-watcher/">
    <img src="./assets/dashboard-preview.png" alt="BTC Watcher Live Dashboard Preview" width="100%" />
  </a>
</p>

> **Try it live (no install, mobile PWA, updated daily via GitHub Actions):** **[elcanelovzla.github.io/btc-watcher](https://elcanelovzla.github.io/btc-watcher/)** · Also includes a printable **[Bluepaper (ES / PDF)](https://elcanelovzla.github.io/btc-watcher/bluepaper.html)** and Markdown guide ([WHITEPAPER.md](./WHITEPAPER.md)).

> **Educational Quantitative Tool (Not Financial Advice):** BTC Watcher is a deterministic statistical framework built to support disciplined, emotion-free long-term decisions. It does not predict short-term price movements and does not constitute personalized financial advice.

---

## ✨ Why Anti-Retrofitting Matters

Most crypto risk gauges and rainbow charts on social media fit a curve using **today's** full price history and then point backward saying *"look how perfectly it called past tops!"* — that is classic **look-ahead bias (retrofitting)**.

**BTC Watcher forbids look-ahead bias by design:**
- Every single historical day $t$ is evaluated **exclusively** using observations $\le t$.
- The Power Law OLS regression and $\sigma_{\le t}$ valuation zones expand strictly day-by-day from Genesis (`2009-01-03`).
- Raw pillar metrics are normalized into `0–100` by blending **50% full expanding historical percentile** + **50% rolling 8-year percentile** (2 Halving cycles):

$$\text{Score}_t = \big(0.50 \cdot P_{\text{exp}}(\le t) + 0.50 \cdot P_{8\text{Y}}(\le t)\big) \times 100$$

---

## 🧠 Architecture: 4 Independent Causal Pillars (`0–100`)

| Weight | Pillar (Plain-Language UI) | Underlying Signal & Automatic Fallback Chain |
| :---: | :--- | :--- |
| **35%** | **1. Long-Term Value** *(Power Law)* | Expanding log-log OLS $\log_{10}(P) = a_t + b_t \log_{10}(\text{days since Genesis})$ with 7 cumulative deviation zones (`-1.5σ` Deep Value → `+1.6σ` Extreme Bubble). |
| **35%** | **2. Hodler Profit / Loss** *(NUPL)* | `BGeometrics` → derived $1 - 1/\text{MVRV}$ via `CoinMetrics Community` → automatic proportional reweighting (`54% / 31% / 15%`) if all feeds fail. |
| **20%** | **3. Recent Price Trend** *(200D MA / STH)* | `Price / STH Realized Price`, automatically falling back to **`Price / 200-Day Moving Average`** if public on-chain STH data lags `> 4` days. |
| **10%** | **4. Halving Cycle (4 Years)** | Deterministic 210,000-block clock ($50(1 + \cos(2\pi(p - 0.28)))$), peaking at `28%` post-halving and bottoming at `78%`. Uses local Bitcoin Core RPC or `mempool.space`. |

### 🛡️ 3 Built-In Safety Brakes
1. **Weekly Trend Veto (`2 Sundays`):** Checks the last 2 UTC Sunday closes against `STH Realized Price / 200D MA`. If both closed below, weekly trend is flagged **Bearish** — blocking false "bull euphoria" classifications and moderating immediate lump-sum deployment.
2. **Score Certainty & High-Divergence 50% Cut:** Summarizes agreement across all 4 pillars (`High` / `Medium` / `Low`). If the max spread exceeds `35 pts`, suggested buy sizing is automatically cut by `50%`.
3. **±3-Point Alert Hysteresis:** Prevents notification ping-pong when risk oscillates near an extreme threshold (`< 20` or `≥ 70`).

---

## 🚀 Key Features in the Dashboard & PWA

1. **Minimalist Subtraction Interface (`Satoshi` Variable Font):**
   - Matte obsidian (`#080809` / `#111113`), `1px` structural hairlines, 240° open-bottom circular gauge, surgical `#F7931A` Bitcoin accent, plain-language readings (full technical metrics tucked inside a highlighted collapsible drawer), and instant **`ES / EN`** toggle.
2. **Two Synchronized Decision Modes + Shared DCA Purchase Date (`0 ms` client-side):**
   - **DCA Purchase Date (`Fecha de compra DCA` + `Hoy`):** Pick when you execute DCA buys. When the date matches today, both **Capital Today (`Comprar hoy`)** and **Monthly DCA** highlight live coincidence and project exact calendar dates for every weekly reserve buy. When set to a future date, the panel counts down remaining days and shifts reserve dates cleanly.
   - **Capital Today (`$X`):** Never asks for money you don't have — gives a clear `YES / NO` verdict and splits your exact capital (`100%`) between **Buy Today** and **Weekly Reserve Tranches**.
   - **Monthly DCA:** Applies dynamic multipliers (`2.5x`, `1.5x`, `1.0x`, `0.0x`), pausing in hot zones (`≥ 55`) to build liquidity for deep-value zones (`< 35`).
3. **Private Personal DCA Purchase Journal (`Mi bitácora de compras DCA`):**
   - **Log Past or Today's Buys:** Selecting any historical date back to 2011 auto-fills Bitcoin's real historical price for that day (editable to your exact exchange fill), or click **`Use today's buy`** to prefill today's date, live price, and suggested amount in one click.
   - **Edit, Reorder & Auto-Sort:** Edit or delete any entry, move rows up/down (`↑` / `↓` or drag-and-drop), or click **`Sort by date`** (or the `Date` header) to sort chronologically (`↓` / `↑`).
   - **Live Portfolio Summary & CSV:** Computes **Total Invested**, **BTC Accumulated**, **Average Price**, and **Current Value + P&L %** against live spot, with **CSV Import / Export**.
   - **100% Private Local Storage:** Persisted atomically on your machine in `data/my_dca_purchases.json` (explicitly git-ignored so personal amounts are never pushed to GitHub) with `localStorage` fallback on GitHub Pages.
4. **Instant Startup (`< 0.2 s`) + Parallel Live Refresh (*Stale-While-Revalidate*):**
   - Pre-loads the bundled local snapshot (`data/dashboard_snapshot.json`) in `~10 ms` so the dashboard renders immediately with zero `--` waiting, while fetching live data concurrently (`ThreadPoolExecutor`) in the background and updating seamlessly.
5. **1-Click X Share Card (`1200×675 PNG`), Printable Bluepaper & Immutable Market Log:**
   - Generates a high-DPI PNG share card directly in-browser, opens a clean printable **Bluepaper** (`PDF`), and keeps an append-only daily market record (`data/history_v1.csv`, exportable as CSV).

---

## 📁 Project Structure

```text
btc-watcher/
├── src/
│   ├── config.py                # Model constants, pillar weights, 6 risk bands, paths & thresholds
│   ├── providers.py             # Parallel multi-tier HTTP connectors & fallback chains
│   ├── indicators.py            # Expanding Power Law OLS, NUPL alignment, MM200 & Halving Spiral
│   ├── risk_engine.py           # Anti-retrofitting percentile engine, dispersion & weekly veto
│   ├── dca_plan.py              # Lump-sum capital planner, dynamic DCA & ±3 pt alert hysteresis
│   ├── backtest.py              # Strictly causal equal-budget DCA backtest module (Python)
│   ├── notifier.py              # Executive report formatter & redacted Telegram Bot sender
│   ├── storage.py               # Append-only CSV history & atomic JSON state persistence
│   ├── dashboard.py             # Local stdlib HTTP server (SWR cache, private DCA API, static export)
│   └── main.py                  # CLI entrypoint (--dry-run, --seed-check, --dashboard)
├── web/                         # Source UI (HTML/CSS/JS, Bluepaper, Satoshi font, PWA manifest & SW)
├── docs/                        # Auto-exported live static dashboard served by GitHub Pages
├── assets/                      # README preview screenshot & Windows desktop icon (btc-watcher.ico)
├── data/
│   ├── btc_seed_2011_2017.csv   # Public early BTC OHLCV seed (2010–2017) for reproducibility
│   ├── dashboard_snapshot.json  # Pre-seeded snapshot for instant (<0.2s) local startup + background SWR
│   ├── history_v1.csv           # Daily append-only market audit log
│   ├── state.json               # Alert hysteresis state
│   └── my_dca_purchases.json    # (Local only, git-ignored) Your private personal DCA purchase journal
├── tests/                       # 43 unit & integration tests (causality, fallbacks, SWR, journal, export)
├── .github/workflows/
│   ├── ci.yml                   # Automated pytest CI (Python 3.11 & 3.12)
│   └── btc_watcher.yml          # Daily 00:15 UTC pipeline + snapshot & GitHub Pages refresh
├── WHITEPAPER.md                # Full Spanish Bluepaper / methodology guide in Markdown
├── CONTRIBUTING.md              # Contribution & clean-room IP guidelines
├── iniciar_btc_watcher.bat      # 1-click Windows entrypoint (delegates silently to .vbs)
├── iniciar_btc_watcher.vbs      # Windowless VBScript wrapper (zero black console flashes)
└── iniciar_btc_watcher.ps1      # Silent Windows launcher (health check, auto-open browser & -Stop switch)
```

---

## ⚡ Quick Start (Run 100% Locally)

Works on **Windows, macOS, and Linux** with Python 3.11+ (no paid API keys required):

```bash
# 1. Clone the repository
git clone https://github.com/ElCaneloVZLA/btc-watcher.git
cd btc-watcher

# 2. Create & activate a virtual environment
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

# 3. Install minimal dependencies
pip install -r requirements.txt

# 4. Launch the interactive local Dashboard (opens http://localhost:8789 in < 0.2s)
python -m src.dashboard
```

*(On Windows, you can also double-click `iniciar_btc_watcher.bat` or `iniciar_btc_watcher.vbs` — it launches completely silently with zero black console windows, avoids duplicate instances if already running, opens `http://localhost:8789` automatically, and supports `-Stop` via `iniciar_btc_watcher.ps1 -Stop` for clean shutdown.)*

### Other Useful CLI Modes

```bash
# Print today's quantitative brief in terminal without writing to disk
python -m src.main --dry-run

# Verify full historical continuity (2010 -> today) and API provider health
python -m src.main --seed-check --dry-run

# Export a self-contained static site bundle (e.g., for GitHub Pages)
python -m src.dashboard --export-static docs
```

### Optional Self-Hosted Upgrades (`.env`)
Copy `.env.example` to `.env` if you want to customize:
- `DCA_BASE_USD`: default base budget for CLI reports (`100` by default).
- `BTC_RPC_URL`, `BTC_RPC_USER`, `BTC_RPC_PASS`: query your own **Bitcoin Core full node** instead of `mempool.space`.
- `BGEOMETRICS_API_TOKEN`: optional token for expanded on-chain quota.
- `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID`: optional automated Sunday & extreme-zone Telegram alerts via GitHub Actions Secrets.

---

## 🧪 Running Tests

```bash
pytest -v
```

Verifies **43/43** unit and integration checks:
- Expanding Power Law OLS exact parity against `numpy.polyfit` with strict **zero look-ahead** verification.
- Anti-retrofitting 50/50 expanding + 8-year rolling percentile normalization.
- All 7 valuation zones, 6 risk bands, high-divergence 50% buy cut, and 2-Sunday trend veto.
- Multi-tier provider fallbacks (Bitcoin Core RPC → `mempool.space`, Binance → Kraken, BGeometrics → CoinMetrics MVRV → reweighted 3-pillar mode, STH staleness → `MM200`).
- Instant disk-snapshot startup (`< 0.1 s`) with background *Stale-While-Revalidate* refresh.
- Private local DCA journal roundtrip, validation, custom manual order preservation, and chronological auto-sorting.
- Equal-budget self-funded causal backtest module (`src/backtest.py`) and static GitHub Pages bundle generation.
- Telegram token redaction and append-only CSV immutability.

---

## 🤝 Source-Available & Contributing

100% of this codebase is publicly visible and auditable under the **[PolyForm Shield License 1.0.0](./LICENSE)** — audit every formula, run it locally or on your own node for non-competing use, or open a PR.

- Read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a Pull Request.
- Found a bug or have a quantitative idea? Open an **Issue** or follow the build in public on X: **[@ElCaneloVZLA](https://x.com/ElCaneloVZLA)**.

---

## 🛡️ Protección Legal y Desarrollo Limpio / Legal Shield & Clean-Room Notice

- **ES — Protección Anti-Competencia ([PolyForm Shield 1.0.0](./LICENSE) + [NOTICE](./NOTICE)):** El código y la metodología cuantitativa son públicos y gratuitos para consultar, auditar fórmulas y ejecutar de forma personal o en proyectos no competidores. **Queda estrictamente prohibido copiar, publicar o extraer sus archivos, pilares cuantitativos, fórmulas, parámetros o datos para construir, ofrecer (incluso gratis) o entrenar un producto, servicio o modelo competidor.**
- **ES — Autoría 100% Limpia (*Clean-Room*):** Desarrollado de forma 100% independiente sobre series públicas y matemática causal propia, sin copiar binarios, indicadores cerrados ni archivos sujetos a licencias restrictivas (EULA) de terceros.
- **EN — Anti-Competitor Protection ([PolyForm Shield 1.0.0](./LICENSE) + [NOTICE](./NOTICE)):** Source code and causal methodology are publicly visible and free to inspect, audit, and run locally for personal or non-competing purposes. **Copying, publishing, or extracting its files, quantitative pillars, formulas, calibration weights, or datasets to build, distribute (even free of charge), or train a competing financial/crypto product, service, or AI/ML model is strictly prohibited.**
- **EN — 100% Clean-Room Engineering:** Independently engineered using public network series and original causal formulas, containing zero proprietary binaries or closed-EULA third-party files.

---

## 📄 License

**PolyForm Shield License 1.0.0** — see [LICENSE](./LICENSE) and [NOTICE](./NOTICE).
