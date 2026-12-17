# Picote

Sampler de bolso inspirado no fluxo de trabalho do Roland SP-404MKII (visual próprio, terracota com tela verde de fósforo — não copiar o aparelho). Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/picote/ (aba Instrumentos sonoros, em desenvolvimento).

## Origem
- Feito em 16–17/12/2026 a partir do protótipo em artefato do Claude (https://claude.ai/artifact/1KD2YjuJCymCUu5JRR3YPR), pedido do Estevão: "o sampler mais popular da Roland em versão app HTML". Irmão do Manete / MPC simulador.

## O que tem
- 4 bancos × 16 pads (`pads[0..63]`), sons sintetizados no próprio arquivo na carga (~0,9 s): A bateria, B pianos elétricos (FM) e baixos, C um break de 92 BPM picotado (mesmo `d` com `start`/`end`), D vozes por formantes, pads e efeitos.
- Cada pad: `d` = {L,R,sr} (Float32Array), `start`/`end` (0–1), `vol`, `pitch` (semitons), `pan`, `reverse`, `loop`, `gate`, `choke` (chimbais = grupo 1). `abuf()` cria/guarda o AudioBuffer (WeakMap).
- Efeitos (`FX`), um por vez, com 3 knobs: Filtro DJ, Lo-fi, Simulador de vinil, Simulador de fita, Delay (sincronizado ao BPM), Reverb (IR gerado), DJFX Looper (delay com realimentação 1 que congela o trecho). Caminho: `fxIn` → `dryG`/cadeia → `sum` → `master` → limitador → analisador. Todos só com nós (sem ScriptProcessor), por isso funcionam também no `OfflineAudioContext` da reamostragem (o Looper fica de fora).
- Sequenciador de 16 passos por pad (`pat[64][16]`, 0/1/2 = desliga/normal/acento), os 4 bancos tocam juntos, swing, gravação em tempo real com quantização (`recHit` + `skip` para não tocar duas vezes), Roll (latch no botão, segurar B no teclado), modo Passo (pads = passos do pad selecionado, como TR-REC).
- Captura: anel de 20 s do master (ScriptProcessor) → últimos 2 compassos no pad selecionado. Reamostrar: renderiza 1 compasso offline com o efeito e dobra a cauda no início (loop sem emenda).
- Picotar: por transientes (fluxo de energia) ou partes iguais, 4/8/16 fatias, para o banco escolhido.
- Entradas: mouse/toque (altura no pad = força), teclado 7 8 9 0 / U I O P / J K L Ç / M , . ; (por `e.code`, pensado no ABNT2), Q W E R bancos, espaço tocar, Enter gravar, X FX, T passo, ↑↓ BPM, MIDI notas 36–51, arrastar arquivo sobre um pad.
- Estado em `localStorage['picote1']` (padrões, ajustes, efeito; amostras carregadas não ficam salvas).

## Cuidado
- Nomes de função no mesmo bloco: o som "Estalo" é `snapSnd()`; `snap()` é o estado salvo (antes os dois se chamavam `snap` e o app não abria).

## Regras
- Tecla F = tela cheia (a página chama `requestFullscreen`; nunca usar F para outra função).
- Botão Voltar vem de `/lib/voltar.js` (`data-voltar="embaixo"`).
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).
