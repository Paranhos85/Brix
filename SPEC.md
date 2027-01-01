# Brix — SPEC.md

Documento vivo de contexto e arquitetura do jogo **Brix**, desenvolvido seguindo o fluxo da skill `vibecode-app`.

## 1. Visão Geral

**Brix** é um jogo estilo *Brick Breaker / Breakout* (pranchinha embaixo, bloquinhos em cima, bolinha quicando entre eles) com direção de arte **original inspirada na atmosfera de Hollow Knight (1)**.

- **Pasta local:** `C:\Users\paran\Documents\Brix` (fora do OneDrive/Google Drive)
- **Repositório:** `https://github.com/Paranhos85/Brix`
- **Autor Git padrão:** `Paranhos85` (`paranhosgabriel85@gmail.com`)
- **Idioma da UI:** Português do Brasil

## 2. Escopo implementado

- **Ritmo e aceleração progressiva:** na velocidade normal, base `390` px/s (teto `640` px/s), acelerando **dentro de cada fase** por bloco quebrado (`+4.5` px/s) e combo (`+3.5` px/s até `x10`), além da progressão entre fases. Sub-stepping aumentado para `4`.
- **Dash da Pranchinha (*Manto*):** `Shift` (PC) ou **duplo toque** (celular), com rastro translúcido e recarga curta (`1.05s`).
- **Habilidade Ativa — Barra de Alma (`E` ou botão `Alma`):** carrega ao quebrar selos; cheia, ativa o **Foco de Alma** por `4.6s` (orbe perfurante que atravessa blocos de 1 HP).
- **Curar** — Q ou botão Curar consome a barra cheia e recupera uma vida, até o máximo de três. Não funciona durante o Foco nem consome Alma com a vida cheia.
- **Manual e Opções** — abrem pelo HUD e pausam a partida. Feche o painel pelo botão ou com Esc e retome separadamente. O Manual explica os controles. Opções permite ajustar efeitos e música separadamente, seus volumes, velocidade, tremor e chuva, além de zerar os dois recordes. M ou o botão de som do HUD silencia tudo sem apagar as preferências.
- **Cápsulas (drops):**
  - **Multiorbe (`3`)**: divide a bola em 3 orbes simultâneos (até 6 em tela). Se estiver presa, a bola é lançada ao coletar a cápsula.
  - **Lâmina Larga (`↔`)**: amplia a raquete (`96` → `144` px) por `10s`.
  - **Fúria (`2x`)**: aumenta velocidade e dobra pontuação por `8s`.
- **Selo de Ruptura (explosivo):** blocos âmbar/laranja pulsantes que causam 1 de dano aos blocos vizinhos em reação em cadeia.
- **Game feel:** *hitstop* curto em impactos pesados, ondas de choque, pop-ups flutuantes (`x3`, `RUPTURA!`, `MULTIORBE!`), indicador de velocidade (`1.00x`–`1.64x` na velocidade normal) no HUD e rastro dinâmico.
- **História com 5 fases distintas (com tema de fundo próprio + ciclos infinitos):**
  1. *Encruzilhada* — azul-ardósia frio, corredor central aberto
  2. *Caminho Verde* — esmeralda musgoso, ilhas flutuantes e explosivos em cadeia
  3. *Cidade das Lágrimas* — chuva sutil ao fundo e **pilares indestrutíveis**
  4. *Ninho Profundo* — roxo-obsidiana com vinheta fechada, cofre com entrada estreita e núcleo de 3 HP
  5. *Salão Pálido* — marfim etéreo, fileiras de selos que **deslizam lateralmente**
- **Infinito (Endless)** — cada partida recebe uma semente. A semente e o nível determinam o tema e o mapa simétrico, com dificuldade progressiva, explosivos, pilares e possíveis fileiras móveis sem pilares. O recorde é separado do modo História.
- **Música** — trilhas MP3 locais em `soundtrack/` variam conforme o estado e a fase. O volume diminui na pausa. Os MP3 ficam fora do GitHub e do cache do Service Worker.
- **Áudio procedural (Web Audio API):** sons de impacto, combo crescente, *dash*, *power-up*, ativação de Alma e explosão.
- **PWA** — em HTTP(S), o Service Worker guarda a interface e os scripts para uso offline.

## 3. Estrutura de Arquivos

- `SPEC.md`, `.gitignore`, `Brix.bat`, `icon.svg`, `manifest.json`, `sw.js` (`brix-v17`)
- `index.html`, `style.css`
- `js/storage.js` — `localStorage` seguro (recordes, mudo geral e preferências)
- `js/audio.js` — efeitos procedurais Web Audio API
- `js/music.js` — reprodução e transições das trilhas
- `js/levels.js` — paleta, temas da História e geração procedural do Infinito
- `js/state.js` — constantes, multibola, Alma, buffs, dash e curva de velocidade
- `js/powerups.js` — cápsulas, Barra de Alma, explosões e textos flutuantes
- `js/physics.js` — física anti-*tunneling*, aceleração, dash e colisões
- `js/renderer.js` — Canvas `devicePixelRatio`, temas, chuva, ondas de choque e rastros
- `js/ui.js` — HUD, barra de Alma, velocidade e badges de buffs
- `js/input.js` — mouse, toque/duplo toque, teclado (`Shift`, `E`, `Q`, `P`, `M`)
- `js/engine.js` — loop principal, *hitstop*, fileiras móveis e Service Worker

## 4. Regras Técnicas

- Sem `type="module"` (100% compatível com `file:///` via `<script defer src="...">` e `window.Brix`).
- Sempre que adicionar/renomear arquivos estáticos, atualizar `STATIC_ASSETS` e incrementar `CACHE_NAME` no `sw.js`.
- Commits no padrão Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`).
