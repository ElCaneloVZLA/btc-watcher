@echo off
chcp 65001 >nul
cd /d "%~dp0"
if "%~1"=="" (
    start "" wscript.exe //nologo "%~dp0iniciar_btc_watcher.vbs"
    exit /b 0
)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0iniciar_btc_watcher.ps1" %*
