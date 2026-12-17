# Plano de Implementação — "Segundo Cérebro Clínico"

> **ATUALIZAÇÃO DE ARQUITETURA:** a app passou a ser **100% frontend**, publicada no GitHub Pages (repositório público) e usada no Chrome. **Não há backend Python.** Onde o plano diz FastAPI/SQLite/PyMuPDF/watcher, entender: lógica em TypeScript no browser, dados em IndexedDB, PDFs lidos com pdf.js, pasta de artigos via File System Access API (sem *watcher*: botão "reindexar"), Gemini chamado diretamente do browser, Ollama com `OLLAMA_ORIGINS`. Sem dados reais de doentes.

> Documento destinado ao modelo executor (Sonnet). **Nada foi implementado ainda.** Executar fase a fase, com commit no fim de cada fase, na branch `claude/sleepy-edison-krhu6b`. Não criar PR sem pedido explícito. Idioma da interface e das respostas: **português europeu (pt-PT)**.

---

## 0. Decisões de base (já tomadas — não reabrir sem motivo)

| Tema | Decisão | Razão |
|---|---|---|
| Custo | App 100% gratuita, uso individual, sem servidores pagos | Requisito |
| Arquitetura | **App local** (corre no computador do utilizador): backend Python (FastAPI) + frontend React/Vite/TypeScript, servido em `localhost` | Acesso à pasta de artigos no PC, dados nunca saem da máquina (RGPD) |
| Base de dados | SQLite (ficheiro único) + índice vetorial local (`sqlite-vec` ou ChromaDB) | Zero custo, zero administração |
| LLM | Camada de abstração com 2 fornecedores: **(a)** **API Google Gemini** com chave própria do utilizador (BYOK, plano gratuito do Google AI Studio); **(b)** modelo local via **Ollama** (gratuito). Escolha em Definições, e **escolha automática por tipo de caso**: dados identificáveis → Ollama; pesquisa/raciocínio pesado com dados desidentificados → Gemini | Ambos gratuitos; o plano gratuito do Gemini tem limites de pedidos por minuto/dia |
| Embeddings | Modelo local multilingue (ex.: `bge-m3` ou `multilingual-e5` via Ollama/sentence-transformers) | Gratuito, PT funciona bem |
| Empacotamento | **Alvo principal: Windows 10/11.** Script `iniciar.bat` (principal) e `iniciar.sh` (secundário); opcional Tauri | Simplicidade primeiro |

### Fontes — o que é viável e legal (importante)
| Fonte | Método | Nota |
|---|---|---|
| PubMed / PMC | API NCBI E-utilities (gratuita) | Texto integral só PMC Open Access |
| ClinicalTrials.gov | API v2 (gratuita) | |
| Cochrane Library | Pesquisa via PubMed (revisões Cochrane estão indexadas) + link | Sem API aberta |
| SciELO | API/OAI-PMH + pesquisa pública | |
| Semantic Scholar | Graph API (gratuita, chave opcional) | Substitui o Google Académico |
| OpenAlex / Crossref | APIs gratuitas | Complemento (metadados, citações) |
| Google Académico | **NÃO fazer scraping** (viola ToS, bloqueia). Oferecer apenas botão "abrir pesquisa no Google Académico" com a query | |
| MSD Manuals | Sem API oficial: pesquisa via links profundos + o utilizador pode guardar excertos/PDFs na pasta local. Não copiar conteúdo em massa | Direitos de autor |
| ESC (Cardio) | Guidelines são protegidas: **indexar apenas PDFs que o utilizador colocar na pasta local**; na app mostrar link oficial para cada guideline | Direitos de autor |
| YouTube | YouTube Data API v3 (quota gratuita; chave do utilizador) + transcrições quando disponíveis | Usar como fonte de **nível de evidência baixo** (educacional) |
| **Pasta local de artigos científicos** | Indexação RAG de PDFs/DOCX/TXT/MD (ver Fase 3) | **Fonte prioritária** |

Todas as fontes externas ficam atrás de uma interface `SourceConnector` (ver Fase 4) para serem ligáveis/desligáveis em Definições.

---

## 1. Estrutura do repositório

