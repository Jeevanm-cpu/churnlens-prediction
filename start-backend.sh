#!/usr/bin/env bash
# Creates backend/.venv on first run, installs pinned requirements, starts the API on :8000
set -e
cd "$(dirname "$0")/backend"
if [ ! -d .venv ]; then python3 -m venv .venv; fi
source .venv/bin/activate
python -c "import tensorflow" 2>/dev/null || pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 "$@"
