# Treinador de Poker
App estático, sem dependências. Fichas fictícias; análise só de sessões encerradas (nunca ajuda durante mão real).
- `engine.js` regras, robôs, conselheiro (`node teste-motor.js`); robôs e conselho só usam o que o lugar vê.
- `analysis.js` importa históricos PokerStars (inglês) e GGPoker (`node teste-analise.js`). Formatos ainda não confirmados com arquivo real.
- `course.js`, `tournaments.js`, `reality.js` conteúdo. Torneio novo só com `sourceUrl`; campo sem fonte fica `null`.
- `app.js` navegação, curso, torneios, banca, plano; `mesa.js`, `treinos.js`, `analise.js` telas.
- Dados do usuário no localStorage: `treinador-poker-v1` e `treinador-poker-maos`.
- F é tela cheia (`/lib/voltar.js`).
- Pendente: conferir a MP 1.394/2026 (prazo 4/mar/2027), salas que aceitam o Brasil, imposto, BSOP Millions 2025/2026 e KSOP.
- `solver.js` (telas), `solver/trabalho.js` (worker), `solver/mt` e `solver/st` (WebAssembly com vários núcleos / um só), `sw.js` (cabeçalhos que liberam os núcleos no GitHub Pages). Código-fonte e build em `solver/fonte` (AGPL: manter público).
- Solver só do flop em diante e com dois jogadores. Limite de apostas por rua em `trabalho.js` (memória e tempo).
- Cartas no texto (A♠) viram imagem em `pintar()`, no `app.js`.
- `som.js` sons sintetizados (Web Audio): `App.som(nome,{pan,em,g})`, volume em `mem.som`; M liga e desliga.
- `celular/` versão para telefone: usa os mesmos arquivos (`<base href="../">`, `body.cel`) mais `celular.css` e `celular.js`. Mudança na mesa vale para as duas; testar as duas. A página principal manda telefones para lá (`?computador` impede).
- `sw.js` também guarda o app para uso sem internet (rede primeiro). Arquivo novo entra na lista L.
- No telefone o solver usa menos memória (`leve`, em `trabalho.js`).
- `sessao.js` análise da partida e treino que nasce dela (`mem.sessoes`, `mem.refazer`, `mem.emCurso`); `App.avaliarMao` refaz uma mão real no motor para dar nota.
- `analise.js` também lê a pasta do PokerStars (File System Access, só arquivos parados há 15 min); textos no IndexedDB `treinador-poker`.
- `rivais.js` banco de adversários, só com mãos jogadas pelo usuário no PokerStars (GGPoker fora). `voz.js` comandos de voz (V liga); `App.entenderVoz(texto)` para testar.
