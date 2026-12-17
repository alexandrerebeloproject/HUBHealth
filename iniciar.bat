@echo off
chcp 65001 >nul
REM Arranca o Segundo Cérebro Clínico em http://localhost:8000
cd /d "%~dp0"
if not exist backend\.venv (
  python -m venv backend\.venv
)
backend\.venv\Scripts\pip install -q -e backend
if not exist frontend\dist (
  pushd frontend
  call npm install
  call npm run build
  popd
)
start "" http://localhost:8000
cd backend
.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8000
