# No Input Mixer

Mesa de som virtual para no-input mixing: o som nasce da realimentação do próprio circuito quando saídas são ligadas com cabos em entradas. Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/no-input-mixer/ (aba Instrumentos sonoros). Nasceu de um artefato do Claude (16/dez/2026).

## Mesa
- 4 canais (entrada, saída direta, gain 0–60 dB, HPF 100 Hz, agudo 12 kHz, médio com freq 100 Hz–8 kHz, grave 80 Hz, ±15 dB; envios A1–A4 pré-fader e A5–A6 pós-fader; pan; mute; fader até +10 dB).
- 2 retornos (entrada, envios A1–A6 pós-nível, pan, nível), Delay (entrada/saída, tempo 1–1500 ms, realimentação até 120%, tom) e Reverb (Schroeder: tamanho, amortecimento), 6 masters de auxiliar (saída + knob) e Main L/R (saídas, monitor com limitador, mudo).
- Começa sem nenhum cabo; caixa com 24 cabos. Saída = anel laranja, entrada = anel prateado; um cabo por conector. Tocar num plugue ligado solta aquela ponta (fica na mão); soltar fora devolve o cabo.

## Áudio
- DSP amostra por amostra em AudioWorklet (classe `Mixer` no `<script type="text/plain" id="dsp">`, carregada por blob); se o worklet falhar, cai num ScriptProcessor com o mesmo código.
- Cada saída é calculada a partir das saídas da amostra anterior (laço de 1 amostra). Modelagem analógica: chiado na entrada, capacitor de acoplamento (HPF ~7 Hz) nas entradas e nas saídas de aux, pré com saturação tanh levemente assimétrica, largura de banda ~21 kHz, barramentos com saturação. É a fase dos filtros que define a nota da microfonia.
- Parâmetros: o app manda valores já convertidos (`{t:'p',k:'c0.mid',v:dB}`); cabos vão como `{t:'src',src:[14 entradas → índice de saída]}`; `{t:'reset'}` zera os estados.

## Tela
- Layout compacto que se encaixa inteiro na tela (pedido do Estevão: caber no telefone deitado); botão ZOOM alterna para o tamanho real com rolagem. TELA CHEIA e tecla F.
- Regras: qualquer alteração → commit e push direto (GitHub Pages publica sozinho). Botão Voltar vem de `/lib/voltar.js`.

## Simplificação (16/dez/2026, pedido do Estevão)
- Mesa reduzida de 8 para 4 canais e de 4 para 2 retornos (achou coisa demais, difícil de ver e controlar). DSP: `src` tem 8 entradas (ci0–3, ri0–1, x1i, x2i) e há 14 saídas (a0–5, mL, mR, x1o, x2o, d0–3).
- Controles maiores (knob/jack 34 px) e agrupados em painéis com cor: entrada (gain, HPF/mute, pan), EQ (agudo, médio, freq, grave numa fileira) e AUX (1–4 pré em amarelo, 5–6 pós em laranja).

