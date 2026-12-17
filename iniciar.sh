#!/usr/bin/env bash
# Arranca o Segundo Cérebro Clínico (backend + frontend compilado) em http://localhost:8000
set -e
cd "$(dirname "$0")"
[ -d backend/.venv ] || python3 -m venv backend/.venv
backend/.venv/bin/pip install -q -e backend
if [ ! -d frontend/dist ]; then
  (cd frontend && npm install && npm run build)
fi
echo "A abrir http://localhost:8000"
(sleep 2; command -v xdg-open >/dev/null && xdg-open http://localhost:8000 || command -v open >/dev/null && open http://localhost:8000) >/dev/null 2>&1 &
cd backend && .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
