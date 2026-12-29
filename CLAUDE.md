# Circuito Fantasma Corrida — cópia sem o construtor de pistas

**Cópia (22/12/2026, pedido do Estevão)** da branch `circuito-fantasma-godot` (a partir de b4b89f4), sem toda a parte de construir pistas: saíram
`game/builder.gd`, as telas Construir, Editar, Apagar e Código, a aba "Minhas" e as pistas salvas (`G.saved`). Ficaram as pistas prontas (hoje 25), os campeonatos (hoje 5)
e tudo da corrida. As peças de `core/track.gd` continuam: é com elas que as pistas prontas são descritas. O projeto original segue na branch dele, completo;
correções úteis aos dois precisam ser levadas de uma branch para a outra. Pacote Android próprio (`…circuitofantasma.corrida`), para os dois conviverem no celular.
O que o texto abaixo disser sobre o construtor vale só para o original.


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
   Os efeitos são síntese própria (ver "Efeitos sonoros").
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
- **Resposta** (números de 21/12; hoje `LAT` 125, `CENT` 1,2, `HELP` .46, ver "A nave dirige sozinha"): `LAT` 100, `LDRAG` 3,2, `CENT` .95 sobem JUNTOS (eram 75 / 2,4 / .75): a velocidade lateral final (22 m/s) e a
  inclinação que cada curva pede ficam iguais; só o atraso diminui. Mexer em um só muda a dificuldade: aumentar `CENT` sozinho
  joga mais para fora, diminuir faz a nave "dirigir sozinha".
- **Asas**: mola `ROLLW`/`ROLLA` (chão/ar) e `ROLLZ` .7 (passa ~2% do ponto). O comando sobe em rampa (`STUP`, `STDN`): toque
  curto no teclado vira correção fina. O analógico tem curva `Inp.expo`; o piloto simulado compensa essa curva.
- **Velocidade**: ladeira ±12% (`SLOPE`), asa inclinada até −7% (`BANKDRAG`, menos no drift).
- **Drift** (freio + curva): se a curva é mais fechada do que o drift aguenta (`vh`), ele freia de verdade. Antes acelerava e
  jogava na mureta. Carrega mais rápido em curva de verdade, avisa cada nível (som e vibração), tolera 0,2 s de dedo solto.
- **No ar**: segurar o freio levanta o bico e plana (gravidade 75%, quase sem perder velocidade).
- **Saltos** (`jumpV`): a rampa garante a velocidade mínima para cruzar o vão e um tiro no ar não tira esse embalo (`r.gv`); `gapK` é
  zerado ao renascer (ficava preso e a nave caía também no vão seguinte).
- **Largada**: apertar acelerar nos últimos 0,6 s da contagem = `Largada perfeita!`. Segurar desde antes não dá nada nem pune.
- **Contato entre naves**: largura real da asa (`r.hw`), troca de velocidade lateral e de frente/trás; de lado a nave é fina.
- **Itens**: primeiros `CALM` = 10 s só turbo/escudo; `r.inv` depois de um tiro; `MERCY` = trégua dos rivais por dificuldade.
- **Dificuldade (22/12/2026)**: o Estevão achou o Normal muito fácil; subiu. Piloto simulado agora chega em média em 1º no Fácil, 4,5º no
  Normal e 5,5º no Difícil. Ele pilota melhor que o piloto simulado: usar o número só para comparar níveis.
- **IA**: `DIFF`, `AICURVE` (aderência usada), `RBFRONT`/`RBBACK` (elástico gradual, zero perto do jogador), linha própria `off`
  que muda a cada 4–9 s, caixa mais próxima, ultrapassa pelo lado livre, escolhe o lado da bifurcação de longe (antes ficava
  presa esfregando na divisória a 29 m/s e perdia 400 m).
- **Câmera**: presa à pista, com recuo/aproximação por aceleração, olhar para dentro da curva e folga mínima de 5 m do piso.
- **Vibração**: `Race.rumble` → `Inp.rumble`, só se o jogador usou o joystick nos últimos 6 s.
- **Medir antes de mexer**: `tools/piloto.gd` é um piloto simulado (0,18–0,22 s de reação, teclado ou analógico, com erros):
  `godot --headless --audio-driver Dummy --path . -- --test=fis_solo` (também `fis_corrida`, `fis_solta`, `fis_resp`,
  `fis_camera`, `fis_ia`, `fis_unid`, `fis_elim`; opções `--pistas=0,2 --pil=tecl,anal --dif=0,1,2 --sem=2 --voltas=2 --v=1`).

