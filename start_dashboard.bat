@echo off
REM Start het BeyondTheWings-dashboard en open het in je browser.
cd /d "%~dp0"
if "%BTW_DASHBOARD_PORT%"=="" set BTW_DASHBOARD_PORT=8765
start "" "http://127.0.0.1:%BTW_DASHBOARD_PORT%"
python -m studio dashboard --port %BTW_DASHBOARD_PORT%
pause
