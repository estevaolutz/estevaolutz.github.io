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

- Setas laterais ‹ › (01/12/2026, pedido do Estevão): `/lib/setas.js` põe botões semitransparentes à esquerda e à direita da figura para a imagem anterior/próxima, sem tocar na imagem (o toque nelas não chega à obra). Script no <head> e chamada `Setas({anterior, proxima, alvo})`. Histórico das pranchas da visita (`HIST`, até 80) para ← / → e para as setas.

## Motor de aquarela, 2ª versão (02/12/2026 — pedido: "qualidade gráfica uma ordem de grandeza acima")
- Resolução: tudo continua em coordenadas lógicas 1600×1130, mas o canvas é rasterizado `SC` vezes maior (2,5 no computador → 4000×2825; 2 em celular/tablet). "Salvar imagem" baixa nessa resolução.
- Papel: `PAPERT` gera um relevo tileável (fBm periódico, 768 px) com luz rasante; dele saem o papel, os "picos" e os "vales" usados na granulação. Manchas largas de envelhecimento, pintas de mofo com halo, borda escurecida.
- `wash()`: cada aguada grande é pintada numa tela de trabalho (`cvs`) e só depois assentada em `multiply`: camadas deformadas → manchas molhado-no-molhado de outros tons (`bloom`) → modelado (lado da sombra, `root` escurece a base da pétala/folha) → luz levantada (`lift`) → borda que seca mais escura (máscara − máscara desfocada por `blurOf`, `edge`) → granulação (some nos picos, junta nos vales do papel). Aguadas pequenas (<26) vão direto, mais baratas.
- Traço: `stroke()` faz curva suave (Catmull-Rom) com largura variável por pressão e pontas afinadas; `ink` usa ele. `pencil()` põe o desenho a lápis por baixo dos contornos; `vein()` pinta veios/estrias com pincel fino colorido (pétalas, campânulas, nervuras primárias, secundárias e terciárias da folha grande, sombra do caule).
- Cada pétala varia levemente de tom.
