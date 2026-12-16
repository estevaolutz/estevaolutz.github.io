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
