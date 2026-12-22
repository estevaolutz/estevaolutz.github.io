# Caça ao Tesouro da Matemática

Jogo de contas (+, −, × e ÷) para **uma criança de 10 anos entrando no 5º ano** (BNCC do 4º para o 5º ano). Publicado em https://estevaolutz.github.io/caca-ao-tesouro/ (aba Jogos). Revisado em 22/12/2026 (contas conferidas, controles, celular deitado, trilha e efeitos novos).

## Arquivos (HTML/JS puro, sem build)
- `index.html`: telas, mapa em SVG, motor do jogo, teclado e joystick.
- `contas.js`: **tudo o que é número**. Gerador (`gerar(op, nível)`, `gerarMental(op, grau)`), histórias, dica, explicação, conferência (`confere`) e comentário do erro (`analisaErro`). Sem tela: roda no navegador (`window.Contas`) e no Node.
- `som.js`: efeitos e trilha (Web Audio, tudo sintetizado). `criaMotor(ctx)` monta o grafo em qualquer contexto; o jogo usa a fachada `Som`.
- `testes/`: `contas.test.js`, `jogar.js`, `som.js`.

## Regras do Estevão (valem para todos os jogos dele)
- **As contas e as respostas têm de estar certas.** Mexeu em `contas.js`? Rode o teste das contas antes de publicar.
- Tecla **F = tela cheia e mais nada** (quem trata é `/lib/voltar.js`; o `keydown` do jogo ignora o F). **M** liga e desliga o som.
- Joystick: **X confirma**, Círculo volta. Nomes: X, Círculo, Quadrado, Triângulo, LB, RB, LT, RT, Select, Start.
- Botão **Voltar** para a página principal: é o link `.site` do próprio jogo (capa, barra do mapa e barra da ilha). O `/lib/voltar.js` vê esse link no alto e não cria o dele, que caía em cima do ✕ da ilha no celular. Não tirar o `.site` da capa.
- Trilha própria, **não infantil, não repetitiva, sem drone constante**; efeitos em camadas, sem estalo, sem clipping. Ele é engenheiro de áudio: medir antes de entregar.
- Tem de caber sem rolar em celular em pé, deitado e computador. Textos em português do Brasil, linguagem de 10 anos.
- Não apagar dados salvos.

## Jogo
- 9 ilhas por mapa, em ordem: Soma, Subtração (missões de 6 contas), Torre do Farol (+ e −, 6 blocos), Multiplicação, Vulcão Relâmpago (contas de cabeça contra o relógio, 8 acertos para passar), Divisão, Torre da Caveira (× e ÷), Covil do Monstro (ataca com ×, defende com ÷, 3 vidas) e o baú. Depois do baú vem o Mapa 2, 3… (só o monstro fica um nível mais difícil; o cenário muda: dia, pôr do sol, noite).
- **Níveis 1 a 5 por operação** (`E.niveis`), ajustados sozinhos: sobe com 4 acertos de primeira em contas do nível atual ou acima; desce com 2 contas seguidas erradas de primeira. As contas de cabeça do Relâmpago não mexem no nível. O Painel dos pais (⚙️, segurar 3 s) mostra e deixa ajustar.
  - Adição: 2, 3, 4, 5 algarismos; nível 5 = três parcelas. Subtração: 2, 3, 4 (com zeros), 5 algarismos; nível 5 = dezenas de milhar redondas.
  - Multiplicação: tabuada; 2 alg. × 1; 3 × 1; 2 × 2; 3 × 2. Divisão: tabuada; quociente 11 a 30; até 150; **com resto** (dois quadros); divisor de 11 a 25.
  - Relâmpago (`gerarMental`): grau 1 = nível 1; grau 2 (nível 3 em diante) = dezenas exatas, 3 algarismos ± 2 algarismos, 11 a 20 × 1 algarismo, quocientes redondos.
