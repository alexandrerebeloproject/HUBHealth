# Segundo Cérebro Clínico

App local (FastAPI + React/Vite/TypeScript) de apoio ao raciocínio clínico. Plano completo em [`PLANO_SEGUNDO_CEREBRO_CLINICO.md`](PLANO_SEGUNDO_CEREBRO_CLINICO.md).

> Apoio ao raciocínio clínico; não substitui julgamento profissional nem protocolos da instituição.

## Estado
Fase 1 concluída: esqueleto, tema, navegação (4 abas + subabas de Cardiologia) e Definições.

## Arranque
- Windows: duplo clique em `iniciar.bat`
- Linux/macOS: `./iniciar.sh`

Requisitos: Python ≥ 3.10 e Node.js ≥ 18. A app abre em http://localhost:8000.

## Desenvolvimento
```bash
cd backend && python -m venv .venv && .venv/bin/pip install -e ".[dev]" && .venv/bin/uvicorn app.main:app --reload
cd frontend && npm install && npm run dev   # http://localhost:5173
cd backend && .venv/bin/pytest
```

## Configuração
As definições (incluindo a chave Gemini) ficam em `config.json` fora do repositório
(Windows: `D:\SegundoCerebroClinico\config.json`; outros: `~/SegundoCerebroClinico/config.json`).
Podem ser alteradas com as variáveis `SCC_ROOT` e `SCC_CONFIG`.

## Ícone no Ambiente de Trabalho (Windows)
Duplo clique em `criar-atalho.bat`. O atalho "Segundo Cérebro Clínico" corre tudo em segundo plano e abre a app. A 1.ª vez mostra uma janela com a instalação. Para parar a app: `parar.bat`.
