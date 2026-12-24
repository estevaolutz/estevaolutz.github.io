# Fliperama Neon

Coleção de 9 jogos de fliperama na estética da Patrulha Neon e do Circuito Fantasma (pedido do Estevão, 23/12/2026). `index.html` é o salão (menu); cada jogo fica em `jogos/<id>/index.html` e usa `neon.js` + `neon.css`, a base comum. Sem bibliotecas nem etapa de montagem.

## Regras da casa
- Cenas completas em neon: fundo em shader rico porém mais escuro que a ação, corpos de vidro escuro com contorno aceso, luz própria. Nada de linha fina sobre preto vazio nem boneco de palito (reprovado pelo Estevão em 23/12/2026).
- Tecla **F = tela cheia** (a base cuida). Nunca usar F para outra coisa.
- Joystick com os nomes: X, Círculo, Quadrado, Triângulo, LB, RB, LT, RT, Select, Start, L3, R3, Direcional, Analógico. Em código: `X O Q T LB RB LT RT SEL START L3 R3 cima baixo esq dir`.
- Som de fliperama espacial adulto, encorpado; nada infantil. Menus cabem numa tela, sem rolagem.
- Dificuldade justa; a tela não pode ficar sobrecarregada a ponto de não dar para escapar.
- Textos em português do Brasil, com maiúsculas de frase.

## Página de um jogo
`<head>`: charset, viewport, title, `<link rel="icon" href="data:,">`, `../../neon.css`. `<body>`: `../../neon-gl.js`, `../../neon.js` e o script do jogo com `Neon.jogo({id,titulo,cor,cor2,jogadores,modos,niveis,mundo,alavanca,botoes,teclas,teclas2,musica,fundo,logo,extras,iniciar,atualizar,desenhar,hud,demo,depois})`.

## Motor gráfico (23/12/2026, pedido: "os visuais estão pobres e fracos, arrebente")
`neon-gl.js` = WebGL2, HDR (RGBA16F), sem bibliotecas. `N.g` imita o contexto 2D (caminhos, save/restore, clip de qualquer forma, tracejado, texto; NÃO tem drawImage, Path2D, degradê, shadowBlur, filter) e desenha na placa. Ordem de pintura: a de chamada. Linhas usam mistura MAX (cruzamentos não estouram); luzes e faces com soma=true somam.
- `def.fundo`: GLSL com `vec3 fundo(vec2 p, vec2 uv)`; p em unidades do mundo (0..W, 0..H; passa disso nas margens), uv 0..1 da tela. Prontos: `t, energia, batida (1 no tempo forte → 0), leve, M (mundo visível), P[16]`, `h21, ruido, fbm, fbm6, rot, pal, estrelas(p,dens)`. Roda em resolução reduzida: só formas grandes e macias. Valores do jogo entram por `N.P(i,a,b,c,d)`.
- Linhas: `N.traco(cor,l,a,ganho,miolo)`, `N.linha`, `N.risco` (afina e some), `N.fita` (rastro), `N.poli`, `N.circ`, `N.forma(...,vidro)`.
- Superfícies e luz: `N.vidro/N.vidroPoli` (corpo translúcido em degradê), `N.face` (triângulo com brilho por vértice: sólidos 3D, feixes), `N.luz` (clarão macio).
- Vida: `N.grade` (malha elástica, com `N.onda` e `N.corpo`; `N.deforma(x,y)` em JS), `N.explosao(x,y,cor,k,cor2)`, `N.pisca`, `N.brasas`, `N.faisca`, `N.estilhaca`, `N.anel`, `N.choque`, `N.clarao`, `N.aberra`, `N.golpe`, `N.treme`, `N.pulso()` (tempo da música), `N.lente={bloom,vinheta,aberra,cinza}`.
- Letras: `N.texto` (cheia), `N.letreiro` (tubo de neon). `N.tecla(b,x,y,r,a)` desenha o botão certo do aparelho em uso.
- `N.fixo(chave,fn)`: desenha uma vez e depois só copia da memória (aguenta tremor da câmera). Use para TODO cenário e peça que não muda a cada quadro; a chave leva o que muda (fase, estágio, tamanho). Para algo que pulsa devagar, inclua `Math.floor(N.t*10)` na chave.
- Desempenho: `N.motor.tracos` e `.lotes` depois de `Neon.quadro()`. Alvo: até ~4000 traços e ~250 lotes por quadro. A resolução baixa sozinha em aparelho lento; `N.leve()` diz se está no gráfico leve.

## Menus
Título e cena desenhados pelo jogo (`demo` + `desenhar`; `logo(g)` para um letreiro próprio, senão `N.logoPadrao()`), botão Jogar, escolhas curtas e nada mais. **Sem instruções no menu nem parágrafos** (pedido do Estevão): o jogo se entende olhando; no máximo um `N.tecla` com um gesto desenhado, dentro do jogo, que some depois do primeiro uso.

## Teste
`python3 testa.py <id> --js 'Neon.comeca();Neon.passo(120);return Neon.estado' --foto /tmp/a.png`

## Publicação
Publicado em https://estevaolutz.github.io/fliperama-neon/ (aba Jogos) em 23/12/2026; o protótipo é o artefato https://claude.ai/artifact/HBFv1dbkEPXMmrCPj7Uzx3. Os jogos abrem num iframe do salão; "Outros jogos" manda `{fliperama:'sair'}` por postMessage. O link Voltar do salão fica no cabeçalho e só aparece no site.

## Jogos (id: nome)
pinball: Buraco Negro · vidraca: Vidraça · cinturao: Cinturão · rastro: Rastro · vortice: Vórtice · ceu-do-rio: Céu do Rio · pulso: Pulso · disco: Disco · alunar: Alunar.

## A confirmar jogando (só houve teste simulado)
Joystick, iPad, projetor e som de ouvido; Difícil de Rastro, Vórtice, Céu do Rio e chefes de Vidraça talvez duro demais; rodadas curtas no Rastro em Curva livre.

## Arte (23/12/2026)
Refeita inteira, um agente por jogo; a direção de cada um está em comentário no alto do próprio arquivo. Cartazes do salão: `python3 cartazes.py [id]` depois de mudar um menu. Os jogos usam `data-voltar="nao"`: o botão de voltar do menu leva ao salão.

## Buraco Negro: três mesas (24/12/2026)
Pedido do Estevão: física das batidas melhor, sons mais interessantes, mesa maior; depois "faça as 3 opções de mesa" (Mesa de luxo, Em órbita, Fortaleza).
- `MESAS[]` guarda medidas, paleta, missões, tom e andamento; `trocaMesa(i)` aplica. Traçado em `montaLuxo/montaOrbita/montaForte`; `casca()` é o contorno comum das mesas de arco. Desenho: `desMesa` (luxo e forte) e `desOrbita`.
- Som em `SOM`: amostras por síntese modal, contínuos (rolamento, trilho, atração do buraco) e sala; `FX` liga os eventos. `N.mestre` (neon.js) serve para abaixar a música nos golpes.
- Teste: robô `Neon.def.teste.robo(erro)`; medir bola presa/fora em `Neon.def.teste.conta`. Mesa pelo `Neon.op.modo`.
- Ainda não provado em aparelho real nem de ouvido.
