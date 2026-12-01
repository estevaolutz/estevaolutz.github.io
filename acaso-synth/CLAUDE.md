# Acaso Synth — celular

Versão web (para telefone) do plugin Acaso Synth, publicada em https://estevaolutz.github.io/acaso-synth/

## Arquivos
- `dsp.js` — motor em AudioWorklet: tradução direta de `lutz-audio-plugins/plugins/AcasoSynth/Source/dsp/AcasoSynthDSP.h` (fontes de acaso, osciladores com polyBLEP/hard sync/SVF, kick/snare/hi-hat, delay mod, ping-pong, reverb Freeverb igual ao juce::Reverb, limitador). Também exporta `Engine` para teste no Node.
- `index.html` — interface: tabela de parâmetros espelha `Params.h` (mesmos ids, faixas, skew e escala). Ao mudar um parâmetro no plugin, mudar aqui também.
- `manifest.webmanifest`, `sw.js`, ícones — instala na tela inicial e funciona offline (rede primeiro, cache de reserva; mudar `CACHE` no sw.js a cada versão).

## Comportamento
- Sempre abre em silêncio (as cinco partes desligadas), como o plugin; os outros ajustes ficam em `localStorage['acaso-synth-celular-v1']`.
- Só relógio interno; ▶ recomeça a grade no tempo 1. Tap tempo tocando no número do BPM.
- Teclado na tela e MIDI USB (Web MIDI) disparam as fontes que estão em Disparo: MIDI.
- Ajustes chegam ao worklet como objeto `Settings` já escalado (mensagem `settings`; o inicial vai em `processorOptions`).

## Regras
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).

- Botão "Voltar" para a página principal: vem de `/lib/voltar.js` (script no <head>). Não tirar; página nova → `python3 tools/voltar.py` na raiz do repositório.