```
Viagens/
├── PLANO_SEGUNDO_CEREBRO_CLINICO.md
├── README.md                    # instalação e uso (pt-PT)
├── iniciar.sh / iniciar.bat
├── backend/
│   ├── pyproject.toml
│   └── app/
│       ├── main.py              # FastAPI
│       ├── config.py            # lê .env / definições
│       ├── db.py, models.py     # SQLite (SQLAlchemy)
│       ├── llm/                 # base.py, gemini.py, ollama.py, router.py
│       ├── rag/                 # ingest.py, chunking.py, embed.py, search.py, watcher.py
│       ├── sources/             # pubmed.py, pmc.py, clinicaltrials.py, scielo.py,
│       │                        # semanticscholar.py, openalex.py, youtube.py, links.py
│       ├── brain/               # prompts/, orchestrator.py, memory.py, evidence.py, safety.py
│       ├── modules/             # general.py, cardio_*.py, dialise.py, simulacao/
│       └── tests/
├── frontend/
│   ├── package.json
│   └── src/
│       ├── theme/               # tokens, fundo ECG, componentes visuais
│       ├── layout/              # Shell, Tabs, SubTabs
│       ├── features/            # chat/, caso/, fontes/, memoria/, simulacao/, definicoes/
│       └── api/
└── data/                        # ignorado pelo git (db, índice, cache)
```
`.gitignore`: `data/`, `.env`, `node_modules/`, `__pycache__/`.

---

## 2. Design visual (baseado nas 2 imagens de referência)

As imagens são de banco de imagens com marca de água → **não usar os ficheiros**. Recriar o estilo com CSS/SVG/Canvas:

- **Fundo**: gradiente azul-marinho profundo (`#020b1f → #06214d`, brilho radial azul `#0a4aa8` no topo), grelha técnica subtil e círculos HUD concêntricos semitransparentes (SVG) como na imagem 2.
- **Linha de ECG animada** (SVG path / canvas) a atravessar o fundo: **branca/azul-clara** (estilo imagem 1) por defeito; **vermelha** para alertas/instabilidade (estilo imagem 2). Respeita `prefers-reduced-motion`.
- **Silhueta "low-poly" holográfica** (malha de pontos/linhas azuis) à direita no ecrã inicial — gerada em SVG/Canvas (partículas ligadas), sem imagens externas.
- Cartões "vidro" (`backdrop-filter: blur`, borda `rgba(80,160,255,.25)`, brilho suave), tipografia limpa (Inter), acentos: ciano `#4cc9f0`, vermelho ECG `#ff3b3b`, âmbar para avisos.
- Modo escuro único (pode ter variante de alto contraste). Contraste WCAG AA no texto.
- Pequenos indicadores HUD (anéis, mini-gráficos) nos cabeçalhos de cada aba — puramente decorativos, sem inventar dados clínicos.

---

## 3. Navegação (4 abas + subabas)

1. **Consulta Geral** (Medicina / Enfermagem)
2. **Cardiologia** — subabas: **Arritmologia** · **Estudos Eletrofisiológicos** · **Hemodinâmica** · **UCIC / Cardio**
3. **Diálise**
4. **Simulação SAV / SBV / DAE**

Transversais (barra lateral ou menu): **Casos** (histórico), **Memória**, **Fontes & Pasta Local**, **Definições**.

Cada aba/subaba = mesma interface base de **chat + painel de caso**, com um **perfil de especialidade** (prompt de sistema, fontes prioritárias, calculadoras/ferramentas e checklists próprios).

---

## 4. O "cérebro" — requisitos funcionais (resumo do pedido, transformado em spec)

### 4.1 Papel do sistema
Consultor clínico permanente + investigador + mentor de enfermagem + parceiro de raciocínio + coorientador. Pensa como **equipa multidisciplinar** (Enf. Especialista em Pessoa em Situação Crítica, Cardiologista, Intensivista, Radiologista, Patologista Clínico, Especialista em Evidence-Based Practice, Investigador, Especialista em Segurança do Doente). Em Diálise acrescentar Nefrologista; em Simulação, Formador/Instrutor SAV.

### 4.2 Formato de resposta para cada caso (dois blocos)
**Bloco A — Narrativa de reunião clínica multidisciplinar** (prosa, não tópicos): conta a história do caso, com cada especialista a intervir, integrando interpretação clínica, correlação laboratorial/imagiológica, **ECG, ecocardiograma**, fisiopatologia, guidelines e artigos. Cada conclusão leva marcador de evidência `[F1]`, `[F2]`…

