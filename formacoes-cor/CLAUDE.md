# Formações em Cor

Versão colorida da [Formações](../formacoes/): uma imagem nova a cada 10, 5 ou 3 segundos, tela inteira (horizontal ou vertical), sem som. Publicado em https://estevaolutz.github.io/formacoes-cor/

## Arquivos
- `index.html`: página + paletas (`PALETAS`, `makePaleta`) + `makeEnv` colorido + `FORMACOES_CFG` (chave `formacoes-cor`).
- Usa `../formacoes/algoritmos.js` (os 567 algoritmos) e `../formacoes/obra.js` (troca, controles, salvar) — ver `../formacoes/CLAUDE.md`.

## Cor
- Cada semente sorteia uma paleta: 50% de 20 paletas curadas (a 1ª cor é o fundo) e 50% harmonias geradas (análoga, complementar, tríade, complementar dividida, tétrade) com fundo escuro, claro ou colorido. O nome da paleta aparece na info.
- `e.cols`, `e.pick()`, `e.at(t)` (rampa contínua), `e.lut` (256 cores para campos e densidades; 20% das vezes só fundo→uma cor), `e.ink` (cor de maior contraste), `e.paper` (fundo). Chamas, IFS e jogos do caos pintam cada pixel com a cor média das transformações.
- Salvas separadas da versão P&B: IndexedDB `formacoes-cor`, arquivos `formacoes-cor-<nº>-<algoritmo>.png`.

## Regras
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).

- Botão "Voltar" para a página principal: vem de `/lib/voltar.js` (script no <head>). Não tirar; página nova → `python3 tools/voltar.py` na raiz do repositório.

- Setas laterais ‹ › (01/12/2026, pedido do Estevão): `/lib/setas.js` põe botões semitransparentes à esquerda e à direita da figura para a imagem anterior/próxima, sem tocar na imagem (o toque nelas não chega à obra). Script no <head> e chamada `Setas({anterior, proxima, alvo})`. Vêm de `../formacoes/obra.js`.
