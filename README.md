# Segundo Cérebro Clínico

App local (FastAPI + React/Vite/TypeScript) de apoio ao raciocínio clínico. Plano completo em [`PLANO_SEGUNDO_CEREBRO_CLINICO.md`](PLANO_SEGUNDO_CEREBRO_CLINICO.md).

> Apoio ao raciocínio clínico; não substitui julgamento profissional nem protocolos da instituição.

## Estado
Fases 1–10 concluídas: tema, navegação, Definições, Gemini/Ollama, chat com anexos e painel de atividade, pesquisa local e externa com citações, Caso completo (15 secções + verificador), Consulta Geral (novo caso, calculadoras, checklist de segurança, histórico e exportação).

## Usar
Abrir **https://alexandrerebeloproject.github.io/HUBHealth/** no **Chrome** (ou Edge). Para ter um ícone: menu ⋮ → *Transmitir, guardar e partilhar* → *Instalar página como aplicação*.

Os dados (definições, chave Gemini) ficam só no browser. A pasta de artigos é escolhida em Definições (acesso só de leitura; o Chrome pede permissão de novo de tempos a tempos).

Ollama: para a app o poder usar, arrancar o Ollama com `OLLAMA_ORIGINS=https://alexandrerebeloproject.github.io`.

## Desenvolvimento
```bash
cd frontend && npm install && npm run dev
```
