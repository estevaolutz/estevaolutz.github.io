// node test.js [maos]   (padrao: 6000 maos de bots)
const assert = require('assert'), P = require('./engine.js');
let ok = 0, bad = 0;
function t(name, f) { const s = Date.now(); try { const r = f(); ok++; console.log('ok   ' + name + (r ? ' -> ' + r : '') + ' (' + (Date.now() - s) + ' ms)'); } catch (e) { bad++; console.log('FALHA ' + name + '\n' + e.stack); } }
const ev = s => P.evaluate(s.split(' '));
const seq = (T, list) => list.forEach(a => T.act(typeof a === 'string' ? { type: a } : { type: a[0], amount: a[1] }));
const mk = (stacks, o) => P.createTable(Object.assign({ seats: stacks.length, stacks, sb: 50, bb: 100, bots: stacks.map(() => null), button: 0, rng: P.seededRng(7) }, o));
const stk = T => T.state.players.map(p => p.stack);

t('ordem das categorias', () => {
  const h = ['As Kd 9h 7c 3s 2d 5h', 'As Ad 9h 7c 3s 2d 5h', 'As Ad 9h 9c 3s 2d 5h', 'As Ad Ah 9c 3s 2d 5h', '5s 4d 3h 2c As Kd Kh', 'As Js 9s 4s 2s Kd Kh', 'As Ad Ah 9c 9s 2d 5h', 'As Ad Ah Ac 3s 2d 5h', '5s 4s 3s 2s As Kd Kh', 'As Ks Qs Js Ts 2d 3h'].map(ev);
  for (let i = 1; i < h.length; i++) assert(h[i].score > h[i - 1].score, h[i].name + ' > ' + h[i - 1].name);
  assert.equal(h[9].name, 'Royal flush'); assert.equal(h[4].name, 'Sequência até o Cinco');
  return h.map(x => x.name).join(' < ');
});
t('kickers e empates', () => {
  assert(ev('As Ad Kh 7c 3s').score > ev('Ah Ac Qh 7c 3s').score);
  assert.equal(ev('As Kd Qh Jc Ts 2d 3d').score, ev('Ah Kc Qh Jc Ts 4d 5h').score);
  assert.equal(ev('As Ad Kh Kc 7s 7d Qh').score, ev('As Ad Kh Kc Qd 2c 3d').score, 'tres pares: kicker Q');
  assert(ev('2s 2d 2h 3c 3s').score > ev('As Ks Qs Js 9s').score);
  assert.equal(ev('As Ad Ah Ks Kd Kh 2c').name, 'Full house, Ases com Reis');
  assert(ev('6s 5d 4h 3c 2s').score > ev('5s 4d 3h 2c As').score);
  assert.throws(() => ev('As As 2d 3d 4d'));
});
t('frequencias exatas de 5 cartas (2.598.960 maos)', () => {
  const f = new Array(10).fill(0), c = [0, 0, 0, 0, 0], E = P._internal.evalIds;
  for (c[0] = 0; c[0] < 48; c[0]++) for (c[1] = c[0] + 1; c[1] < 49; c[1]++) for (c[2] = c[1] + 1; c[2] < 50; c[2]++) for (c[3] = c[2] + 1; c[3] < 51; c[3]++) for (c[4] = c[3] + 1; c[4] < 52; c[4]++) f[Math.floor(E(c, 5) / 1048576)]++;
  assert.deepEqual(f.slice(1), [1302540, 1098240, 123552, 54912, 10200, 5108, 3744, 624, 40]);
});
t('7 cartas = melhor das 21 combinacoes de 5 (20.000 sorteios)', () => {
  const r = P.seededRng(3), E = P._internal.evalIds;
  for (let n = 0; n < 20000; n++) {
    const s = new Set(); while (s.size < 7) s.add(r() * 52 | 0); const c = [...s]; let b = 0;
    for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) b = Math.max(b, E(c.filter((_, k) => k !== i && k !== j), 5));
    assert.equal(E(c, 7), b);
  }
});
t('parseRange', () => {
  const n = s => P.parseRange(s).length;
  assert.equal(n('22+'), 78); assert.equal(n('A2s+'), 48); assert.equal(n('KTo+'), 36); assert.equal(n('22+,A2s+,KTo+'), 162);
  assert.equal(n('AK'), 16); assert.equal(n('TT-77'), 24); assert.equal(n('A5s-A2s'), 16); assert.equal(n('100%'), 1326); assert.equal(n('AKs,AKs'), 4);
  assert.throws(() => P.parseRange('XX+')); assert.throws(() => P.parseRange('22+,foo'));
});
t('equidades conhecidas', () => {
  const r = P.seededRng(11), q = (h, b, v) => P.equity(h.split(' '), b ? b.split(' ') : [], v, 60000, r).equity, o = [];
  [['As Ah', '', ['KK'], .82], ['As Kh', '', ['QQ'], .43], ['As Ks', '', ['QQ'], .46], ['As Ah', '', [null], .852], ['7s 2h', '', [null], .346], ['Js Js'.replace('Js Js', 'Js Jh'), '', ['AKs'], .54],
   ['As Ah', '', [null, null, null, null], .56], ['As 5s', 'Ks 9s 2d', ['KQo'], .46]].forEach(x => { const e = q(x[0], x[1], x[2]); o.push(x[0] + ' vs ' + x[2].map(z => z || 'aleatória').join('/') + (x[1] ? ' em ' + x[1] : '') + ' = ' + (e * 100).toFixed(1) + '%'); assert(Math.abs(e - x[3]) < .02, o[o.length - 1] + ' esperado ' + x[3]); });
  const tie = P.equity(['2c', '3d'], ['As', 'Ks', 'Qs', 'Js', 'Ts'], ['AA']); assert.equal(tie.tie, 1); assert.equal(tie.equity, .5);
  return o.join('; ');
});
t('heads-up: botao paga SB, age primeiro no pre-flop e por ultimo depois', () => {
  const T = mk([1000, 1000]); T.startHand();
  assert.equal(T.state.sbSeat, 0); assert.equal(T.state.bbSeat, 1); assert.equal(T.state.toAct, 0);
  T.act({ type: 'call' }); assert.equal(T.state.toAct, 1); assert(T.legalActions().canRaise, 'opcao do BB'); T.act({ type: 'check' });
  assert.equal(T.state.street, 'flop'); assert.equal(T.state.toAct, 1);
  seq(T, ['check', 'check', 'check', 'check', 'check', 'check']); assert(T.state.handOver);
  T.startHand(); assert.equal(T.state.button, 1);
});
t('rotacao do botao pula eliminados; ninguem paga BB duas vezes ao virar heads-up', () => {
  const T = mk([1000, 1000, 1000]);
  T.startHand({ holes: { 0: ['As', 'Ah'], 1: ['7c', '2d'], 2: ['Kc', 'Kd'] }, board: ['3s', '4s', '9h', 'Jd', 'Qc'] });
  assert.equal(T.state.bbSeat, 2); seq(T, ['allin', 'call', 'fold']);
  assert.equal(T.state.players[1].stack, 0); T.startHand();
  assert(T.state.players[1].out); assert.equal(T.state.button, 2); assert.equal(T.state.bbSeat, 0);
});
t('aumento minimo e limites', () => {
  const T = mk([10000, 10000, 10000, 10000]); T.startHand(); assert.equal(T.state.toAct, 3);
  assert.equal(T.legalActions().minTo, 200); assert.throws(() => T.act({ type: 'raise', amount: 199 })); assert.throws(() => T.act({ type: 'check' })); assert.throws(() => T.act({ type: 'raise', amount: 10001 })); assert.throws(() => T.act({ type: 'raise', amount: 250.5 }));
  T.act({ type: 'raise', amount: 350 }); assert.equal(T.legalActions().minTo, 600); T.act({ type: 'raise', amount: 900 }); assert.equal(T.legalActions().minTo, 1450);
});
t('all-in curto nao reabre as apostas', () => {
  const T = mk([10000, 10000, 10000, 450]); T.startHand();              // CO=3 curto, BTN=0, SB=1, BB=2
  seq(T, ['call', ['raise', 300], 'fold', 'fold']);                       // CO limpa, BTN 300 (aumento de 200)
  seq(T, ['allin']);                                                      // CO vai a 450: aumento de 150 < 200
  const L = T.legalActions(); assert.equal(L.seat, 0); assert.equal(L.toCall, 150); assert.equal(L.canRaise, false); assert.deepEqual(L.actions, ['fold', 'call']);
  assert.throws(() => T.act({ type: 'allin' })); T.act({ type: 'call' }); assert(T.state.handOver);
});
t('all-in curto: quem ainda nao agiu pode aumentar; varios curtos somados reabrem', () => {
  const T = mk([10000, 10000, 10000, 10000, 450, 600]); T.startHand();    // LJ=3 HJ=4 CO=5 BTN=0
  T.act({ type: 'raise', amount: 300 }); T.act({ type: 'allin' });          // 450 (curto)
  assert(T.legalActions().canRaise); assert.equal(T.legalActions().minTo, 600); // CO: 450+200=650 > stack, so all-in 600
  T.act({ type: 'allin' }); assert.equal(T.legalActions().minTo, 800); seq(T, ['call', 'fold', 'fold']);
  const L = T.legalActions(); assert.equal(L.seat, 3); assert.equal(L.toCall, 300); assert(L.canRaise, '150+150 >= 200 reabre');
});
t('potes paralelos e aposta nao paga', () => {
  const T = mk([300, 700, 2000]); T.startHand({ holes: { 0: ['As', 'Ah'], 1: ['Ks', 'Kh'], 2: ['Qs', 'Qh'] }, board: ['2c', '7d', '9h', 'Jc', '3s'] });
  seq(T, ['allin', 'allin', 'call']);                                    // o stack maior so paga
  assert.deepEqual(stk(T), [900, 800, 1300]); assert.equal(T.log.uncalled, null);
  assert.deepEqual(T.log.pots.map(p => [p.amount, p.winners[0].seat]), [[900, 0], [800, 1]]);
});
t('aposta nao paga volta ao dono', () => {
  const T = mk([1000, 400]); T.startHand({ holes: { 0: ['2s', '7h'], 1: ['As', 'Ah'] }, board: ['Kc', 'Qd', '9h', '8c', '3s'] });
  seq(T, ['allin', 'call']); assert.deepEqual(stk(T), [600, 800]); assert.deepEqual(T.log.uncalled, { seat: 0, amount: 600 });
});
t('fichas mortas de quem desistiu entram no pote', () => {
  const T = mk([5000, 5000, 500]); T.startHand({ holes: { 0: ['As', 'Ah'], 1: ['Ks', 'Kh'], 2: ['Qs', 'Qh'] }, board: ['2c', '7d', 'Qc', 'Jc', '3s'] });
  seq(T, [['raise', 1000], 'call', 'allin']); assert.equal(T.state.street, 'flop');
  seq(T, [['bet', 1000], 'call', 'check', ['bet', 500], 'fold']);
  // principal 1500 -> BB (trinca); paralelo 3000 (com 1500 de quem desistiu) -> BTN; 500 devolvidos
  assert.deepEqual(stk(T), [6000, 3000, 1500]); assert.deepEqual(T.log.pots.map(p => p.amount), [1500, 3000]); assert.equal(T.log.uncalled.amount, 500);
});
t('divisao do pote e ficha impar para o primeiro a esquerda do botao', () => {
  const T = mk([1000, 1000, 1000], { sb: 25, bb: 25 }); T.startHand({ holes: { 0: ['As', 'Kh'], 1: ['Ad', 'Kc'], 2: ['7s', '2h'] }, board: ['Ac', 'Kd', '9h', '8c', '3s'] });
  seq(T, ['call', 'check', 'check']);          // 75 no pote
  seq(T, ['check', 'check', 'check', 'check', 'check', 'check', 'check', 'check', 'check']);
  assert.deepEqual(stk(T), [1012, 1013, 975]);
});
t('ante e blinds curtos', () => {
  const T = mk([1000, 1000, 60], { ante: 10 }); T.startHand({ holes: { 0: ['As', 'Ah'], 1: ['Ks', 'Kh'], 2: ['Qs', 'Qh'] }, board: ['2c', '7d', 'Qc', 'Jc', '3s'] });
  assert(T.state.players[2].allIn); assert.equal(T.state.pot, 10 * 3 + 50 + 50); assert.equal(T.legalActions().toCall, 100);
  seq(T, ['call', 'fold']); assert(T.state.handOver); assert.deepEqual(stk(T), [940, 940, 180]);
  const U = mk([1000, 5], { ante: 10 }); U.startHand(); assert(U.state.handOver, 'all-in no ante: vai direto ao showdown'); assert.equal(U.totalChips(), 1005);
});
t('carrega como script de navegador (sem module/require)', () => {
  const w = {}; require('vm').runInNewContext(require('fs').readFileSync(__dirname + '/engine.js', 'utf8'), w); assert.equal(typeof w.PokerEngine.createTable, 'function'); assert.equal(w.PokerEngine.parseRange('AA').length, 6);
});
t('BB leva quando todos desistem', () => { const T = mk([1000, 1000, 1000]); T.startHand(); seq(T, ['fold', 'fold']); assert.deepEqual(stk(T), [1000, 950, 1050]); assert.equal(T.log.showdown.length, 0); });

