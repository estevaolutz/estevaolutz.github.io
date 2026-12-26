# Soluções de antes do flop
Mesa de 6, 100 bb, taxa de 5% com teto alto demais para ser atingido (PokerStars NL2 a NL10). Resultado em `preflop6.js`.

1. `pre.c` resolve a árvore de antes do flop (CFR com desconto, 169 classes de mão).
   Abertura 2,5 bb (SB 3); 3-bet 7,5 em posição, 11 no SB, 12 no BB (9 contra o SB); 4-bet cerca de 2,2x ou 2,7x; depois all-in. Sem limp. Pote com três ou mais jogadores é aproximado.
2. `prepara.py` escolhe os potes de dois jogadores que mais importam; `escolhe.py` escolheu os 12 flops com peso.
3. `src/main.rs` resolve cada flop com o postflop-solver (AGPL) e mede o valor real de cada mão, já com a taxa.
4. `ajusta.py` transforma a medição em correções por classe; `pre.c` roda de novo com elas. Foram cinco rodadas, com correções suavizadas entre mãos parecidas (processo gaussiano).
5. `exporta.py` grava `preflop6.js`; `aula.js` atualiza a lição do curso.

Os potes não medidos usam a correção do pote medido mais parecido.
