# Manete

Sampler no estilo MPC controlado pelo joystick (controle estilo PlayStation). Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/manete/

## Origem
- Feito em 16/12/2026 a partir do protótipo "MPC simulador" (artefato no Claude), que tem cópia salva com o Estevão. Tudo da MPC continua aqui: 9 bancos (A Boom bap, B Trap 808, C Baixo, D Acordes e FX, E Glitch, F Freeze, G Subs, H Efeitos, I Especial), sons sintetizados no próprio arquivo (`GEN`), sequenciador (PPQ 96, REC/Overdub, quantização, swing, note repeat, 16 levels, erase, undo), grade, sample/chop, programa, mixer, song e efeitos. Seq 1–3 vêm com batidas de exemplo.
- Estado salvo em `localStorage['manete-v1']` (samples carregados pelo usuário não ficam salvos).

## Joystick (Gamepad API, mapeamento "standard")
Nomes dos botões, como o Estevão usa: X=0, Círculo=1, Quadrado=2, Triângulo=3, LB=4, RB=5, LT=6, RT=7, Select=8, Start=9, L3=10, R3=11, Direcional ↑12 ↓13 ←14 →15, Home=16.
- Padrão: Quadrado, X, Triângulo, Círculo = 4 pads da fileira atual (`gpRow`, contorno verde), nessa ordem da esquerda para a direita (`FACE`); Direcional ←, ↓, ↑, → = 4 pads da fileira de cima (`(gpRow+1)%4`, contorno amarelo; `DCOL`); LB = pad 1, RB = pad 2 do banco.
- **Mapa dos botões** (16/12/2026, pedido do Estevão): cada um desses 10 botões pode tocar qualquer pad de qualquer banco. `jmap[botão] = índice absoluto do pad` (0–143); sem entrada, o botão segue fileira/banco. Editor na aba Joystick: select por botão, "Aprender" (ou clique no botão do desenho) e depois tocar um pad na tela/teclado/MIDI (Esc cancela), "Fixar a fileira atual", "Trocar" dois botões, "Restaurar padrão". Salvo junto no `localStorage['manete-v1']`. Botões fixos aparecem em amarelo no desenho.
- Select + Direcional: ↑↓ muda as fileiras, ←→ o banco. Start + Direcional: ↑↓ BPM, ←→ swing. Start e Select agem ao soltar quando foram tocados sozinhos.
- LT pela pressão = note repeat (1/8, 1/16, 1/32); só desliga o repeat se foi o LT que ligou (`gpRepeat`).
- RT = dub delay: `dubSend` (bus → delay) e realimentação sobe até 0,86.
- Analógico esquerdo = filtro DJ no `xyF` (esquerda passa-baixa, direita passa-alta, cima ressonância); L3 trava.
- Analógico direito: X = `tuneLive` ±12 st (afina também as vozes que estão soando), cima = `revSend`, baixo = `dlySend`; R3 trava.
- Start tocado sozinho = play/stop; Select tocado sozinho = overdub; Select + X desfaz, + Triângulo limpa, + Círculo metrônomo, + Quadrado próxima sequência.
- Vibração (`rumble`) em cada toque, desligável no botão Vibração.
- Aba Joystick (padrão) desenha o controle em SVG com o nome do som de cada botão.

## Sends (16/12/2026, pedido do Estevão)
- Painel "Sends" embaixo do transporte (ocupa o espaço livre da coluna da esquerda): envios do pad selecionado (`fx1` reverb, `fx2` delay), envios do mestre (`fx.mRev`, `fx.mDly` → `revSend`/`dlySend`, que somam com o analógico direito em `applySends()`) e retornos (`rvRet`, `dlRet`, realimentação, tempo do delay). Fica em sincronia com as abas Programa e Efeitos; salvo no `localStorage['manete-v1']`.

## Latência (16/12/2026, pedido do Estevão: toque mais responsivo)
- `AudioContext({latencyHint:'interactive'})`. Botão "Baixa latência" no topo (ligado por padrão, `fx.lowLat`): tira o DynamicsCompressor mestre do caminho (ele tem lookahead de alguns ms) e põe um limitador suave sem atraso (`limit`, WaveShaper linear até 0,7); `route()` troca. O botão mostra a latência de saída medida (`baseLatency + outputLatency`).
- O joystick é lido a cada 4 ms (`setInterval(pollGP,4)`), não mais uma vez por quadro; o desenho continua no rAF.
- No toque, o som sai primeiro e a atualização da tela do pad selecionado (`selChanged`) vai para o próximo quadro.

## Sem estalo no fim dos samples (17/12/2026)
- Cada voz tem um nó `eg` (depois do envelope `g`) que desce a zero nos últimos até 15 ms do trecho tocado (`pd = len/rate`), então cortar no fim da região, sample reverso ou som que não decaiu não estala.
- `fadeEnd()` em `bufOf`: todo som sintetizado termina em zero (até 30 ms de fade). Antes 47 sons terminavam cortados.
- `sliceBuf` (chop/cortar): fade de entrada ~2 ms e de saída 8 ms.
- Se a afinação ao vivo (`tuneLive`) subir muito durante a nota, o fim pode chegar antes do fade programado.

## Regras
- Tecla F = tela cheia (nunca usar F para outra função).
- Botão Voltar vem de `/lib/voltar.js` (`data-voltar="embaixo"`).
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).