**Bloco B — Painel estruturado** (secções colapsáveis, para consulta rápida), 15 secções:
1 O que sabemos · 2 O que não sabemos · 3 Achados relevantes · 4 Achados aparentemente irrelevantes mas potencialmente críticos · 5 Relações entre exames · 6 entre sinais clínicos · 7 entre diagnósticos · 8 entre tratamentos · 9 Hipóteses clínicas · 10 Diagnósticos diferenciais · 11 Riscos imediatos · 12 Prioridades clínicas · 13 Cuidados de enfermagem prioritários · 14 Evidência que suporta cada conclusão · 15 Perguntas por responder.

Mais, sempre:
- **Consultoria**: hipótese principal; alternativas; o que apoia/contradiz cada uma; exames em falta; riscos de erro diagnóstico (vieses: ancoragem, fecho prematuro…).
- **Enfermagem avançada**: diagnósticos de enfermagem (linguagem CIPE/NANDA), prioridades, riscos, complicações previsíveis, intervenções independentes e interdependentes, monitorização, indicadores sensíveis aos cuidados de enfermagem, educação ao doente, segurança clínica, continuidade de cuidados, oportunidades de melhoria da prática.
- **Evidência → decisão**: secção "O que esta evidência significa para ESTE doente" (não revisão genérica de literatura).
- **Mentor/Coorientador**: perguntas socráticas ("Porquê esse diagnóstico? Há hipótese melhor? Que guideline? Que artigo contradiz? Que indicador monitorizar primeiro?") e **oportunidades de investigação clínica** no fim.
- **Secção final obrigatória**: `O que provavelmente passaria despercebido` (ligações escondidas, padrões repetidos, análise "insignificante" que muda tudo, exame que contradiz os restantes, diagnóstico raro suportado pelas fontes, guideline recente que muda a abordagem).
- **Frase final obrigatória (literal)**: `O que ainda pode estar escondido neste caso?`
- Cada afirmação classificada como **FACTO / INFERÊNCIA / HIPÓTESE** (etiqueta visual) e com **nível de evidência** (ex.: GRADE alto/moderado/baixo/muito baixo e/ou Classe/Nível ESC quando aplicável; fonte da pasta local, guideline, RCT, meta-análise, caso clínico, opinião de especialista, vídeo educacional).

### 4.3 Regras anti-alucinação e segurança (críticas)
1. **Citar só o que foi recuperado** (RAG/fontes externas). Cada referência `[Fn]` aponta para um chunk real (título, ano, DOI/PMID/URL, página). Se não houver fonte → dizer explicitamente "sem suporte nas fontes; baseado em conhecimento geral do modelo" e marcar como tal.
2. Nunca inventar doses, scores ou valores; calculadoras clínicas (CHA₂DS₂-VASc, HAS-BLED, GRACE, TIMI, Wells, CURB-65, SOFA, qSOFA, Kt/V, URR, correção QTc, anion gap, etc.) implementadas em **código determinístico e testado**, não geradas pelo LLM.
3. Aviso permanente e discreto: "Apoio ao raciocínio clínico; não substitui julgamento profissional nem protocolos da instituição." Alertas de **red flags** (instabilidade) em destaque.
4. **Privacidade**: aviso e ferramenta de **desidentificação** (deteta nomes, nº utente, datas de nascimento, contactos) antes de enviar texto ao LLM em nuvem (**atenção: no plano gratuito do Gemini, a Google pode usar os pedidos para melhorar os seus produtos — por isso a desidentificação é obrigatória antes de qualquer envio ao Gemini, e a app bloqueia o envio se detetar identificadores não removidos**); modo "só local" (Ollama) recomendado para dados sensíveis. Nada é enviado para fora sem ação do utilizador; log local do que é enviado.
5. Distinguir guidelines **vigentes** das substituídas (campo `ano`/`versão` e alerta "existe versão mais recente" quando conhecido).

### 4.4 Entradas do caso
Texto livre + campos estruturados opcionais (idade, sexo, antecedentes, medicação, sinais vitais, analíticas com valores de referência, gasometria) + **upload de imagens/PDF** (ECG, RX, TC, ecocardiograma, relatórios). Imagens são enviadas ao modelo multimodal (Gemini, que é multimodal e lê imagens e PDFs; ou modelo de visão local no Ollama, ex.: `qwen2.5-vl`/`llama3.2-vision`, se o PC o suportar). A app **assume que a leitura de ECG/imagem é assistida e requer confirmação do utilizador** (campo "confirmar/corrigir leitura" antes de integrar no raciocínio).

