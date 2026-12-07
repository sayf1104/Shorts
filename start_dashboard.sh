#!/usr/bin/env bash
# Start het BeyondTheWings-dashboard en open het in je browser.
cd "$(dirname "$0")"
PORT="${BTW_DASHBOARD_PORT:-8765}"
( sleep 2; (command -v xdg-open >/dev/null && xdg-open "http://127.0.0.1:$PORT") || (command -v open >/dev/null && open "http://127.0.0.1:$PORT") ) >/dev/null 2>&1 &
exec python3 -m studio dashboard --port "$PORT"
