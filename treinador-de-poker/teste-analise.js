'use strict';
const assert = require('assert'), P = require('./analysis.js');
let ok = 0, bad = 0;
const T = (n, f) => { try { f(); ok++; console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.message); } };
const eq = assert.deepStrictEqual, R = P.parse(P.sampleHistory), by = n => R.hands[n - 1], S = P.stats(R.hands);
const one = t => { const r = P.parse(t); assert(r.hands.length === 1, JSON.stringify(r.errors)); return r.hands[0]; };
const nd = s => [s.num, s.den];

T('amostra: 14 mãos, sem erros nem avisos, rótulo FICTÍCIA', () => { eq(R.errors, []); eq(R.hands.length, 14); eq(R.site, 'PokerStars'); eq(R.hands.flatMap(h => h.warnings), []); assert(/FICTÍCIA/.test(P.sampleHistory)); });
T('campos da mão 1', () => { const h = by(1); eq([h.id, h.format, h.currency, h.blinds, h.button, h.heroPosition, h.heroCards, h.board, h.rake, h.date, h.timezone],
  ['900000000001', 'cash', 'USD', { sb: .05, bb: .1 }, 1, 'BTN', ['Ah', 'Kd'], ['Kc', '7d', '2s', '9h'], .05, '2026-12-01T20:11:00', 'ET']);
  eq(h.actions.turn.map(a => [a.type, a.amount, a.potBefore]), [['check', 0, 1.05], ['bet', .6, 1.05], ['fold', 0, 1.65]]); });
T('posições do herói nas 14 mãos', () => eq(R.hands.map(h => h.heroPosition), ['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN', 'BB']));
T('aposta não paga é devolvida', () => { eq(by(1).uncalled, [{ player: 'HeroFicticio', amount: .6 }]); eq(by(1).results.HeroFicticio, { invested: .5, collected: 1, net: .5 }); });
T('side pot com 3 all-ins', () => { const h = by(11); eq(h.results.HeroFicticio, { invested: 6, collected: 5.8, net: -.2 }); eq(h.results.Ficticio6.net, 5.75); eq(h.results.Ficticio5.net, -6); eq(h.showdownPlayers.length, 3); });
T('resultado líquido em bb (conferido à mão)', () => eq(R.hands.map(h => h.heroNetBB), [5, -.5, .5, 16.7, -2.5, -2.5, -1, -38.5, 56.8, 0, -2, -14, 10, -1]));
T('soma zero: líquidos + rake = 0 em cada mão', () => R.hands.forEach(h => assert(Math.abs(Object.values(h.results).reduce((a, r) => a + r.net, 0) + h.rake) < .001, h.id)));
T('estatísticas (contagem manual)', () => eq({ vpip: nd(S.vpip), pfr: nd(S.pfr), rfi: nd(S.rfi), limp: nd(S.openLimp), b3: nd(S.threeBet), f3: nd(S.foldTo3Bet), steal: nd(S.foldBBvsSteal), cf: nd(S.cbetFlop), ct: nd(S.cbetTurn), fc: nd(S.foldToCbet), wt: nd(S.wtsd), ws: nd(S.wsd), af: [S.aggressionFactor.num, S.aggressionFactor.den, S.aggressionFactor.value] },
  { vpip: [10, 13], pfr: [7, 13], rfi: [4, 6], limp: [1, 6], b3: [2, 6], f3: [1, 2], steal: [1, 2], cf: [3, 4], ct: [2, 3], fc: [1, 3], wt: [4, 9], ws: [3, 4], af: [8, 4, 2] }));