## Modelo de circuito (16/dez/2026, pedido do Estevão: simular como os circuitos analógicos se comportam sobrecarregados)
- Unidades em volts. Trilhos de op-amp assimétricos (+13,4/−12,6 V, NE5532 a ±15 V dá ~26 Vpp): linear até 86% e joelho curto (`clip`). Cada estágio satura: pré, EQ, somadores de aux e do main, master/driver de saída, saída direta, retornos, delay.
- Canal (padrão de mesa compacta, como as Behringer: HPF 75 Hz 18 dB/oit, EQ 80 Hz/médio varrível/12 kHz ±15, envios depois da EQ com até +15 dB): capacitor de entrada + condução da junção de entrada (carrega rápido acima de +10,5 V e fraco abaixo de −12,2 V) → offset DC que o ganho do pré joga no trilho → o laço morre e renasce = squegging/motorboating. Pré com banda = GBW (6 MHz) ÷ ganho, então o ganho muda o modo/nota. Capacitores de acoplamento entre estágios e nas saídas (~2–3 Hz) → oscilação de relaxação grave quando a EQ está plana.
- Polaridade: EQ e somadores virtual-earth são inversores; aux e main saem em fase com a entrada; a saída direta sai invertida; retornos passam por buffer inversor para também saírem em fase.
- MUTE corta só o main e os envios pós (5–6); os pré (1–4) continuam, como nas mesas reais. Envio vai até +15 dB.
- Oversampling 2× (1× se a placa já roda a 88,2 kHz ou mais); suavização dos parâmetros e ruído na taxa base; saída para a caixa passa por passa-baixas de 4ª ordem antes de reduzir a taxa. Delay e reverb rodam na taxa base (são "digitais").
- VU: dB relativos a +4 dBu (pico de 1,737 V); escala −30…+17 (CLIP = trilhos). Medido no teste: EQ médio +15 em 300 Hz → laço em ~290 Hz; em 3 kHz → ~2,7 kHz; HPF ligado muda para ~650 Hz; ganho alto troca o assobio agudo pelo pulso grave.

## Osciloscópio 3D (16/dez/2026, pedido do Estevão: "no app pelo computador")
- `#osc` embaixo da mesa, dentro de `#wrap` (o `#wrap` é que escala/encaixa agora, não o `#bd`). Só aparece com mouse e tela ≥ 900 px (`desk()`); no celular fica escondido.
- Lê a saída Main por um `ChannelSplitter` + dois `AnalyserNode` (L/R, pós-monitor, com ganho automático). Modos: ONDA 3D (traços L laranja/R ciano empilhados em profundidade, ~3 períodos por traço, disparo no cruzamento por zero) e ESPAÇO DE FASE (x=s(t), y=s(t−τ), z=s(t−2τ), τ = ¼ do período, com rastros). Arrastar gira, roda = zoom, duplo clique volta à vista, GIRAR liga/desliga a rotação automática. Canvas 2D com projeção própria.

## Sem retornos (16/dez/2026, pedido do Estevão: "elimine o módulo ret")
- Os 2 retornos saíram da mesa e do DSP. Agora `src` tem 6 entradas (ci0–3, x1i, x2i) e há 14 saídas (a0–5, mL, mR, x1o, x2o, d0–3). As notas acima sobre retornos ficaram só como histórico.

## Mesa maior (16/dez/2026, pedido do Estevão: aproveitar o espaço que sobrou sem os retornos)
- Canal 182 px de largura: os conectores ENTRADA e SAÍDA DIR ficam na fileira do GAIN e do PAN (sem a faixa `.jks` no canal), e HPF/MUTE ficam ao lado do fader (`.fr`). Knobs 42 px, conectores 40 px, fader 36×136 px, botões 48×30, textos 13 px. Proporção da mesa ~2,4:1, que é a da tela do telefone deitado.

## 4 auxiliares (16/dez/2026, pedido do Estevão)
- AUX 1–2 pré-fader (amarelos; o MUTE não corta), AUX 3–4 pós-fader (laranja). Envios numa fileira só (`g4`), bloco AUX MASTER em 2×2.
- Saídas no DSP: a0–3 = 0–3, mL 4, mR 5, x1o 6, x2o 7, d0–3 8–11 (`o`/`n` com 12). Entradas: ci0–3 = 0–3, x1i 4, x2i 5. A saída para a caixa lê `nn[4]`/`nn[5]` (Main) — conferir isso sempre que mudar os índices.

## Envios para os efeitos e tap tempo (16/dez/2026, pedido do Estevão)
- Cada canal tem knobs DELAY e REVERB (lilás, ao lado do fader, `c<n>.x1`/`c<n>.x2`, até +15 dB), pós-fader; somam num barramento FX (média das subamostras, `fs1`/`fs2`) que entra no efeito junto com o jack IN. O fader DELAY/REVERB agora também devolve o efeito ao Main (em fase com os canais); a saída OUT continua plugável. Reverb com entrada ×0,035 (antes ×0,12, batia no trilho).
- TAP no delay (botão abaixo do TOM e tecla T): média dos últimos intervalos (até 5 toques, zera depois de 2 s parado), ajusta o TEMPO (1–1500 ms) e mostra ms/BPM; LED pisca no tempo do delay.

