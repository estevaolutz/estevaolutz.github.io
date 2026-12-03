# Quebrada

Bateria eletrônica (trip hop / trap / jungle) controlada pelo Korg nanoPAD2, com visual WebGL2 (fumaça, enxame de partículas, glitch). Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/quebrada/

## Projeção
- Usa `../lib/projecao.js` com `data-calibrar`: a janela de projeção (Shift+P ou botão PROJEÇÃO) sai **limpa**, só o visual, sem pads, textos, ajuda ou alças.
- Os 4 cantos são calibrados **na página do computador** (botão CALIBRAR CANTOS): miniatura com alças, Tab/1–4, setas (Shift = 10 px), Resetar cantos, Blackout. Enquanto calibra, a projeção mostra uma grade. A calibração fica em `localStorage['projecao-cantos:/quebrada/']`.
- Pads e controles ficam só na página do computador. A captura pega só canvas/vídeo sobre o canvas `#vis`; HTML nunca vai para a projeção.

## Sequenciador e gravação
- Cada padrão (A/B de cada estilo) tem `len` = 16, 32, 48 ou 64 passos; as linhas guardam sempre 64 passos (`MAXS`), então encurtar não apaga nada. Ao aumentar, se o trecho novo estiver vazio, ele vira cópia do que já existe. Com mais de 16 passos a grade aparece empilhada por compasso.
- GRAVAR LOOP (tecla R): se parado, 1 compasso de contagem e começa; grava TODOS os pads: bateria vira nota no passo mais próximo; efeitos viram automação em `pat.fx[j][s]` (0 = nada, >0 = aperta aqui com essa força, -1 = continua segurando), com duração medida pelo tempo segurado. Na reprodução, `autoStep` dispara fxDown/fxUp(…, auto=true) via setTimeout ~30 ms antes do passo (stutter/repetições quantizam no grid); se o usuário segura o pad, a automação daquela faixa é ignorada (`userHeld`). Overdub volta após volta. DESFAZER (Ctrl/Cmd+Z) tira a última volta gravada (pilha `undoSt`, também usada por LIMPAR e mudança de tamanho). Metrônomo (`S.metro`) toca durante a gravação.

- Trocar de estilo (`setStyle`): se os padrões A/B do estilo atual foram gravados/editados (diferentes de `DEFAULT_PATTERNS`), eles são copiados para o novo estilo e tocam com o kit/BPM/swing dele; padrões de fábrica intocados ficam em cada estilo.

## Pads rearranjáveis
- `S.layout` = 16 posições (0–7 linha de cima, 8–15 linha de baixo), cada uma com `{k:'fx'|'dr', i}`. Notas MIDI, teclado e pads da tela são posicionais (`padDown/padUp(row,i)`) e consultam o layout. Arrastar um pad (>14 px) e soltar sobre outro troca os dois; ORGANIZAÇÃO PADRÃO volta ao original.

## Regras
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).

- Botão "Voltar" para a página principal: vem de `/lib/voltar.js` (script no <head>). Não tirar; página nova → `python3 tools/voltar.py` na raiz do repositório.

## Estilo NUXX (dez/2026)
- 4º estilo, batida no espírito de "Born Slippy (Nuxx)" do Underworld: 139 BPM, sem swing. Padrão A = 32 passos da subida (bumbo quebrado, rufo no fim); B = 64 passos do drop (bumbo 4x4, caixa+palma no 2 e 4, chimbal aberto no contratempo, baixo sub pulsando, rufo no 4º compasso).
- `STYLES.nuxx.preset = true`: ao trocar PARA ele, gravações de outro estilo não são copiadas (a batida pronta não é sobrescrita). Trocar a partir dele leva a gravação normalmente.
- O helper `P()` aceita linhas de 16, 32, 48 ou 64 caracteres (`len` = tamanho da linha).