t('bots e conselheiro nao dependem de cartas escondidas', () => {
  let cmp = 0;
  const ids = Object.keys(P.BOT_PROFILES), D = '23456789TJQKA'.split('').flatMap(r => 'cdhs'.split('').map(s => r + s));
  for (let n = 0; n < 60; n++) {
    const r = P.seededRng(n + 1), d = D.slice(); for (let i = 51; i > 0; i--) { const j = r() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; }
    // mesmo assento, mesmo board visivel; cartas dos outros e baralho restante diferentes
    const mkT = alt => { const T = P.createTable({ seats: 3, stack: 5000, bots: [ids[n % ids.length], null, null], button: 0, rng: P.seededRng(500 + n) }); T.startHand({ holes: { 0: [d[0], d[1]], 1: alt ? [d[10], d[11]] : [d[2], d[3]], 2: alt ? [d[12], d[13]] : [d[4], d[5]] }, board: [d[20], d[21], d[22], alt ? d[30] : d[23], alt ? d[31] : d[24]] }); return T; };
    const A = mkT(0), B = mkT(1);
    for (let k = 0; k < 14 && !A.state.handOver; k++) {
      if (A.state.board.length > 3) break;                                // a partir do turn o board visivel ja difere
      if (A.state.toAct === 0) {
        assert.deepEqual(A.viewFor(0), B.viewFor(0)); assert.deepEqual(P.advise(A, 0), P.advise(B, 0)); assert.deepEqual(A.botAct(), B.botAct()); cmp++;
      } else { const L = A.legalActions(), a = { type: L.toCall ? 'call' : 'check' }; A.act(a); B.act(a); }
    }
  }
  const T = mk([1000, 1000, 1000]); T.startHand({ holes: { 0: ['As', 'Ah'], 1: ['Ks', 'Kh'], 2: ['Qs', 'Qh'] } });
  const v = JSON.stringify(T.viewFor(0)) + JSON.stringify(T.state) + JSON.stringify(T.log) + JSON.stringify(T);
  ['Ks', 'Kh', 'Qs', 'Qh'].forEach(c => assert(!v.includes('"' + c + '"'), 'vazou ' + c)); assert(cmp > 60);
  return cmp + ' decisoes comparadas';
});
t('conselhos basicos e notas', () => {
  const spot = (stacks, holes, board, acts, seat) => { const X = mk(stacks); X.startHand({ holes, board }); seq(X, acts); assert.equal(X.state.toAct, seat); return P.advise(X, seat); };
  const six = [10000, 10000, 10000, 10000, 10000, 10000];
  let a = spot(six, { 3: ['As', 'Ah'] }, [], [], 3); assert.equal(a.action, 'raise'); assert.equal(P.gradeDecision(a, { type: 'raise', amount: 250 }).grade, 'excelente'); assert.equal(P.gradeDecision(a, { type: 'fold' }).grade, 'erro_grave'); assert(P.gradeDecision(a, { type: 'allin' }).score < 60);
  a = spot(six, { 3: ['7s', '2h'] }, [], [], 3); assert.equal(a.action, 'fold'); assert(P.gradeDecision(a, { type: 'raise', amount: 250 }).score <= 60);
  a = spot([800, 800, 800], { 0: ['As', '9h'] }, [], [], 0); assert.equal(a.action, 'allin'); assert(a.concepts.includes('push_fold'));
  a = spot([10000, 10000], { 0: ['9s', '9h'], 1: ['Kc', '4d'] }, ['9c', 'Kd', '2h'], [['raise', 250], 'call', 'check'], 0); assert(['bet', 'allin'].includes(a.action)); assert(a.concepts.includes('valor'));
  a = spot([10000, 10000], { 1: ['3s', '4h'] }, ['Kc', 'Kd', '9h'], [['raise', 200], 'call', 'check', ['bet', 400]], 1); assert.equal(a.action, 'fold');
  assert.equal(P.gradeDecision(a, { type: 'fold' }).grade, 'excelente'); assert(P.gradeDecision(a, { type: 'call' }).score <= 60);
  a = spot([10000, 10000], { 1: ['As', '5s'] }, ['Ks', '9s', '2h'], [['raise', 200], 'call', 'check', ['bet', 130]], 1); assert(['call', 'raise'].includes(a.action));
  assert(/heur/i.test(a.disclaimer));
});
t('tabelas pre-flop: 169 maos e tamanhos', () => {
  const o = [];
  P.POSITIONS.forEach(p => P.SITUATIONS.forEach(s => [100, 30, 18, 10, 4].forEach(x => { const c = P.preflopChart(p, s, x); assert.equal(Object.keys(c).length, 169); assert(c.AA !== 'fold', [p, s, x] + ''); })));
  let last = 0; ['UTG', 'UTG1', 'MP', 'LJ', 'HJ', 'CO', 'BTN'].forEach(p => { const v = P.chartPercent(P.preflopChart(p, 'rfi', 100)); assert(v > last); last = v; o.push(p + ' ' + v.toFixed(0) + '%'); });
  o.push('SB ' + P.chartPercent(P.preflopChart('SB', 'rfi', 100)).toFixed(0) + '%', 'HU ' + P.chartPercent(P.preflopChart('BTN_HU', 'rfi', 100)).toFixed(0) + '%');
  return o.join(', ');
});