## Defeitos corrigidos em 22/12/2026 (não regredir)
- `r.mxl` = maior volta já contada: explodir depois da linha recua 70 m e cruza de novo, e isso não pode contar volta, melhor tempo nem bônus.
- Recordes por número de voltas: usar sempre `G.rec_key`/`G.rec_get` (os antigos valem só para as voltas em que foram feitos).
- Pausar esconde os botões de toque (solta os dedos); sair do app ou da janela pausa a corrida (`main.gd`).
- Atingida de cabeça para baixo, a nave mantém no mínimo 45 m/s (antes 62% dos tiros em looping viravam queda). `inv` vale também contra o pulso.
- `Save` grava em `.tmp` e troca, com a versão anterior em `.bak`. Decisões da IA usam `stepT` (por segundo, não por quadro).
- Botões de toque encolhem juntos abaixo de 700 px de largura.

- **Letra grande não muda de tamanho a cada quadro (23/12/2026)**: a Godot guarda uma folha de letras por tamanho e por contorno; a contagem e o "VAI!" custavam 127 MB em 1600×900 (554 MB sem janela). `Cv.fill_text` desenha tudo
  acima de 64 px numa letra só (`GRANDE`) e estica. Texto animado: usar o `Cv` ou uma transformação, nunca `font_size` diferente por quadro.

## Telas e plataforma
- Android em **paisagem** (sensor). Tecla **F** = tela cheia (regra do Estevão em todos os projetos; nunca usar F
  para outra coisa). Botão **Voltar do Android** = pausar na corrida; nos menus, volta uma tela.
- **Controle no celular (22/12/2026, pedido do Estevão)**: inclinação do aparelho + `Acelerar sozinho` já ligado; na tela só 90◀ ▶90, TURBO e TIRO.
  `Inp.phone()` = toque sem joystick conectado; com joystick (projetor) nada disso vale e os botões somem. `cfg.dir` tilt/setas, `cfg.sens` 0–2, `cfg.tauto`
  (separado de `cfg.auto`, que é do teclado e do joystick). Ângulo pelo sensor de gravidade (`Inp.pollTilt`; precisa de `sensors/enable_*` no project.godot).
  `Race.autoGas` alivia e freia nas curvas fechadas (e com isso faz o drift). Medir com `--pil=cel` no piloto simulado.
- **Tela do celular**: sempre horizontal; a tela lógica nunca é menor que 860 × 430 (`main._dpr`) e tudo tem de caber nisso sem rolar (menu, escolha, pausa,
  resultado). `G.SL`/`G.SR` = recorte da câmera. Capturar com `RES=860x430 bash tools/shot.sh CENA N saida.png --touch [--recorte=40]`.
- **Navegador no celular (22/12/2026)**: sem sensor de inclinação (o quadro do artefato não entrega), então direção por setas + acelerador automático (`Inp.WEB`). Com o aparelho em pé a página deita o canvas (`window.__rot`, remendo no `index.js` feito por `tools/web/build.sh`). Artefato: https://claude.ai/artifact/RJnYDDYbt8nEhqgNAhV2x1
- **Pedidos de 22/12/2026, 23h42** (não regredir): sem vácuo, sem pulso, sem nomes de naves na corrida (nem lista, nem etiqueta) e sem mensagens de quem acertou, passou ou
  colou. Às 23h56 pediu NENHUMA mensagem durante a corrida: `Race.msg` não existe mais; ficam só a contagem da largada e os mostradores. Toda parede de fenda tem DUAS fendas (`c`, `c2`; `Trk.slotC` = a mais perto). Fileiras extras de
  caixas em `Race._more_items`. Obstáculo: velocidade ×0,3, giro de 0,8 s e 30 de energia. Mureta (só jogador): `WALLHIT`, `WALLDRAG`, `WALLEN`, quase sem quique.
