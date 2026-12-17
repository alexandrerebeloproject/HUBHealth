@echo off
chcp 65001 >nul
REM Arranca o Segundo Cérebro Clínico em http://localhost:8000
cd /d "%~dp0"
REM Se já estiver a correr, só abre o browser
netstat -ano | findstr ":8000 " | findstr LISTENING >nul && (start "" http://localhost:8000 & exit /b)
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
cd backend
start "" /b cmd /c "timeout /t 3 >nul & start http://localhost:8000"
.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8000
