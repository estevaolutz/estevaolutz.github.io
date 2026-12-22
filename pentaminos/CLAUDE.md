# Pentaminós de Titanita

Quebra-cabeça das doze peças de cinco quadrados, como em *Terra Imperial* (*Imperial Earth*, 1975), de Arthur C. Clarke: Duncan Makenzie ganha da avó Ellen uma caixa 6 × 10 com pentaminós de titanita, em Titã. Publicado em https://estevaolutz.github.io/pentaminos/ (aba Jogos). Refeito em 22/12/2026 (a "revisão" pedida pelo Estevão, com o recado de caprichar especialmente neste jogo).

## Arquivos (HTML/JS puro, sem build)
- `index.html` (telas e texto do livro), `estilo.css`.
- `nucleo.js`: peças, fases (`NIVEIS`, `CAPITULOS`), solucionador e dica. Sem tela: roda no navegador (`window.Pento`), em Web Worker (a dica) e no Node (testes).
- `jogo.js`: canvas único, cristais, leiaute, entrada, progresso. `som.js`: efeitos e trilha (Web Audio, tudo sintetizado).
- `testes/`: `nucleo.test.js`, `jogar.js`, `som.js`.

## Preferências do Estevão (valem para todos os jogos dele)
- Tecla **F = tela cheia e mais nada** (quem trata é `/lib/voltar.js`; aqui o `keydown` ignora o F). Espelhar é **E**.
- Joystick: **X confirma** nos menus, Círculo volta. Nomes: X, Círculo, Quadrado, Triângulo, LB, RB, LT, RT, Select, Start.
- Botão **Voltar** para a página principal sempre à vista (`#lnkSite` na barra do jogo, `.site` na abertura; com eles o `/lib/voltar.js` não cria outro).
- Trilha própria, **não infantil, não repetitiva, sem drone constante, com silêncio**; efeitos em camadas, sem estalo, sem clipping. Ele é engenheiro de áudio: medir antes de entregar.
- Tela nunca sobrecarregada, sem brilho borrado em excesso; tudo tem de caber sem rolar em celular em pé, deitado e computador.
- Textos em português do Brasil.

## Jogo
- 24 desafios em 4 capítulos, todos abertos: Primeiros cristais (3 a 7 peças), A bordo da Sirius (8 a 11), A caixa da avó (6×10 = 2339, 5×12 = 1010, 4×15 = 368, 3×20 = 2), Formas de Saturno (12 peças fora do retângulo). `total` de cada fase = soluções distintas descontando giros e espelhos da caixa; o teste confere todas.
- Fase nova: desenhe o `mapa` com `#`, rode o teste, copie o total. Sem solução = não entra.
- Dica (`Pento.dica`): procura uma solução que respeite as peças postas; se não existe, manda tirar as últimas postas. Solução fechada com dica ou com "Mostrar uma solução" não entra na coleção do jogador.
- Caixa em pé ou deitada conforme a tela (`leiaute` escolhe o maior tamanho de casa; `transpoe` troca linhas por colunas sem tirar as peças).
- Entrada: arrastar (no toque a peça sobe acima do dedo), toque/clique gira, segundo dedo gira, botão direito ou botão Espelhar espelha, roda gira; teclado e joystick usam a peça "na mão" (`J.mao`) que anda casa por casa. Ímã: até 0,8 casa (`moveArrasto`).
- Visual: sprites por peça/giro/espelho (`fazSprite`): bisel por aresta, planos de clivagem em cunha, fio de dispersão, sombra pronta. Paletas `titanita` (padrão: verdes, méis, âmbares) e `prisma` (as cores da 1ª versão). O fundo (céu de Titã, Saturno, caixa) é pintado uma vez por leiaute; o quadro só redesenha quando algo se mexe.
- Gráficos automático/completo/leve: o leve baixa a resolução, tira lampejos e dispersão. O automático cai para leve se o quadro passar de 27 ms.

## localStorage (não apagar nem renomear)
- Da 1ª versão: `pento-found-<fase>` (soluções achadas, forma canônica; fases 6x10, 5x12, 4x15, 3x20, 8x8 mantêm o id) e `pento-state` (só lido, uma vez, para continuar o jogo antigo).
- Novas: `pento-config`, `pento-progresso` (`{fase: {v, t}}`), `pento-andamento` (peças de cada fase em curso), `pento-ultimo`, `pento-viu-ajuda`.
- `transform(rot, flip)` do núcleo não pode mudar: os jogos salvos dependem dele.

## Som (`som.js`)
- `criaMotor(ctx)` monta tudo em qualquer contexto; o jogo usa a fachada `SomPento`. Nada toca antes do primeiro gesto.
- Saída: soma → passa-altas 28 Hz → compressor (limitador, -8 dB, 14:1) → ganho que desfaz a compensação do compressor (`pos`, medido) → teto suave ±0,98.
- Efeitos: batida de cristal (`cristal`: modos inarmônicos + estalo), peso (`corpo`), raspado (`varre`), sino FM (`sino`). Cada peça tem a sua nota, tirada da escala em que a trilha está (`notaPeca`), então o jogo soa afinado com a música.
- Trilha: generativa em compasso de 5, motivo de cinco notas por "mundo" (tom + modo), seções frase / constelação / halo / fundo / solo separadas por respiros em silêncio; muda de mundo a cada 5 a 7 seções. Mais peças na caixa = mais constelação. Na vitória a música se cala e volta com um halo.
- Volumes: música e efeitos separados, mudo geral (tecla M).

## Testar (antes de publicar)
Servidor na raiz do site: `python3 -m http.server 8811`.
- `node pentaminos/testes/nucleo.test.js` (~1 min): contagens de todas as fases, dica, forma canônica.
- `node pentaminos/testes/jogar.js [pasta]`: joga no Chromium com mouse, toque, teclado e joystick simulado em 1440×900, 390×844 e 844×390; grava capturas na pasta. Olhe as capturas.
- `node pentaminos/testes/som.js [segundos] [pasta]`: renderiza efeitos e trilha num OfflineAudioContext e mede pico, RMS, silêncio, variação; grava WAV na pasta.
