/* Confere o núcleo: contagens clássicas, toda fase com o total certo de soluções, dica, forma canônica.
   Uso: node pentaminos/testes/nucleo.test.js   (leva ~1 min: conta todas as soluções de todas as fases) */
const P = require('../nucleo.js');
let falhas = 0; const ok = (c, m) => { console.log((c ? '  ok  ' : '  FALHOU  ') + m); if (!c) falhas++; };
const conta = n => { const r = P.resolve({ h: n.h, w: n.w, casas: n.casas, ids: n.ids, max: Infinity }); return { brutas: r.n, distintas: new Set(r.sols.map(s => P.canonica(P.gradeDe(n.h, n.w, s)))).size, sols: r.sols }; };

console.log('Peças'); ok(P.IDS.length === 12 && P.IDS.every(id => P.SHAPES[id].length === 5), '12 peças de 5 casas');
ok(P.IDS.reduce((a, id) => a + P.ORI[id].length, 0) === 63, '63 orientações distintas ao todo');
for (const id of P.IDS) for (const o of P.ORI[id]) { const q = P.orientacaoDe(id, o.cells.map(([r, c]) => [r + 3, c + 2])); if (!q || P.transform(P.SHAPES[id], q.rot, q.flip).map(String).sort().join() !== o.cells.map(String).sort().join()) { ok(false, 'orientacaoDe ' + id); } }
ok(true, 'orientacaoDe reconhece todas as orientações');

console.log('Fases (soluções distintas, descontando giros e espelhos da caixa)');
const CLASSICAS = { '6x10': 2339, '5x12': 1010, '4x15': 368, '3x20': 2, '8x8': 65 };
const ids = new Set();
for (const n of P.NIVEIS) {
  const t = Date.now(), c = conta(n);
  ok(!ids.has(n.id), 'id único: ' + n.id); ids.add(n.id);
  ok(n.casas.length === n.ids.length * 5, `${n.id}: ${n.casas.length} casas para ${n.ids.length} peças`);
  ok(c.distintas === n.total && c.distintas > 0, `${n.id} "${n.nome}": ${c.distintas} soluções (declarado ${n.total}; ${c.brutas} brutas; ${Date.now() - t} ms)`);
  if (CLASSICAS[n.id]) ok(c.distintas === CLASSICAS[n.id], `${n.id}: valor clássico ${CLASSICAS[n.id]}`);
  if (n.id === 'a3') {
    // dica: com 1 peça de uma solução posta, acha saída; com uma peça mal posta, manda tirar
    const s = c.sols[0]; const d = P.dica({ h: n.h, w: n.w, casas: n.casas, ids: n.ids, postas: [s[0]] });
    ok(d.ok && d.tirar.length === 0 && d.sol.length === n.ids.length - 1, 'dica completa uma posição que tem saída');
    // I deitado na 2ª linha de um 5×5 deixa a 1ª linha (5 casas) isolada: só o I caberia lá
    const ruim = { id: 'I', rot: 1, flip: false, pos: [1, 0] }, d2 = P.dica({ h: n.h, w: n.w, casas: n.casas, ids: n.ids, postas: [ruim] });
    ok(d2.ok && d2.tirar.join() === 'I', 'dica manda tirar a peça que fecha a saída');
    const g = P.gradeDe(n.h, n.w, s), gi = g.map(l => [...l].reverse());
    ok(P.canonica(g) === P.canonica(gi), 'forma canônica igual para a solução espelhada');
  }
}
ok(P.NIVEIS.every(n => P.CAPITULOS.some(c => c.id === n.cap)), 'toda fase tem capítulo');
console.log(falhas ? `\n${falhas} FALHA(S)` : `\nTudo certo: ${P.NIVEIS.length} fases.`); process.exit(falhas ? 1 : 0);
