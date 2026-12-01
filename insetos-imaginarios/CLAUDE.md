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

## Técnicas (01/dez/2026)
- `compose` desenha os insetos em preto puro sobre branco numa camada (até ~3,4 Mpx) e `texture()` transforma em técnica, com papel texturizado em todas. Grafite e aquarela usam também uma camada só com a silhueta (`S`).
- **Nanquim**: borda que sangra e treme pelo ruído sobre a camada desfocada, pincel seco deixando o papel aparecer no preto.
- **Grafite** (2ª revisão, 01/dez/2026 — a 1ª ficou "manchada e sem detalhe"): todo o desenho original fica como linha de lápis nítida (padrões, nervuras, olhos), só o miolo das áreas chapadas vira hachura; hachura traço a traço em linhas paralelas (3 passadas: tom geral, cruzada, terceira direção no escuro), tom tirado da camada pouco desfocada para seguir os detalhes, só dentro da silhueta; sem esfumado nem manchas no papel (só o dente fino); processa até 6 Mpx para não perder linha fina; primeiro traço solto bem leve (28%) + linhas de construção.
- **Aquarela** (refeita em 01/dez/2026): camadas de aguada sobrepostas por transmitância — 1ª aguada clara na silhueta com borda irregular que vaza ou falta, 2ª aguada nas áreas escuras com leve desencontro (registro), detalhes do padrão em aguada suave, linha fina de lápis por cima; borda mais escura onde a tinta seca (máscara − máscara desfocada), flor/backrun, granulação no vale do papel, papel de aquarela com relevo.
- **Vetor**: o desenho limpo original.
- Seletor "Técnica" (tecla T): Técnicas variadas (padrão: sorteia nanquim/grafite/aquarela a cada imagem), ou fixa. A técnica fica gravada na vista (`v.tech`), no histórico e na coleção; ao trocar a técnica, a imagem atual é redesenhada na técnica nova.
- Inverter agora é um `difference` sobre a imagem pronta (`INV`), as cores de desenho são sempre preto/branco internamente.
- Desfoque: `ctx.filter` quando o navegador tem; senão redução e ampliação (Safari antigo).

## Controles
‹ › / setas / espaço · P pausa · M modo · T técnica · I inverter (branco sobre preto) · S salvar na coleção (localStorage `insetos-imaginarios-colecao`, guarda só as sementes) · D baixar PNG · C coleção · F tela cheia. Controles somem após 3 s parados.

## Regras
- O núcleo de desenho fica entre `/*CORE*/` e `/*END CORE*/` (sem DOM) para dar para testar em Node com `@napi-rs/canvas`.
- Botão Voltar vem de `/lib/voltar.js`.
