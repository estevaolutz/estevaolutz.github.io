# Formações em Cor

Versão colorida da [Formações](../formacoes/): uma imagem nova a cada 10 segundos, tela inteira (horizontal ou vertical), sem som. Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/formacoes-cor/

## O que muda em relação à Formações (P&B)
- Os mesmos 16 algoritmos, reescritos para cor (`def(nome, fn)`), e o mesmo esqueleto (troca, fade, salvar/baixar/salvas, projeção, gravação, atalhos).
- Cada semente sorteia uma paleta (`makePaleta`): 50% de 20 paletas curadas (`PALETAS`, a 1ª cor é o fundo) e 50% harmonias geradas (análoga, complementar, tríade, complementar dividida, tétrade) com fundo escuro, claro ou colorido. O nome da paleta aparece na info.
- `e.cols` (cores), `e.pick()` (cor aleatória), `e.at(t)` (rampa contínua), `e.lut` (rampa de 256 cores para os campos de pixels, atrator e reação; 20% das vezes só fundo→uma cor), `e.ink` (cor de maior contraste), `e.paper` (fundo).
- Moiré e fios misturam as camadas com `screen` (fundo escuro) ou `multiply` (fundo claro).
- Salvas ficam separadas da versão P&B: IndexedDB `formacoes-cor`, arquivos `formacoes-cor-<nº>-<algoritmo>.png`.

## Regras
- Mudança no esqueleto comum (controles, salvar, projeção) deve ser feita nas duas obras (`formacoes/` e `formacoes-cor/`).
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).