## Sem espaços vazios (16/dez/2026, pedido do Estevão)
- `layout()` estica a altura da mesa (`bd.style.minHeight`) até a proporção da tela (no máx. 1,6× a altura natural); o espaço extra vai para os faders (`.ft`/`.fdw`/`.fr` com flex:1, mín. 136 px) e para as células do AUX MASTER (VU alto ao lado do knob).
- Delay com knobs em 2×2 (TEMPO, REALIM., TOM, TAP), faixa de efeito com 108 px.

## Rack de efeitos (16/dez/2026, pedido do Estevão: todos os módulos sugeridos menos a sala virtual)
- `#rack` dentro de `#wrap`, depois do `#bd` e do `#osc`; a tela encaixa só a mesa (+ osciloscópio no computador) e o rack fica abaixo com rolagem (botão RACK ↓ / MESA ↑; header fixo). O SVG dos cabos agora fica no `#wrap` (cobre mesa, osciloscópio e rack) e os listeners estão no `#wrap`. Tocar no vazio só cancela um cabo na mão se for toque sem arrastar (rolar não cancela). Caixa com 40 cabos.
- 13 módulos, rodando na taxa base em `mods(o)` (leem as saídas da amostra anterior). Só calcula o módulo que tem alguma saída plugada (`this.act`, atualizado a cada mudança de cabos).
  FREQ SHIFT (Hilbert IIR de Niemitalo + quadratura; saídas SOBE/DESCE; CV 100 Hz/V) · PITCH (2 cabeças com janelas cruzadas, ±12 semitons) · RING MOD (x·y/10 V, oscilador interno ou PORT. externa, CV ½ oitava/V) · COMPRESSOR (sidechain, GR na tela) · GATE (histerese 4 dB, LED) · LFO (seno/triângulo/quadrada/aleatória, ±10 V) · ENVELOPE · ECO DE FITA (cabeças 1×/2×/3×, wow/flutter, saturação, tom, HPF 90 Hz, realim. até 120%) · MOLA (2 molas com 10 allpasses de dispersão na volta) · FUZZ (ganho, viés assimétrico, DC block, tom) · FILTRO LADDER (4 polos com tanh, auto-oscila com resson. > ~100%, CV ½ oitava/V) · MULT (1→3) · ATENUVERSOR (A e B, −100% inverte a fase).
- Índices: saídas 0–28 (a0–3, mL, mR, x1o, x2o, d0–3, fsu, fsd, pso, rgo, cpo, gto, lfo, evo, tpo, spo, fzo, flo, mu1–3, vao, vbo); entradas 0–23 (ci0–3, x1i, x2i, fsi, fsc, psi, rgi, rgc, cpi, cps, gti, evi, tpi, spi, fzi, fli, flc, mui, vai, vbi, rgv). Manter `OUT`/`IN` no app iguais a esses índices.
- Medidores: `jo` (pico de cada saída) faz os jacks de saída brilharem; `gr`, `go`, `lv` para o compressor, gate e LFO.

## Osciloscópio embaixo do rack (16/dez/2026, pedido do Estevão)
- `#osw` (depois do `#rack`) com cabeçalho clicável ▾/▸ que recolhe o `#osc` (estado em localStorage `nim-osc`; começa aberto no computador e fechado no celular). Agora existe em qualquer aparelho. A tela encaixa só a mesa; rack e osciloscópio ficam abaixo, com rolagem.
- TELA INDIVIDUAL: move o `#osc` para o `<body>` com a classe `.solo` (fixed, tela toda), canvas redimensionado por `sizeOsc()`; ✕ FECHAR ou Esc devolve para o `#osw`. O F continua sendo tela cheia da página.

