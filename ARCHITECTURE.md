# Arquitetura — Circuito Fantasma (Godot 4.8)

O original é um único `index.html` (~156 KB): um `<script id="core">` (vetores, peças, pista) e o script principal
(som, renderizador wireframe em canvas 2D, naves, corrida, HUD, construtor, telas, entradas, laço).
Aqui cada bloco do original virou um módulo com `class_name` e funções `static` de MESMO NOME.

## Módulos

| Módulo | Arquivo | O que é no original |
|---|---|---|
| `G` (autoload) | `core/g.gd` | variáveis globais do script principal: `race`, `mode`, `cfg`, `paused`, `champ`, `demoI`, `selIdx`, `saved`, `records`, `NOW`, `dt_`, `W`, `H` + `LEVE`/`ISTOUCH` |
| `Save` | `core/save.gd` | `store.get/set` (localStorage) com as MESMAS chaves (`cf_pistas`, `cf_cfg`, `cf_rec`, `cf_pad`, `cf_snd`, `cf_vm`, `cf_vf`, `cf_g_<hash>`), em `user://circuito.cfg` |
| `Trk` | `core/track.gd` | `<script id="core">`: `vrot/vnorm/vlerp`, `PIECES`, `GS`, `YAWSMOOTH`, `rawPath`, `buildTrack`, `lastPieceRaw`, `PRESETS` + `trackDecor`, `fr`, `obsState`, `thash` |
| `Rd` | `render/rd.gd` | "RENDERIZADOR WIREFRAME" e "NAVES E OBJETOS": `STY`, `ALPHA`, `mkCam`, `tc`, `dproj`, `wseg/seg`, `face`, `sky`, `drawWorld` (→ `buildStatic`), `drawObs`, `drawArchAt`, `drawOct`, `MODELS/mkModel` (`m_loft`, `m_poly`, `m_ring`, `m_line`), `HOVER`, `hoverOf`, `shipBasis`, `drawTrail`, `drawShip`, `nameTags` |
| vista | `render/view.gd` | uma vista (tela toda ou metade no 2 jogadores): céu, faces, traços fixos/dinâmicos, camada 2D de cima |
| shader | `shaders/lines.gdshader` | `tc` + `seg` (corte NR=0,4 e faixas de distância) + `flush` (brilho ×4 a 16% e núcleo, aditivo) |
| `Cv` | `core/cv.gd` | o `ctx` do canvas 2D (caminhos, traço, preenchimento, texto com Chakra Petch, sombra aproximada) |
| `Race` | `game/race.gd` | "CORRIDA": `startRace`, `prog`, `advance`, `onLap`, `toggleCock`, `msg`, `boom`, `hit`, `damage`, `explode`, `knockOut`, `eliminate`, `landHit`, `crashObs`, `ahead`, `pickItem`, `useLapTurbo`, `useItem`, `startFall`, `respawn`, `aiInput`, `updRace`, `camFor`, `drawRace`, `startChamp`, `demoNext`, `nearS/nearR` + constantes (`AIN`, `AIC`, `HC`, `ITEMS`, `DIFF`, `BANKMAX`, `LAT`, `LDRAG`, `CENT`, `GRAV`, `EMAX`, `PTS`) |
| `Hud` | `game/hud.gd` | `hud`, `cockpit`, `itemIcon`, `fmt` |
| `Bld` | `game/builder.gd` | "CONSTRUTOR": `B`, `bRebuild`, `bPush`, `bAdd`, `renderSeq`, `iconFor`, paleta, `openBuilder`, `drawBuilder`, gestos, `bSave`, código `CF1:` (compatível com o da web) |
| `Scene` | `game/scene.gd` | nós de desenho: as 2 vistas, a malha fixa da pista atual, a linha do 2 jogadores e o véu dos menus |
| `Ui` | `ui/ui.gd` | "TELAS" (HTML/CSS do original refeito em Control): menu, select, help, pause, results (`showResults`), ctl (`renderCtl`, `startCap`, `capPoll`, `ctlLive`), codeM, toast, gpHint, `navMove/navOk/navBack`, `pause`, `goMenu`, `leaveRace`, `setTouch`, `toggleFs` |
| skin | `ui/skin.gd` | o visual dos `button` do CSS (fundo, borda, degradê do `.main`, `.on`, `.gpf`...) |
| título | `ui/title.gd` | o `h1` com contorno e brilho |
| `Touch` | `ui/touch.gd` | `#touch` (botões de toque) com multitoque e inclinação proporcional |
| `Inp` | `ui/inp.gd` | "ENTRADAS" + "CONTROLES DO JOYSTICK": `KEYS`, `TOUCH`, `inputFor`, `pads`, `padFor`, `bVal`, `aVal`, `bLabel`, `ACTS`, `DEFMAP`, `BN`, `padCfg`, `pollPads` |
| `Snd` (autoload) | `audio/snd.gd` | "SOM": `S.*` → `sfx`, `boom`; `engineOn/engineOff/engineUpd`; trilha (`TEMPO`, `musicLevel`) |
| `Loja` | `core/loja.gd` | (novo) ponto previsto para o desbloqueio por compra única |
| laço | `core/main.gd` | `loop`: lê controles, atualiza a corrida (2 passos se o quadro for longo; câmera lenta na foto-chegada) ou o construtor, desenha |

## Desenho (por que fica igual à web)
1. O original projeta cada traço na CPU (`tc`), agrupa por estilo (`LB`) e no `flush` faz duas passadas por grupo em
   modo `lighter`: brilho (largura ×4, alfa ×0,16) e núcleo; a alfa depende da faixa de distância (1 · 0,55 · 0,25).
2. Aqui cada traço é uma instância de MultiMesh (16 floats: A, B, largura, código, cor, anim, parâmetro, vaga de nave)
   e o shader faz exatamente essa conta, com a câmera do `mkCam` em uniforms. As duas passadas são dois
   MultiMeshInstance2D com o mesmo MultiMesh e materiais diferentes (`pass_glow`). Sem bloom extra, sem HDR:
   a mistura aditiva acontece no mesmo espaço de cor do canvas do navegador.
3. Malha fixa por pista (`Rd.buildStatic`, em pedaços de 256 amostras ligados pela distância da câmera);
   buffer dinâmico por quadro (naves por moldes, obstáculos, caixas, faíscas, explosões, anéis).
4. Céu (degradê, estrelas, nebulosa, planeta com anéis, lua), HUD e cockpit: CPU com `Cv`, iguais ao canvas.

## Áudio
`tools/audio/render.py` copia o bloco de som do original e o roda num OfflineAudioContext (Chromium) gerando
`assets/sfx/*.ogg` (efeitos, 3 variações para os que sorteiam frequência), `assets/sfx/eng_*.ogg` (laços das
camadas do motor) e `assets/music/trilha_128.ogg` / `trilha_146.ogg` (o laço de 64 passos; a 146 na última volta).
Barramentos: Master (compressor −16 dB 4:1 como o original) ← Fx (volume de efeitos) ← Eng0/Eng1 (pan ±0,35 no 2J); Music.

## Testes e ferramentas (`tools/`)
- `web_shots.py` / `godot_shots.sh` / `tests.gd`: capturas lado a lado web × Godot nas mesmas cenas.
- `track_test.cjs` / `track_test.gd`: as 5 pistas prontas têm os mesmos números nos dois (diferença < 1 cm/km).
- `--test=modo_*`: corrida inteira de cada modo com piloto automático.
- `build_apk_mac.sh`, `Gerar APK Circuito Fantasma.command`: APK de teste no Mac (igual ao do Patrulha Neon).