- **Menus (23/12/2026, não regredir)**: NENHUM menu rola. Tudo cabe numa tela só; `Ui._fit` encolhe a tela inteira se a janela for pequena demais, e `Ui.autofs` encolhe texto que não cabe
  no quadro. Escolha de pista: cartões (`Ui._card`), um clique passa ao próximo valor e dá a volta. Conferir em 1280×720, 1024×576, 860×430 e 740×360.
- **Naves e cores (23/12/2026)**: 10 modelos (`Ships.N`, `Ships.NAMES`) e 10 cores (`Race.CORES`); o jogador escolhe a dele (`cfg.ship1/2`, `cfg.col1/2`) e ninguém repete nave nem cor na corrida (`Race._livre`).
- **Pedidos de 23/12/2026, 0h30–0h49 (não regredir)**: não há Chefe nem coroa; não há tela "Como jogar"; as ÚNICAS mensagens na corrida são as da chegada (`Hud._arrival`).
  Nave atingida ou batida (`r.gho` > 0, piscando) é atravessada pelas outras. Turbo de pista só em cima da faixa (`BOOSTW` = borda no deck.gdshader). Agulha tem asas compridas.
  Míssil: `r.lock` = segundos até o impacto; aviso só com desenho (`Hud._lock`) e bipe (`lock`, `lock2`); apertar o giro de 90° dentro de `EVWIN` faz o parafuso (`evade`) e o míssil perde a nave.
  Turbo da volta: medalhão ao lado do velocímetro. Fantasma só no Contra o relógio, com o contorno da nave que gravou. Sem som de aproximação nem de ultrapassagem.
  Piscar na tela: no máximo 3 vezes por segundo (crianças e projetor).
- **Itens (23/12/2026, 0h57 e 1h03)**: míssil teleguiado (de perto não passa reto; contra jogador, 0,9 s de aviso no mínimo), minas com `MINER` = 6 m de cada lado, fileiras de CINCO caixas, 3 a 6 por pista (`ROWGAP`).
- **Barreiras laterais (`piston`, 23/12/2026)**: avançam 60% da largura; vizinhas ficam em lados e tempos opostos, para sempre haver passagem.
- **Impactos (23/12/2026, 1h28)**: `r.hk` diz o que atingiu: míssil = parafuso com meia-volta, fogo; mina = cambalhota para trás; laser = curto-circuito com raios (som `zap`); '' = obstáculo (gira no lugar).
  Mina e escudo = `View.bolha` (shaders/bolha.gdshader): mina = esfera de energia laranja (a de metal com espinhos ficou exagerada; losango nunca mais); escudo = espectro translúcido que cobre a nave. Powerup **Fase** (`r.fase`, 3 s): atravessa paredes, obstáculos, naves, minas e tiros, e não recarrega energia.
- **Nada do cenário entra na pista**: rodar `godot --headless --audio-driver Dummy --path . -- --test=invade` (tools/invade.gd) sempre que mexer em objetos, construções ou pistas; tem de dar total 0.
- **Aviso de míssil**: amarelo = vem vindo, vermelho = girar agora. **Campeonato**: depois do mundo abre a escolha de nave (`Ui.champW`).
- **Nada aparece através da pista (23/12/2026)**: o avanço de profundidade dos traços tem teto (lines3d.gdshader); caixa, mina, míssil e rival apoiados no avesso não se desenham (`Rd.frente`); marca pintada no piso
  leva a normal em `Buf.nor` (`Rd.oct5`). O lado do piso vem de `FRONT_FACING`, nunca da normal suavizada (meia ondulação ficava preta); o avesso tem placas e vigas, não pode voltar a ser preto. Conferir: `--test=atraves`.
- **Nave solta na mão (23/12/2026)**: `PDRAG`, `PHELP`, `PWIND`, `PSTDN` e `cenP` valem só para o jogador; a IA continua com `LDRAG` e `cenK`.
- **"A nave dirige sozinha"**: a causa era o campo da mureta (segurava a nave na curva em velocidade máxima) e a ajuda da inclinação (.58). Hoje o campo é só da IA,
  `HELP` .46, `LAT` 125 e `CENT` 1,2. Provar com `--test=fis_solta` (só acelera, sem virar): tem de ficar uns 40% mais lento que `fis_solo`.
