# Baile da Família

Jogo de dança com câmera para a família (pedido do Estevão em dez/2026). Página estática, sem build: scripts comuns carregados em ordem no `index.html`.

## Decisões do Estevão
- As músicas vêm do Spotify ou do Tidal; as 5 originais são reserva.
- Não quer modo estátua.
- Não quer depender do microfone: o caminho principal é o som interno (`getDisplayMedia` com áudio da aba ou do sistema). O microfone/entrada de áudio é a segunda opção.
- F = tela cheia; Espaço = pausa.

## Caminho principal do som (01/jan/2027)
O Estevão achou complicado escolher a guia na janela do Chrome. Agora o link vira o tocador embutido (`#toca`, Spotify ou Tidal) e o jogo captura a própria guia (`getDisplayMedia` com `preferCurrentTab`), um pedido só por sessão. Quem aperta o play é a pessoa, no tocador: pelo comando da API o Spotify toca só a prévia. Música inteira no Spotify exige Premium e sessão aberta no mesmo Chrome. O iframe nunca muda de lugar no DOM, senão a música para. Outra guia, som do sistema e microfone ficam em "Outras formas de ligar o som".

## Arquivos
- `js/passos.js` — poses = ângulos (0 chão, 90 para fora, 180 alto), "D" é o lado direito da tela (espelho). Passo novo: entrada em `PASSOS` com 4 batidas e nível 1–3; entra sozinho no sorteio das músicas ouvidas. Para usar nas originais, pôr o id em `dan` (A, A2, B) em `js/musicas.js`.
- `js/camera.js` — um `PoseLandmarker` por dançarino, cada um vendo só um recorte em volta da própria faixa (o modo de várias pessoas do MediaPipe perdia gente). Modelo e motor em `mediapipe/*.json` (base64); a biblioteca JS vem do jsDelivr, então precisa de internet.
- `js/ouvido.js` — BPM e fase ao vivo (janela de 9 s). Ritmo muito sincopado pode cair no contratempo: os botões Metade, Dobro e Meia batida corrigem.
- `js/jogo.js` — pontuação (`semelhanca`, `avaliar`), telas e tudo que aparece no palco. A Sofia tem nota mais tolerante (`ajuda`).
- `window.Baile`, `Camera`, `Ouvido` ficam expostos para testes.

## Ainda sem teste real
Pessoas dançando na sala e música inteira (conta logada) no Spotify/Tidal. A prévia do Spotify embutido foi capturada e a batida saiu certa.
