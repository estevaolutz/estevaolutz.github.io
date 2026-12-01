# Máquina de Fractais

Explorador de fractais em WebGL1 (shader de tempo de escape) com som da órbita. Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/maquina-de-fractais/ (aba Obras audiovisuais). Nasceu como artefato no Claude em 01/dez/2026.

## Como funciona
- Fractais (`TYPES`, uniform `T`): 0 Mandelbrot, 1 Julia (c = `J`), 2 Burning Ship (eixo imaginário invertido para o navio ficar de pé), 3 Tricorn, 4 Multibrot (potência `P`, forma polar), 5 Newton (z³ − 1, cor pela raiz).
- Cor: contagem suavizada `k + 1 − log(log|z|)/log(potência)`, paletas cosseno de Íñigo Quílez (`PALS`: a, b, c, d), escurecidas longe da borda (`1 − exp(−sm·0,09)`). Densidade, ciclo (anima o deslocamento) e deslocar.
- Vista: centro `cx, cy` e meia-altura `s` em unidades complexas; `homeS()` alarga no retrato. Iterações automáticas: +70 por oitava de zoom (máx. 3000). Precisão float32 da GPU: pixeliza abaixo de s ≈ 4e-6 (o HUD avisa).
- `PLACES`: lugares de cada fractal (Julia = valores de c).
- Órbita (ferramenta Órbita / tecla O): calcula a órbita de z no JS (`orbit()`), desenha no canvas `#ov`. Som (Web Audio): um oscilador triângulo → passa-baixas → envelope → pan → delay; a cada passo do tempo toca o próximo ponto: ângulo de z = nota (pentatônica, cromática ou livre/glissando, 3 oitavas, +1 oitava se |z|>1), |z| = abertura do filtro e volume, Re z = pan. Órbita que escapa ganha 2 passos de pausa e recomeça; dentro de um bulbo de período n vira um riff de n notas.
- Zoom profundo por perturbação (com OES_texture_float): a cada quadro o JS calcula em precisão dupla a órbita de referência no centro da tela (`refOrbit`, até 4096 pontos numa textura float 1024×4 `RT`); o shader (`pert`) só itera a diferença d. Mandelbrot, Burning Ship (`dabs`), Tricorn (conjugado) e Multibrot de potência inteira (d·Σ(Z+d)^j Z^(D−1−j)) com rebase (Zhuoran) quando |Z+d| < |d| ou a referência acaba; Julia sem rebase (quando a referência escapa, segue em cálculo direto). Vai até s ≈ 2e-12 (limite do double do JS). Newton e Multibrot de potência quebrada ficam no cálculo direto em float32: `minS()` dá a menor escala sem pixelizar.
- Rotação da câmera `st.rot` (uniform ROT; `toC`/`toS`/arrastar já giram). Base das cores `BASE` (uniform): menor tempo de escape numa grade 3×3 da vista (`medeBase`, suavizado 2 s); as cores usam sm − BASE, então acompanham a profundidade e não lavam.
- Zoom sem fim (`CY`, ligado por padrão, `st.ciclo`). REGRA do Estevão (01/dez/2026): só zoom para dentro, para sempre; nunca zoom para fora, nunca troca de fractal/cor/cena sozinho, nunca corta. Como a precisão acaba, usa a autossemelhança: `alvo()` acha, perto do centro, um ponto de Misiurewicz (`misiurewicz()`: Newton em c para f^(m+p)(0)=f^m(0), m≤56, p≤6; Mandelbrot e Multibrot inteiro) ou um ponto periódico repulsor (`periodico()`: f^p(z)=z; Julia z²+c, p≤14; Newton N(z), 2≤p≤9, partindo de pontos quaisquer da vista porque o ponto mais lento é o polo 0). Entre os candidatos a até 1,2 vista do centro, fica o que amplia mais por iteração (log|λ|/p). λ = multiplicador do ciclo (complexo). Perto desse ponto o fractal ampliado |λ| vezes é o mesmo, girado de arg λ, com p iterações a mais. A câmera mergulha nele (zoom exponencial, centro `T + (c0−T)·min(1,s/s0)·e^(−t/7)`); a janela vai de `CY.sLow` (o mais fundo que a precisão deixa e que caiba em ~2500 iterações) até `sLow·F` (F = |λ|^k ≥ 1500 com perturbação, ≥ 120 sem). Ao passar de sLow: s ×= F, rot += arg λ^k, deslocamento do centro × λ^k, BASE −= k·p — a imagem é idêntica (testado: diferença média < 10/255 entre antes e depois do pulo) e o zoom segue. Iterações fixas durante o laço (`CY.N`). O HUD mostra o zoom acumulado (`CY.acum`, em potência de 10). Burning Ship e Tricorn não se repetem: mergulho até o limite (~1 trilhão) e lá fica. Se a busca falhar, tenta de novo ao chegar ao limite. Trocar de fractal/cor só pelo botão "Outro fractal e outra cor" / tecla N, botões de fractal, teclas 1–6 ou Lugares. Toque, roda, setas, +/− (`mexeu()`) pausam 12 s; depois `alvo()` recomeça da vista atual. Só para quando a pessoa desliga (espaço ou botão).
- Ajustes no localStorage `fractais`.

## Controles
Painel (H), 1–6 fractal, N outro fractal e outra cor, espaço liga/desliga o Ciclo sem fim, R recomeça, O órbita, S som, J Julia do ponto (no Mandelbrot), +/− zoom, setas movem. As teclas ignoram Shift/Cmd/Ctrl/Alt.

## Saída
`../lib/projecao.js` com `data-calibrar` (Shift+P) e `../lib/gravacao.js` (Shift+R grava MP4 com som, Shift+F tela cheia). Interface com classe `semproj`. Botão Foto abre o PNG com link de baixar.

## Regras
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).

- Botão "Voltar" para a página principal: vem de `/lib/voltar.js` (script no <head>). Não tirar; página nova → `python3 tools/voltar.py` na raiz do repositório.
