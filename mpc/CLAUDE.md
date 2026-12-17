# MPC simulador

Simulação de uma MPC moderna no navegador. Arquivo único: `index.html`. Publicada em https://estevaolutz.github.io/mpc/

## Origem
- Nasceu como artefato no Claude (16/12/2026): https://claude.ai/artifact/GrUdaoVNvA5gTD3J8ck1pm — publicada no GitHub em 17/12/2026 a pedido do Estevão. Daqui em diante a versão de referência é a do repositório.
- O [[Manete]] (`/manete/`) foi feito a partir desta base e acrescenta o controle por joystick; correções no motor de som (vozes, fades, latência) costumam valer para os dois.

## O que tem
- 16 pads, 9 bancos (A Boom bap, B Trap 808, C Baixo, D Acordes e FX, E Glitch, F Freeze, G Subs, H Efeitos, I Especial). Todos os sons são sintetizados no próprio arquivo (`GEN`), gerados em segundo plano (`ensureBuf`); `fadeEnd()` faz todo som terminar em zero.
- Sequenciador (PPQ 96): REC (apaga e grava), Overdub, Play/Play Start, count-in, metrônomo, tap, quantização, swing 50–75 %, note repeat, Full Level, 16 Levels, Erase, Desfazer, ×2, 8 sequências; Seq 1–3 vêm com batidas de exemplo.
- Abas: Principal, Grade (passos), Sample (início/fim, reverso, normalizar, cortar, chop por fatias ou transientes, carregar arquivo), Programa, Mixer, Song, Efeitos (reverb, delay sincronizado, compressor, Touch FX XY).
- Q-Links (afinação, filtro, decay, volume) e teclado: pads 7890/UIOP/JKL;/M,./ ; bancos 1–4, Shift+1–4, 5; Espaço play/stop; R rec; V overdub; N note repeat; B tap; Z desfazer; F tela cheia. MIDI: nota 36+ toca os pads do banco atual.
- Botão "Baixa latência" (padrão): compressor mestre fora do caminho e limitador suave sem atraso; mostra a latência medida.
- Cada voz tem fade de saída (`eg`) no fim do trecho tocado — sem estalo.
- Estado salvo em `localStorage['mpc-sim-v1']` (samples carregados pelo usuário não ficam salvos).

## Regras
- Tecla F = tela cheia (nunca usar F para outra função).
- Botão Voltar via `/lib/voltar.js` (`data-voltar="embaixo"`).
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).
