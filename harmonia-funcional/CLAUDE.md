# Harmonia Funcional

App de harmonia (aba Estudos), criado em 06/dez/2026 como protótipo em artefato do Claude
(https://claude.ai/artifact/KBsD9iuA6UevKVNRFXV7ZT) e publicado aqui. Página única, sem bibliotecas; som em Web Audio.

- Tom (12) e 9 escalas/modos; tríades ou tétrades; cifra brasileira (C7M, Dm7, Bm7(♭5)).
- Campo harmônico com graus e funções (T azul, SD amarelo, D vermelho), dominantes secundárias e empréstimo modal.
- Seletor de círculos: Quintas, Quartas, Rosácea (tríades em pares relativos, V7 de cada uma, diminutos em estrela — ideia vinda do livro "Armonía Ilustrada", de Brian Calli), Cromático, Terças maiores (Giant Steps), Terças menores (°7), Tons inteiros, Terças diatônicas, Hexatônico, Octatônico e Modos. Setas de resolução e de mudança de tom (botão Setas; nas quintas só aparecem ao clicar num acorde). "Tocar ciclo" e "+ Levar para a progressão".
- Teclado de 4 oitavas, 5 timbres, bloco ou arpejo (06/dez/2026: arpejador com padrão Sobe/Desce/Sobe e desce/Alberti/Aleatório e ritmo colcheia/tercina/semicolcheia preso ao andamento, ou Uma vez = dedilhado), condução de vozes suave, progressões com andamento e 11 clichês prontos (guardados como graus, transpõem com o tom).
- Estado no localStorage `harmfunc`. Referências de progressão: ['f',grau] campo, ['s',grau] V7 secundária, ['b',grau] empréstimo, ['x',pc,tipo] acorde absoluto.
