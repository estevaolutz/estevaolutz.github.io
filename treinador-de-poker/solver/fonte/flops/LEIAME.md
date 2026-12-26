# Flops resolvidos com antecedência
Mesa de 6, 100 bb, taxa de 5% (teto de 10 bb), com as mãos de `preflop6.js`.

1. `escolhe.py` separa 40 flops que representam os 1755, em passos iguais de peso.
2. `faixas.js` grava as mãos de cada jogador em cinco situações.
3. `src/main.rs` resolve cada flop com o postflop-solver até margem de 1% do pote e guarda só as decisões do flop. Um terço ou três quartos do pote no flop (um terço ou dois terços em pote reaumentado), dois terços no turn e no river, um aumento no flop.
4. `compacta.js` grava `flops/*.json` e o resumo `flops6-dados.js`.

Turn e river são calculados na hora pelo solver do app, com as mãos que sobraram.
