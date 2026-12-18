# Picote AV

Sampler audiovisual feito sobre o Picote (`../picote/`): cada pad guarda um clipe curto de **vídeo com som**; tocar o pad dispara imagem e áudio juntos. Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/picote-av/ (aba Instrumentos sonoros, em desenvolvimento).

## Origem
- 17/12/2026, pedido do Estevão: "usando o modelo do sampler Roland como base, criar um sampler audiovisual — gravo um vídeo com um som, os pads disparam imagem e áudio, editável como áudio, e a janela da onda mostra o vídeo". Protótipo em artefato: https://claude.ai/artifact/KDc4tyTm16EEmhdntBWACX

## Como funciona
- **Diagramação** (18/12/2026, pedido do Estevão): sem título, sem texto de apresentação e sem instruções. No alto só o aparelho (monitor + knobs, pads logo abaixo, botões de banco A–H e Tela cheia) e o cartão Gravação (vídeo, linha do tempo, Câmera/Amostrar/Virar/Carregar, Armar, Aparar). Embaixo, abas colapsáveis `<details class="fold">`: Sequenciador (`#fSeq`, transporte + grade), Ajustes do pad (`#fPad`), Efeitos e imagem (`#fFx`), Bancos (`#fBk`: banco novo, salvar/abrir arquivo, Captura, Reamostrar). Abertas/fechadas ficam lembradas em `localStorage['picoteav-abas']`.
- **8 bancos** (17/12/2026, 2ª rodada): os bancos do usuário passaram a ser E–H (`pads[64..127]`, `NP=128`). Gravação nova vai para o primeiro pad livre do banco na tela (se for dele) ou do próximo banco dele com lugar (`freeList`/`freePad`); `+ Banco novo` vai para um banco E–H vazio (`emptyBank`).
- **Arquivo de banco `.picoteav`** (17/12/2026, pedido do Estevão: "salvar os pads que montei"): `saveBank()` baixa o banco na tela — cabeçalho `PAV1` + uint32 LE com o tamanho do JSON + JSON `{app,v,banco,bpm,data,pads:[{k,n,a,c,p}],clips:[{sr,vs,L,R,tm,fr}]}` + dados (Float32 do áudio e JPEG dos quadros; cada `[offset,tamanho]` conta a partir do fim do JSON). `openBank()` carrega num banco E–H vazio (nunca sobrescreve) e grava os clipes no IndexedDB. Download só funciona no site (o artefato bloqueia).
- **Gravar com contagem** (17/12/2026): ● Gravar com o sequenciador parado conta 4 tempos (`countIn`=16 semicolcheias, cliques em `click()` direto no `ctx.destination`, fora do master/captura; número grande no monitor) e depois grava. Durante a gravação só o banco na tela toca (`soloNow()`), e o Metrônomo (`metOn`, ligado por padrão) clica nos tempos. Botão `Só este banco` (`soloOn`) faz o solo fora da gravação.
- **5 bancos** (17/12/2026, pedido do Estevão: "não quero apagar os pads quando eu trocar"): A–D são os sons de fábrica do Picote e nunca mudam (Esvaziar recusa; ao abrir, entradas antigas de A–D no estado salvo são ignoradas e clipes gravados que estavam lá passam para o E). Banco E (`pads[64..79]`, `UB=64`, `NP=80`, tecla Y) começa vazio e recebe toda gravação nova: câmera, arquivo, captura, reamostragem e picote vão para o primeiro pad livre (`freePad`/`putNew`); com o E cheio, avisa e não grava por cima.
- Tudo do Picote (síntese do kit, FX, sequenciador, roll, passo, captura, reamostragem, picote) continua igual. Ler `../picote/CLAUDE.md`.
- Clipe = o mesmo objeto `d` do Picote `{L,R,sr}` + `d.v = {fr:[ImageBitmap], tm:[segundos]}` (quadros ~240 px de altura, proporção original) + `d.vs` (sincronia da imagem em s, somada ao tempo na busca do quadro) + `d.id` (chave no IndexedDB). Picotar reaproveita o mesmo `d`, então imagem e som são fatiados juntos.
- Vozes visuais `vv[]`: cada `trig()` empurra `{i,d,t0,rate,S,E,rev,loop,vel,end,stop}`; `stopPad()` marca `stop`. `vTime()` dá o tempo no clipe (afinação muda a velocidade, reverso anda para trás, loop dá a volta); `frameAt()` busca o quadro por busca binária.
- Monitor (`#scr`, 16:9): `compose()` desenha num canvas 640×360 conforme o modo Imagem — Corte (último pad), Sobrepor (`screen`), Mosaico; `out()` aplica os efeitos de imagem ligados ao FX de som (filtro = blur/contraste, lo-fi = pixel, vinil = sépia + grão, fita = matiz + scanlines, delay = rastro, reverb = brilho, looper = congela no tamanho do loop) e o OSD. F / clique = tela cheia só do monitor (sem OSD).
- Pads sem vídeo (sons de fábrica, captura, reamostragem, áudio carregado) ganham visual gerado pelo som (`genVis`, forma por `i%4`, cor do banco).
- Câmera ao vivo (`camOn`): getUserMedia → quadros num anel de 6 s (`cam.fr`, ~30 qps) e áudio num anel de 6 s (`cam.ch`, ScriptProcessor). Amostrar marca `t0` (−0,1 s de pré-gravação) e o fim (máx. 4 s); Armar começa no primeiro som acima de 0,1. Silêncio inicial aparado (`trimStart`). Sincronia padrão da câmera +80 ms. Se a câmera for recusada, abre o seletor de arquivo (no celular, a câmera do aparelho).
- Carregar vídeo: `decodeAudioData` no arquivo + quadros por seek a 24 qps num `<video>` (até 8 s).
- Guardar: padrões e ajustes em `localStorage['picoteav1']`; clipes no IndexedDB `picoteav` / store `clips` (áudio Float32 + quadros JPEG). Clipes não usados são apagados ao abrir.

## Regras
- Tecla F = tela cheia (a página trata o F; nunca usar F para outra função).
- Botão Voltar vem de `/lib/voltar.js` (`data-voltar="embaixo"`).
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).
