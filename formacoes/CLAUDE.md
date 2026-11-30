# Formações

Obra visual generativa: uma imagem nova em preto e branco a cada 10 segundos, ocupando a tela inteira (horizontal ou vertical; ao girar/redimensionar, a imagem é refeita no novo formato). Sem som. Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/formacoes/

## Como funciona
- Cada imagem nasce de um número (semente, 1–999999) que define o algoritmo, os parâmetros e se o fundo é branco ou preto (~42% invertido). A semente vai para o `#hash` da URL (abrir `formacoes/#123456` recria a imagem).
- Nunca repete o mesmo algoritmo duas vezes seguidas. Transição: fade de 1,6 s; alguns algoritmos já entram se desenhando (`early:true`), os de campo de pixels só aparecem prontos.
- Cálculo em fatias de ~11 ms por quadro (não trava a animação). Resolução: devicePixelRatio até 2, máximo 6 megapixels.

## 16 algoritmos (`def(nome, fn)`)
fluxo, atrator (Clifford/De Jong/Svensson), reação (Gray-Scott), truchet, subdivisão, moiré, topografia (marching squares), ondas (Joy Division), círculos (empacotamento), autômato (1D, regras com densidade 12–88%), mancha (Rorschach), células (Voronoi), op-art, pontos (pontilhismo/retícula), fios (string art), ramos (árvores, raízes, relâmpagos).

## Controles
Espaço/→ próxima · ← anterior · P pausa · F tela cheia · S salvar PNG · I fixa o texto de info · toque mostra info · toque duplo = tela cheia · arrastar para o lado troca a imagem.

## Saída
- `../lib/projecao.js` com `data-calibrar` (Shift+P) e `../lib/gravacao.js` (Shift+R grava MP4, Shift+F tela cheia). As teclas da obra ignoram Shift/Cmd/Ctrl/Alt para não colidir.
- Wake Lock mantém a tela acesa.

## Regras
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).
