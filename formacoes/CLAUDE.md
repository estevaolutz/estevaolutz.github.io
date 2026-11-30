# Formações

Obra visual generativa: uma imagem nova em preto e branco a cada 10, 5 ou 3 segundos (escolha no botão ⏱ ou tecla T; padrão 10 s, lembrado no localStorage `formacoes-intervalo`), ocupando a tela inteira (horizontal ou vertical; ao girar/redimensionar, a imagem é refeita no novo formato). Sem som. Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/formacoes/

## Como funciona
- Cada imagem nasce de um número (semente, 1–999999) que define o algoritmo, os parâmetros e se o fundo é branco ou preto (~42% invertido). A semente vai para o `#hash` da URL (abrir `formacoes/#123456` recria a imagem).
- Nunca repete o mesmo algoritmo duas vezes seguidas. Transição: fade de 1,6 s; alguns algoritmos já entram se desenhando (`early:true`), os de campo de pixels só aparecem prontos.
- Cálculo em fatias de ~11 ms por quadro (não trava a animação). Resolução: devicePixelRatio até 2, máximo 6 megapixels.

## 16 algoritmos (`def(nome, fn)`)
fluxo, atrator (Clifford/De Jong/Svensson), reação (Gray-Scott), truchet, subdivisão, moiré, topografia (marching squares), ondas (Joy Division), círculos (empacotamento), autômato (1D, regras com densidade 12–88%), mancha (Rorschach), células (Voronoi), op-art, pontos (pontilhismo/retícula), fios (string art), ramos (árvores, raízes, relâmpagos).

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
- Existe a versão colorida em `../formacoes-cor/` (mesmo esqueleto): mudanças nos controles, salvar ou projeção devem ir para as duas.
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).
