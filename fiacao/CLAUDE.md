# Fiação

Sintetizador modular no estilo Eurorack, no navegador (Web Audio). Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/fiacao/ (aba Instrumentos sonoros). Nasceu de um artefato do Claude (16/dez/2026): https://claude.ai/artifact/BheNWCjbwtQmwPrFbJbikw

## Módulos (21)
- Som: VCO (seno/tri/serra/quadrada, V/Oct, FM linear), Macro-osc. (Supersaw, FM, Pulso, Ruído ressonante, Aditivo).
- Forma: VCF (LP/BP/HP biquad, CV e V/Oct no detune), Dobrador (wavefolder por WaveShaper seno), LPG (filtro + VCA, entrada Ping com decaimento tipo vactrol), VCA, Mixer de 4 canais.
- Modulação: Envelope ADSR (setTargetAtTime), LFO (4 formas), Aleatório (CV aleatório, gate "Moeda" por chance, ruído), Quantizador (WaveShaper em escada; escala e tônica).
- Tempo: Clock (1/2, 1/4, 1/8, 1/16; agendador com lookahead de 120 ms), Sequenciador de 8 passos (escalas), Ritmo (3 pistas × 16 passos, swing, duração).
- Bateria: Bumbo, Caixa, Chimbal (fechado corta o aberto). Nós criados a cada batida.
- Efeitos: Delay (realimentação com filtro), Reverb (convolução com IR gerada).
- Saída: Osciloscópio (A/B, Y-T com disparo ou X-Y), Saída (volume, compressor, osciloscópio).

## Como funciona
- CV = sinal de áudio ligado direto em AudioParams (1 unidade = 1 oitava no V/Oct, via detune 1200). Vários cabos numa entrada somam.
- Gates são eventos JS agendados no tempo do AudioContext (`emit(t,len)`) e também viram sinal 0/1 (ConstantSource), então uma saída de gate pode ir para qualquer entrada; entradas de gate (anel colorido) só aceitam saídas de gate.
- `DEFS` define cada módulo (knobs, ins, outs, build, set). Patch = `{m:[{id,t,r,x,v,s}],c:[{a,b,col}]}`; salvo no localStorage `fiacao.patch`; presets em `PRESETS`.
- Rack com 2 fileiras (ROWH 420 px), 1 HP = 15 px; módulos arrastados pelo topo.

## Presets (17/dez/2026, pedido do Estevão: banco de 16 presets variados)
- Menu em grupos: Batidas (Batida boom bap, Batida + baixo, Techno 4×4, Trip hop, Jungle), Baixos e melodias (Baixo sequenciado, Baixo ácido, Sino FM, Gotas generativas, Metal dobrado), Texturas (Drone que respira, Pad supersaw, Mar, Sirene dub), Experimentais (Percussão LPG, Lissajous) + Rack vazio.
- Os novos (índices 6–16 em `PRESETS`) usam `mk(fileiras, cabos)`, que posiciona os módulos lado a lado em cada fileira.

## Pedidos do Estevão
- Osciloscópio como módulo; ao pegar um cabo, acender onde ele pode ser ligado; cabos não podem cobrir os textos (rótulos das tomadas acima delas, cabos semitransparentes, botão Cabos normais/transparentes/escondidos); 3 vozes de bateria para batidas.
- Tecla F (ou botão "Tela cheia (F)") = tela cheia de verdade + modo `body.cheia` que esconde a barra de módulos e a ajuda (funciona também onde o navegador bloqueia a tela cheia). O menu de presets perde o foco ao escolher, para o F não ficar preso nele. Espaço liga/para os clocks.
- Pendente: módulos MIDI (nanoPAD2), Joystick e Acaso.
- Carregar um preset volta os cabos para "normais" e redesenha os cabos várias vezes depois de montar (17/dez/2026: o Estevão viu presets sem cabos).
- 17/dez/2026: as pontas dos cabos (circle.p, data-e a/b) se agarram e arrastam para outra tomada (o arrasto só começa após 5 px, então um clique não solta nada); dois cliques na ponta desfazem a conexão (detectado à mão, porque a captura do ponteiro desvia o dblclick); em tela cheia a barra de módulos continua visível.
- Regras: qualquer alteração → commit e push direto (GitHub Pages publica sozinho). Botão Voltar vem de `/lib/voltar.js`.
