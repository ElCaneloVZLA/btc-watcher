# BTC Watcher (`btc-watcher-v1`)

## Stack & Architecture
- **Backend / Quant Engine:** Python 3.11+ (`.venv`), strictly causal (anti-retrofitting) risk engine (`0–100`) and DCA planner.
- **Core modules (`src/`):** `risk_engine.py`, `indicators.py`, `dca_plan.py`, `providers.py`, `backtest.py`, `storage.py`, `dashboard.py`, `notifier.py`, `main.py`, `config.py`.
- **Frontend (`web/`):** Vanilla HTML/CSS/JS PWA (`index.html`, `app.js`, `styles.css`, `bluepaper.html`, `sw.js`) exported to static GitHub Pages bundle in `docs/`.
- **Automation (`.github/workflows/`):** `ci.yml` (pytest on Python 3.11 & 3.12) and `btc_watcher.yml` (daily 00:15 UTC snapshot + Pages publish).

## Official Commands
- **Run local dashboard:** `.\iniciar_btc_watcher.bat` or `.venv\Scripts\python.exe -m src.dashboard`
- **Dry-run pipeline:** `.venv\Scripts\python.exe -m src.main --dry-run`
- **Export static Pages bundle:** `.venv\Scripts\python.exe -m src.dashboard --export-static docs --dry-run`
- **Run test suite:** `.venv\Scripts\python.exe -m pytest -v`

## Verification & Local Rules
- **No look-ahead bias:** never introduce full-sample curve fits or future-leaking normalization into `risk_engine.py` or `indicators.py`.
- **Legal Shield & Clean-Room (`PolyForm Shield 1.0.0`):** NEVER copy, import, or commit proprietary files, indicators, or binaries (`*.exe`, `*.dll`) from closed-EULA third-party software. Keep `LICENSE` (`PolyForm Shield License 1.0.0`) and `NOTICE` intact so third parties are prohibited from copying this project's files/formulas/data to build or train a competing product.
- **Privacy:** `data/my_dca_purchases.json` and `.env` are private local data — NEVER commit or export them into `docs/`.
- **Daily Bot-Managed Data Files:** Opening the local dashboard refreshes tracked files `data/dashboard_snapshot.json`, `data/history_v1.csv`, and `data/state.json`, which `github-actions[bot]` also commits daily on `origin/main`. Before committing or pushing code changes, run `git fetch origin`, discard unintended local `data/` diffs, fast-forward `main` to `origin/main`, and stage only the intended files (never blind `git add -A`).
- **Definition of Done:** before reporting any change as complete, run `.venv\Scripts\python.exe -m pytest -v` and, for UI edits in `web/`, verify the dashboard renders cleanly in the browser with zero console errors.
- Keep `WHITEPAPER.md` and `web/bluepaper.html` synchronized when changing risk formulas or bands.