T('bb/100 e agrupamentos', () => { eq(S.bb100, 192.86); eq([S.byPosition.BTN.hands, S.byPosition.BTN.netBB, S.byPosition.BB.netBB], [3, 14, 56.3]); eq([S.byStartingHand.AA.netBB, S.byStartingHand.AKo.hands], [-38.5, 1]); });
T('intervalo: valores [1,-1,1,-1] e casos extremos', () => { const w = P.winrate([1, -1, 1, -1]); eq(w.bb100, 0); eq(w.sdPer100, 11.55); assert(Math.abs(w.ci95.halfWidth - 183.7) < 0.1, String(w.ci95.halfWidth)); assert(/pouco confiável/.test(w.reading)); eq(P.winrate([]).bb100, null); eq(P.winrate([1]).ci95, null); });
T('intervalo: conclusivo x inconclusivo com 10.000 mãos', () => { const a = P.winrate(Array.from({ length: 10000 }, (_, i) => i % 2 ? 1.2 : -1)); assert(a.conclusive && a.ci95.low > 0); const b = P.winrate(Array.from({ length: 10000 }, (_, i) => i % 2 ? 8.02 : -8)); assert(!b.conclusive && /inclui o zero/.test(b.reading)); });
T('leaks: amostra pequena não acusa erro', () => { const l = P.leaks(S, R.hands); eq(l.map(x => x.id), ['amostra-insuficiente']); assert(/VPIP 10\/13/.test(l[0].evidence)); });
T('leaks: amostra adequada acusa, com referência rotulada', () => {
  const many = []; for (let i = 0; i < 40; i++) R.hands.forEach(h => many.push(Object.assign({}, h, { id: h.id + '-' + i })));
  const l = P.leaks(P.stats(many), many), v = l.find(x => x.id === 'vpip-alto'); assert(v && v.severity === 'alta' && /APROXIMADA/.test(v.evidence) && v.handIds.length);
  l.forEach(x => eq(Object.keys(x), ['id', 'severity', 'title', 'evidence', 'explanation', 'howToFix', 'drill', 'handIds'])); });
T('review: pot odds e outs', () => { const r = P.reviewHand(by(8)), c = r.streets[2].comments[1]; eq(c.equityNeeded, 25.6); // 2,00/(5,80+2,00)
  const i = P.handInfo(['Jc', 'Tc'], ['9c', '8d', '3c']); eq([i.outs, i.unseen], [15, 47]); });
T('review não muda com resultado, showdown ou cartas futuras', () => { R.hands.forEach(h => { const g = JSON.parse(JSON.stringify(h)); Object.values(g.results).forEach(x => { x.net = -999; x.collected = 0; }); g.heroNet = g.heroNetBB = -999; g.shown = {}; g.showdown = false; g.raw = ''; eq(P.reviewHand(g), P.reviewHand(h)); });
  const g = JSON.parse(JSON.stringify(by(4))); g.board[4] = '2d'; eq(P.reviewHand(g).streets.slice(0, 3), P.reviewHand(by(4)).streets.slice(0, 3)); });
T('review: call curto usa só o pote que o herói pode ganhar', () => { const h = one(`PokerStars Hand #77: Hold'em No Limit ($1/$2 USD) - 2026/01/01 1:02:03 ET
Table 'x' 2-max Seat #1 is the button
Seat 1: Vil: ao ($100 in chips)
Seat 2: H ($10 in chips)
Vil: ao: posts small blind $1
H: posts big blind $2
*** HOLE CARDS ***
Dealt to H [As Ad]
Vil: ao: raises $98 to $100 and is all-in
H: calls $8 and is all-in
Uncalled bet ($90) returned to Vil: ao
*** FLOP *** [2c 3c 4d]
*** TURN *** [2c 3c 4d] [9h]
*** RIVER *** [2c 3c 4d 9h] [Kh]
*** SHOW DOWN ***
H: shows [As Ad] (a pair of Aces)
Vil: ao: mucks hand
H collected $19 from pot
*** SUMMARY ***
Total pot $20 | Rake $1`); eq(h.actions.preflop[1].potOddsPot, 12); eq(h.actions.preflop[1].toCall, 8); eq([h.heroNet, h.heroPosition], [9, 'BB']); });