- **Rivais (23h57)**: todas as naves têm a mesma velocidade (98 m/s) e aceleração de base; rival = `DIFF` × 0,965–1,015, Chefe +3,5%. O elástico de quem vem atrás caiu de até
  +20% para +3/5/8% (`RBBACK`): com ele o jogador era ultrapassado de graça. Batidas: ninguém mais mira no jogador; `_free_line`, `_taken`, `_apart` e `_tail` fazem os rivais
  escolher a linha vazia, abrir espaço e aliviar atrás. Medir em `fis_corrida` (linha BATIDAS: eram ~22 com o jogador por corrida, hoje ~8 a 12).
- **Joystick padrão** = o que o Estevão montou (`Inp.DEFMAP`): X acelera, Direcional ↓/LT freia, LT/RT freio aerodinâmico, LB/RB giro de 90°, Quadrado item, Círculo turbo.
- **Som de acelerar e frear**: `thr` (ignição), `lift` (alívio), `brk` (reversor) e o laço `eng_brk`; quem dispara é `Efx.engine_upd` (`r.brL`, `e.sur`).
- **Menus no joystick (22/12/2026)**: `Ui.navMove` é o único que move o foco; as ações `ui_*` do motor são apagadas em `main._ready` (com elas cada toque
  andava duas vezes). Cima/baixo = linha seguinte da mesma coluna (meta `navz`); esquerda/direita = vizinho da linha, e no fim dela a coluna ao lado.
- Gráficos automático/completo/médio/leve (menu e pausa; `cfg.perf`, `core/quality.gd`). Muda o custo, não a cor: resolução
  do 3D (640/1000/1440 linhas), alcance da vista, prédios extras, partículas, distorção e borrão do turbo. O automático
  começa em médio no celular e desce sozinho se o quadro passar de 24 ms.
- Renderizador **gl_compatibility** em tudo (Android sem Vulkan também roda; é o mesmo que os testes usam).

## Idiomas (23/12/2026)
- Português e inglês. O texto em **português é a chave**: o código continua em português e só na hora de mostrar passa por `Tx.t('frase')` ou `Tx.f('frase com %s', [valores])`
  (`core/tx.gd`); a tabela é `core/tx_en.gd`. `Ui.btn` e `Ui.lbl` já traduzem o que recebem. Mudou uma frase em português? Mude a chave na tabela.
- Automático: aparelho em pt → português, qualquer outro → inglês; troca no botão `Idioma` do menu (guarda `cf_idioma`; `Ui.remonta` refaz as telas).
- **Nunca guardar nem comparar texto traduzido**: recordes, fantasmas, campeonato, temas e `r.name` continuam com o nome em português (`G.rec_key`, `Metas.chave`, `cf_g_*`).
- Nome e descrição de pista nova (`PRESETS`), mundo, nave, cor, item: pôr também em `tx_en.gd`. Título do menu: `Tx.TITULO`. No `project.godot`, trocar `config/name` muda a pasta do save no computador.
- Conferir: `python3 tools/idioma.py` (segundos) e `xvfb-run -a godot --rendering-method gl_compatibility --path . --resolution 860x430 -- --test=idioma --idioma=en --touch [--pasta=P]`
  (~3 min: passa por todas as telas, acusa português, texto cortado e tela encolhida). `--idioma=pt|en` vale em qualquer cena de teste.

