@echo off
cd /d "%~dp0backend"
if not exist .venv ( py -3 -m venv .venv || python -m venv .venv )
call .venv\Scripts\activate.bat
python -c "import tensorflow" 2>nul || pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
