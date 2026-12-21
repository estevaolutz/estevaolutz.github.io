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
| `Rd` | `render/rd.gd` | estilos `STY`, câmera `mkCam`/`tc`, buffers por quadro (`wseg`, `glow`, `panel`), traços fixos (`buildStatic`), `drawObs`, `shipBasis`, `drawTrail`, `drawShip`, `nameTags` |
| `Tema` | `render/tema.gd` | (novo) direção de arte: Metrópole, Cânion em Brasa, Selva de Aurora, Abismo, Tempestade — paleta, céu, astro, prédios, ar |
| `Solid` | `render/solid.gd` | (novo) malhas do mundo: piso, muretas, túneis, prédios, cordilheira, chão, estrelas |
| `Ships` | `render/ships.gd` | (novo) as 5 naves como malha sólida + linhas (`loft`, `plate`, `nozzle`) |
| `Fx` | `render/fx.gd` | (novo) partículas na GPU (substitui `race.fx`) |
| `Post` | `render/post.gd` | (novo) bloom, ondas de choque, separação de cores, borrão do turbo, vinheta, clarão |
| `Q` | `core/quality.gd` | (novo) níveis de qualidade e modo automático |
| vista | `render/view.gd` | uma vista = SubViewport 3D + camada 2D (HUD); no 2 jogadores são duas olhando o mesmo mundo |
| shaders | `shaders/*.gdshader` | `lines3d` traços, `glow3d` chamas/luzes, `deck` piso com grade que se deforma, `wall`, `tube`, `ground`, `tower`, `mount`, `ship`, `hazard`, `sky_bake`+`sky`, `stars`, `astro`, `dust`, `parts3d`, `post_*` |
| `Cv` | `core/cv.gd` | o `ctx` do canvas 2D (caminhos, traço, preenchimento, texto com Chakra Petch, sombra aproximada) |
| `Race` | `game/race.gd` | "CORRIDA": `startRace`, `prog`, `advance`, `onLap`, `toggleCock`, `msg`, `boom`, `hit`, `damage`, `explode`, `knockOut`, `eliminate`, `landHit`, `crashObs`, `ahead`, `pickItem`, `useLapTurbo`, `useItem`, `startFall`, `respawn`, `aiInput`, `updRace`, `camFor`, `drawRace`, `startChamp`, `demoNext`, `nearS/nearR` + constantes (`AIN`, `AIC`, `HC`, `ITEMS`, `DIFF`, `BANKMAX`, `LAT`, `LDRAG`, `CENT`, `GRAV`, `EMAX`, `PTS`) |
| `Hud` | `game/hud.gd` | `hud`, `cockpit`, `itemIcon`, `fmt` |
| `Bld` | `game/builder.gd` | "CONSTRUTOR": `B`, `bRebuild`, `bPush`, `bAdd`, `renderSeq`, `iconFor`, paleta, `openBuilder`, `drawBuilder`, gestos, `bSave`, código `CF1:` (compatível com o da web) |
| `Scene` | `game/scene.gd` | nós de desenho: as 2 vistas, o mundo da pista atual, a linha do 2 jogadores e o véu dos menus |
| `Ui` | `ui/ui.gd` | "TELAS" (HTML/CSS do original refeito em Control): menu, select, help, pause, results (`showResults`), ctl (`renderCtl`, `startCap`, `capPoll`, `ctlLive`), codeM, toast, gpHint, `navMove/navOk/navBack`, `pause`, `goMenu`, `leaveRace`, `setTouch`, `toggleFs` |
| skin | `ui/skin.gd` | o visual dos `button` do CSS (fundo, borda, degradê do `.main`, `.on`, `.gpf`...) |
| título | `ui/title.gd` | o `h1` com contorno e brilho |
| `Touch` | `ui/touch.gd` | `#touch` (botões de toque) com multitoque e inclinação proporcional |
| `Inp` | `ui/inp.gd` | "ENTRADAS" + "CONTROLES DO JOYSTICK": `KEYS`, `TOUCH`, `inputFor`, `pads`, `padFor`, `bVal`, `aVal`, `bLabel`, `ACTS`, `DEFMAP`, `BN`, `padCfg`, `pollPads` |
| `Snd` (autoload) | `audio/snd.gd` | "SOM": `S.*` → `sfx`, `boom`; `engineOn/engineOff/engineUpd`; trilha (`TEMPO`, `musicLevel`) |
| `Efx` | `audio/efx.gd` | efeitos: vozes, equilíbrio (MIX), pan/distância/Doppler, motores em camadas, túnel, ambiência |
| `Loja` | `core/loja.gd` | (novo) ponto previsto para o desbloqueio por compra única |
| laço | `core/main.gd` | `loop`: lê controles, atualiza a corrida (2 passos se o quadro for longo; câmera lenta na foto-chegada) ou o construtor, desenha |

## Desenho (21/12/2026)
1. `Scene` monta um mundo 3D (`Scene.world`) por pista; cada vista é uma SubViewport com a sua Camera3D. Ordem na tela:
   vistas 3D → `Post` (camada 1) → HUD e cockpit (camada 2) → telas (camada 10).
2. Traços e luzes são MultiMesh com 16 floats por instância (formato 2D: A.xyz, B.xyz, largura, código | cor | extras) e
   viram faixas viradas para a câmera no vertex shader, com teste de profundidade contra as superfícies.
3. O piso é opaco e desenha a grade por pixel; ela afunda sob as naves (`lp`) e ondula com explosões (`wv`). Quando a laje
   fica entre a câmera e a nave (tubos), `Scene._hidden` abre uma janela em que só a grade aparece.
4. O céu é pintado uma única vez numa textura panorâmica quando a pista carrega (`sky_bake`); o astro é um quad à parte.
5. CPU de desenho por quadro: ~3,8 ms antes → 1,6 a 2,0 ms (medido com `--bench` no Linux).

## Áudio
`tools/audio/render.py` copia o bloco de som do original e o roda num OfflineAudioContext (Chromium) gerando
`assets/sfx/*.ogg` (efeitos, 3 variações para os que sorteiam frequência), `assets/sfx/eng_*.ogg` (laços das
camadas do motor) e a trilha em `assets/music/` (`audio/musica.gd`, gerada por `tools/audio/musica.py`; ver CLAUDE.md).
Barramentos: Master (compressor −16 dB 4:1 como o original) ← Fx (volume de efeitos) ← Eng0/Eng1 (pan ±0,35 no 2J); Music.

## Testes e ferramentas (`tools/`)
- `web_shots.py` / `godot_shots.sh` / `tests.gd`: capturas lado a lado web × Godot nas mesmas cenas.
- `track_test.cjs` / `track_test.gd`: comparação com a web (histórico; as pistas divergiram em 21/12/2026).
- `audita.gd` (auditoria das pistas), `gera_pistas.cpp` + `pecas_txt.gd` (gerador), `mapa.py` (planta e perfil).
- `--test=modo_*`: corrida inteira de cada modo com piloto automático.
- `build_apk_mac.sh`, `Gerar APK Circuito Fantasma.command`: APK de teste no Mac (igual ao do Patrulha Neon).