- Resposta: só algarismos (teclado na tela, teclado físico ou joystick), até 7. `confere` aceita zeros à esquerda; não existe resposta com vírgula no jogo.
- **O erro ensina**: 1º erro = comentário do engano provável (`analisaErro`: esqueceu o vai um, tirou o de cima do de baixo, somou em vez de multiplicar, resto maior que o divisor…) + dica visual, e a criança tenta de novo. 2º erro = resposta com a prova, e o jogo **espera ela apertar ▶** (não some sozinho). No monstro e no Relâmpago há uma tentativa só.
- Histórias (`historia` em `contas.js`): cada frase só entra se os números fizerem sentido (piratas num navio ≤ 99, marujos por bote ≤ 12…). Conta com resto sempre vem como história e diz "o máximo que der".
- Mapa: três arrumações das mesmas ilhas em `LEIAUTES` (`pe` 360×640, `largo` 720×405, `faixa` 880×300), escolhidas pela proporção da tela. Ao liberar uma ilha o navio navega até ela e a névoa se desfaz.
- Celular deitado (altura < 560): conta e dica à esquerda, teclado à direita (CSS no fim do `<style>`).
- Teclado: algarismos, Enter (OK ou ▶), Backspace, Delete (limpar), Tab (troca de quadro), Esc (sair/voltar), setas (foco), M. Joystick: direcional/alavanca movem o foco, X aperta, Círculo volta, Quadrado apaga, Triângulo responde, LB/RB trocam de quadro, LT limpa, Select abre o som, Start pausa na ilha (ou aperta o botão principal). `[data-def]` = botão principal de cada tela, `[data-esc]` = o que o Esc/Círculo aperta.
- Gráficos automático/completo/leve (`E.graf`): o leve tira sombras borradas, textura do pergaminho, nuvens e confete; o automático mede 50 quadros do mapa e cai para leve acima de 30 ms.

## localStorage (não apagar nem renomear)
- Uma chave só: `cacaTesouroMat_v1` (objeto `E`: nome, avatar, mapa, ilha liberada, estrelas, moedas, medalhas, níveis, estatísticas, últimos erros, recorde, `tempoRaio`, `som`). Campos novos de 22/12/2026: `volMus`, `volSfx`, `graf` (entram com valor padrão em jogo salvo antigo). "Apagar progresso" só existe no Painel dos pais.

## Som (`som.js`)
- Nada toca antes do primeiro gesto (`Som.liga` no primeiro toque, clique ou tecla; botão de joystick não libera áudio no navegador). Com o som desligado o contexto nem é criado.
- Saída: soma → passa-altas 30 Hz → compressor como limitador (−9 dB, 14:1, ataque 2 ms) → ganho 0,62 que desfaz a compensação do compressor (medido) → teto suave (nunca passa de ±0,97). Música e efeitos têm volume próprio; os grandes efeitos abaixam a música por um instante.
- Trilha: jiga de marinheiro em 6/8, modal (dórico, mixolídio, eólio; frígio no monstro), tom e modo sorteados e trocados a cada 3 a 5 seções. Instrumentos: viola dedilhada e baixo (Karplus-Strong calculado por nota), flauta, sanfona, bumbo, tom, pau, chocalho, platinela. Seções de 8 compassos (melodia A A' B A gerada na hora; quem toca muda a cada seção; às vezes ninguém), separadas por respiros de silêncio. Climas: `capa`, `mapa` (calmo), `ilha`, `raio` (corrido, sem respiro), `monstro` (grave). Vitória e baú calam a música (`segura`) e ela volta com seção nova.
- Efeitos afinados no tom da trilha (`grau`, `maior`, `penta`); cada um varia a cada toque.
- Timbre e gosto musical só o Estevão confere: os testes medem nível, pico, afinação e silêncio, não beleza.

## Testar (antes de publicar)
- `node caca-ao-tesouro/testes/contas.test.js [amostras]` (padrão 20.000 por gerador, ~10 s): refaz cada conta a partir do texto mostrado (BigInt), confere faixas de cada nível, histórias, dicas, explicação, digitação e os comentários de erro. Tem de terminar com `0 erros`.
- Servidor na raiz do site: `python3 -m http.server 8866`.
- `node caca-ao-tesouro/testes/jogar.js [pasta]` (~8 min; `SO=cel` roda uma tela só): joga os 9 desafios até o Mapa 2 no Chromium em 1440×900 (teclado, mouse e joystick simulado), 390×844 e 844×390 (toque), calculando cada resposta só pelo texto da tela; erra de propósito para ver dica e explicação; confere jogo salvo antigo, volumes, M, F, Esc, painel dos pais e recarga. Grava capturas na pasta: **olhe as capturas**.
- `node caca-ao-tesouro/testes/som.js [segundos] [pasta]` (~3 min): renderiza efeitos e trilha fora do tempo real e mede pico, pico real, RMS, LUFS, amostras no teto, DC, silêncio e afinação; grava WAV na pasta.
