# Máquina Maluca

Jogo de engenhocas no estilo do The Incredible Machine (1993), publicado em https://estevaolutz.github.io/maquina-maluca/ (aba Jogos). Criado em 02/12/2026.

- `index.html` é **gerado** — nunca editar à mão. Fontes em `fonte/`; depois de mudar qualquer fonte: `python3 fonte/build.py` (usa `fonte/matter.min.js`, Matter.js 0.20.0, embutido na página).
- `fonte/core.js` — motor sem DOM (roda no navegador e no Node): catálogo `PARTS` (49 peças, tamanho fixo; `rot` gira, `flip` espelha, `pw` usa energia e pode esperar o botão), `build()` cria os corpos de cada peça, `createSim()` faz a física e os objetivos (cesta, gol, zona, sino, alvo, estourar, derrubar, estrelas, acender, quebrar; `ovoInteiro` perde se o ovo quebrar).
- `fonte/levels.js` — 40 fases em 4 níveis (`nivel`: F Fácil, M Médio, D Difícil, G Gênio; 10 cada) e o Modo livre. Cada fase tem `sol`, uma solução de referência (é o que o botão "Dica" mostra).
- `fonte/game_ui.js` (estado, caixa de peças, arrastar, alça de giro livre, energia ⚡, sons Web Audio), `fonte/draw.js` (visual de quadrinho: nanquim, retícula, onomatopeias, cenários Quarto/Oficina/Laboratório/Observatório e camada estática em cache), `fonte/game_tail.js` (laço, vitória, escolha de fases por abas), `fonte/template.html` (HTML/CSS; fontes Bangers, Comic Neue, Patrick Hand).
- Testes: `fonte/lab.js` (Node, `require('matter-js')`): `evaluate(fase, pecas)`, `valid`, `trace`, `solve` (busca), `tolerance`. **Toda fase nova ou mudada precisa: a solução vencer e o palco vazio não vencer.** Conferir as 40 com `node -e "const {LV,evaluate,valid}=require('./lab.js'); LV.LEVELS.forEach(L=>console.log(L.nome, valid(L,L.sol), evaluate(L,L.sol,1500).won, evaluate(L,[],1500).won))"`.
- Progresso no localStorage `maquinaMaluca.v3` (mudar a versão quando o formato das fases mudar).
- Pointer Events (dedo e mouse). Clicar/tocar no ícone da caixa (sem arrastar) põe a peça no lugar livre mais perto do meio do palco (`freeSpot`); arrastar continua valendo. Teclas: Q/E giram 5°, F espelha, Espaço liga/desliga.
- No computador (largura > 760 px) a página inteira cabe na altura da janela, sem rolagem: o palco usa container query (`.stageBox`, `width:min(100cqw,150cqh)`). Abaixo de 820 px de altura somem a linha de ajuda e o subtítulo do logo.
- Fácil (02/12/2026, pedido do Estevão, achou as primeiras fases fáceis demais): toda fase do nível Fácil precisa de pelo menos duas peças — conferido com `oneGrid(fase, tipo)` em `lab.js` (varre posições e ângulos de uma peça só; tem que dar 0). Várias ganharam estrelas no caminho da solução para isso.
- Regras especiais: o alfinete só estoura balão que bate nele com alguma velocidade e nunca o balão ainda amarrado (`preso`); a cesta, a almofada, o balde e a catapulta não quebram o ovo; a tesoura corta a corda que passa balançando pela lâmina ou, quando algo bate no cabo, a que estiver cruzando a lâmina.
- Botão "Voltar" vem de `/lib/voltar.js` (script no <head>, posto por `python3 tools/voltar.py`). O `template.html` já traz a linha; não tirar.
- Depois de qualquer mudança: build, commit e push no `main` (GitHub Pages).
