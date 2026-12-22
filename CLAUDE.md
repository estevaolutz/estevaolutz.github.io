# Circuito Fantasma — versão Godot (port do jogo web)

Port fiel do `tools/original_index.html` (o jogo publicado em https://estevaolutz.github.io/circuito-fantasma/)
para Godot 4.8, rumo à Google Play. Modelo comercial previsto (pode mudar): **grátis com desbloqueio por compra
única, sem anúncios** — a cobrança ainda NÃO está integrada; o ponto previsto é `core/loja.gd` (Loja).
Leia também `tools/original_CLAUDE.md` (notas de design do original — é a especificação) e `ARCHITECTURE.md`.

## Regras do port (valem para todos os módulos)
1. **Fidelidade primeiro.** Mesmo comportamento, mesmos números, mesmos nomes do JS (startRace, updRace, aiInput,
   shipBasis, drawWorld/buildStatic, obsState, fr, rawPath, buildTrack, hud, cockpit...). Parâmetros na mesma ordem.
2. **Visual próprio desde 21/12/2026** (pedido do Estevão: o mesmo aprimoramento gráfico do Patrulha Neon). A regra
   antiga de "visual idêntico ao da web" vale só para regras, física, textos e telas; a corrida tem renderizador novo:
   mundo 3D com profundidade, superfícies escuras e contornos em neon. Preferências dele a respeitar: naves vazadas/
   contornadas em luz, tela sem excesso de elementos, modo leve colorido e com brilho, completo sem exagero de brilho.
   Cores com significado (turbo amarelo, recarga verde, item verde-água, obstáculo vermelho) não mudam entre pistas.
   Antes de publicar, capture: `bash tools/shot.sh CENA QUADROS saida.png [--q=0|1|2]` (cenas em `core/tests.gd`).
3. **Módulos** (`class_name`, só funções/variáveis `static`): ver tabela em `ARCHITECTURE.md`.
   Estado global com os nomes do original em `G` (autoload `core/g.gd`): race, mode, cfg, paused, champ, demoI,
   selIdx, saved, records, NOW, dt_, W, H, LEVE, ISTOUCH...
4. **Entidades são Dictionary** (como os objetos JS) e TODOS os campos da nave são criados em `Race.startRace`
   (no JS vários nasciam `undefined`; aqui começam em 0). Ler chave inexistente dá erro: crie o campo lá.
5. **Vetores**: `[x,y,z]` do JS = `Vector3`; `vadd/vsub/vmul` = operadores; `vrot`, `vnorm`, `vlerp` estão em `Trk`.
   Os Float32Array da pista viram PackedVector3Array: `T.P[i*3]` do JS = `T.P[i]`.
6. **Desenho 3D**: o que muda por quadro é escrito em buffers da vista: `Rd.wseg` (traço), `Rd.glow` (luz com corpo, em
   metros), `Rd.panel` (película) e `Fx.part/add` (partícula, escrita uma vez só). O que é fixo na pista é malha
   (`render/solid.gd`) ou traço fixo (`Rd.buildStatic`). Cor em sRGB direto: no gl_compatibility os shaders `unshaded`
   não convertem gama — nunca aplicar `pow(2.2)`. Céu/estrelas/astro calculam o z do fundo pela PROJECTION_MATRIX.
7. **Desenho 2D** (céu, HUD, cockpit, nomes, ícones): `Cv.*` imita o `ctx.*` do canvas (ver `core/cv.gd`).
   Coordenadas em px "CSS": `G.W × G.H` = tela física ÷ devicePixelRatio (no Android, densidade/160), como no navegador.
8. **Som**: `S.nome(a,b)` → `Snd.sfx('nome', a, b)`; `S.boom(v,big)` → `Snd.boom(v, big)`; engineOn/Off/Upd iguais.
   Os sons são AMOSTRAS renderizadas do próprio código Web Audio do original (`python3 tools/audio/render.py`).
9. **Entrada**: `Inp.inputFor(pi)` (teclado, toque, joystick) e `Race.aiInput(r)` devolvem o mesmo formato
   `{st, ac, br, fi, ab, tb, kn, cm}`. Joystick com os nomes do Estevão: X = baixo (0), Círculo = direita (1),
   Quadrado = esquerda (2), Triângulo = cima (3), LB, RB, LT, RT, Select, Start, L3, R3, Direcional, Home.
   Mapas salvos no mesmo formato do original (`cf_pad`).
10. **Desempenho**: alvo 60 fps em Android fraco. Medir com `--bench` (ver abaixo). Nada de laço por segmento em
   GDScript quando der para fazer na GPU ou com moldes.

## Física e jogabilidade (21/12/2026)
A pedido do Estevão a física deixou de ser cópia da web. O que NÃO pode regredir continua em `tools/original_CLAUDE.md`
(voa como avião, bico alinhado; sem comando sai para fora na curva; controlável com 0,2 s de reação; pouso sem pancada).
Constantes no topo de `game/race.gd`:
- **Resposta**: `LAT` 100, `LDRAG` 3,2, `CENT` .95 sobem JUNTOS (eram 75 / 2,4 / .75): a velocidade lateral final (22 m/s) e a
  inclinação que cada curva pede ficam iguais; só o atraso diminui. Mexer em um só muda a dificuldade: aumentar `CENT` sozinho
  joga mais para fora, diminuir faz a nave "dirigir sozinha".
- **Asas**: mola `ROLLW`/`ROLLA` (chão/ar) e `ROLLZ` .7 (passa ~2% do ponto). O comando sobe em rampa (`STUP`, `STDN`): toque
  curto no teclado vira correção fina. O analógico tem curva `Inp.expo`; o piloto simulado compensa essa curva.
- **Velocidade**: ladeira ±12% (`SLOPE`), asa inclinada até −7% (`BANKDRAG`, menos no drift), vácuo gradual até +12%.
- **Drift** (freio + curva): se a curva é mais fechada do que o drift aguenta (`vh`), ele freia de verdade. Antes acelerava e
  jogava na mureta. Carrega mais rápido em curva de verdade, avisa cada nível (som e vibração), tolera 0,2 s de dedo solto.
- **No ar**: segurar o freio levanta o bico e plana (gravidade 75%, quase sem perder velocidade).
- **Saltos** (`jumpV`): a rampa garante a velocidade mínima para cruzar o vão e um tiro no ar não tira esse embalo (`r.gv`); `gapK` é
  zerado ao renascer (ficava preso e a nave caía também no vão seguinte).
- **Largada**: apertar acelerar nos últimos 0,6 s da contagem = `Largada perfeita!`. Segurar desde antes não dá nada nem pune.
- **Contato entre naves**: largura real da asa (`r.hw`), troca de velocidade lateral e de frente/trás; de lado a nave é fina.
- **Itens**: primeiros `CALM` = 10 s só turbo/escudo; `r.inv` depois de um tiro; `MERCY` = trégua dos rivais por dificuldade.
- **IA**: `DIFF`, `AICURVE` (aderência usada), `RBFRONT`/`RBBACK` (elástico gradual, zero perto do jogador), linha própria `off`
  que muda a cada 4–9 s, caixa mais próxima, ultrapassa pelo lado livre, escolhe o lado da bifurcação de longe (antes ficava
  presa esfregando na divisória a 29 m/s e perdia 400 m).
- **Câmera**: presa à pista, com recuo/aproximação por aceleração, olhar para dentro da curva e folga mínima de 5 m do piso.
- **Vibração**: `Race.rumble` → `Inp.rumble`, só se o jogador usou o joystick nos últimos 6 s.
- **Medir antes de mexer**: `tools/piloto.gd` é um piloto simulado (0,18–0,22 s de reação, teclado ou analógico, com erros):
  `godot --headless --audio-driver Dummy --path . -- --test=fis_solo` (também `fis_corrida`, `fis_solta`, `fis_resp`,
  `fis_camera`, `fis_ia`, `fis_unid`, `fis_elim`; opções `--pistas=0,2 --pil=tecl,anal --dif=0,1,2 --sem=2 --voltas=2 --v=1`).

## Telas e plataforma
- Android em **paisagem** (sensor). Tecla **F** = tela cheia (regra do Estevão em todos os projetos; nunca usar F
  para outra coisa). Botão **Voltar do Android** = pausar na corrida; nos menus, volta uma tela.
- Controles de toque (`ui/touch.gd`): os mesmos botões redondos do original (◀ ▶ 90◀ ▶90 FREIO ITEM TURBO ACEL),
  multitoque, e arrastar o dedo entre ◀ e ▶ dá inclinação proporcional (como um analógico).
- Gráficos automático/completo/médio/leve (menu e pausa; `cfg.perf`, `core/quality.gd`). Muda o custo, não a cor: resolução
  do 3D (640/1000/1440 linhas), alcance da vista, prédios extras, partículas, distorção e borrão do turbo. O automático
  começa em médio no celular e desce sozinho se o quadro passar de 24 ms.
- Renderizador **gl_compatibility** em tudo (Android sem Vulkan também roda; é o mesmo que os testes usam).

## Testes
- Capturas: `tools/shot.sh` (só desenha os últimos quadros: rápido). Telas lado a lado com a web: `tools/godot_shots.sh`.
- Vídeo: `godot --write-movie x.avi --fixed-fps 60 ... -- --test=clip0` (clip0 a clip4, um por pista).
- Desempenho: `xvfb-run -a godot --rendering-method gl_compatibility --path . --resolution 1600x900 -- --test=reta --bench --shot=/tmp/x.png --frames=910`
- Modos completos com piloto automático (a IA do original pilota o jogador):
  `godot --headless --path . -- --test=modo_race --shot=/tmp/x.png --frames=40000` (também modo_elim, modo_tt,
  modo_battle, modo_champ, modo_2j) — termina na tela de resultado e imprime o resultado.
- Pista idêntica à web: `node tools/track_test.cjs` × `godot --headless --path . -s res://tools/track_test.gd`.

## APK de teste (no Mac)
Dois cliques em `tools/Gerar APK Circuito Fantasma.command`: baixa/atualiza a branch em ~/Projetos/circuito-fantasma-godot
e roda `tools/build_apk_mac.sh` (Godot 4.8 + templates + JDK 17 baixados sozinhos se faltarem; usa o Android SDK do Mac).
Saída: `build/CircuitoFantasma.apk` (pacote `io.github.estevaolutz.circuitofantasma`, assinado com a chave de depuração).
Obs.: a Godot 4.8 pede o pacote `build-tools;36.1.0` do Android SDK.

## Versão de navegador
`bash tools/web/build.sh` gera `build/web/` (WebGL 2, sem threads; página de entrada em `tools/web/index.html`). `tools/` não
entra em nenhum pacote exportado: nada que o jogo use pode morar lá (por isso `core/tests.gd`).

## Commits
Só nesta branch (`circuito-fantasma-godot`, órfã). NUNCA mexer no `main` a partir daqui.
Push: `git -c push.negotiate=true push -u origin circuito-fantasma-godot`.