## Faders mais curtos (16/dez/2026, pedido do Estevão: 50% mais curtos)
- Todos os faders com altura fixa de 110 px (`.fdw`), alinhados na base de cada faixa; a mesa não estica mais até a proporção da tela (sai o `minHeight` do `layout()`), então no celular o começo do rack aparece logo abaixo da mesa.

## Osciloscópio dentro do rack (16/dez/2026, pedido do Estevão)
- O `#osw` virou um módulo `.md.osm` anexado ao fim do `#rk` (flex 1 1 340px), ocupando o espaço vazio à direita da 2ª fileira do rack. Sem recolher (o `setOpen` ficou inerte). TELA INDIVIDUAL continua igual. Dica de uso no rodapé do osciloscópio.

## Tudo numa tela no computador (16/dez/2026, pedido do Estevão)
- Osciloscópio de volta à aba recolhível abaixo do rack (versão de b7b7025), começando fechado (lembra a escolha em `nim-osc`).
- Rack compacto numa fileira só: 13 módulos de 88 px, knobs 32 px, jacks 30 px, textos 11 px, tudo em 2 colunas; FILTRO LADDER virou só LADDER.
- No computador (`desk()`), o encaixe considera mesa + rack + barra do osciloscópio (`fh = osw.offsetTop + barra`), então cabe tudo numa tela (1440×860 → escala ~0,96). No celular continua encaixando só a mesa.

## Bancos de patches (17/dez/2026, pedido do Estevão)
- Botão BANCOS no header (tecla B, Esc fecha): painel `#banks` com 4 bancos fixos e 24 patches (A · Mesa pura, B · Delay e reverb, C · Rack, D · Modulação) + E · Meus patches (salva no aparelho, localStorage `nim-user`, valores normalizados com `raw:1`).
- `BANKS` guarda valores em unidades de painel (dB para envio/fader/unity/mon, Hz, ms, fração para %); `inv(k,v)` converte para 0–1 por bisseção em `T[K[k]].f`. O que o patch não cita volta ao padrão; MONITOR e MUDO nunca mudam.
- `loadPatch`: zera o circuito (`reset`), troca cabos e knobs, mostra a descrição e liga o áudio se estiver desligado.
- Cada patch foi testado no node com o DSP real (som presente, sem NaN, volume normalizado pelo fader MAIN, quando o MAIN não faz parte do laço). Achados: laços com inversão par tendem a cair num ronco de ~30 Hz — HPF + GRAVE −10 trazem a nota para cima; um GATE dentro de um laço nunca reabre (por isso o Gagueira usa o gate fora do laço); o Trinado inverte a fase do laço com o LFO quadrado no RING e salta entre duas notas (~930 Hz ↔ 2,75 kHz).

## LINHA nos canais e saída − nos auxiliares (17/dez/2026, pedido do Estevão)
- Cada canal ganhou a entrada LINHA (`cl0`–`cl3`, entradas 24–27 do DSP): somada à ENTRADA antes do pré, com pad de 20 dB (`×0,1`). A SAÍDA DIR desceu para o rodapé, acima de HPF/MUTE.
- Cada auxiliar ganhou a saída − (`an0`–`an3`, saídas 29–32): a perna invertida da saída balanceada (`nn[29+q]=-z`). O AUX MASTER mostra + e − empilhados.
- Arrays: `o`/`n`/`jpk` com 33, `src` com 28 (DSP e `sync`). Índices novos ficam no fim para não renumerar os antigos.
- Física: um laço fechado só pelo − é realimentação negativa; com o atraso de 1 amostra ele trava numa oscilação na Nyquist interna (ultrassônica): VU cheio, sem som — equivale à oscilação ultrassônica de uma mesa real. Com um atraso no caminho (delay, fita, mola) o − dá a série de notas "do meio" do pente (5 ms: ~700 Hz contra ~3 kHz no +).
- Bancos: 26 patches; novos em B · Duas entradas (reverb volta pela LINHA) e Eco invertido (AUX 1 − no delay).
