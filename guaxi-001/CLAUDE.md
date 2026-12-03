# Guaxi 001 — Detetive

Jogo de detetive infantil (dez/2026, aba Jogos). Página única: `index.html` (HTML + CSS + JS, sem bibliotecas; só as fontes do Google).

- O detetive guaxinim Guaxi 001 (antes "Guaxe 001") resolve 8 casos na Floresta dos Guaxinins: cena (achar pistas com a lupa), suspeitos (perguntas e mostrar pistas; respostas podem virar depoimentos), caderno e acusação (culpado + prova). Estrelas: 3 menos os erros (mínimo 1).
- Dados de cada caso em `CASES` (pistas com x/y na cena 1000×600, depoimentos `test`, suspeitos `sus` com `onde`, `viu`, reações `r` por pista, `culprit`, `key` = provas aceitas, `wrong`, `confess`, `end`).
- Personagens em `P` (SVG 200×200, desenhados à mão; filtro `#toon` dá contorno e volume). Cenários `S1`…`S8` (chamam `bg()`, que abre o grupo com o filtro `#ink`; `fg()` fecha). Pegadas: `walk`, `hop`, `trail` (fora do filtro, via `OUT`).
- Cena em três camadas de SVG (céu animado, cena estática filtrada, frente com folhas, borboleta, alvos e lupa) para o filtro não ser recalculado a cada quadro.
- Progresso no localStorage `guaxi001-v2`; botão "Reiniciar progresso dos casos" na tela inicial (dois toques).
- Botão Voltar: a tela inicial tem "← Voltar ao site"; `data-voltar="nao"` no body para o `lib/voltar.js` não cobrir o botão "Casos".