const TOUR = `PokerStars Hand #500: Tournament #321, $4.60+$0.40 USD Hold'em No Limit - Level IV (50/100) - 2026/02/03 21:00:00 BRT [2026/02/03 19:00:00 ET]
Table '321 5' 9-max Seat #2 is the button
Seat 1: Heroi (1500 in chips, $2.50 bounty)
Seat 2: B b (2,500 in chips)
Seat 5: C (800 in chips) is sitting out
Seat 6: D (900 in chips) out of hand (moved from another table into small blind)
Heroi: posts the ante 10
B b: posts the ante 10
C: posts the ante 10
C: posts small blind 50
Heroi: posts big blind 100
*** HOLE CARDS ***
Dealt to Heroi [2c 2d]
B b: raises 100 to 200
B b said, "Heroi: folds"
C: folds
Heroi: calls 100
*** FLOP *** [2h 5d 9s]
Heroi: checks
B b: bets 200
Heroi: raises 200 to 400
B b: folds
Uncalled bet (200) returned to Heroi
Heroi collected 880 from pot
Heroi: doesn't show hand
*** SUMMARY ***
Total pot 880 | Rake 0
Board [2h 5d 9s]`;
T('torneio PokerStars: antes, bounty, chat, assento fora da mão', () => { const h = one(TOUR); eq([h.format, h.tournamentId, h.currency, h.ante, h.players, h.heroPosition, h.heroNet, h.heroNetBB, h.timezone], ['tournament', '321', 'CHIPS', 10, 3, 'BB', 470, 4.7, 'BRT']); eq(nd(P.stats([h]).foldToCbet), [0, 1]); });
T('blind morto não conta como aposta viva', () => { const t = TOUR.replace('C: posts small blind 50', 'C: posts small & big blinds 150').replace('C: folds', 'C: calls 100').replace('B b: bets 200', 'C: checks\nB b: bets 200').replace('B b: folds', 'C: folds\nB b: folds').replace('collected 880', 'collected 1080').replace('pot 880', 'pot 1080'); const h = one(t); eq(h.results.C.invested, 260); eq(h.actions.preflop[1].toCall, 100); });

const GG = `Poker Hand #RC123: Hold'em No Limit ($0.05/$0.10) - 2026/03/04 10:11:12
Table 'RushAndCash1' 6-max Seat #1 is the button
Seat 1: a1b2 ($10 in chips)
Seat 2: Hero ($12.5 in chips)
Seat 3: c3d4 ($8 in chips)
Hero: posts small blind $0.05
c3d4: posts big blind $0.1
*** HOLE CARDS ***
Dealt to a1b2 
Dealt to Hero [As Kd]
Dealt to c3d4 
a1b2: folds
Hero: raises $0.2 to $0.3
c3d4: calls $0.2
*** FLOP *** [Ah 7c 2d]
Hero: bets $0.2
c3d4: folds
Uncalled bet ($0.2) returned to Hero
*** SHOWDOWN ***
Hero collected $0.56 from pot
*** SUMMARY ***
Total pot $0.6 | Rake $0.03 | Jackpot $0.01 | Bingo $0 | Fortune $0 | Tax $0
Board [Ah 7c 2d]
Seat 1: a1b2 (button) folded before Flop (didn't bet)`;
T('GGPoker cash: jackpot e SHOWDOWN sem adversário', () => { const h = one(GG); eq([h.site, h.id, h.heroNet, h.rake, h.fees, h.showdown], ['GGPoker', 'RC123', .26, .03, .01, false]); eq(nd(P.stats([h]).wtsd), [0, 1]); });
T('GGPoker torneio', () => { const h = one(GG.replace("#RC123: Hold'em No Limit ($0.05/$0.10)", "#TM9: Tournament #55, Bounty $5 Hold'em No Limit - Level7(100/200(25))").replace(/\| Rake.*/, '| Rake 0').replace(/\$/g, '').replace(/collected 0.56/, 'collected 0.6')); eq([h.format, h.blinds, h.ante, h.level], ['tournament', { sb: 100, bb: 200 }, 25, '7']); });
T('GGPoker run it twice', () => { const h = one(`Poker Hand #HD9: Hold'em No Limit ($1/$2) - 2026/03/04 10:11:12
Table 'x' 6-max Seat #1 is the button
Seat 1: Hero ($20 in chips)
Seat 2: v ($20 in chips)
Hero: posts small blind $1
v: posts big blind $2
*** HOLE CARDS ***
Dealt to Hero [As Kd]
Hero: raises $18 to $20 and is all-in
v: calls $18 and is all-in
*** FIRST FLOP *** [Ah 7c 2d]
*** FIRST TURN *** [Ah 7c 2d] [3d]
*** FIRST RIVER *** [Ah 7c 2d 3d] [4h]
*** SECOND FLOP *** [Qh Qc 2s]
*** SECOND TURN *** [Qh Qc 2s] [3h]
*** SECOND RIVER *** [Qh Qc 2s 3h] [5h]
*** FIRST SHOWDOWN ***
Hero collected $19.5 from pot
*** SECOND SHOWDOWN ***
v collected $19.5 from pot
*** SUMMARY ***
Total pot $40 | Rake $1
Hand was run two times`); eq([h.board.length, h.extraBoards.length, h.heroNet, h.heroPosition], [5, 1, -.5, 'BTN']); });

