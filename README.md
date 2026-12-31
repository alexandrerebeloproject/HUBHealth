# Segundo Cérebro Clínico

Assistente de raciocínio clínico **100 % no browser** (Vite + React + TypeScript, sem servidor próprio). Pesquisa na sua biblioteca local de artigos, consulta fontes externas, analisa casos multidisciplinares, inclui calculadoras, simulador de PCR (ERC 2025) e memória/exportação.

> ⚠️ **Aviso clínico:** ferramenta de **apoio ao raciocínio e à formação**. Não substitui o julgamento clínico, protocolos institucionais nem as guidelines oficiais. Verifique sempre as fontes citadas. A leitura assistida de ECG/imagens exige a sua confirmação. **Não introduza dados identificáveis de doentes** (use casos anonimizados/fictícios).

## Estado
Fases 1–11 concluídas, mais Quiz, Biblioteca multimédia e a ronda de melhorias de usabilidade (ver «Atalhos e navegação»): chat com RAG e citações, fontes externas (PubMed, PMC, ClinicalTrials, Semantic Scholar, OpenAlex, YouTube), análise de casos (15 secções + verificador), calculadoras gerais/cardiologia/diálise, análise de ficheiros (ECG, relatórios), simulador de PCR alinhado com ERC 2025, memória, casos semelhantes, grafo, ideias de investigação e exportação (Markdown, PDF, BibTeX, RIS).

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

### Banco local de modelos 3D
*Biblioteca → Modelos 3D*: arraste ou escolha ficheiros `.glb`, `.gltf`, `.obj`, `.ply`, `.stl`, uma pasta inteira ou o `.zip` tal como o descarregou (Sketchfab, NIH 3D…). Tudo é convertido para `.glb` e guardado **só neste browser** (IndexedDB), com miniatura e, se vier no `.zip`, a licença. *Cópia de segurança* cria um `.zip` que se repõe pelo mesmo botão de importar. Confirme a licença de cada modelo que importar.

### Pasta de artigos
*Definições → Escolher pasta* (ex.: `D:\Alex\Biblioteca Clínica`). Acesso **só de leitura** via File System Access API (Chrome/Edge); o browser pode pedir para renovar a permissão a cada sessão. Indexe e ative/desative fontes na aba *Fontes*. Guidelines com direitos de autor só são usadas a partir da sua própria pasta.

## Atalhos e navegação
- Cada área tem endereço próprio (ex.: `#/cardio/2` = Cardiologia › Hemodinâmica): o F5 mantém a área e o botão «voltar» funciona. No telemóvel, o menu abre no botão ☰.
- **Ctrl+K**: pesquisa global em secções, conversas, casos, notas, biblioteca e calculadoras. **Alt+1…9**: mudar de área; **Alt+0**: início; **Esc**: parar a resposta da IA.
- Chat: copiar, regenerar, editar a última pergunta, exportar (Markdown/PDF), procurar, renomear e fixar conversas, sugestões para começar. Em Cardiologia/Diálise, as ferramentas ficam num painel lateral recolhível.
- **OCR local** (🔤 Texto num anexo de imagem, no chat e no Novo caso): extrai o texto de prints/relatórios no próprio PC (Tesseract em WebAssembly, servido pela app; ≈7 MB na 1.ª vez).
- **Pesquisa por significado** (Fontes): com o Ollama e `ollama pull bge-m3`, a app gera embeddings dos excertos e junta-os à pesquisa por palavras.
- Calculadoras com favoritos, pesquisa e histórico; Quiz com perguntas próprias e registo dos resultados (código HHQ1 na mensagem do participante) com estatísticas por questão; simulação pediátrica (doses por peso) e relatório de debriefing em PDF.
- Quando é publicada uma versão nova, aparece «Há uma versão nova — Atualizar agora».

