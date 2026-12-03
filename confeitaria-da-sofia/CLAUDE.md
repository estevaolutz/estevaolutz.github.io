# Confeitaria da Sofia

Jogo infantil (5 anos) para iPad e computador, irmão da Pizzaria da Sofia, publicado em https://estevaolutz.github.io/confeitaria-da-sofia/ (aba Jogos). Criado em 03/dez/2026.

- Arquivo único: `index.html` (HTML + CSS + JS, sem bibliotecas). Desenho todo em canvas; sons com Web Audio; fala com speechSynthesis até existirem gravações. Mesma estrutura da pizzaria (prateleira, arrastar, botão grande, mãozinha de dica, falas com `METADE`, `travado()`, `aposFala`; `aposFim` espera a fala acabar de vez).
- Personagem: Chef Pierre, confeiteiro francês (SVG em `chefSVG()`), falas com toques de francês (Bonjour, Allez, Oh là là, Magnifique, Voilà, Bon appétit); contagem em francês (n1–n10 = un…dix).
- Espaço do bolo: 1024 × 1024 (`CK`), mapeado na tela por `cgeo()/toCk()/fromCk()/inCk()`. Bolo visto de frente e de cima (`K=.42`); `slab()` extruda o formato empilhando fatias, `face()` desenha na face de cima. Formatos em `unitPts()`: redondo, quadrado, coração, estrela (`SHAPES`).
- Etapas (`ETAPAS`): `massa` (ingredientes na tigela, 3 ovos contados, sabor; girar o dedo para misturar; segurar o dedo para despejar na forma) → `forno` (8 s, tocar no forno) → `recheio` (corta no meio, espalha o recheio, tampa) → `glace` (passar o dedo no bolo todo, em cima e dos lados) → `granulado` (passar o dedo; o granulado só gruda no bolo) → `enfeites` (arrastar ou tocar) → `velas` (escolhe 1–10, conta, toca "Parabéns pra você" em caixinha de música, sopra tocando nas chamas) → `comer` (mordidas).
- Receitas em `RECIPES` (chocolate, morango, cenoura, arco-íris, prestígio, unicórnio, "Invente o seu!" em que tudo é escolhido na prateleira). Massas `MASSAS`, recheios `RECHEIOS`, glacês `GLACES`, granulados `GRANS`, enfeites `DECOS` (desenhados em canvas).
- Falas: tabela `FALAS` (chave → número do arquivo e texto, 01–74). Gravações vão em `audio/NN.mp3` e entram em `audio/lista.json` (hoje vazio). Para incluir: mp3 mono (ffmpeg -i in -ac 1 -ar 44100 -q:a 3, com corte de silêncio e normalização), salvar como NN.mp3 e acrescentar o número em lista.json.
- Todo gesto usa Pointer Events (dedo e mouse). Testar com device_scale_factor=2. Prateleira com mais de 6 itens vira duas colunas (`#shelf.many`).
- Botão "Voltar": `/lib/voltar.js` no <head>. Depois de qualquer mudança: commit e push no `main`.
