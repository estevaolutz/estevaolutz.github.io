# Baile da Família

Jogo de dança com câmera para a família (pedido do Estevão em dez/2026). Página estática, sem build: scripts comuns carregados em ordem no `index.html`.

## Decisões do Estevão
- As músicas vêm do Spotify ou do Tidal; as 5 originais são reserva.
- Não quer modo estátua.
- Não quer depender do microfone: o caminho principal é o som interno (`getDisplayMedia` com áudio da aba ou do sistema). O microfone/entrada de áudio é a segunda opção.
- F = tela cheia; Espaço = pausa.

## Arquivos
- `js/passos.js` — poses = ângulos (0 chão, 90 para fora, 180 alto), "D" é o lado direito da tela (espelho). Passo novo: entrada em `PASSOS` com 4 batidas e nível 1–3; entra sozinho no sorteio das músicas ouvidas. Para usar nas originais, pôr o id em `dan` (A, A2, B) em `js/musicas.js`.
- `js/camera.js` — um `PoseLandmarker` por dançarino, cada um vendo só um recorte em volta da própria faixa (o modo de várias pessoas do MediaPipe perdia gente). Modelo e motor em `mediapipe/*.json` (base64); a biblioteca JS vem do jsDelivr, então precisa de internet.
- `js/ouvido.js` — BPM e fase ao vivo (janela de 9 s). Ritmo muito sincopado pode cair no contratempo: os botões Metade, Dobro e Meia batida corrigem.
- `js/jogo.js` — pontuação (`semelhanca`, `avaliar`), telas e tudo que aparece no palco. A Sofia tem nota mais tolerante (`ajuda`).
- `window.Baile`, `Camera`, `Ouvido` ficam expostos para testes.

## Ainda sem teste real
Pessoas dançando na sala e som interno com Spotify/Tidal (áudio protegido).