### 4.5 Memória ("segundo cérebro")
- **Memória por caso** (conversa + factos extraídos) e **memória global** (preferências, protocolos do serviço, aprendizagens, casos anteriores desidentificados).
- Extração automática de "factos do caso" (tabela editável) a cada mensagem; o utilizador pode corrigir/apagar.
- Recuperação semântica de casos anteriores ("casos semelhantes") integrada no raciocínio.
- Vista **Grafo/Mapa de ligações** (nós: diagnósticos, exames, tratamentos, artigos; arestas: relações identificadas) — v1 simples (lista de relações + diagrama).
- Exportar caso para PDF/Markdown (ficheiro local).

---

## 5. Fases de implementação

### Fase 1 — Esqueleto, tema e navegação
- Criar `backend` (FastAPI, `/health`) e `frontend` (Vite + React + TS + Tailwind ou CSS modules).
- Implementar tema (secção 2), `Shell` com as 4 abas + subabas de Cardiologia, ecrã inicial com fundo ECG + silhueta low-poly.
- Definições: escolha de fornecedor LLM, chave API (guardada só localmente, nunca no git), modelo Ollama, caminho da pasta de artigos.
- **Aceitação**: `iniciar.sh` abre a app; navegação funcional; fundo animado a ≥30 fps; responsivo (desktop + tablet); sem erros na consola.

### Fase 2 — Camada LLM e chat base
- Interface `LLMProvider` (`chat`, `stream`, `vision`, `embed`) com `GeminiProvider` (SDK oficial `google-genai`, streaming, imagem/PDF, saída JSON estruturada via `response_schema`, embeddings `gemini-embedding`) e `OllamaProvider` (API REST local em `localhost:11434`).
- `router.py`: escolhe o fornecedor por regra (privacidade, tamanho do contexto, disponibilidade). Se o Gemini devolver erro de limite (HTTP 429), mostrar aviso, aguardar com *backoff* e oferecer continuar no Ollama.
- Nome dos modelos configurável em Definições (não fixar no código; o utilizador escolhe da lista devolvida pela API).
- Opcional: ativar *grounding* com Google Search do Gemini como fonte externa extra (marcada como tal nas citações).
- Chat com streaming em cada aba; perfil de especialidade carregado de `brain/prompts/<aba>.md`.
- Persistência de conversas/casos em SQLite.
- **Aceitação**: mesma conversa funciona nos 2 fornecedores; erros de chave/rede mostram mensagem clara.

### Fase 3 — RAG sobre a pasta local de artigos (prioritário)
- Ingestão de PDF (PyMuPDF; OCR opcional com `ocrmypdf`/tesseract para digitalizados), DOCX, TXT, MD.
- Extrair metadados (título, autores, ano, DOI) → chunking por secção (~800 tokens, sobreposição 100) preservando nº de página.
- Embeddings locais + índice vetorial + **BM25 híbrido** + reranking simples.
- `watcher.py`: reindexa automaticamente ficheiros novos/alterados; ecrã "Fontes & Pasta Local" com estado, nº de documentos, erros, reindexar.
- Tag automática de **tipo de documento** (guideline, RCT, revisão sistemática, meta-análise, caso clínico, livro, protocolo) e **especialidade**.
- **Aceitação**: perguntar sobre um artigo conhecido da pasta devolve resposta com citação clicável (abre o PDF na página certa); 1000 PDFs indexáveis sem bloquear a UI (processamento em background com progresso).

### Fase 4 — Conectores de fontes externas
- Interface `SourceConnector.search(query, filters) -> list[SourceItem]` com cache local e *rate limiting* (respeitar limites NCBI: 3 req/s sem chave).
- Implementar: PubMed (+ filtro "Cochrane", "Systematic Review", "Meta-Analysis", "RCT"), PMC OA, ClinicalTrials.gov, SciELO, Semantic Scholar, OpenAlex, YouTube (pesquisa + transcrição quando existir), `links.py` (botões de pesquisa dirigida: MSD Manuals, ESC, Google Académico, Cochrane Library).
- Pesquisa automática: o orquestrador gera queries (PICO / MeSH) a partir do caso, consulta as fontes ativas, **funde e remove duplicados (DOI/PMID)**, ordena por hierarquia de evidência (guidelines/meta-análises > RCT > coortes > casos > vídeos).
- **Aceitação**: para um caso-exemplo, aparecem ≥5 referências reais com DOI/PMID verificáveis; fontes desligáveis; falha de uma fonte não bloqueia as outras.

