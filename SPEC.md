# Brix — SPEC.md

Documento vivo de contexto e arquitetura do jogo **Brix**, desenvolvido seguindo o fluxo da skill `vibecode-app`.

## 1. Visão Geral

**Brix** é um jogo estilo *Brick Breaker / Breakout* (pranchinha embaixo, bloquinhos em cima, bolinha quicando entre eles) com direção de arte **original inspirada na atmosfera de Hollow Knight (1)**: profundezas góticas e subterrâneas, paleta escura em azul-ardósia e preto abissal, brilhos frios branco-alma/ciano, poeira/esporos flutuantes, vinheta suave e blocos com aparência de pedras/selos antigos que trincam ao sofrer impacto.

- **Pasta local:** `C:\Users\paran\Documents\Brix` (fora do OneDrive/Google Drive)
- **Branch principal:** `main`
- **Idioma da UI:** Português do Brasil

## 2. Escopo do MVP (v1)

Objetivo: validar o *feeling* da física, controles e estética atmosférica antes de expandir.

- Loop de jogo funcional: `menu`, `playing`, `paused`, `stage_clear`, `gameover`.
- Raquete (*pranchinha*) controlada por **mouse**, **teclado** (`←`/`→` ou `A`/`D`) e **toque** no celular.
- Bola com lançamento (`Espaço` ou clique/toque), ângulo de rebote proporcional ao ponto de impacto na raquete e prevenção básica contra loop horizontal infinito.
- Grade de blocos com estética de pedras/selos antigos (múltiplas camadas de cor e textura sutil desenhadas via Canvas).
- Pontuação, contador de vidas (3), pausa (`P`/`Esc`) e reinício rápido.
- Atmosfera visual inspirada em Hollow Knight: fundo com gradiente abissal, vinheta, esporos/poeira iluminada, rastro branco-alma na bola e partículas suaves ao quebrar blocos.
- **Fora da v1 (pós-v1):** power-ups, combos elaborados, múltiplas fases complexas, chefes, áudio procedural, PWA completo (`manifest.json`, `sw.js`, `icon.svg`) e lançador `.bat`/`.lnk`.

## 3. Stack e Regras Técnicas

- **Stack:** HTML5 Canvas + CSS3 + JavaScript puro (zero dependências externas, roda offline).
- **Compatibilidade `file:///`:** scripts locais modularizados com `<script defer src="...">` e namespace limpo em `window.Brix` (sem `type="module"`, evitando bloqueios de CORS ao abrir direto no Windows).
- **PWA & Desktop (etapa 3):** `icon.svg`, `manifest.json` (`display: "standalone"`), `sw.js` com cache versionado (`brix-v1`, `brix-v2`, ...) e atalho Windows (`--app="file:///..."`).
- **Git:** Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`). Features grandes em branches `feat/<nome>`.

## 4. Estrutura de Arquivos

### Protótipo v1 (atual)
- `SPEC.md` — documento vivo de contexto
- `.gitignore` — arquivos ignorados pelo Git
- `index.html` — protótipo v1 autocontido (HTML + CSS + JS inline) para validação rápida

### Planejada (etapa 3 — Modularização)
- `index.html`, `style.css`
- `js/state.js`, `js/physics.js`, `js/engine.js`
- `js/levels.js`, `js/powerups.js`
- `js/renderer.js`, `js/input.js`, `js/ui.js`
- `js/audio.js`
- `js/storage.js`
- `icon.svg`, `manifest.json`, `sw.js`, `Brix.bat`

## 5. Equipe de 8 Agentes

| # | Papel / Título | Responsabilidade Principal | Módulos / Artefatos |
| --- | --- | --- | --- |
| **1** | **Supervisor (Tech Lead & Orquestrador)** | Mantém visão, atualiza `SPEC.md`, define contratos `window.Brix`, integra entregas e centraliza escritas em disco e Git. | `SPEC.md`, `.gitignore`, contratos, commits |
| **2** | **Engenheiro de Física & Core Engine** | Loop `requestAnimationFrame` com `dt` limitado, estados, colisão precisa (anti-*tunneling*), rebote angular e regras de pontuação/vidas. | `js/engine.js`, `js/physics.js`, `js/state.js` |
| **3** | **Game & Level Designer** | Progressão de fases, curva de dificuldade e mecânicas extras pós-v1 (blocos especiais, power-ups, selos). | `js/levels.js`, `js/powerups.js` |
| **4** | **Artista Técnico & UI/UX (Canvas & CSS)** | Estética inspirada em Hollow Knight (1), responsividade desktop/mobile, `devicePixelRatio`, *juice* visual e HUD. | `index.html`, `style.css`, `js/renderer.js`, `js/input.js`, `js/ui.js` |
| **5** | **Sound Designer (Web Audio API)** | Áudio procedural 100% offline (ecos metálicos/pétreos, sinos sutis, impacto cristalino, *mute*). | `js/audio.js` |
| **6** | **Engenheiro de Plataforma, PWA & Deploy** | Compatibilidade `file:///`, `localStorage`, PWA (`manifest.json`, `sw.js`, `icon.svg`), atalho Windows e deploy HTTPS. | `js/storage.js`, `icon.svg`, `manifest.json`, `sw.js`, `Brix.bat` |
| **7** | **QA & Auditor de Performance** | Testa colisões, casos de borda, mobile/toque, perda de foco e cache do `sw.js`. | Relatórios de bugs, checklist de aceite |
| **8** | **Auditor de Eficiência (Process & Delivery Guard)** | Monitora todos os outros 7 agentes para evitar retrabalho, sobreposição de tarefas, *scope creep*, prompts longos/gargalos e código inchado; audita aderência ao ritmo de 1 objetivo por iteração. | Relatório curto de eficiência por etapa (gargalos, cortes de escopo, prontidão) |

## 6. Protocolo de Workflow

1. **Ler `SPEC.md`** no início de cada nova sessão para retomar o contexto.
2. **Um objetivo claro por iteração** — não misturar refatoração grande, feature nova e mudança visual na mesma rodada.
3. **Escrita e Git centralizados** no orquestrador principal para evitar conflitos.
4. **Checagem do Agente 8 (Auditor de Eficiência)** ao fim de cada marco (v1, modularização, polimento, deploy) para cortar desperdícios antes do próximo passo.
