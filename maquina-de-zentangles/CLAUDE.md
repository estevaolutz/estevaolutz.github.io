# Máquina de Zentangles

Gerador de zentangles (dez/2026). Publicado em https://estevaolutz.github.io/maquina-de-zentangles/ — protótipo nasceu como artefato no Claude e passou para cá.

## Como funciona (página única, canvas 1200×1200)
- Semente (nº no canto, também no `#z<nº>` da URL) define tudo.
- **String**: 1–6 curvas Catmull-Rom (controle Complexidade) + às vezes um laço fechado; desenhada a lápis. Ladrilho quadrado (com pontos nos cantos) ou Zendala (círculo).
- **Regiões**: a string é rasterizada num canvas de rótulos (traço de 10 px) e as áreas saem por flood fill. Áreas pequenas viram preto ou ficam vazias.
- **Tangles**: 41 funções `fn(c,b)` desenhadas sobre a caixa da região e recortadas pela máscara da região (`destination-in`). Cada desenho usa só N tangles, repetidos pelas áreas da maior para a menor. N vem da fileira de botões "Padrões por página" (1, 2, 3, 4, 5, 6, 8, 10, 12 ou Sorteio = 2 a 6; padrão 3; lembrado no localStorage `zentangles-padroes`). Se a string não tiver áreas para N padrões, o build refaz com até 5 linhas a mais (`build(seed, extra)`); se ainda faltar, um aviso pede mais Complexidade. Menu "Destaque" força um tangle.
- Lista: Linhas, Knightsbridge, Ondas, Tipple, Escamas, Printemps, Zigue-zague, Pontilhado, Noite estrelada, Florz, Hollibaugh, Auras (campo de distância), Paradox, Cubine, Hibred, Huggins, Seixos, Fescu, Folhas, Purk, Truchet, Triângulos, Favo de mel, Tijolos, Emingle, Redemoinho, Strircles, Raios, Ondulado, Rede, Hachura, Poá, Gotas, Estrelas, Flores, Pétalas, Bambu, Flor da vida, Bolhas, Fios, Crescent Moon.
- Traço "à mão": `wline`/`wcircle` com ondulação senoidal. Sem sombreado (a opção de sombreado a grafite foi apagada em 01/dez/2026, pedido do Estevão).
- "Desenhar aos poucos": as áreas entram uma a uma com fade; automático a cada 6/10/20 s.

## Salvar / Baixar (como na Formações)
- Salvar: PNG + miniatura no IndexedDB `maquina-zentangles` (store `salvos`); botão "Salvos (n)" abre a galeria (ver, baixar, excluir).
- Baixar: `<a download>` no site; dentro do artefato do Claude usa a capability `downloads`.

## Regras
- Botão Voltar via `/lib/voltar.js` (rodar `python3 tools/voltar.py`).
- Qualquer alteração: commit e push direto.

- Setas laterais ‹ › (01/12/2026, pedido do Estevão): `/lib/setas.js` põe botões semitransparentes à esquerda e à direita da figura para a imagem anterior/próxima, sem tocar na imagem (o toque nelas não chega à obra). Script no <head> e chamada `Setas({anterior, proxima, alvo})`. Histórico das sementes (`HIST`, até 80) para ← / → e para as setas; mudar forma/complexidade redesenha a mesma semente sem entrar no histórico.
