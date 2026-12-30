# Contributing to BTC Watcher

Thanks for your interest in contributing! This project is **100% source-available under the [PolyForm Shield License 1.0.0](./LICENSE)** (see also **[NOTICE](./NOTICE)**) — bug reports, quantitative model improvements, new free data fallbacks, UI enhancements, and documentation improvements for non-competing use are welcome.

## Core Engineering Principles

1. **Strict Anti-Retrofitting (Zero Look-Ahead Bias):** Every historical metric, regression, standard deviation, and percentile on date $t$ MUST use strictly causal data $\le t$. PRs that introduce full-sample fitting or future leakage will not be accepted.
2. **Zero Mandatory Paid APIs:** The engine must remain fully runnable out of the box with free public data providers and multi-tier fallbacks (optional API tokens or local Bitcoin Core RPC must remain optional).
3. **Python ↔ JavaScript Decision Parity:** If you change risk bands, capital deployment splits, multipliers, divergence cuts, or weekly trend veto logic in `src/dca_plan.py` / `src/backtest.py`, mirror the exact client-side recalculation in `web/app.js` so instant local updates and GitHub Pages stay 1:1 consistent.
4. **Add Unit Tests:** Every model, provider fallback, cache/journal, backtest, or static export change must include unit tests in `tests/` and pass `pytest -v`.
5. **Never Commit Private Data or Credentials:** Keep `.env`, API tokens, Telegram credentials, and `data/my_dca_purchases.json` (your personal DCA purchase log) out of commits (`.gitignore` already excludes them).
6. **100% Clean-Room & Anti-Competitor Shield:** Never submit binaries (`*.exe`, `*.dll`), proprietary indicators, or datasets copied from closed-EULA third-party software. Under [PolyForm Shield License 1.0.0](./LICENSE), copying or extracting this repository's files, formulas, or data to build, distribute, or train a competing product or model is strictly prohibited.

## Local Development Setup

```bash
git clone https://github.com/ElCaneloVZLA/btc-watcher.git
cd btc-watcher
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS / Linux: source .venv/bin/activate
pip install -r requirements.txt
pytest -v
```

## Opening a Pull Request

1. Fork the repository and create a descriptive branch (`feat/new-fallback`, `fix/nupl-alignment`, etc.).
2. Run `pytest -v` and confirm all tests pass.
3. Open a Pull Request clearly describing the change, mathematical motivation, and test coverage.
