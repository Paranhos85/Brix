# Brix — SPEC.md

Documento vivo de contexto e arquitetura do jogo **Brix**, desenvolvido seguindo o fluxo da skill `vibecode-app`.

## 1. Visão Geral

**Brix** é um jogo estilo *Brick Breaker / Breakout* (pranchinha embaixo, bloquinhos em cima, bolinha quicando entre eles) com direção de arte **original inspirada na atmosfera de Hollow Knight (1)**: profundezas góticas e subterrâneas, paleta escura em azul-ardósia e preto abissal, brilhos frios branco-alma/ciano, poeira/esporos flutuantes, vinheta suave e blocos com aparência de pedras/selos antigos que trincam ao sofrer impacto.

- **Pasta local:** `C:\Users\paran\Documents\Brix` (fora do OneDrive/Google Drive)
- **Branch principal:** `main`
- **Autor Git padrão:** `Paranhos85` (`paranhosgabriel85@gmail.com`)
- **Idioma da UI:** Português do Brasil

## 2. Escopo Implementado (v2 — Modular + Áudio + PWA)

- Loop de jogo completo: `menu`, `playing`, `paused`, `stage_clear`, `gameover`.
- **4 fases artesanais** com loop infinito de ciclos (`+25%` pts por ciclo):
  1. *Encruzilhada* (introdução, selos de 1 HP)
  2. *Caminho Verde* (arcos orgânicos e primeiros selos de 2 HP)
  3. *Cidade das Lágrimas* (colunas e torres de 2 HP)
  4. *Ninho Profundo* (núcleo protegido com selos de 3 HP)
- Rachaduras luminosas em blocos de múltiplos hits (`hp < maxHp`).
- Raquete (*pranchinha*) controlada por **mouse**, **teclado** (`←`/`→` ou `A`/`D`) e **toque** no celular.
- Lançamento com `Espaço`/clique/toque, pausa (`P`/`Esc`), *mute* (`M` ou botão no HUD) e pausa automática ao trocar de aba.
- Pontuação, recorde persistido em `localStorage`, contador de vidas (3) e combos.
- Áudio 100% procedural via Web Audio API (ecos suaves, sinos/cristais com *pitch* crescente por combo, trincas graves e *reverb* procedural).
- Suporte offline e instalável: `icon.svg`, `manifest.json`, `sw.js` (`brix-v1`) e lançador Windows `Brix.bat` (`--app="file:///..."`).
- **Próximo passo (pós-v2 / opcional):** mecânicas extras (ex.: *Foco/Alma*, *Multiorbe*, *Lâmina Larga*, *Selo de Ruptura*) e deploy em HTTPS (GitHub Pages / Vercel).

## 3. Stack e Regras Técnicas

- **Stack:** HTML5 Canvas + CSS3 + JavaScript puro (zero dependências externas, roda offline).
- **Compatibilidade `file:///`:** scripts locais modularizados com `<script defer src="...">` e namespace limpo em `window.Brix` (sem `type="module"`).
- **PWA:** `sw.js` registrado apenas em `http:`/`https:`. Sempre que adicionar ou renomear arquivos, atualizar `STATIC_ASSETS` e incrementar `CACHE_NAME` (`brix-v2`, `brix-v3`, ...).
- **Git:** Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`). Features grandes em branches `feat/<nome>`.

## 4. Estrutura de Arquivos (Atual)

- `SPEC.md` — documento vivo de contexto
- `.gitignore` — arquivos ignorados pelo Git
- `index.html` — marcação semântica e carga ordenada via `<script defer>`
- `style.css` — layout responsivo, HUD e overlays atmosféricos
- `icon.svg`, `manifest.json`, `sw.js` — empacotamento PWA offline
- `Brix.bat` — lançador desktop Windows (Edge/Chrome em modo `--app`)
- `js/storage.js` — persistência segura de recorde e mute (`localStorage` + fallback)
- `js/audio.js` — áudio procedural Web Audio API
- `js/levels.js` — paleta e 4 fases artesanais
- `js/state.js` — constantes, estado global e entidades
- `js/physics.js` — rebote angular, anti-*tunneling*, múltiplos hits e combos
- `js/renderer.js` — Canvas `devicePixelRatio`, esporos, rachaduras e partículas
- `js/ui.js` — HUD e overlays
- `js/input.js` — mouse, toque, teclado, `visibilitychange` e desbloqueio de áudio
- `js/engine.js` — loop principal, transições de fase e registro do Service Worker

## 5. Equipe de 8 Agentes

| # | Papel / Título | Responsabilidade Principal | Módulos / Artefatos |
| --- | --- | --- | --- |
| **1** | **Supervisor (Tech Lead & Orquestrador)** | Mantém visão, atualiza `SPEC.md`, define contratos `window.Brix`, integra entregas e centraliza escritas em disco e Git. | `SPEC.md`, `.gitignore`, contratos, commits |
| **2** | **Engenheiro de Física & Core Engine** | Loop `requestAnimationFrame` com `dt` limitado, estados, colisão precisa (anti-*tunneling*), rebote angular e regras de pontuação/vidas. | `js/engine.js`, `js/physics.js`, `js/state.js` |
| **3** | **Game & Level Designer** | Progressão de fases, curva de dificuldade e mecânicas extras. | `js/levels.js` |
| **4** | **Artista Técnico & UI/UX (Canvas & CSS)** | Estética inspirada em Hollow Knight (1), responsividade desktop/mobile, `devicePixelRatio`, *juice* visual e HUD. | `index.html`, `style.css`, `js/renderer.js`, `js/input.js`, `js/ui.js` |
| **5** | **Sound Designer (Web Audio API)** | Áudio procedural 100% offline (ecos metálicos/pétreos, sinos sutis, *mute*). | `js/audio.js` |
| **6** | **Engenheiro de Plataforma, PWA & Deploy** | Compatibilidade `file:///`, `localStorage`, PWA, atalho Windows e deploy HTTPS. | `js/storage.js`, `icon.svg`, `manifest.json`, `sw.js`, `Brix.bat` |
| **7** | **QA & Auditor de Performance** | Testa colisões, casos de borda, mobile/toque, perda de foco e cache do `sw.js`. | Relatórios de bugs, checklist de aceite |
| **8** | **Auditor de Eficiência (Process & Delivery Guard)** | Monitora os outros 7 agentes para evitar retrabalho, sobreposição, *scope creep* e código inchado. | Relatório curto de eficiência por etapa |
