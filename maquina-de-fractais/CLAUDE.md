# Máquina de Fractais

Explorador de fractais em WebGL1 (shader de tempo de escape) com som da órbita. Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/maquina-de-fractais/ (aba Obras audiovisuais). Nasceu como artefato no Claude em 01/dez/2026.

## Como funciona
- Fractais (`TYPES`, uniform `T`): 0 Mandelbrot, 1 Julia (c = `J`), 2 Burning Ship (eixo imaginário invertido para o navio ficar de pé), 3 Tricorn, 4 Multibrot (potência `P`, forma polar), 5 Newton (z³ − 1, cor pela raiz).
- Cor: contagem suavizada `k + 1 − log(log|z|)/log(potência)`, paletas cosseno de Íñigo Quílez (`PALS`: a, b, c, d), escurecidas longe da borda (`1 − exp(−sm·0,09)`). Densidade, ciclo (anima o deslocamento) e deslocar.
- Vista: centro `cx, cy` e meia-altura `s` em unidades complexas; `homeS()` alarga no retrato. Iterações automáticas: +70 por oitava de zoom (máx. 3000). Precisão float32 da GPU: pixeliza abaixo de s ≈ 4e-6 (o HUD avisa).
- `PLACES`: lugares de cada fractal (Julia = valores de c).
- Órbita (ferramenta Órbita / tecla O): calcula a órbita de z no JS (`orbit()`), desenha no canvas `#ov`. Som (Web Audio): um oscilador triângulo → passa-baixas → envelope → pan → delay; a cada passo do tempo toca o próximo ponto: ângulo de z = nota (pentatônica, cromática ou livre/glissando, 3 oitavas, +1 oitava se |z|>1), |z| = abertura do filtro e volume, Re z = pan. Órbita que escapa ganha 2 passos de pausa e recomeça; dentro de um bulbo de período n vira um riff de n notas.
- Zoom profundo por perturbação (Mandelbrot, Burning Ship, Tricorn, com OES_texture_float): a cada quadro o JS calcula em precisão dupla a órbita de referência no centro da tela (`refOrbit`, até 4096 pontos numa textura float 1024×4 `RT`); o shader (`pert`) só itera a diferença d (Burning Ship com `dabs`, Tricorn com conjugado) e faz rebase (Zhuoran) quando |Z+d| < |d| ou a referência acaba. Vai até s ≈ 2e-12 (limite do double do JS). Julia, Multibrot e Newton ficam no cálculo direto em float32: `minS()` dá a menor escala sem pixelizar (ulp do centro × altura do canvas). O HUD avisa abaixo de `minS`.
- Ciclo sem fim (`CY`, ligado por padrão, `st.ciclo`): NUNCA troca de fractal nem de cor sozinho e nunca corta a imagem (pedido do Estevão em 01/dez/2026: só muda quando ele mandar). É uma viagem contínua dentro do mesmo fractal: `alvo()` escolhe UM ponto por mergulho — sorteia a profundidade final (perturbação: 3e-5 a 3e-11; direto: 2,5e-4 a 1,6e-5; sempre ≤ s/300 e nunca abaixo de `minS`) e refina a borda de 4 em 4 vezes até lá com `pick()` (200 pontos no disco; nota = o menor tempo de escape entre o ponto e 4 vizinhos a 3% do raio, para fugir da poeira; interior conta como lento). Fase `in`: zoom exponencial e o centro segue `T + (c0−T)·min(1,s/s0)·e^(−t/7)` (o alvo fica parado na tela e escorrega devagar para o centro). No fundo (`CY.lim`) entra a fase `out`: sobe de 30 a 10 mil vezes (`CY.up`, no máximo 0,7 da vista inteira) com o centro parado, e aí `alvo()` escolhe um ponto vizinho a partir da vista atual e mergulha de novo. A velocidade do zoom (log) `CY.v` vai suavemente para −0,3·vel ou +0,22·vel (constante de 1,8 s): a câmera freia, para e inverte sem tranco. Trocar de fractal/cor só pelo botão "Outro fractal e outra cor" / tecla N (`proxima()` → `cena()`, com fade), pelos botões de fractal, teclas 1–6 ou Lugares. Toque, roda, setas, +/− (`mexeu()`) pausam 12 s; depois o ciclo continua de onde a pessoa deixou. Só para quando a pessoa desliga (espaço ou botão).
- Ajustes no localStorage `fractais`.

## Controles
Painel (H), 1–6 fractal, N outro fractal e outra cor, espaço liga/desliga o Ciclo sem fim, R recomeça, O órbita, S som, J Julia do ponto (no Mandelbrot), +/− zoom, setas movem. As teclas ignoram Shift/Cmd/Ctrl/Alt.

## Saída
`../lib/projecao.js` com `data-calibrar` (Shift+P) e `../lib/gravacao.js` (Shift+R grava MP4 com som, Shift+F tela cheia). Interface com classe `semproj`. Botão Foto abre o PNG com link de baixar.

## Regras
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).