## Áreas novas
- **Consulta Geral**: Árvores de decisão (hipercaliemia, hipotensão intradialítica, dor torácica), verificação de Fármacos (doses por TFG, K⁺, QTc, interações), gasometria e estatística (NNT, sensibilidade/especificidade) nas calculadoras. Modelos de pergunta (📋), ditado por voz (🎤), 2.ª opinião, 🔎 verificação de cada frase contra o excerto citado, 🔊 leitura em voz alta e 🔗 partilha por ligação (conteúdo desidentificado dentro do próprio endereço, sem servidor).
- **Evidência**: referências (BibTeX/RIS, Vancouver/APA), leitura crítica (RoB/GRADE), comparação de estudos, revisão sistemática (estratégia + PRISMA), alertas de literatura, comparação de guidelines e leitor com destaques. Fontes com mais de 5 anos levam ⏳.
- **Turno & Notas**: linha temporal de análises com alertas (KDIGO, K⁺, Na⁺, Hb, troponina, lactato), notas SOAP/SBAR/ISBAR/DAR e **Modo turno** por cama (tarefas com hora e lembretes locais, bundles de prevenção, passagem SBAR em PDF).
- **Formação**: flashcards com repetição espaçada, casos interativos (prontos ou gerados pela IA), competências/horas com certificado e **pacotes** para partilhar baralhos, perguntas e casos com colegas.
- **Simulação**: cenários de AESP (tamponamento, hipercaliemia, TEP, pneumotórax), modo equipa (papéis, closed-loop) e monitor do instrutor noutra janela.
- **Fontes**: marque documentos como «⭐ protocolo do serviço» para terem prioridade nas respostas.
- **Página inicial**: painel «Hoje» (flashcards a rever, artigos novos, tarefas do turno, continuar conversas).
- **Definições › Registo de auditoria**: cada pedido à IA (data, fornecedor, modelo, finalidade, n.º de caracteres; nunca o conteúdo), exportável em CSV.

## Coração 3D
*Biblioteca → Coração 3D* (também na pesquisa Ctrl+K e nos atalhos «Ver no Coração 3D» de Cardiologia). Funciona sem internet depois da primeira visita e não envia dados.
- **Anatomia**: mais de 50 estruturas com legendas, ficha (descrição, função, relevância clínica), camadas, transparência, isolar, ocultar e afastar peças. *Expandir* separa o coração todo ou só as áreas escolhidas. Cortes: quatro câmaras, eixo longo, eixo curto e frontal, com profundidade regulável.
- **Fisiologia**: coração a bater com válvulas, ECG, pressões e volume sincronizados; circulação do sangue; condução elétrica; perfusão coronária. Frequência (40 a 180/min), velocidade e fases ajustáveis.
- **Procedimentos** passo a passo: coronariografia, ICP com stent, cateterismo direito, trombectomia coronária e pulmonar, estudo eletrofisiológico, ablações (FA, flutter, TRNAV), TAVI, pacemaker/CDI/TRC, encerramento do apêndice auricular e balão intra-aórtico. Cada um traz acesso, indicações, complicações, vigilância e a guideline de referência.
- **É material de ensino**: condução, cordas tendinosas, cateteres, dispositivos e curvas são esquemáticos e o texto é um resumo. Não substitui protocolos nem formação prática.
- **Modelo**: Human Reference Atlas (HuBMAP), *Heart, Male* e *Blood Vasculature, Male*, licença CC BY 4.0, simplificado e adaptado. Atribuição completa em `frontend/public/modelos/LICENCA.txt` e no botão *Créditos*.
- **Código**: `src/coracao/` (`estruturas.ts` e `procedimentos.ts` têm o conteúdo editável; `ciclo.ts` a fisiologia; `cena.ts` o motor three.js).

## Imagens de exemplo
No chat, peça por exemplo «mostre um exemplo de taquicardia ventricular como imagem», ou use o botão **Imagens** por baixo de qualquer resposta. Em *Biblioteca → Imagens* pode procurar sem conversa.
- **Da sua pasta** (nada sai do computador): figuras dos PDFs indexados, encontradas pela legenda («Figura 2. …») e recortadas da página, e ficheiros de imagem (`png`, `jpg`, `webp`, `svg`…), encontrados pelo nome ou pela subpasta. Para juntar os seus exemplos, guarde na pasta de artigos imagens **desidentificadas** com um nome que diga o que mostram, como `ECG/taquicardia ventricular.png`. As imagens soltas não precisam de reindexação.
- **Da Web**: Wikimedia Commons, só imagens com licença indicada, com autor, licença e ligação para a fonte. A IA escolhe os termos; só esses termos são enviados. A caixa *Imagens da Web (Wikimedia)* desliga esta pesquisa.
- As imagens são escolhidas por palavras-chave e **não são verificadas pela app**: leia sempre a legenda e a fonte. A conversa guarda ligações e caminhos, não cópias das imagens.
- A legenda tem de conter a ideia completa do pedido (ou um sinónimo): pedir «taquicardia supraventricular» não traz figuras de taquicardia ventricular.
- Páginas sem legenda «Figura N» (ex.: diapositivos) só aparecem como reserva, inteiras, quando há poucas figuras com legenda. PDFs digitalizados (sem texto) não são encontrados.
- Código: `src/imagens/` (`termos.ts`, `local.ts`, `web.ts`) e `src/features/imagens/Galeria.tsx`.

