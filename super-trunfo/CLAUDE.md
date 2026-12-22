# Super Trunfo das Mitologias

Sete baralhos de 48 cartas (grega na raiz da pasta; `egipcia/`, `romana/`, `brasileira/`, `asteca-maia/`, `nordica/`, `hindu/`), jogo solo, online (PeerJS) e folhas A4 para imprimir. Tudo estático, sem build.

## Regras do Estevão (não negociáveis)
- **48 cartas por mitologia** (4 grupos A–D de 12, códigos A1…D12), **imagens de obras antigas**, **Zeus é o Super Trunfo da grega**.
- **Não alterar regras do jogo, valores nem imagens das cartas sem perguntar.** Só se corrige sozinho erro objetivo de digitação/português ou link quebrado evidente; o resto vira pergunta.
- Não quebrar o online nem a impressão A4. Não apagar dados salvos: as chaves `st-estilo`, `st-som`, `st-nome`, `st-vit`, `st-der`, `st-vol-mus`, `st-vol-sfx` do localStorage não mudam de nome.
- Três visuais de carta (Original, "faixa" e "nobre", com tema por mitologia): manter os três.
- Tecla **F = tela cheia e nada mais** (quem trata é `/lib/voltar.js`, que também põe o botão Voltar: não mexer nele). Joystick com nomes de PlayStation: **X confirma**, Círculo volta, Quadrado, Triângulo, LB, RB, LT, RT, Select, Start.
- Som: trilha própria, não infantil nem repetitiva, sem nota pedal constante, com silêncio; efeitos em camadas, sem estalo e sem clipping. Ele é engenheiro de áudio: medir antes de entregar.

## Arquivos
- `<mitologia>/baralho.js`: os dados (`BARALHO`: grupos, Super Trunfo, desafiantes, nomes dos adversários, temas, cartas `[código, nome, [7 atributos], imagem, obra, mito]`). Imagem: arquivo em `img/` (só a grega tem 32 locais) ou nome de arquivo do Wikimedia Commons.
- `<mitologia>/index.html` e `imprimir.html`: quase iguais entre si; só mudam títulos, textos das regras e créditos. O bloco `og:` é gerado por `tools/metadados.py`.
- `nucleo/carta.js` + `carta.css`: desenho das cartas (usados também pela impressão: cuidado). `nucleo/jogo.css`: página do jogo. `nucleo/jogo.js`: menus, motor (`MOTOR`), computador (`BOT`), mesa, rede, teclado/joystick. `nucleo/som.js`: áudio. `nucleo/mitologias.js`: lista para os links.
- `testes/`: `audita.js` (baralhos), `simula.js` (computador), `som.js` (áudio).

## Decisões
- **Motor e protocolo online não mudaram** (mensagens `oi`, `vista`, `escolha`, `proxima`, `denovo`, `cheia`). O aparelho que cria a sala comanda; o outro só desenha a `vista` que recebe.
- **Revelação em etapas, só visual** (`desenhar`): verso → vira (0,2 s) → números lado a lado (0,56 s) → resultado (1 s); o placar só muda no resultado. Ao passar de rodada as cartas voam para quem ganhou (0,33 s). O avanço automático é de 5 s (6,2 s no Super Trunfo); "Próxima" corta. `prefers-reduced-motion` pula as etapas.
- **Computador** (medido em `testes/simula.js`): fácil = 80% das vezes o maior número, 20% chute; médio = o maior número (15% das vezes pensa no baralho todo); difícil = conta cartas (sabe quais ainda estão com o jogador, não a ordem). Nenhum nível vê a carta do jogador. O jogo tem teto de habilidade baixo: quem escolhe o atributo decide quase tudo, então do médio para o difícil a diferença é pequena; não dá para endurecer mais sem trapaça.
- **Duração** (regra dele, não mexer sem perguntar): "até alguém ficar com tudo" tem mediana de 40 a 70 rodadas, mas 1 em cada 10 partidas passa de 150 (contra o fácil, de 280), porque quem está perdendo e tem o Super Trunfo custa a cair; o motor corta em 400 rodadas.
- **Celular deitado** (altura ≤ 540 px): placar e avisos à esquerda, as duas cartas à direita na altura da tela, cabeçalho escondido (as opções ficam no ⚙️ da mesa).
- **Foco na mesa** (`focoPadrao`): atributos na minha vez, "Próxima" na revelação e nenhum foco enquanto o adversário pensa (para o X não cair em "Sair").
- `confirm()` do navegador foi trocado por janela própria (funciona com joystick).

## Som (`nucleo/som.js`)
- `criaMotorTrunfo(ctx, {cor})` monta tudo em qualquer contexto; o jogo usa a fachada `SomTrunfo`. O contexto só é criado no primeiro gesto.
- Saída: soma → passa-altas 30 Hz → compressor como limitador (−8 dB, 14:1) → ganho que desfaz a compensação do compressor (`pos`, medido: 0 dB com sinal baixo) → teto suave ±0,98. Música e efeitos têm barramentos e mandadas de sala separados; o volume vale também para a cauda.
- **Cor por mitologia** (`CORES`): tônica, escala, corda, sopro, percussão e chocalho próprios. Grega: lira e aulo, dórico grego (frígio) em mi. Egípcia: harpa, flauta e sistro, pentatônica suspensa em ré. Romana: cítara, corno e tímpano, mixolídio em sol. Brasileira: viola, pífano e maracá, escala nordestina em ré. Asteca e maia: flauta de barro, huehuetl, teponaztli, pentatônica menor em lá. Nórdica: lira, arco e tambor de moldura, eólio em ré. Hindu: sitar, bansuri e tabla, raga Yaman em dó sustenido.
- Trilha generativa: seções (frase, resposta, dueto, pulso, acorde) separadas por silêncio; dois motivos por "mundo", variados a cada vez; muda de tom a cada 5 a 8 seções. No menu há menos percussão.
- Os efeitos afinados (escolha, comparação, rodada, Super Trunfo, fim) tocam na escala em que a trilha está, com o instrumento da mitologia.
- Armadilha já paga: um `GainNode` vale 1 antes do primeiro evento de automação; todo envelope começa com `gain.value = 0`.
- **Ninguém ouviu ainda: timbre e gosto musical só o Estevão confere.**

## Como testar
Servir a raiz do site: `python3 -m http.server 8855`.
- `node super-trunfo/testes/audita.js`: contagem, códigos, grupos, um Super Trunfo, valores de 1 a 10, nomes e imagens repetidos, arquivos locais.
- `node super-trunfo/testes/simula.js 3000`: % de vitórias de três tipos de jogador contra cada nível e duração das partidas.
- `node super-trunfo/testes/som.js 150`: renderiza efeitos e trilha das 7 mitologias (OfflineAudioContext, no Chromium do Playwright) e mede pico, LUFS, amostras no teto, DC, silêncio.
- No navegador de teste não há Wikimedia, Google Fonts nem PeerJS: as imagens remotas, as fontes das cartas e o servidor de salas só se conferem no site publicado.
