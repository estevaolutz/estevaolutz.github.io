# Osciloscópio de Harmônicos

Obra audiovisual (dez/2026): três osciladores em X, Y e Z desenham uma figura de Lissajous 3D com milhares de voltas de linha fina. Y e Z ficam levemente desafinados, e o batimento faz a figura girar e virar "véu". A referência visual é o reel do @xy_spectre (#harmonicoscillator). Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/osciloscopio-harmonicos/

## Modos (teclas 1–4)
- **Véu 3D** (padrão): curva com `S.pts` pontos (60 mil) e `S.M` voltas. A forma de onda vem de uma tabela de 4096 amostras (`TB`), feita a partir do timbre. Os traços são desenhados em pedaços de 140 pontos (`strokeChunks`) para a luz somar nos cruzamentos. Com arquivo de áudio tocando e "Desenhar o áudio real" marcado, vira um osciloscópio X/Y de verdade (L = X, R = Y, Z = média atrasada) com escala pelo RMS.
- **Cascata**: um harmônico por camada de profundidade, com a soma na frente.
- **Hélice**: o sinal analítico em espiral, com epiciclos na entrada.
- **Espectro 3D**: espectroscópio em cascata, de 30 Hz a 16 kHz em escala log, com cores do espectro da luz e raias nos picos. Sem som, mostra o espectro teórico dos três osciladores.

## Som
Botão Tocar: três `OscillatorNode` com `PeriodicWave` do timbre. X sai à esquerda, Y à direita e Z no centro. Razões X:Y:Z e "Jornada" (troca a cada 9 s com glide). O batimento em Hz é igual à velocidade de giro da figura. Analisador geral `anM` (fftSize 4096) recebe a síntese e o arquivo e alimenta as bandas graves/médios/agudos (`bands`) e o Espectro 3D.

**Entrada ao vivo** (06/12/2026): botão 🎤 Ligar entrada, escolha do aparelho (microfone, interface de áudio), ganho e "Ouvir a entrada" (desligado por padrão, por causa da microfonia). Sem eco/ruído/ganho automático do navegador. Alimenta `anM` e os analisadores X/Y; entrada estéreo = L em X e R em Y; mono = Y atrasado 2,5 ms. Arquivo tocando desliga a entrada e vice-versa. Aparelho escolhido fica em `S.inDev`.

**Acaso Synth** (16/12/2026): botão 🎲 Abrir o Acaso abre `../acaso-synth/?osc=1` num iframe na gaveta da direita (`#acBox`, tecla A mostra/esconde; `?acaso=1` na URL abre direto). O Acaso roda no MESMO AudioContext da obra (17/12/2026, a versão com dois contextos + MediaStream travava o Chrome): pede o contexto por `window.acasoContexto()`, cria o nó com `parent.AudioWorkletNode` e entrega por `window.acasoLigar(node)` (L = X, R = Y nos analisadores); ao fechar, `acSolta()` manda panic e desconecta. Com o Acaso ligado a obra desenha em resolução 1× (`rs()`); a gaveta fica `visibility:hidden` quando escondida e não tem sombra e cada golpe por `window.acasoGolpe({c,note,vel,extra,tonica,escala,ms})`. "Acaso conduz a figura": acorde (c=7) vira razões X:Y:Z em entonação justa (`razoesDoAcorde`, mesma conta HarmScale/CHORD_DEG do dsp.js) e a fundamental; sem acordes, o baixo (c=8) dá a fundamental. Enquanto conduz, a Jornada pára e o glide fica em 0,35 s.

## Efeitos de imagem (reagem ao áudio)
Pipeline por quadro: `O` (figura, com fósforo por `destination-out`) → `eco()` (feedback com zoom, giro e hue-rotate) → `espelho()` com `copias()` (1 a 5 cópias: lado a lado, empilhadas, diagonal ou em volta; distância 100% = encostadas; "Encolher para caber") → `saida()` (separação RGB por canais, bloom em ¼ da resolução, glitch em faixas). Cenas prontas em `CENA`. Enquadramento automático (`fit`) mede a figura e preenche ~92% da tela.

## Desempenho (17/12/2026 — os controles travavam o Chrome)
- O eco era ~80% do custo: agora `F/F2` (rastro) ficam em **meia resolução** e guardam só o rastro; a figura nítida `O` entra por cima em `fig()` (dentro das cópias) e depois vai para o rastro em `ecoAdd()`.
- `QS`: qualidade adaptativa. `gov()` mede os quadros por segundo a cada 1,5 s; abaixo de ~35 fps baixa a resolução (até 0,5×), acima de ~52 fps por 4,5 s sobe de volta.
- Mexer no painel (`#ui`, `#mix`) pausa o desenho 250 ms (900 ms num `<select>`) para os menus abrirem na hora.
- Separação RGB (9 passadas de tela) só entra com deslocamento > 1,2 px.
- Com o Acaso (som ao vivo com bateria), o Véu desenha metade das amostras, em pedaços de 48 pontos e com as coordenadas limitadas a ±1,6 — linhas longas e caóticas pesam muito na placa de vídeo.
- `LEVE`: se mesmo em 0,5× ficar abaixo de 30 fps, desliga bloom, RGB e glitch (volta quando passa de 50 fps). A linha de baixo mostra `QPS` e a qualidade (% ou LEVE).
- O iframe do Acaso abre com `&v=` + hora, para nunca pegar versão velha do cache.

## Controles
H painel · F tela cheia · Espaço toca · 1–4 modos · C alterna 1/2/3 cópias. Estado salvo no localStorage `osc-harm3`.

## Saída
`../lib/projecao.js` com `data-calibrar` (Shift+P) e `../lib/gravacao.js` (Shift+R grava MP4 com o som). Painéis com classe `semproj`. Botão Voltar à direita (`data-voltar="direita"`), porque o painel fica no alto à esquerda.

## Regras
- Qualquer alteração: commit e push direto (o GitHub Pages publica sozinho).
- Botão "Voltar" vem de `/lib/voltar.js`. Não tirar.
- Mexer dentro do iframe do Acaso (pointerdown/focusin/wheel/keydown, arraste) também pausa o desenho (`uiPause`, 350 ms): o iframe é da mesma origem e divide o processo com a obra.

## Acaso em janela própria (17/12/2026 — substitui o iframe acima)
O iframe continuava travando o Chrome ao escolher opções no Acaso. Agora 🎲 Abrir o Acaso abre `../acaso-synth/?janela=1` numa **janela separada** (`noopener` = outro processo, outro AudioContext). Ponte por `BroadcastChannel('acaso-osc')`: a obra manda `{ola}` a cada 1 s; o Acaso, enquanto ouve a obra, manda o som em blocos de 1024 amostras (`{a,L,R,sr}`, worklet `acaso-tap` lá) e os golpes (`{g}`); aqui o som entra num worklet mudo `acaso-recebe` (fila de 32768, começa com 3072) ligado por `acasoLigar` aos analisadores — não toca nos alto-falantes (o som sai da janela do Acaso). Golpes atrasam +90 ms (a fila). Sem som/golpes por 2,5 s = desligado. Fechar manda `{fechar}` e a janela do Acaso se fecha. O ◎ do Acaso abre a obra em outra aba e a ponte liga sozinha. `?perf=1` liga `window.__perf()` (tempo por etapa).

## Gaveta de volta (17/12/2026, à noite)
A causa real do travamento era o `<audio>` vazio em loop do Acaso (ver CLAUDE.md dele). A pedido do usuário (tudo numa tela só), 🎲 Abrir o Acaso voltou a abrir a GAVETA com o iframe (`?osc=1`, mesmo AudioContext, tecla A). A ponte por BroadcastChannel continua só para quando o Acaso está aberto em outra aba (◎ dele); com a gaveta aberta, a ponte é ignorada. Saiu a pausa do desenho ao mexer no iframe.