T('BB curto não reduz o preço dos demais', () => { const t = TOUR.replace('Heroi (1500', 'Heroi (50').replace('Heroi: posts big blind 100', 'Heroi: posts big blind 40 and is all-in').split('*** HOLE')[0] + `*** HOLE CARDS ***
Dealt to Heroi [2c 2d]
B b: calls 100
C: folds
Uncalled bet (50) returned to B b
*** SHOW DOWN ***
Heroi collected 150 from main pot
B b collected 20 from side pot
*** SUMMARY ***
Total pot 170 Main pot 150. Side pot 20. | Rake 0`; const h = one(t); eq(h.actions.preflop[0].toCall, 100); eq(h.heroNet, 100); eq(P.stats([h]).vpip.den, 0); });
const H1 = P.sampleHistory.split('\n\n\n')[0].split('\n').slice(2).join('\n');
T('malformado: nada some em silêncio', () => {
  const omaha = H1.replace("Hold'em No Limit", 'Omaha Pot Limit').replace('#9000000000', '#8000000000');
  const r = P.parse(['lixo inicial', H1, H1, H1.split('\n').slice(0, 14).join('\n').replace('#9', '#7'), omaha, H1.replace('#9', '#6').replace('collected $1 ', 'collected $9 '),
    H1.replace('#9', '#5').replace('F', 'F').replace('Ficticio4: folds', 'Ficticio4: dança'), 'Mão PokerStars #123: qualquer coisa', 'Winamax Poker - CashGame - HandId: #1-2-3', H1.replace('#9', '#4').replace('[Kc 7d 2s]\n', '[Kc 7x 2s]\n')].join('\n\n\n'));
  eq(r.hands.length, 1); eq(r.errors.length, 9);
  [/fora de qualquer/, /duplicada/, /incompleta/, /modalidade/, /não fecham/, /não reconhecida/, /português/, /./, /carta inválida/].forEach((re, i) => assert(re.test(r.errors[i].reason), i + ': ' + r.errors[i].reason));
  assert(r.errors.every(e => e.line > 0 && e.snippet)); });
T('entrada vazia ou de tipo errado', () => [undefined, null, '', '  \n', 42, {}].forEach(x => { const r = P.parse(x); eq([r.hands.length, r.errors.length], [0, 1]); }));
T('stats/leaks com zero mãos', () => { const s = P.stats([]); eq([s.sampleSize, s.bb100, s.vpip.pct], [0, null, null]); eq(P.leaks(s, []).length, 1); });
T('CRLF e BOM', () => eq(P.parse('\uFEFF' + H1.replace(/\n/g, '\r\n')).hands.length, 1));
T('registerRoom', () => { P.registerRoom({ site: 'Teste', isHeader: l => /^TESTE #/.test(l), parseHand: l => ({ site: 'Teste', id: l[0].slice(7) }) }); eq(P.parse('TESTE #1').hands[0].id, '1'); });
T('carrega como script de navegador', () => { const vm = require('vm'), c = {}; vm.createContext(c); vm.runInContext(require('fs').readFileSync(__dirname + '/analysis.js', 'utf8'), c); eq(vm.runInContext('PokerAnalysis.parse(PokerAnalysis.sampleHistory).hands.length', c), 14); });
console.log(`\n${ok} passaram, ${bad} falharam`); process.exit(bad ? 1 : 0);