try { require('../content/preflop6.js'); } catch (e) { require('./preflop6.js'); }
t('solucao de antes do flop: arvore e conselhos', () => {
  const D = globalThis.PREFLOP6, ks = Object.keys(D.n); assert.deepEqual(D.maos, P.HANDS);
  ks.forEach(k => { const s = P.solved(k); for (let h = 0; h < 169; h++) { const f = s.actions.map(a => a.freq[h]); assert(Math.abs(f.reduce((x, y) => x + y, 0) - 1) < .02 && f.every(x => x >= 0)); assert(Math.min(...s.actions.map(a => a.loss[h])) < .02); } assert(P.solvedHand(k, 'AA').find(x => x.action === 'fold').freq < .01, k); if (k) assert(P.solved(k.slice(0, -1)), k); });
  const pct = ['', 'f', 'ff', 'fff'].map(k => P.solvedPct(k)); assert(pct.every((x, i) => !i || x > pct[i - 1]), pct + '');
  const mesa = (n, eu, c, a) => { const T = P.createTable({ seats: n, stacks: Array(n).fill(10000), sb: 50, bb: 100, bots: Array(n).fill(null), button: 0, rng: P.seededRng(3) }); T.startHand({ holes: { [eu]: c }, button: 0 }); a.forEach(x => T.act(Array.isArray(x) ? { type: x[0], amount: x[1] } : { type: x })); return P.advise(T, eu); };
  let a = mesa(6, 3, ['As', 'Ah'], []); assert.equal(a.method, 'solucao'); assert.equal(a.action, 'raise'); assert.equal(a.amount, 250); assert.equal(P.gradeDecision(a, { type: 'fold' }).grade, 'erro_grave');
  assert.equal(mesa(9, 6, ['As', 'Ah'], ['fold', 'fold', 'fold']).method, 'solucao'); assert.equal(mesa(9, 3, ['As', 'Ah'], []).method, 'heuristica'); assert.equal(mesa(2, 0, ['As', 'Ah'], []).method, 'heuristica');
  assert.equal(mesa(6, 0, ['As', 'Ah'], ['fold', 'fold', 'call']).method, 'heuristica'); assert.equal(mesa(6, 0, ['As', 'Ah'], ['fold', 'fold', ['raise', 600]]).method, 'heuristica');
  a = mesa(6, 2, ['7s', '2h'], ['fold', 'fold', 'fold', ['raise', 250], 'fold']); assert.equal(a.action, 'fold');
  return ks.length + ' situacoes, aberturas ' + pct.map(x => x.toFixed(1)).join(' ') + '%';
});