### Fase 5 — Orquestrador do raciocínio clínico (núcleo)
- `brain/orchestrator.py` em etapas (cada etapa = chamada LLM com saída JSON validada por Pydantic):
  1. Extração de factos do caso → 2. Recuperação (RAG + externas + casos anteriores + memória) → 3. Interpretação (labs, ECG, imagem, eco) → 4. Debate multidisciplinar (um "papel" por especialista, com discordâncias) → 5. Síntese: Bloco B (JSON das 15 secções + consultoria + enfermagem + perguntas socráticas + "passaria despercebido") → 6. Redação do Bloco A (narrativa) a partir do JSON → 7. **Verificador**: confirma que cada `[Fn]` existe e que afirmações etiquetadas FACTO têm suporte; remove/rebaixa as que não têm.
- Etiquetas FACTO/INFERÊNCIA/HIPÓTESE e nível de evidência em cada item.
- Frase final literal e secção "O que provavelmente passaria despercebido" garantidas por validação (reexecutar etapa se faltarem).
- Modo "conversa rápida" (pergunta simples → resposta curta mas ainda com fontes e pergunta socrática) vs. modo "Caso completo".
- **Aceitação**: testes com 5 casos-modelo (fixtures em `tests/fixtures/`): saída valida o esquema, contém as 15 secções, ≥1 citação real por conclusão principal, e termina com a frase obrigatória.

### Fase 6 — Aba Consulta Geral + Enfermagem
- Fluxo "Novo caso" (formulário + upload), painel Bloco A/B, edição de factos, histórico.
- Painel de enfermagem avançada (secção 4.2) e checklist de segurança do doente (identificação, alergias, reconciliação terapêutica, risco de queda/úlcera/delirium, escala de dor/Braden/Morse/NEWS2).
- Calculadoras determinísticas gerais (NEWS2, qSOFA, SOFA, CURB-65, Wells, Glasgow, Braden, Morse…).

### Fase 7 — Cardiologia (4 subabas)
Perfis de prompt + fontes prioritárias (ESC, AHA/ACC, EHRA/HRS) + ferramentas próprias:
- **Arritmologia**: interpretação sistemática de ECG (ritmo, FC, eixo, intervalos PR/QRS/QT/QTc, ST-T, critérios de BAV, TSV vs TV — Brugada/Vereckei, pré-excitação), calculadoras CHA₂DS₂-VASc, HAS-BLED, QTc (Bazett/Fridericia), risco de torsades; algoritmo de anticoagulação/controlo de ritmo vs frequência segundo ESC FA mais recente.
- **Estudos Eletrofisiológicos**: indicações, preparação do doente, intervalos basais (AH, HV, SNRT, ponto de Wenckebach), protocolos de estimulação, ablação (mapeamento, complicações: tamponamento, lesão esofágica, estenose de veias pulmonares), cuidados de enfermagem pré/intra/pós-procedimento, vigilância do acesso vascular.
- **Hemodinâmica**: coronariografia/ICP, acesso radial vs femoral, TIMI flow, SYNTAX, contraste e nefropatia (cálculo de dose máxima de contraste), complicações (hematoma, pseudoaneurisma, no-reflow, dissecção), cuidados pós-cateterismo, cateterismo direito (PCP, RVP, débito cardíaco Fick/termodiluição — cálculos determinísticos), hemodinâmica de choque.
- **UCIC / Cardio**: SCA, ICA/choque cardiogénico (SCAI stage, vasoativos, MCS: balão intra-aórtico, Impella, ECMO), pós-PCR, arritmias em UCI, monitorização e alarmes, balanço hídrico, ventilação, delirium, indicadores de enfermagem.
- Interpretação de ECG/eco por imagem: fluxo "ver → descrever → pedir confirmação do utilizador → integrar" (secção 4.4).

### Fase 8 — Diálise
- Perfil Nefrologia/Diálise: HD, DP, CRRT/SLED em UCI; acessos (FAV, CVC, prótese), anticoagulação do circuito, prescrição (Qb, Qd, UF, tempo), Kt/V e URR (calculadoras), hipotensão intradialítica, distúrbios eletrolíticos (K⁺, Ca²⁺, Mg²⁺, fosfato), acidose, síndrome de desequilíbrio, peso seco, cardio-renal, infeção de acesso/peritonite, KDIGO/ERA/ESC-nefro.
- Diagnósticos/intervenções de enfermagem em diálise, vigilância do acesso, educação ao doente (dieta, líquidos, acesso), indicadores sensíveis (hipotensão, infeção, coagulação do circuito).

