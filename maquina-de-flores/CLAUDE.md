# Máquina de Flores em Aquarela

Obra visual (01/dez/2026): pranchas botânicas de flores imaginárias de um planeta desconhecido, pintadas em aquarela, como no caderno de campo de uma expedição. Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/maquina-de-flores/

## Como funciona
- Canvas 2D, determinístico pela semente (`mulberry32`): a mesma semente sempre dá a mesma prancha.
- `speciesFrom(seed)`: sorteia tipo de inflorescência (estrela/radial, campânula pendente, espiga, umbela, globo, báculo em espiral), pétalas (pontiagudas, bífidas, franjadas, onduladas, arredondadas), cores (`HUES` das flores, `LEAF` da folhagem de outro planeta), folhas (`LEAVES`), base (bulbo, raízes, caule cortado com etiqueta), semente/fruto, gavinha, pelos; nome em latim, nome popular e notas de campo.
- Aquarela: `wash()` deforma o polígono recursivamente (estilo Tyler Hobbs) e empilha ~20 camadas translúcidas em `multiply`, com granulação; `ink()`/`outline()` fazem o traço de nanquim sépia.
- A pintura é uma fila de `jobs` executada aos poucos por quadro (velocidade: devagar/normal/rápida/sem animação).
- Prancha horizontal (1600×1130) ou vertical (1130×1600): fig. 1 planta inteira com escala; fig. 2–5 corola, pétala, semente, folha; notas à mão (Caveat) e cabeçalho (IM Fell English).
- Expedição (planeta + nº da prancha) fica no localStorage `flores-expedicao`.

## Controles
Nova prancha (N/espaço), Salvar imagem (S), Automático 10 s/30 s/1 min, Pintura, Vertical/Horizontal, Tela cheia (F). "Caderno da expedição" guarda as pranchas da visita (miniaturas, clica para pintar de novo).

## Regras
- Botão Voltar vem de `/lib/voltar.js` (`python3 tools/voltar.py`).