## Trilha (`audio/musica.gd` + `tools/audio/musica*.py`)
- Oito temas originais, compostos e sintetizados por código (nenhuma amostra de terceiros): menu (ré menor, 96), Metrópole (synthwave/techno,
  fá menor, 128), Cânion (big beat, mi frígio, 138), Selva (electro orgânico, lá dórico, 124), Abismo (techno em meio-tempo, fá# frígio, 140),
  Tempestade (drum'n'bass, sol menor, 174), Brasa ("Dar Corda", maracatu/baião, sol lídio-mixolídio, 120; pistas 20–22) e Magma ("Doze Badaladas", o mesmo tema em
  si menor harmônico, 12/8, 120; pistas 23–24). As duas em 120 BPM: cada tempo dura meio segundo, como o tique-taque. `Musica.LUGAR` segue a ordem de `Tema.T`.
- Cada lugar tem 2 arquivos: base (48 compassos) e `_x` (16 compassos, camada da última volta), em fase num `AudioStreamSynchronized`. A camada entra
  no compasso seguinte a `Snd.TEMPO = 146` e sai em ~3 s. A base precisa ter número inteiro de vezes o tamanho da camada, amostra por amostra.
- Refazer: `python3 tools/audio/musica.py [tema | tema_x]` (numpy, scipy, gcc, ffmpeg; 1 a 2 min por arquivo) e medir com
  `python3 tools/audio/musica_analise.py` (LUFS, pico, grave, emenda, oitavas, choques de semitom). Alvos: base -16 LUFS, camada -19,5,
  pico <= -1 dBTP já no OGG, lado (S) sem grave abaixo de 170 Hz, total 12 MB (eram 8,5 antes do quinto mundo). Laço circular: cauda, reverb e compressor dobram sobre o começo.
- Navegador: sem threads, player em STREAM corta a cada engasgo de quadro (medido); por isso lá são dois players em SAMPLE iniciados
  juntos (`Musica.WEB`). Fora do navegador, STREAM com `AudioStreamSynchronized`.

## Testes
- Capturas: `tools/shot.sh` (só desenha os últimos quadros: rápido). Telas lado a lado com a web: `tools/godot_shots.sh`.
- Vídeo: `godot --write-movie x.avi --fixed-fps 60 ... -- --test=clip0` (clip0 a clip4, um por pista).
- Desempenho: `xvfb-run -a godot --rendering-method gl_compatibility --path . --resolution 1600x900 -- --test=reta --bench --shot=/tmp/x.png --frames=910`
- Modos completos com piloto automático (a IA do original pilota o jogador):
  `godot --headless --path . -- --test=modo_race --shot=/tmp/x.png --frames=40000` (também modo_elim, modo_tt,
  modo_battle, modo_champ, modo_2j) — termina na tela de resultado e imprime o resultado.
- Pistas: `godot --headless --path . -s res://tools/audita.gd` (tem de terminar com "TOTAL de problemas: 0"); `--test=ia0..24` (2 voltas só com a IA:
  quedas, batidas, tempo parado de cada nave); `--test=verN --s=METROS` (nave num ponto qualquer) e `--test=aereaN` (vista do alto).
- `tools/track_test.*` (Godot × web): desde 21/12/2026 as pistas e a geometria **divergiram de propósito** da web; o teste ficou só como histórico.

## Mundos (22/12/2026)
- 25 temas em `render/tema.gd` (`Tema.T`), **na mesma ordem de `Trk.PRESETS`**: 0–4 Fronteira Neon, 5–9 Profundezas, 10–14 Coroa de Gelo, 15–19 Órbita, 20–24 Coração de Fogo. `MUNDOS`/`MUNDO_COR` dão nome e cor. Pistas criadas pelo jogador sorteiam um dos 5 lugares originais.
- Chaves novas do tema: `gm` (chão: 1 leito do mar, 2 gelo), `vazio` (sem chão), `obj` (cenário de `render/props.gd`: coral, alga, medusa, peixe, rocha, cristal, estação), `float`, `dens`, `bub`, `mus`/`amb` (qual trilha/ambiente existente usar). `void` é palavra reservada em dicionário: use `vazio`.
- Tela de escolha com abas por mundo; campeonato por mundo (`Race.startChamp(w)`).
- `Race.cenK(k, b)`: força para fora da curva já com a ajuda da inclinação (25% a 60 m de raio, 58% a 120 m). Usada pelo jogador E pela IA: mexeu nela, meça a dificuldade de novo.
- Dificuldade medida com o piloto simulado (pistas 0,3,6,12,18; 6 naves): Fácil 1º–2º, Normal ~4º, Difícil 5º–6º.
- **Mundo 4: Coração de Fogo (23/12/2026)**, pistas 20–24: Rio de Lava, Vale do Enxofre, Garganta de Obsidiana, Cidade-Forja, Coração de Fogo. Nasceu como "Relojoaria do Céu" e o Estevão
  recusou o cenário de relógios e engrenagens (as pistas ele aprovou): **nada de relógio, engrenagem ou sino no visual**. O campo `antes` em `PRESETS` guarda o nome antigo, para não perder recorde nem fantasma.
  Tema: `sky=9` (cinza acesa e vulcões ao longe), `gm=4` (crosta de lava), `semserra`, `dia`, `fogo={peça: densidade}`. Peças em `render/vulcao.gd`, mesmo shader de `props.gd` (`UV2.x = 3` = lava correndo).
  **MultiMesh com esse shader precisa de `use_colors = true` + cor branca**: sem isso COLOR chega zerado e a face inteira acende.
- Capturas: `--test=pistaN` (0..24), `--test=select --sel=N`, `--test=telachamp`.

## Construções do cenário (23/12/2026, `render/cons.gd` + `shaders/tower.gdshader`)
- Prédios, ruínas, rochas habitadas, bases e estações: ~40 PLANTAS (malhas de poucas faces, escala 1, guardadas), um MultiMesh por planta, UM material. Cada face traz
  o tipo na cor do vértice (janelas, letreiro de sinais inventados, painel solar, vidro, casco, treliça, pista de pouso, motor…) e o shader desenha o detalhe; todo detalhe
  fino vira cor média por `fwidth` antes de cintilar. Nada disso roda na CPU por quadro.
- Prédios (`Solid.towers`): escala (w, h, w), a planta NÃO pode sair do quadrado ±1 (a auditoria mede a folga com `t.w`). `Cons.escolhe` sorteia pela posição e pela proporção; a mais
  de 230 m da pista usa a versão leve (`longe*`, `plantas_longe`). `TETO` limita plantas que ficam feias esticadas.
- Chaves do tema: `plantas` (troca a cidade por outras plantas), `cons` (bases no chão ou estações, com `Props._free` e sem se encostar nos cristais/corais/rochas). O `taper` do tema não é mais usado.
- **MultiMesh sem `use_colors` entrega COLOR = 0 ao shader** no gl_compatibility: por isso cristais, corais e rochas saíam pálidos e sem aresta. Sempre `use_colors` + branco.
- Ver uma planta de perto: `bash tools/shot.sh consN 30 x.png --planta=nome [--k=I --yaw=.7 --alt=.15 --dd=2.2]`; custo: `--custo` (quadros ≥ 100).

## Pistas (revisão de 22/12/2026)
- **25 pistas, 5 mundos** (`Trk.WORLDS`, campo `world` em `PRESETS`; 5 por mundo, na ordem de dificuldade; os índices 0–4 são as originais e os temas
  procuram a pista pelo NOME). Cada pista tem um momento-assinatura só dela: ver `tools/roteiros.txt`.
- **Pedido do Estevão (22/12)**: nada de curva enorme nem de ficar preso na raia de fora; pistas mais curtas (4,6 a 6,8 km, volta de ~45 a 68 s).
- **Regras de curva** (`tools/curvas.gd`, tem de dar 0): curva contínua para o mesmo lado ≤ 250 m (2,2 s); duas iguais com menos de 60 m de respiro contam
  como uma; UMA espiral de até 368 m por pista; curva aberta (raio ≥ 110 m) tem de se segurar entrando a 125 m/s com no máximo 80% do comando e o pé no fundo, sobrando 5 m até a mureta; curva fechada pede reta antes e nenhum turbo nos 230 m anteriores.
- **As duas ferramentas medem com a física do JOGADOR (23/12/2026)**: `tools/segura.gd` voa o trecho com as contas de `Race.updRace` (`cenP`, `PDRAG`, `PWIND`, 0,2 s de reação). Antes usavam a conta parada da IA
  (`cenK`): quando `HELP` caiu de .58 para .46, acusaram 23 pistas + o turbo da Nevasca sem nenhuma peça ter mudado (com .58 voltavam a dar 0). Nenhuma pista foi alterada. Mexeu em `updRace`? Rode `--test=fis_segura` (compara com o jogo:
  a diferença tem de ficar abaixo de ~1 m) e só depois confie nelas. Prova de que a regra reprova: `curvas.gd -- --cent=1.5`. `--test=fis_abertas --pil=tecl,anal,cel` mede toques na mureta por tipo de curva.
- **Regras gerais** (`tools/audita.gd`, tem de dar 0): 16 m livres sobre a pista; 120 m de visão reta antes de obstáculo e 110 m depois de salto; caixa a cada
  1,6 km e recarga a cada 4,3 km no máximo; nada de 330 m sem acontecer coisa; conexão final quase reta; UMA fenda simples por pista.
- **Geometria** (`core/track.gd`): giro espalhado em 110 m conservando o total (`_spread`), rampas em 14 m (só peças do grupo Relevo); `ez` = entrada e saída
  suaves; inclinação lateral automática (`_autobank`; `bk` reforça), agora também na ligação automática. Em trecho torcido o giro é em torno da vertical
  (senão a curva vizinha virava subida). Rampas de salto não foram tocadas. Torções de 360° têm 312 a 338 m para a laje não tapar a nave.
- **Fechamento automático**: se a Bézier daria quina ou raio < 40 m, usa arco + reta + arco (`_dubins`, raio 85). Pistas salvas e códigos CF1: seguem carregando
  e fechando, mas peças revistas (curvão agora 60°, serpentina e S mais abertos, espiral menor) mudam um pouco o desenho delas.
- **Peças do quinto mundo**: `corda` (saca-rolha de ida e volta), `catavento` (looping que vira 60°), `badalo` (parede esquerda → parede direita), `escape` (degraus em zigue-zague), `avesso` (reta de cabeça para baixo).
- **Peças dos mundos**: `mare` (Profundezas), `crista` (Coroa de Gelo), `oitava` (Órbita: meio looping, descida de cabeça para baixo com meia-torção; volta
  na mão contrária, 80 m ao lado). Todas entram na paleta.
- **Refazer uma pista**: `pecas_txt.gd` → editar `tools/roteiros.txt` → `gera_pistas.cpp` (45–130 s) → colar em `PRESETS` → `audita.gd`, `curvas.gd`, `--test=iaN`,
  `--test=fis_solo --pistas=N`. `mapa.py` desenha todas as plantas e `semelhanca.py` mede o quanto se parecem. Mudar peças zera recorde e fantasma da pista.

## Efeitos sonoros
- **Timbre**: `python3 tools/audio/sfx.py [nome...]` sintetiza tudo do zero (numpy/scipy + gcc; sem amostras) → `assets/sfx`. One-shots a
  -16 LUFS (400 ms), pico real ≤ -1,5 dBTP; laços a -20 LUFS, calculados em domínio circular (sem emenda) e sem nada útil acima de ~5 kHz,
  para aguentar pitch alto sem serrilhar. Depois rode `--import`. Medir: `python3 tools/audio/sfx_check.py [--sheet pasta]`.
- **Equilíbrio e lógica**: `audio/efx.gd` (Efx); `Snd` é só a porta de entrada. `MIX` = dB por evento; `PRIO` = quem perde a voz (14 vozes centrais
  + 8 com pan). Giro de 90° e fenda chegam os dois como `sfx('knife')`: o Efx separa pelo estado da nave. Eventos de rivais: o pan sai de
  quem tem aquela proximidade (`Race.nearS`), por isso não mude a conta do volume em `nearR` sem olhar `Efx._from`.
- **Barramentos**: Eng0/Eng1, World (rivais, mísseis, ambiência), Shots (Far = longe, abafado) → Fx (reverb só no túnel + compressor) → Master
  (limitador -1,5 dB). No navegador os efeitos de barramento não rodam; volume, pan dos rivais e altura são feitos no player.
- **Referências medidas** (volume 7): motor em cruzeiro ≈ -27 LUFS, rivais ≈ -32, trilha antiga ≈ -30, corrida inteira ≈ -22; música cede 3 dB na explosão grande.
- **Gravar o som real**: `godot --headless --audio-driver Dummy --max-fps 60 --path . res://tools/audio/rec.tscn -- --test=clip0 --wav=/tmp/x.wav --seg=12
  [--mudo=Music,World] [--estresse]`.

## APK de teste (no Mac)
Dois cliques em `tools/Gerar APK Circuito Fantasma.command`: baixa/atualiza a branch em ~/Projetos/circuito-fantasma-godot
e roda `tools/build_apk_mac.sh` (Godot 4.8 + templates + JDK 17 baixados sozinhos se faltarem; usa o Android SDK do Mac).
Saída: `build/CircuitoFantasma.apk` (pacote `io.github.estevaolutz.circuitofantasma`, assinado com a chave de depuração).
Obs.: a Godot 4.8 pede o pacote `build-tools;36.1.0` do Android SDK.

## Versão de navegador
`bash tools/web/build.sh` gera `build/web/` (WebGL 2, sem threads; página de entrada em `tools/web/index.html`). `tools/` não
entra em nenhum pacote exportado: nada que o jogo use pode morar lá (por isso `core/tests.gd`).

**Site**: `bash tools/web/site.sh PASTA` (depois do build.sh) copia a versão para a pasta `circuito-fantasma-corrida/` de um clone do `main`, com o botão Voltar
(`/lib/voltar.js`, some na corrida pela classe `playing` que `Ui.setTouch` põe no body) e a tecla F; depois, no clone, `python3 tools/metadados.py --so circuito-fantasma-corrida`.
Publicar nos dois: https://estevaolutz.github.io/circuito-fantasma-corrida/ e o artefato https://claude.ai/artifact/ChJU2oCxZZxVAFJVjZNoQD

## Commits
Só nesta branch (`circuito-fantasma-godot`, órfã). NUNCA mexer no `main` a partir daqui.
Push: `git -c push.negotiate=true push -u origin circuito-fantasma-godot`.

## Cabine (vista de dentro), 23/12/2026
- `render/cabine.gd` monta a malha 3D (painel, colunas, consoles, manche) por proporção de tela e por estilo (`model % 3`); `shaders/cabine.gdshader` ilumina com o astro do lugar; `cabine_vidro.gdshader` = reflexo do para-brisa. `view.gd _cabine()` prende à câmera, balança, gira o manche e passa a luz da pista.
- Os números das telas são 2D (`Hud.telas`), na posição projetada por `view.tela('vol'|'esq'|'dir')`. De dentro, `Hud.hud(..., ck)` não repete velocímetro, energia, turbo da volta nem item.
- De dentro, o Post não borra a tela no turbo (a cabine ficava ilegível). Alarmes acendem a cabine: amarelo → vermelho para míssil, vermelho com energia baixa.
- Conferir: qualquer cena com `--cock=1 [--nave=N --cor=N --j2=1 --est=1..3]`.

## Som de dentro, música que reage, medalhas e desafio (23/12/2026)
- **Cabine** (`Efx.cab`, `e.cab`): motor 12% mais grave e mais alto, turbina e jato atrás, camada `eng_cab` (casco vibrando), vento no vidro; rivais, ambiência e tiros alheios abafados. Alarmes intactos. Filtros de barramento só valem fora do navegador; o efeito não depende deles.
- **Música**: a base de corrida são dois arquivos em fase, `<tema>.ogg` (acima de ~180 Hz) e `<tema>_g.ogg` (grave, mono, 11025 Hz). `Musica._reage` tira o grave no ar (> 0,12 s) e o devolve no pouso com um empurrão; nas explosões só o grave cede (`Efx.cede`). Gerar: `musica.py tema=` (só a base; usa /tmp/mus se houver).
- **Medalhas** (`game/metas.gd`): modo Relógio, 1 jogador, pela melhor volta. Ouro = melhor volta do piloto simulado; prata ×1,035; bronze ×1,10. Fantasma = próxima medalha (a volta de ouro esticada); com o ouro, a própria melhor volta. A medalha sai do fantasma guardado (`cf_g_*`), não há outro registro.
  Regravar (sempre que a física ou as pistas mudarem): `--test=metas --pistas=N --parte=N` um processo por pista (memória), depois `python3 tools/metas_junta.py`.
- **Desafio da semana** (`game/desafio.gd`): `G.raceDef.des`; pista, nave e regra pela data; Normal, 3 voltas, 5 rivais. Não mexe em `G.cfg`; use `G.dif()` (nunca `G.cfg.diff`) e `Race.cockOf(pi)`. Resultado em `cf_desafio`, não conta como recorde da pista.
- No navegador, os players de música são registrados como amostra **antes** do play(); sem isso um começa ~0,1 s depois do outro.