const HANDS = +process.argv[2] || 6000;
t('simulacao: ' + HANDS + ' maos de bots, fichas conservadas, sem estado ilegal', () => {
  const ids = Object.keys(P.BOT_PROFILES), rng = P.seededRng(2027); let done = 0, acts = 0, sd = 0, side = 0, elim = 0, maxN = 0; const agg = {}; ids.forEach(i => agg[i] = { h: 0, v: 0, p: 0, net: 0 });
  while (done < HANDS) {
    const N = 2 + (rng() * 8 | 0), stacks = Array.from({ length: N }, () => 300 + (rng() * 20000 | 0)), bots = Array.from({ length: N }, () => ids[rng() * ids.length | 0]);
    const T = P.createTable({ seats: N, stacks, sb: 50, bb: 100, ante: rng() < .3 ? 13 : 0, bots, rng }), total = T.totalChips(); maxN = Math.max(maxN, N);
    for (let h = 0; h < 40 && done < HANDS; h++) {
      if (!T.startHand()) { elim++; break; }
      done++; let n = 0;
      while (!T.state.handOver) {
        const L = T.legalActions(), p = T.state.players[L.seat]; assert(!p.folded && !p.out && !p.allIn && p.stack > 0); assert(!L.canRaise || (L.minTo > L.currentBet && L.minTo <= L.maxTo)); assert(L.actions.includes(L.toCall ? 'call' : 'check'));
        const a = T.botAct(); acts++; assert.equal(a.seat, L.seat); assert(!(a.type === 'fold' && !L.toCall));
        assert.equal(T.totalChips(), total); T.state.players.forEach(q => assert(Number.isInteger(q.stack) && q.stack >= 0 && q.bet >= 0)); assert(++n < 300, 'laco');
      }
      const g = T.log, seen = new Set(g.board); Object.values(g.holeCards).forEach(c => c.forEach(x => { assert(!seen.has(x), 'carta repetida'); seen.add(x); }));
      assert.equal(Object.values(g.results).reduce((x, y) => x + y, 0), 0); if (g.showdown.length) { sd++; assert.equal(g.board.length, 5); } if (g.pots.length > 1) side++;
      P.handToText(g, 0);
      g.players.forEach(p => { agg[p.profileId].h++; agg[p.profileId].net += g.results[p.seat] / 100; });
    }
    bots.forEach((b, i) => { const s = T.getStats(i); agg[b].v += s.vpip; agg[b].p += s.pfr; });
  }
  return acts + ' acoes, ' + sd + ' showdowns, ' + side + ' maos com pote paralelo, ' + elim + ' mesas ate sobrar um\n     ' + ids.map(i => i + ': VPIP ' + (100 * agg[i].v / agg[i].h).toFixed(0) + ' PFR ' + (100 * agg[i].p / agg[i].h).toFixed(0) + ' ' + (100 * agg[i].net / agg[i].h).toFixed(0) + ' bb/100').join(' | ');
});
t('fuzz: 5000 maos com acoes legais aleatorias', () => {
  const r = P.seededRng(99); let n = 0;
  while (n < 5000) {
    const N = 2 + (r() * 8 | 0), T = P.createTable({ seats: N, stacks: Array.from({ length: N }, () => 1 + (r() * 3000 | 0)), sb: 50, bb: 100, ante: r() < .5 ? 25 : 0, bots: new Array(N).fill(null), rng: r }), tot = T.totalChips();
    while (n < 5000 && T.startHand()) {
      n++; let g = 0;
      while (!T.state.handOver) { const L = T.legalActions(), a = L.actions[r() * L.actions.length | 0]; T.act({ type: a, amount: L.canRaise ? L.minTo + Math.floor(r() * r() * (L.maxTo - L.minTo + 1)) : 0 }); assert.equal(T.totalChips(), tot); assert(++g < 500); }
      assert.equal(T.log.pots.reduce((s, p) => s + p.amount, 0) + (T.log.uncalled ? T.log.uncalled.amount : 0), T.log.posts.concat(T.log.actions.map(a => ({ amount: a.added }))).reduce((s, x) => s + x.amount, 0));
    }
  }
});
t('conselheiro como jogador contra bots (2000 maos, sem travar)', () => {
  const T = P.createTable({ seats: 6, stack: 10000, bots: ['tag', 'station', 'lag', 'nit', 'recreativo'], rng: P.seededRng(5) }); let net = 0, c = 0; const act = {}; let ms = 0, mx = 0;
  for (let h = 0; h < 2000; h++) {
    T.state.players.forEach(p => { if (p.stack < 10000) T.rebuy(p.seat, 10000 - p.stack); });
    T.startHand(); T.runBots();
    while (!T.state.handOver) { const s = process.hrtime.bigint(), a = P.advise(T, 0, { iterations: 800 }), d = Number(process.hrtime.bigint() - s) / 1e6; ms += d; mx = Math.max(mx, d); const g = P.gradeDecision(a, { type: a.action, amount: a.amount }); assert.equal(g.grade, 'excelente'); act[a.action] = (act[a.action] || 0) + 1; c++; T.act({ type: a.action, amount: a.amount }); T.runBots(); }
    net += T.log.results[0];
  }
  return c + ' decisoes, ' + JSON.stringify(act) + ', ' + (net / 100 / 20).toFixed(1) + ' bb/100 (amostra pequena), conselho medio ' + (ms / c).toFixed(1) + ' ms, max ' + mx.toFixed(0) + ' ms';
});
console.log('\n' + ok + ' passaram, ' + bad + ' falharam'); process.exit(bad ? 1 : 0);