### Fase 9 — Simulação SAV / SBV / DAE
- **Motor de cenários** (máquina de estados): ritmo atual (FV, TV sem pulso, assistolia, AESP, bradicardia, taquicardia, ritmo organizado pós-ROSC), sinais vitais dinâmicos, causas reversíveis (4H/4T), temporizador de ciclos de 2 min, e consequências das ações do utilizador (compressões, ventilação, desfibrilhar/choque, adrenalina, amiodarona, via aérea, pulso, capnografia, DAE).
- Modos: **SBV** (adulto/pediátrico/lactente), **DAE** (passos, segurança, colocação de pás), **SAV adulto**, bradi/taquiarritmias com pulso, **pós-ressuscitação**. Fundamentado na **versão mais recente das guidelines ERC (2025)** e nas normas nacionais (INEM/PNSDA) — versão e ano visíveis no ecrã, indexadas via pasta local para o utilizador poder atualizar.
- Monitor virtual desenhado em canvas (traçado ECG real-time, SpO₂, PA, EtCO₂), desfibrilhador virtual (carga, sincronizar, choque), carro de emergência com fármacos/doses.
- Pontuação e **debriefing** automático (tempo até 1.ª compressão, tempo até 1.º choque, fração de compressões, erros, adesão ao algoritmo) com explicação baseada na guideline e perguntas de reflexão (mentor). Gerador de cenários aleatórios + cenários criados pelo LLM validados contra o motor (o LLM narra; **o motor decide a fisiologia**).
- Registo de sessões e evolução de desempenho.
- **Aceitação**: cenário FV completo jogável; algoritmos testados com testes unitários (sequências corretas e incorretas); sem uso de dados de doentes reais.

### Fase 10 — Memória, grafo e investigação
- Memória global/por caso, recuperação de casos semelhantes, vista de relações (grafo simples com `d3`/`cytoscape`).
- Módulo "Oportunidades de investigação": a partir do caso sugere perguntas PICO, lacunas na literatura e desenhos de estudo; guarda lista de ideias.
- Exportação (PDF/Markdown) e citações (BibTeX/RIS) das referências usadas.

### Fase 11 — Qualidade, segurança e entrega
- Testes: unitários (calculadoras, motor de simulação, parsers), integração (RAG, orquestrador com LLM *mockado*), E2E Playwright (navegação das 4 abas, novo caso, simulação).
- Revisão de segurança: chaves só locais, CORS restrito a `localhost`, sanitização de PDFs/HTML, sem telemetria.
- Documentação `README.md` (instalação Windows/Mac/Linux, configurar Ollama e a chave Gemini (obtida gratuitamente no Google AI Studio), apontar pasta de artigos, limitações, aviso clínico).
- Script de arranque único; verificação de desempenho com 1000 documentos.

---

## 6. Ordem de execução e marcos
1. Fases 1–2 → **Marco A**: app navegável com chat funcional.
2. Fase 3 → **Marco B**: pesquisa na pasta local com citações.
3. Fases 4–5 → **Marco C**: raciocínio clínico completo com evidência verificada.
4. Fases 6–8 → **Marco D**: abas clínicas completas.
5. Fase 9 → **Marco E**: simulador.
6. Fases 10–11 → **Marco F**: memória/investigação e entrega.

## 7. Riscos e mitigação
- **Limites do plano gratuito do Gemini** → cache de respostas e de pesquisas, orquestrador com menos chamadas (juntar etapas quando possível), recurso automático ao Ollama.
- **Alucinação clínica** → RAG obrigatório, verificador, calculadoras em código, etiquetas FACTO/INFERÊNCIA/HIPÓTESE.
- **Direitos de autor (ESC, MSD, livros)** → só indexar o que o utilizador fornece; link-out para o resto.
- **Dados de doentes (RGPD)** → desidentificação, modo local, nada persistido na cloud.
- **Qualidade do modelo local** (Ollama) inferior ao Gemini → avisar e recomendar modelo mínimo; manter prompts modulares.
- **Guidelines desatualizadas** → metadados de versão/ano, alerta de atualização, pasta local atualizável.
- **Interpretação de ECG/imagem por IA pouco fiável** → sempre "assistida", com confirmação humana obrigatória.

