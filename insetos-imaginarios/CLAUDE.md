# Insetos Imaginários

Obra visual (01/dez/2026): pranchas de entomologia de insetos que não existem, em preto e branco, 2D, vista dorsal. Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/insetos-imaginarios/

## Como funciona
- Tudo desenhado em canvas 2D por código, determinístico pela semente (`mulberry32`): a mesma semente sempre dá o mesmo inseto.
- `genome(seed)`: sorteia um plano de corpo (besouro, gorgulho, vespa, borboleta, mariposa, libélula, mosca, louva-a-deus, grilo, percevejo, formiga, tesourinha, crisopídeo, efêmera) com 15% de mutação por traço, ou "quimera" (30%, tudo livre, pode ter 4–5 pares de patas e 3 pares de asas).
- Traços em `OPT`: olhos, mandíbulas/rostro/tromba, antenas (11 tipos), tórax, abdômen, cauda, asas (élitros, membranosas, dobradas, borboleta, mariposa, libélula, renda, mosca, tripla), patas dianteiras (raptoriais, escavadoras) e traseiras (salto, remo), chifres.
- Desenhos do corpo (`makePat`/`drawPattern`): listras, bolinhas, pontilhado, hachura, cruzado, anéis, manchas, metade, chevron, escamas; estilos nanquim/gravura/contraste/misto. Peças centrais usam padrão espelhado (`patSym`); peças pares são desenhadas e espelhadas (`pair`).
- `naming(g)`: nome em latim (gênero de sílabas + epíteto ligado aos traços) + "Lutz, 2026", número de catálogo e tamanho fictício em mm.
- Enquadramento: `bbox` mede o inseto num canvas de 1000 px e `place` redesenha em vetor ocupando a tela; gira 90° quando o inseto comprido cabe melhor deitado.
- Modos: Espécime, Prancha (6 a 15 numerados, título "Insecta imaginaria — prancha N") e Alternar (padrão; prancha a cada 4). Troca a cada 10 s (5–60), com fusão entre dois canvas; sem animação de desenho.

## Controles
‹ › / setas / espaço · P pausa · M modo · I inverter (branco sobre preto) · S salvar na coleção (localStorage `insetos-imaginarios-colecao`, guarda só as sementes) · D baixar PNG · C coleção · F tela cheia. Controles somem após 3 s parados.

## Regras
- O núcleo de desenho fica entre `/*CORE*/` e `/*END CORE*/` (sem DOM) para dar para testar em Node com `@napi-rs/canvas`.
- Botão Voltar vem de `/lib/voltar.js`.
