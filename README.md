# Segundo Cérebro Clínico

Assistente de raciocínio clínico **100 % no browser** (Vite + React + TypeScript, sem servidor próprio). Pesquisa na sua biblioteca local de artigos, consulta fontes externas, analisa casos multidisciplinares, inclui calculadoras, simulador de PCR (ERC 2025) e memória/exportação.

> ⚠️ **Aviso clínico:** ferramenta de **apoio ao raciocínio e à formação**. Não substitui o julgamento clínico, protocolos institucionais nem as guidelines oficiais. Verifique sempre as fontes citadas. A leitura assistida de ECG/imagens exige a sua confirmação. **Não introduza dados identificáveis de doentes** (use casos anonimizados/fictícios).

## Estado
Fases 1–11 concluídas, mais Quiz e Biblioteca multimédia: chat com RAG e citações, fontes externas (PubMed, PMC, ClinicalTrials, Semantic Scholar, OpenAlex, YouTube), análise de casos (15 secções + verificador), calculadoras gerais/cardiologia/diálise, análise de ficheiros (ECG, relatórios), simulador de PCR alinhado com ERC 2025, memória, casos semelhantes, grafo, ideias de investigação e exportação (Markdown, PDF, BibTeX, RIS).

## Usar
1. Abra **https://alexandrerebeloproject.github.io/HUBHealth/** no **Chrome** (ou Edge).
2. Opcional: menu ⋮ → *Instalar página como aplicação* (PWA, com ícone próprio).
3. Em **Definições** configure o fornecedor de IA (abaixo) e a pasta de artigos.

### Chave Gemini (gratuita)
Obtenha-a em [Google AI Studio](https://aistudio.google.com/apikey), cole em *Definições* e carregue "Carregar modelos Gemini". A chave fica **apenas no localStorage deste browser**; não é enviada para nenhum servidor além da Google, nem incluída nas cópias de segurança.

### Ollama (local, opcional)
1. Instale o [Ollama](https://ollama.com). Para escolher o disco dos modelos defina `OLLAMA_MODELS` (ex.: `D:\Ollama\models`).
2. Permita a origem da app: `OLLAMA_ORIGINS=https://alexandrerebeloproject.github.io` (para desenvolvimento local, `http://localhost:5173`). Reinicie o Ollama.
3. `ollama pull <modelo>` (para imagens, um modelo com visão). Teste em *Definições*.
O modo **Automático** usa Gemini e passa para o Ollama em caso de falha/limite.

### Pasta de artigos
*Definições → Escolher pasta* (ex.: `D:\Alex\Biblioteca Clínica`). Acesso **só de leitura** via File System Access API (Chrome/Edge); o browser pode pedir para renovar a permissão a cada sessão. Indexe e ative/desative fontes na aba *Fontes*. Guidelines com direitos de autor só são usadas a partir da sua própria pasta.

## Biblioteca 3D & Vídeos
Área para guardar modelos 3D e vídeos educativos (anatomia, fisiologia, intervenções cardíacas). Aceita links do YouTube/Vimeo, modelos do Sketchfab, ficheiros `.glb`/`.gltf` e vídeos do seu computador (ficam só neste browser). Permite etiquetas, notas, atribuição/licença e marcadores de tempo. A aba *Sugestões* abre pesquisas em catálogos abertos (Sketchfab, NIH 3D, YouTube); a app não inclui nem copia conteúdo de terceiros — confirme sempre a licença. Os vídeos incorporados usam `youtube-nocookie.com`.

## Privacidade e segurança
- Sem backend, **sem telemetria/analytics**. Dados (casos, notas, sessões, índice) ficam no browser (localStorage/IndexedDB).
- Chamadas de rede apenas para: Gemini (com a sua chave), fontes bibliográficas escolhidas e Ollama local. Uma *Content-Security-Policy* restringe os destinos permitidos.
- Anexos enviados ao Gemini requerem confirmação de que não contêm dados identificáveis.
- Texto de PDFs/HTML externo é sempre apresentado como texto (sem `innerHTML`); ligações externas com `rel="noreferrer"`.
- Não há scraping do Google Scholar (apenas ligações de pesquisa).

## Limitações
- Pesquisa lexical (BM25 + expansão PT/EN), sem embeddings semânticos; PDFs digitalizados sem texto não são indexados (sem OCR).
- Leitura de ECG/imagens por LLM é assistida e pode errar; campos editáveis e confirmação obrigatória.
- Simulador: regras do ALS adulto ERC 2025; valores pediátricos e pós-ROSC provêm só da brochura e estão assinalados como não verificados. Treino, não certificação.
- BibTeX/RIS podem carecer de autores quando a fonte não os fornece.
- APIs externas dependem da disponibilidade/limites de cada serviço.

## Desenvolvimento (Windows / macOS / Linux)
Requer Node 20+.
```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm test           # testes unitários e de integração (vitest)
npm run build      # tsc + build de produção
```
Testes: calculadoras, motor de simulação, parsers, BM25/RAG (incl. 1000 documentos), orquestrador com LLM simulado, componentes. Publicação: GitHub Actions (`.github/workflows/pages.yml`) faz deploy do `main` para GitHub Pages. O antigo script de arranque local deixou de ser necessário.