## 8. Pontos a confirmar com o utilizador antes da Fase 1
1. ~~Sistema operativo e pasta~~ — **Windows**; pasta de artigos: `D:\Alex\Biblioteca Clínica` (confirmado).
2. ~~Motor de IA e hardware~~ — **decidido: Gemini (chave API do utilizador) + Ollama local.** Hardware confirmado: ver secção 9.
3. Se tem chave YouTube Data API (gratuita) e/ou chave NCBI (opcional).
4. Protocolos institucionais (PDF) a incluir como fonte prioritária.

## 9. Perfil de hardware do utilizador e configuração Ollama

**PC confirmado:** Windows · 16 GB RAM (≈9 GB já em uso no dia a dia) · GPU **NVIDIA GeForce GTX 1660 Ti com 6 GB VRAM** · 2 SSD (C: e D:).

Consequências para a implementação:
- **Modelos de texto (Ollama)**: usar modelos de **7–8B parâmetros quantizados a 4 bits** (≈4,5–5 GB, cabem na VRAM). Por defeito: `qwen2.5:7b` (bom em português e em saída JSON); alternativa `llama3.1:8b`. Aceitar equivalente mais recente da mesma dimensão. **Não** usar modelos ≥14B por defeito (ficariam parcialmente no CPU e muito lentos); permitir só como opção avançada com aviso.
- **Visão local (ECG/imagens sem enviar para a cloud)**: `gemma3:4b` (multimodal, leve). Avisar que a qualidade é inferior à do Gemini; para leitura de imagem desidentificada preferir Gemini.
- **Embeddings**: `bge-m3` via Ollama (≈1,2 GB). Indexação inicial da pasta em lote, em segundo plano, com o modelo de chat **descarregado** da VRAM (Ollama `keep_alive: 0`) para não exceder os 6 GB.
- **Só um modelo grande carregado de cada vez** (`OLLAMA_MAX_LOADED_MODELS=1`); contexto do modelo local limitado (ex.: `num_ctx` 8192) para caber na VRAM; o orquestrador envia ao Ollama contexto RAG mais curto do que ao Gemini.
- **Divisão de trabalho por defeito**: Gemini → raciocínio completo do caso (15 secções + narrativa), pesquisa e leitura de imagem desidentificadas; Ollama → tudo o que tiver dados identificáveis, desidentificação, extração de factos, classificação de documentos e funcionamento sem internet.
- **Assistente de primeira execução** no Windows: verifica se o Ollama está instalado e a correr, descarrega os modelos acima com barra de progresso, testa a GPU (aviso se estiver a usar só CPU) e pede a chave Gemini.
- **RAM**: backend + índice devem caber em < 1,5 GB; avisar o utilizador para fechar aplicações pesadas durante a indexação inicial. **Dados guardados no disco D:** (preferência confirmada) — ver secção 10.

## 10. Caminhos no PC do utilizador (valores por defeito)

| O quê | Caminho |
|---|---|
| Pasta de artigos (só leitura, **nunca alterar/mover/apagar ficheiros**) | `D:\Alex\Biblioteca Clínica` (incluir subpastas) |
| Dados da app (SQLite, índice vetorial, cache, casos, memória, logs) | `D:\SegundoCerebroClinico\data` |
| Exportações (PDF/Markdown/BibTeX) | `D:\SegundoCerebroClinico\exportacoes` |
| Modelos Ollama | definir `OLLAMA_MODELS=D:\Ollama\models` (o assistente de 1.ª execução explica/configura, porque por defeito o Ollama guarda em C:) |

Regras de implementação:
- Caminhos configuráveis em Definições; estes são apenas os valores por defeito. Nunca fixar caminhos no código-fonte — usar `config.py` e um ficheiro `D:\SegundoCerebroClinico\config.json` (fora do repositório).
- Usar `pathlib` e testar com nomes com **espaços e acentos** (`Biblioteca Clínica`) — UTF-8 em todo o lado.
- O *watcher* vigia a pasta e subpastas; o caminho relativo dentro da pasta (ex.: `Cardiologia/ESC/...`) é usado como pista para classificar especialidade e tipo de documento.
- Abrir o PDF original na página citada com o leitor de PDF do Windows ou no visualizador da app (servido só em `localhost`).
- Fazer cópia de segurança simples de `data\` (botão "Exportar/Importar base") — os artigos não precisam de cópia, só o índice é reconstruível.
