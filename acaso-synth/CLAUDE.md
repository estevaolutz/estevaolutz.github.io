# Acaso Synth — celular

Versão web (para telefone) do plugin Acaso Synth, publicada em https://estevaolutz.github.io/acaso-synth/

## Arquivos
- `dsp.js` — motor em AudioWorklet: tradução direta de `lutz-audio-plugins/plugins/AcasoSynth/Source/dsp/AcasoSynthDSP.h` (dez fontes de acaso, 4 osciladores com polyBLEP/hard sync/SVF, acordes por graus da escala, sequenciador de baixo de 16 passos com mutação/acento/slide, kick/snare/hi-hat, delay mod, ping-pong, reverb Freeverb igual ao juce::Reverb, limitador). Também exporta `Engine` para teste no Node.
- `index.html` — interface: tabela de parâmetros espelha `Params.h` (mesmos ids, faixas, skew e escala). Ao mudar um parâmetro no plugin, mudar aqui também.
- `manifest.webmanifest`, `sw.js`, ícones — instala na tela inicial e funciona offline (rede primeiro, cache de reserva; mudar `CACHE` no sw.js a cada versão). O index carrega `dsp.js?v=VERSAO`: **a cada mudança no dsp.js, subir `VERSAO` no index.html, `CACHE` e o `dsp.js?v=` do sw.js juntos** — página antiga com motor novo travava o worklet em silêncio (dez/2026). O worklet também completa ajustes faltando (`normalize`) e, se der erro, avisa a página (mensagem `erro`) em vez de ficar mudo.

## Comportamento
- Partes: índice do motor = ordem de criação (o1 o2 k s h o3 o4 ac b, igual ao enum Consumer do plugin); `PARTS` no index.html guarda a ordem da tela e o `idx` do motor. Eventos do worklet: 5 números por golpe (parte, nota, vel, posição, extra = tipo do acorde / acento do baixo) e `bs` (passo do baixo, posição).
- Sempre abre em silêncio (as nove partes desligadas), como o plugin; os outros ajustes ficam em `localStorage['acaso-synth-celular-v1']`.
- Só relógio interno; ▶ recomeça a grade no tempo 1. Tap tempo tocando no número do BPM.
- Teclado na tela e MIDI USB (Web MIDI) disparam as fontes que estão em Disparo: MIDI.
- Ajustes chegam ao worklet como objeto `Settings` já escalado (mensagem `settings`; o inicial vai em `processorOptions`).

- Ligação com o Osciloscópio de Harmônicos (16/12/2026): botão ◎ no cabeçalho abre `../osciloscopio-harmonicos/?acaso=1`. Dentro do iframe da obra (`?osc`, constante `EMB`), o Acaso esconde os links do cabeçalho, usa o AudioContext da obra (`PAI.acasoContexto()`, nó criado com `PAI.AudioWorkletNode`, entregue por `PAI.acasoLigar(node)`), não desenha a linha do tempo (#vis escondido) e cada golpe (`PAI.acasoGolpe`). Não renomear essas funções sem mudar a obra.

## Regras
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).

- Botão "Voltar" para a página principal: vem de `/lib/voltar.js` (script no <head>). Não tirar; página nova → `python3 tools/voltar.py` na raiz do repositório.

- Versão para computador (16/12/2026): mesma página; a partir de 900 px de largura (`@media (min-width:900px)` no fim do <style>) a tela vai até 1320 px, os nove pads ficam numa fileira só, as abas quebram linha e os painéis de cada aba ficam lado a lado em grade (`#panel > div`, colunas de 380 px). Notas e botões ocupam a linha inteira no fim. Telefone não muda.

- Leveza (17/12/2026, queixa de travar o computador): o motor renderiza cada voz ativa por trechos entre golpes (`OscVoice.renderBlock`, som idêntico ao anterior, diferença < 1e-6) e pula vozes paradas; o worklet junta os golpes em lotes de ~20 ms (antes era uma mensagem a cada 128 amostras); na página, os pads acendem pelo `draw()` (filas `pend`/`stepPend`, sem setTimeout nem reflow por golpe), a linha do tempo não redesenha quando está parada e usa no máximo 1,5× de densidade de pixels.
- Menus (17/12/2026, 2ª queixa: escolher opção numa aba travava o Chrome): dentro da obra (`EMB`) nenhum `<select>` nativo — `sel` vira `seg`, e listas longas usam `.seg.many` (grade de botões). O menu nativo do Chrome disputava o processo com o desenho da obra.
- Ponte por janela (17/12/2026, substitui o iframe): `PONTE = BroadcastChannel('acaso-osc')`. Quando a obra está aberta (recebe `{ola}` há menos de 4 s), o worklet `acaso-tap` (Blob) manda o som em blocos de 1024 e cada golpe vai como `{g}`. `{fechar}` fecha a janela quando aberta com `?janela`. O ◎ abre a obra em outra aba (`noopener`).
- CAUSA DO TRAVAMENTO (17/12/2026, testado no Chrome 159 do Mac do usuário): o `<audio>` mudo em repetição (WAV com dados vazios, truque do iPhone) congelava o Chrome inteiro no "Ligar o som". Motor, MIDI e tocar tudo ligado rodam a 60 qps. Agora o truque só roda em iPhone/iPad (`IOS`). Nunca pôr áudio vazio em `loop` no computador.
- Configuração ao acaso (17/12/2026, pedido do usuário): `sorteiaTudo()` roda a cada abertura (também na gaveta do Osciloscópio) e sorteia TODOS os ajustes — BPM 72–168, swing, tônica, escala, ondas, oitavas, envelopes, filtros, fontes de acaso, passos do baixo, bateria e efeitos — em faixas musicais (`regra`; o resto usa a faixa inteira). Não mexe em: partes (_on, sempre desligadas), _modo (MIDI calaria a parte), volume geral e limitador. O localStorage fica sem efeito na abertura.
- 🎲 no cabeçalho (`#dado`, 18/12/2026): `novoAcaso()` = `sorteiaTudo()` + atualiza todos os controles + `sync()`, sem fechar; partes ligadas continuam ligadas. Aparece também na gaveta do Osciloscópio (não usa a classe `.back`, que some no modo embutido).
