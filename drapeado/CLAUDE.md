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
- Gravidade: 0 = mono e um centro; 1 = eventos espalhados L/R e dois centros. Automática: arco de 0→1→0 em 110 s (meio ciclo de 55 s, a duração do reel).

## Tela
- 84 fios × 140 pontos; dois poços giram e puxam os fios (redemoinhos), golpe expande, cliques mexem o poço do seu lado, sinos mandam ondas.
- Teclas: Espaço tocar/parar, N gerar outra, F tela cheia. Painel recolhível no botão Controles.
- Regras: qualquer alteração → commit e push direto (GitHub Pages publica sozinho). Botão Voltar vem de `/lib/voltar.js`.
