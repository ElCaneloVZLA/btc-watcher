# ₿ BTC Watcher — Anti-Retrofitting Quantitative Bitcoin Risk Engine

[![Live Dashboard](https://img.shields.io/badge/Live_Dashboard-Auto--Updated_Daily-f59e0b?style=for-the-badge)](https://elcanelovzla.github.io/btc-watcher/)
[![Python](https://img.shields.io/badge/Python-3.11%2B-3b82f6?style=for-the-badge)](https://www.python.org/)
[![Tests](https://img.shields.io/badge/Tests-41%2F41_Passing-22c55e?style=for-the-badge)](#running-tests)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](./LICENSE)

An **open-source, strictly causal (anti-retrofitting)** quantitative & on-chain Bitcoin risk monitor (`0–100`), interactive capital-deployment advisor, and self-funded DCA backtester. Auto-updates daily for **$0/month** on GitHub Pages — or runs **100% locally** on your machine with zero paid API keys.

<p align="center">
  <a href="https://elcanelovzla.github.io/btc-watcher/">
    <img src="./assets/dashboard-preview.png" alt="BTC Watcher Live Dashboard Preview" width="100%" />
  </a>
</p>

> **Try it live (no install, mobile PWA, updated daily via GitHub Actions):** **[elcanelovzla.github.io/btc-watcher](https://elcanelovzla.github.io/btc-watcher/)** · Also includes a printable **[Bluepaper (ES)](https://elcanelovzla.github.io/btc-watcher/bluepaper.html)**.

> **Educational Quantitative Tool (Not Financial Advice):** BTC Watcher is a deterministic statistical framework built to support disciplined, emotion-free long-term decisions. It does not predict short-term price movements and does not constitute personalized financial advice.

---

## ✨ Why Anti-Retrofitting Matters

Most crypto "rainbow charts" and risk indicators on social media fit a curve using **today's** full price history and then point backward saying *"look how perfectly it called the 2017 top!"* — that is classic **look-ahead bias (retrofitting)**.

**BTC Watcher forbids look-ahead bias by design:**
- Every single historical day $t$ is evaluated **exclusively** using observations $\le t$.
- The Power Law OLS regression and $\sigma_{\le t}$ bands expand strictly day-by-day from Genesis (`2009-01-03`).
- Raw pillar metrics are normalized into `0–100` by blending **50% full expanding historical percentile** + **50% rolling 8-year percentile** (2 Halving cycles):

$$\text{Score}_t = \big(0.50 \cdot P_{\text{exp}}(\le t) + 0.50 \cdot P_{8\text{Y}}(\le t)\big) \times 100$$

---

## 🧠 Architecture: 4 Independent Causal Pillars (`0–100`)

| Weight | Pillar | Signal & Automatic Fallback Chain |
| :---: | :--- | :--- |
| **35%** | **1. Structural Valuation (Power Law + 7 Rainbow Bands)** | Expanding log-log OLS $\log_{10}(P) = a_t + b_t \log_{10}(\text{days since Genesis})$ with cumulative residual bands (`-1.5σ` Fire Sale → `+1.6σ` Extreme Bubble). |
| **35%** | **2. Network Unrealized Profit (NUPL)** | `BGeometrics` → derived $1 - 1/\text{MVRV}$ via `CoinMetrics Community` → automatic proportional reweighting (`54% / 31% / 15%`) if all feeds fail. |
| **20%** | **3. Short/Mid Momentum** | `Price / STH Realized Price`, automatically falling back to **`Price / 200-Day Moving Average`** if on-chain STH data lags `> 4` days. |
| **10%** | **4. Halving Cycle Spiral** | Deterministic 210,000-block clock ($50(1 + \cos(2\pi(p - 0.28)))$), peaking at `28%` post-halving and bottoming at `78%`. Uses local Bitcoin Core RPC or `mempool.space`. |

### 🛡️ 3 Built-In Safety Brakes
1. **Weekly Trend Veto (`2 Sundays`):** Checks the last 2 UTC Sunday closes against `STH Realized Price / 200D MA`. If both closed below, structural caution activates — blocking false "bull euphoria" readings and moderating immediate lump-sum deployment.
2. **High-Divergence 50% Cut:** If the spread between the highest and lowest pillar exceeds `35 pts`, suggested buy sizing is automatically cut by `50%`.
3. **±3-Point Alert Hysteresis:** Prevents spam when risk oscillates near an extreme threshold (`< 20` or `≥ 70`).

---

## 🚀 Key Features in the Live Dashboard & PWA

1. **Two Real-World Decision Modes (`0 ms` client-side recalculation):**
   - **💡 "I have \$X today" (Lump-Sum Deployment):** Never asks for money you don't have — gives a clear `YES / NO` verdict and splits your exact capital (`100%`) into **Buy Today** vs. **Weekly Reserve Tranches**.
   - **📅 "Monthly DCA":** Applies dynamic multipliers (`2.5x`, `1.5x`, `1.0x`, `0.0x`), pausing in hot zones (`≥ 55`) to build dry powder for crashes (`< 35`).
2. **Causal Backtest Simulator (BTC Watcher vs. Blind Fixed DCA):**
   - Compares both strategies under the **exact same total monthly budget** (self-funded cash-reserve model — zero infinite-wallet cheating) across any cycle (`2014`, `2017`, `2020`, `2021 Peak`, `2022`, `4Y`).
   - Supports **Accumulate Only** and **Full Cycle (+ Profit-Taking ≥ 70)** modes with side-by-side ROI, BTC stacked, average entry discount, max drawdown, and interactive equity curve.

   | Start Period (`$100/mo` equal budget) | Blind Fixed DCA (Value / Max DD) | BTC Watcher Accumulate (Value / Max DD) | BTC Watcher Full Cycle (Value / Max DD) |
   | :--- | :---: | :---: | :---: |
   | **2021 Peak (`2021-11` → `2026-12`)** | `$7,011` (`+13.1%` / `-60.2%` DD) | **`$8,526`** (`+37.5%` / `-50.7%` DD) | **`$9,680`** (`+56.1%` / **`-38.2%` DD**) |
   | **2022 Bear (`2022-01` → `2026-12`)** | `$6,844` (`+14.1%` / `-60.0%` DD) | **`$7,995`** (`+33.2%` / `-49.3%` DD) | **`$9,032`** (`+50.5%` / **`-37.0%` DD**) |
   | **2020 Pre-Halving (`2020-01` → `2026-12`)** | `$14,227` (`+69.4%` / `-70.1%` DD) | **`$14,504`** (`+72.7%` / `-54.5%` DD) | **`$15,453`** (`+84.0%` / **`-47.4%` DD**) |

   *(Strictly causal out-of-sample simulation with zero look-ahead bias; early pre-2017 parabolic bull entries favor blind DCA on raw upside while BTC Watcher cuts peak-to-trough drawdown significantly. Test every date live in the dashboard.)*
3. **1-Click X / Twitter Share Card (`1200×675 PNG`):** Generates an HD visual snapshot of today's gauge, 4 pillar scores, spot vs. fair value, and verdict directly in the browser.
4. **Bilingual `ES / EN` + Mobile PWA:** Full Spanish/English toggle, touch-scrubbable Canvas charts, installable on iPhone/Android, and daily GitHub Actions auto-publishing to `docs/`.
5. **Immutable Audit Log (`data/history_v1.csv`):** Append-only daily snapshot record exportable as CSV in one click.

---

## 📁 Project Structure

```text
btc-watcher/
├── src/
│   ├── config.py              # Model constants, pillar weights, 6 risk bands & thresholds
│   ├── providers.py           # Resilient multi-tier HTTP connectors & fallback chains
│   ├── indicators.py          # Expanding Power Law OLS, NUPL alignment, MM200 & Halving Spiral
│   ├── risk_engine.py         # Anti-retrofitting percentile engine, dispersion & weekly veto
│   ├── dca_plan.py            # Lump-sum capital planner, dynamic DCA & ±3 pt alert hysteresis
│   ├── backtest.py            # Self-funded causal DCA backtester (Watcher vs. Fixed DCA)
│   ├── notifier.py            # Executive report formatter & redacted Telegram Bot sender
│   ├── storage.py             # Append-only CSV history & atomic JSON state persistence
│   ├── dashboard.py           # Local stdlib HTTP server + static GitHub Pages exporter
│   └── main.py                # CLI entrypoint (--dry-run, --seed-check, --dashboard)
├── web/                       # Source UI (HTML/CSS/JS, Bluepaper, PWA manifest, SW & icons)
├── docs/                      # Auto-exported live static dashboard served by GitHub Pages
├── data/
│   ├── btc_seed_2011_2017.csv # Public early BTC OHLCV seed (2010–2017) for reproducibility
│   ├── history_v1.csv         # Daily append-only audit log
│   └── state.json             # Alert hysteresis state
├── tests/                     # 41 unit & integration tests (causality, fallbacks, backtest, export)
├── .github/workflows/
│   ├── ci.yml                 # Automated pytest CI (Python 3.11 & 3.12)
│   └── btc_watcher.yml        # Daily 00:15 UTC pipeline + GitHub Pages refresh
└── iniciar_btc_watcher.bat    # Optional 1-click Windows local launcher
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

# 4. Launch the interactive local Dashboard (opens http://localhost:8789)
python -m src.dashboard
```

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

Verifies **41/41** unit and integration checks:
- Expanding Power Law OLS exact parity against `numpy.polyfit` with strict **zero look-ahead** verification.
- Anti-retrofitting 50/50 expanding + 8-year rolling percentile normalization.
- All 7 Rainbow bands, 6 Risk bands, high-divergence 50% buy cut, and 2-Sunday trend veto.
- Multi-tier provider fallbacks (Bitcoin Core RPC → `mempool.space`, Binance → Kraken, BGeometrics → CoinMetrics MVRV → reweighted 3-pillar mode, STH staleness → `MM200`).
- Equal-budget self-funded causal backtest behavior (accumulate & full-cycle profit-taking modes) and static GitHub Pages bundle generation.
- Telegram token redaction and append-only CSV immutability.

---

## 🤝 Open Source & Contributing

100% of this codebase is open-source under the **MIT License** — fork it, audit every formula, run it on your own node, or open a PR.

- Read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a Pull Request.
- Found a bug or have a quantitative idea? Open an **Issue** or follow the build in public on X: **[@ElCaneloVZLA](https://x.com/ElCaneloVZLA)**.

---

## 📄 License

MIT License — see [LICENSE](./LICENSE).
