@echo off
chcp 65001 >nul
title BTC Watcher v1.0 — Dashboard Local (Puerto 8789)
cd /d "%~dp0"

echo ================================================================================
echo   INICIANDO BTC WATCHER v1.0 — DASHBOARD CUANTITATIVO DE RIESGO (PC)
echo   URL Local: http://localhost:8789
echo ================================================================================

if not exist ".venv\Scripts\python.exe" (
    echo [1/2] Creando entorno virtual local .venv por primera vez...
    python -m venv .venv
    echo [2/2] Instalando dependencias minimas...
    ".venv\Scripts\pip.exe" install -r requirements.txt
)

".venv\Scripts\python.exe" -m src.dashboard --port 8789 --no-preload
pause
