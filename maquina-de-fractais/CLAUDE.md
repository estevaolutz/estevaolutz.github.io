# Máquina de Fractais

Explorador de fractais em WebGL1 (shader de tempo de escape) com som da órbita. Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/maquina-de-fractais/ (aba Obras audiovisuais). Nasceu como artefato no Claude em 01/dez/2026.

## Como funciona
- Fractais (`TYPES`, uniform `T`): 0 Mandelbrot, 1 Julia (c = `J`), 2 Burning Ship (eixo imaginário invertido para o navio ficar de pé), 3 Tricorn, 4 Multibrot (potência `P`, forma polar), 5 Newton (z³ − 1, cor pela raiz).
- Cor: contagem suavizada `k + 1 − log(log|z|)/log(potência)`, paletas cosseno de Íñigo Quílez (`PALS`: a, b, c, d), escurecidas longe da borda (`1 − exp(−sm·0,09)`). Densidade, ciclo (anima o deslocamento) e deslocar.
- Vista: centro `cx, cy` e meia-altura `s` em unidades complexas; `homeS()` alarga no retrato. Iterações automáticas: +70 por oitava de zoom (máx. 3000). Precisão float32 da GPU: pixeliza abaixo de s ≈ 4e-6 (o HUD avisa).
- `PLACES`: lugares de cada fractal (Julia = valores de c).
- Órbita (ferramenta Órbita / tecla O): calcula a órbita de z no JS (`orbit()`), desenha no canvas `#ov`. Som (Web Audio): um oscilador triângulo → passa-baixas → envelope → pan → delay; a cada passo do tempo toca o próximo ponto: ângulo de z = nota (pentatônica, cromática ou livre/glissando, 3 oitavas, +1 oitava se |z|>1), |z| = abertura do filtro e volume, Re z = pan. Órbita que escapa ganha 2 passos de pausa e recomeça; dentro de um bulbo de período n vira um riff de n notas.
- Ciclo sem fim (`CY`, ligado por padrão, `st.ciclo`): mergulha sozinho (`st.vel`) mirando a borda — `pick()` sorteia ~220 pontos perto do alvo e fica com o que mais demora a escapar (`esc()`, a mesma conta do shader no JS; no Newton, o que mais demora a convergir); a cada meia escala mira de novo num raio de meia tela. Ao chegar numa profundidade sorteada entre 1,6e-4 e 4e-6 (`CY.lim`), a tela some (opacidade CSS 1,1 s) e `cena()` monta outra: fractal sorteado (`st.cTipo`; Julia com c dos Lugares ou de um ponto da borda do Mandelbrot; Multibrot com potência sorteada), paleta nova (`st.cCor`), vista inicial. Qualquer toque, roda, seta ou troca manual (`mexeu()`) pausa por 12 s e depois o ciclo continua de onde a pessoa deixou.
- Ajustes no localStorage `fractais`.

## Controles
Painel (H), 1–6 fractal, espaço liga/desliga o Ciclo sem fim, R recomeça, O órbita, S som, J Julia do ponto (no Mandelbrot), +/− zoom, setas movem. As teclas ignoram Shift/Cmd/Ctrl/Alt.

## Saída
`../lib/projecao.js` com `data-calibrar` (Shift+P) e `../lib/gravacao.js` (Shift+R grava MP4 com som, Shift+F tela cheia). Interface com classe `semproj`. Botão Foto abre o PNG com link de baixar.

## Regras
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).
