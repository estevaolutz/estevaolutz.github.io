# Formações

Obra visual generativa: uma imagem nova em preto e branco, de 567 algoritmos, a cada 10, 5 ou 3 segundos (escolha no botão ⏱ ou tecla T; padrão 10 s, lembrado no localStorage `formacoes-intervalo`), ocupando a tela inteira (horizontal ou vertical; ao girar/redimensionar, a imagem é refeita no novo formato). Sem som. Publicado em https://estevaolutz.github.io/formacoes/

## Arquivos
- `index.html`: página (CSS, botões) + `makeEnv` preto e branco + `FORMACOES_CFG`.
- `algoritmos.js`: biblioteca COMPARTILHADA com `../formacoes-cor/` — todos os algoritmos e o sorteio (`genIndex`).
- `obra.js`: esqueleto COMPARTILHADO — troca das imagens, controles, salvar/baixar/salvas (usa `CFG.chave` para separar armazenamento e nomes de arquivo).

## Como funciona
- Cada imagem nasce de um número (semente, 1–999999) que define o algoritmo e todos os parâmetros. A semente vai para o `#hash` da URL (abrir `formacoes/#123456` recria a imagem).
- Sem animação de desenho (pedido de 30/nov/2026): a próxima imagem é calculada inteira, escondida, enquanto a atual está na tela, e entra pronta com o fade de 1,6 s. Se o cálculo passar de 9 s, mostra o que já tem (`forcar`). "formando…" aparece no centro só se a imagem atrasar.
- Sorteio: primeiro a família (campos 36%, traços 38%, fractais 26%), depois o algoritmo; evita a mesma "base" (família de algoritmo) das últimas 12 imagens e, se der, a mesma família da anterior.
- Resolução: devicePixelRatio até 2, máximo 6 megapixels; campos de pixels em até 0,7 MP (ampliados) ou 2 MP pixel a pixel nas maneiras "nítidas" (pontilhado, grão, retícula, hachuras, listras, gravura).

## Algoritmos (567 em 30/nov/2026) — `def(nome, fn, família, base)`
- **campos** (448): 37 campos matemáticos × 12 maneiras de desenhar, com uma transformação do plano sorteada (espelho, caleidoscópio, polar, redemoinho, ladrilho, lente, log-polar, blocos, ondulado) em 60% das vezes. Campos: ruídos (fbm, rugoso, dobrado, turbulência, esticado), plasma, quasicristal, interferência, Chladni, células, rachaduras, Mandelbrot, Julia, Newton, navio em chamas, Lyapunov, potencial, linhas de força, metabolas, superforma, rosácea, espiral, raios, xadrez torto, colmeia, tecido, Gabor, segmentos, anéis, mármore, dunas, relevo, cáusticas, bits (XOR/AND…), placa zonal, seno aninhado, grade distorcida. Maneiras: contínuo, limiar, faixas, contornos, posterizar, pontilhado (Bayer), grão, retícula, hachura, hachura cruzada, listras moduladas, gravura. Mais: reação-difusão, mancha (Rorschach), vitral (Voronoi), op-art.
- **fractais** (74): chamas fractais (24 variações), jogos do caos (3–8 vértices × 5 regras, com teste anti-degeneração), IFS aleatório, samambaia, atrator, 16 L-sistemas + gramática aleatória.
- **traços** (45): fluxo, truchet, truchet hexagonal, subdivisão, moiré, topografia, ondas, círculos, autômato, pontos, fios, ramos, harmonógrafo, espirógrafo, lissajous em grade, filotaxia, labirinto, caminhadas, substrato (rachaduras de Tarbell), agregação (DLA), triangulação, polígonos aninhados, constelações, escrita inventada, isométrico, código de barras, anéis de árvore, círculos recursivos, árvore fractal, linhas de campo, epiciclos, rosa de Maurer, estratos, linhas espaçadas, céu estrelado, quadtree, arcos radiais, tecelagem, grade deformada, tracinhos, grade de formas, linhas senoidais, rabisco, sóis, cortes.
- Ambiente (`e`): c, W, H, S, R, N, P (bg, cols, ord, ramp, nome, escuro), mono, paper, ink, cols, pick(), at(t), lut. No P&B `pick()`/`at()` devolvem a tinta e a lut vai do fundo à tinta (~42% das imagens com fundo preto).
- Teste: rodar todos os `G` com um canvas falso em Node (sem erros em 30/nov/2026) e amostras no Chrome.

## Controles
Espaço/→ próxima · ← anterior · P pausa · T troca o tempo (10 → 5 → 3 s) · F tela cheia · S salvar · D baixar · G salvas · I fixa o texto de info · toque mostra info e botões · toque duplo = tela cheia · arrastar para o lado troca a imagem.

## Salvar / Baixar / Salvas
- Botões no canto SUPERIOR direito (30/nov/2026 saíram do canto inferior porque cobriam os botões de projeção e gravação de `lib/`, que ficam embaixo à esquerda; quebram linha em tela estreita). Primeiro vem o seletor ⏱ 3 s · 5 s · 10 s. Os avisos (toast) aparecem embaixo, no centro. Os botões aparecem com movimento/toque; classe `.ui semproj`, fora da projeção e da gravação).
- ♡ Salvar (S): guarda o PNG em tamanho real + miniatura na pasta "Salvas" (IndexedDB `formacoes`, store `salvas`, id = semente-LxA).
- ↓ Baixar (D): baixa o PNG (`formacoes-<nº>-<algoritmo>.png`) e salva automaticamente.
- Salvas (G): galeria com Ver (reabre pela semente e pausa), Baixar, Apagar (2 cliques), "Baixar todas (.zip)" (JSZip 3.10.1 do cdnjs, carregado só quando usado) e, no Chrome/Edge do computador, "Pasta no computador…" (File System Access): a pasta escolhida fica lembrada e cada imagem salva também é gravada nela; o botão copia as já salvas para lá. A galeria pausa a troca automática enquanto está aberta.

## Saída
- `../lib/projecao.js` com `data-calibrar` (Shift+P) e `../lib/gravacao.js` (Shift+R grava MP4, Shift+F tela cheia). As teclas da obra ignoram Shift/Cmd/Ctrl/Alt para não colidir.
- Wake Lock mantém a tela acesa.

## Regras
- A versão colorida `../formacoes-cor/` usa os mesmos `algoritmos.js` e `obra.js` daqui: algoritmo novo ou mudança de controle vale para as duas automaticamente; só o `makeEnv` (cores) é de cada página. Algoritmo novo precisa funcionar nos dois ambientes (testar com `e.mono`).
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).

- Botão "Voltar" para a página principal: vem de `/lib/voltar.js` (script no <head>). Não tirar; página nova → `python3 tools/voltar.py` na raiz do repositório.

- Setas laterais ‹ › (01/12/2026, pedido do Estevão): `/lib/setas.js` põe botões semitransparentes à esquerda e à direita da figura para a imagem anterior/próxima, sem tocar na imagem (o toque nelas não chega à obra). Script no <head> e chamada `Setas({anterior, proxima, alvo})`. Ligadas em `obra.js` (vale também para a Formações em Cor).

## Junção (04/12/2026)
- A Formações em Cor agora está dentro desta obra: `?cor` abre a versão colorida; botão ◐ Cor (ou tecla C) alterna. `makeEnvPB` e `makeEnvCor` ficam no `index.html`; `makeEnv` escolhe pelo modo. As salvas continuam separadas (`formacoes` e `formacoes-cor`). `formacoes-cor/` só redireciona para `../formacoes/?cor`. O estado de antes está no branch `backup-antes-de-juntar-2026-12-04`.
