# Drapeado

Máquina de música generativa com visual de fios. Arquivo único: `index.html` (Web Audio + canvas 2D, sem bibliotecas). Publicado em https://estevaolutz.github.io/drapeado/ (aba Instrumentos sonoros). Nasceu de um artefato do Claude (16/dez/2026), a partir do reel "MATHEMATICAL DRAPE — Gravitational Field" de @snafkinliberty (https://www.instagram.com/reel/DhAXmyhJy21/).

## Análise do áudio do reel (medida no sinal, 55 s)
- Fundamental mais forte em ~38,9 Hz (Ré#1) com harmônicos 78/117/156 Hz → sub contínuo saturado.
- Notas agudas em Mi♭ menor pentatônica (Dó#, Ré#, Fá#, Sol#, Lá#), oitavas 4–5, timbre de sino.
- Ataques numa grade de 100 ms (semicolcheia a 150 BPM), ~7 por segundo, acento a cada 1 s (10 passos).
- Centróide 1,5–6 kHz (cliques/ruído), quase mono, abrindo no estéreo perto do fim.

## Motor
- Sequenciador com lookahead (setInterval 25 ms, agenda 120 ms à frente). Padrão de 4 ciclos gerado por semente (mulberry32); ao fim de cada 4 ciclos sorteia seção (cheio / sinos / rarefeito) e muta passos com a probabilidade "Mutação".
- Vozes: drone (2 dentes de serra + seno na fundamental, tanh, passa-baixas com LFO, abre no início de cada ciclo), golpe de sub (seno com queda de altura), cliques (ruído em passa-faixa + às vezes rajada quadrada, com ratchets), sinos FM (razão 3,5 ou 1,41), tom triangular raro. Eco pingue-pongue (3 passos / 4,5 passos) e reverb por convolução gerada.
- Gravidade = distância entre os centros ① e ② (arrastados pela pessoa): perto = mono e um centro; longe = eventos espalhados L/R. Não há mais gravidade automática nem sliders de mutação/densidade.

## Instrumento (16/dez/2026, pedido do Estevão: "não dá pra ver nada, não dá pra arrastar nada, um monte de controle sem sentido — virar uma máquina tocável, um instrumento")
- A tela inteira é o instrumento. 84 fios × 120 pontos; 14 deles (um a cada 6, índices 3, 9, …, 81) são **cordas** mais grossas: arrastar através delas dedilha (teste de cruzamento do traço do ponteiro com a polilinha grossa de cada corda; mínimo 55 ms entre toques da mesma corda; força pela velocidade). Notas das cordas: escala a partir da oitava 3, subindo corda a corda. A corda vibra (onda estacionária) quando tocada, inclusive pelos sinos da máquina.
- Toque curto (< 8 px, < 350 ms) = sino FM uma oitava acima da corda mais próxima + onda no pano.
- Círculos ① e ② arrastáveis: ① altura = brilho do sub (passa-baixas 90–790 Hz); ② altura = densidade dos cliques; distância = abertura estéreo e força dos redemoinhos. Multitoque funciona (um dedo por ponteiro).
- Barra de baixo com pads grandes: ▶/■ liga a máquina por baixo (sequenciador), Sub, Golpe, Clique, Sino (camadas liga/desliga, piscam quando tocam), ↻ novo padrão, ⋯ ajustes (tom, escala, andamento, espaço). As cordas tocam mesmo com a máquina desligada.
- Teclas: Espaço liga/desliga, 1–4 camadas, N novo padrão, F tela cheia, Esc fecha ajustes.
- Ciclo fixo de 10 passos; mutação fixa de 20% a cada 4 ciclos.
- Regras: qualquer alteração → commit e push direto (GitHub Pages publica sozinho). Botão Voltar vem de `/lib/voltar.js`.