## Biblioteca 3D & Vídeos
Área para guardar modelos 3D e vídeos educativos (anatomia, fisiologia, intervenções cardíacas). Aceita links do YouTube/Vimeo, modelos do Sketchfab, ficheiros `.glb`/`.gltf` e vídeos do seu computador (ficam só neste browser). Permite etiquetas, notas, atribuição/licença e marcadores de tempo. A aba *Sugestões* abre pesquisas em catálogos abertos (Sketchfab, NIH 3D, YouTube); não descarregam nada: confirme sempre a licença antes de usar. Os vídeos incorporados usam `youtube-nocookie.com`.

## Privacidade e segurança
- Sem backend, **sem telemetria/analytics**. Dados (casos, notas, sessões, índice) ficam no browser (localStorage/IndexedDB).
- Chamadas de rede apenas para: Gemini (com a sua chave), fontes bibliográficas escolhidas, Wikimedia Commons (só os termos da pesquisa de imagens, nunca o texto da conversa; pode desligar no chat) e Ollama local. Uma *Content-Security-Policy* restringe os destinos permitidos.
- Anexos enviados ao Gemini requerem confirmação de que não contêm dados identificáveis.
- Texto de PDFs/HTML externo é sempre apresentado como texto (sem `innerHTML`); ligações externas com `rel="noreferrer"`.
- Não há scraping do Google Scholar (apenas ligações de pesquisa).
- **Ditado por voz** usa o reconhecimento de fala do Chrome, que envia o áudio para os servidores da Google; a app avisa antes da 1.ª utilização. Não dite dados identificáveis.
- Ligações de partilha contêm o texto da conversa (com identificadores detetados substituídos): quem tiver a ligação consegue lê-la.

## Limitações
- Pesquisa por palavras (BM25 + expansão PT/EN); a pesquisa por significado é opcional e precisa do Ollama com um modelo de embeddings. PDFs digitalizados (só imagem) não são indexados; o OCR local serve para imagens anexadas.
- Leitura de ECG/imagens por LLM é assistida e pode errar; campos editáveis e confirmação obrigatória.
- Simulador: regras do ALS adulto ERC 2025; cenários pediátricos com doses do ERC Paediatric Life Support (2021), não conferidas com o texto completo ERC 2025 de pediatria; pós-ROSC só da brochura. Treino, não certificação.
- BibTeX/RIS podem carecer de autores quando a fonte não os fornece.
- Regras de fármacos, árvores e bundles são de apoio e não exaustivas; confirmar com RCM/protocolos locais.
- A verificação de afirmações compara termos, não significado: «suportada» não garante que a frase esteja certa.
- Os lembretes do Modo turno só funcionam com a app aberta.
- APIs externas dependem da disponibilidade/limites de cada serviço.

## Desenvolvimento (Windows / macOS / Linux)
Requer Node 20+.
```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm test           # testes unitários e de integração (vitest)
npm run build      # tsc + build de produção
npm run e2e        # testes dos ecrãs no Chromium (Playwright; precisa do build)
```
O GitHub Actions corre os testes (`.github/workflows/testes.yml`) em cada push. Testes: ecrãs (navegação, chat, OCR, calculadoras, simulação, quiz, telemóvel), calculadoras, motor de simulação, parsers, BM25/RAG (incl. 1000 documentos), orquestrador com LLM simulado, componentes. Publicação: GitHub Actions (`.github/workflows/pages.yml`) faz deploy do `main` para GitHub Pages. O antigo script de arranque local deixou de ser necessário.
