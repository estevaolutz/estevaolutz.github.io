/*
 * PokerEngine - motor de No-Limit Texas Hold'em com fichas ficticias (treinador).
 * Script unico, sem dependencias. Navegador: window.PokerEngine. Node: module.exports.
 * Antes do flop, mesa de 6 e 100 bb: solucao calculada (preflop6.js). No resto, os conselhos sao HEURISTICOS.
 */
(function (root) {
'use strict';

/* ================= 1. CARTAS ================= */
var RANKS = '23456789TJQKA', SUITS = 'cdhs';
var RN_S = ['Dois', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove', 'Dez', 'Valete', 'Dama', 'Rei', 'Ás'];
var RN_P = ['Dois', 'Três', 'Quatros', 'Cincos', 'Seis', 'Setes', 'Oitos', 'Noves', 'Dez', 'Valetes', 'Damas', 'Reis', 'Ases'];
var ART = ['o', 'o', 'o', 'o', 'o', 'o', 'o', 'o', 'o', 'o', 'a', 'o', 'o'];

function toId(c) {
  if (typeof c === 'number') return c;
  if (typeof c !== 'string' || c.length !== 2) throw new Error('Carta inválida: ' + c);
  var r = RANKS.indexOf(c[0].toUpperCase()), s = SUITS.indexOf(c[1].toLowerCase());
  if (r < 0 || s < 0) throw new Error('Carta inválida: ' + c);
  return r * 4 + s;
}
function toStr(i) { return RANKS[i >> 2] + SUITS[i & 3]; }
function toIds(a) {
  var ids = (a || []).map(toId), seen = {};
  ids.forEach(function (i) { if (seen[i]) throw new Error('Carta repetida: ' + toStr(i)); seen[i] = 1; });
  return ids;
}
function seededRng(seed) { // mulberry32
  var a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

/* ================= 2. AVALIADOR ================= */
var POP = new Uint8Array(8192), STR = new Int8Array(8192), SDRAW = new Uint16Array(8192);
(function () {
  var m, h, r;
  for (m = 1; m < 8192; m++) POP[m] = POP[m >> 1] + (m & 1);
  for (m = 0; m < 8192; m++) {
    STR[m] = -1;
    for (h = 12; h >= 4; h--) if (((m >> (h - 4)) & 31) === 31) { STR[m] = h; break; }
    if (STR[m] < 0 && (m & 0x100F) === 0x100F) STR[m] = 3;
  }
  for (m = 0; m < 8192; m++) if (STR[m] < 0) // bits = valores que completariam uma sequencia
    for (r = 0; r < 13; r++) if (!((m >> r) & 1) && STR[m | (1 << r)] >= 0) SDRAW[m] |= 1 << r;
})();
function hi(m) { return 31 - Math.clz32(m); }
function kick(m, n, score) { // acrescenta n valores mais altos
  while (n-- > 0) { var b = hi(m); score = score * 16 + b; m ^= 1 << b; }
  return score;
}
/* categorias: 1 carta alta ... 9 straight flush. score = base 16 com 6 digitos */
function evalIds(c, n) {
  var s = [0, 0, 0, 0], i, x, y;
  for (i = 0; i < n; i++) s[c[i] & 3] |= 1 << (c[i] >> 2);
  return evalMasks(s[0], s[1], s[2], s[3]);
}
function evalMasks(a, b, c, d) {
  var m = a | b | c | d, f = POP[a] > 4 ? a : POP[b] > 4 ? b : POP[c] > 4 ? c : POP[d] > 4 ? d : 0, x, y;
  if (f && STR[f] >= 0) return (9 * 16 + STR[f]) * 65536;
  var q = a & b & c & d;
  if (q) { x = hi(q); return kick(m ^ (1 << x), 1, 8 * 16 + x) * 4096; }
  var ab = a & b, cd = c & d, t = (ab & (c | d)) | (cd & (a | b)), p = ab | cd | ((a | b) & (c | d));
  if (t) { x = hi(t); y = p & ~(1 << x); if (y) return ((7 * 16 + x) * 16 + hi(y)) * 4096; }
  if (f) return kick(f, 5, 6);
  if (STR[m] >= 0) return (5 * 16 + STR[m]) * 65536;
  if (t) return kick(m ^ (1 << x), 2, 4 * 16 + x) * 256;
  if (p) {
    x = hi(p); y = p ^ (1 << x);
    if (y) { y = hi(y); return kick(m & ~(1 << x) & ~(1 << y), 1, (3 * 16 + x) * 16 + y) * 256; }
    return kick(m ^ (1 << x), 3, 2 * 16 + x) * 16;
  }
  return kick(m, 5, 1);
}
var CATS = ['', 'Carta alta', 'Um par', 'Dois pares', 'Trinca', 'Sequência', 'Flush', 'Full house', 'Quadra', 'Straight flush'];
function catOf(score) { return Math.floor(score / 1048576); }
function handName(score) {
  var c = catOf(score), a = (score >> 16) & 15, b = (score >> 12) & 15;
  switch (c) {
    case 9: return a === 12 ? 'Royal flush' : 'Straight flush até ' + ART[a] + ' ' + RN_S[a];
    case 8: return 'Quadra de ' + RN_P[a];
    case 7: return 'Full house, ' + RN_P[a] + ' com ' + RN_P[b];
    case 6: return 'Flush, ' + RN_S[a] + ' na ponta';
    case 5: return 'Sequência até ' + ART[a] + ' ' + RN_S[a];
    case 4: return 'Trinca de ' + RN_P[a];
    case 3: return 'Dois pares, ' + RN_P[a] + ' e ' + RN_P[b];
    case 2: return 'Par de ' + RN_P[a];
    default: return 'Carta alta, ' + RN_S[a];
  }
}
function evaluate(cards) {
  if (!cards || cards.length < 5 || cards.length > 7) throw new Error('evaluate precisa de 5 a 7 cartas');
  var ids = toIds(cards), s = evalIds(ids, ids.length);
  return { score: s, name: handName(s), category: catOf(s), categoryName: CATS[catOf(s)] };
}

/* ================= 3. RANGES ================= */
var HANDS = [], HIDX = {}, CLASS = [], CLASSOF = new Int16Array(64 * 64); // matriz 13x13 linha a linha, A primeiro
(function () {
  for (var i = 0; i < 13; i++) for (var j = 0; j < 13; j++) {
    var a = RANKS[12 - i], b = RANKS[12 - j];
    HANDS.push(i === j ? a + a : i < j ? a + b + 's' : b + a + 'o');
  }
  HANDS.forEach(function (h, k) { HIDX[h] = k; CLASS.push([]); });
  for (var x = 1; x < 52; x++) for (var y = 0; y < x; y++) {
    var rx = x >> 2, ry = y >> 2, su = (x & 3) === (y & 3);
    var k = HIDX[rx === ry ? RANKS[rx] + RANKS[ry] : RANKS[rx] + RANKS[ry] + (su ? 's' : 'o')];
    CLASS[k].push(x * 64 + y); CLASSOF[x * 64 + y] = CLASSOF[y * 64 + x] = k;
  }
})();
function handClass(c1, c2) { return HANDS[CLASSOF[toId(c1) * 64 + toId(c2)]]; }
function parseHands(str) { // -> indices das 169 maos
  var out = {}, bad = function (t) { throw new Error('Range inválido: "' + t + '"'); };
  String(str).split(',').forEach(function (raw) {
    var t = raw.trim(); if (!t) return;
    if (/^(random|any|100%|\*)$/i.test(t)) { for (var z = 0; z < 169; z++) out[z] = 1; return; }
    var pc = /^(?:top)?\s*(\d+(?:\.\d+)?)%$/i.exec(t);
    if (pc) { for (var w = 0; w < 169; w++) if (PCT[w] <= +pc[1]) out[w] = 1; return; }
    var m = /^([2-9TJQKA])([2-9TJQKA])([so]?)(\+?)(?:-([2-9TJQKA])([2-9TJQKA])([so]?))?$/i.exec(t);
    if (!m) bad(t);
    var a = RANKS.indexOf(m[1].toUpperCase()), b = RANKS.indexOf(m[2].toUpperCase()), sfx = m[3].toLowerCase();
    if (m[4] && m[5]) bad(t);
    if (a < b) { var q = a; a = b; b = q; }
    var add = function (x, y) {
      if (x === y) out[HIDX[RANKS[x] + RANKS[x]]] = 1;
      else (sfx ? [sfx] : ['s', 'o']).forEach(function (s) { out[HIDX[RANKS[x] + RANKS[y] + s]] = 1; });
    };
    if (a === b && sfx) bad(t);
    var r;
    if (m[5]) {
      var c = RANKS.indexOf(m[5].toUpperCase()), d = RANKS.indexOf(m[6].toUpperCase());
      if (c < d) { q = c; c = d; d = q; }
      if (m[7].toLowerCase() !== sfx) bad(t);
      if (a === b) { if (c !== d) bad(t); for (r = Math.min(a, c); r <= Math.max(a, c); r++) add(r, r); }
      else { if (c !== a) bad(t); for (r = Math.min(b, d); r <= Math.max(b, d); r++) add(a, r); }
    } else if (m[4]) {
      if (a === b) for (r = a; r < 13; r++) add(r, r); else for (r = b; r < a; r++) add(a, r);
    } else add(a, b);
  });
  return Object.keys(out).map(Number);
}
function classesToCombos(list) { var o = []; list.forEach(function (k) { o = o.concat(CLASS[k]); }); return o; }
/* '22+,A2s+,KTo+' -> [['As','Ah'], ...] */
function parseRange(str) { return classesToCombos(parseHands(str)).map(function (p) { return [toStr(p >> 6), toStr(p & 63)]; }); }
function packRange(r) {
  if (r == null) return ALL;
  if (typeof r === 'string') return classesToCombos(parseHands(r));
  return r.map(function (c) { return typeof c === 'number' ? c : toId(c[0]) * 64 + toId(c[1]); });
}

/* ================= 4. DADOS (gerados por gen-data.js) =================
 * order: 169 maos da melhor para a pior. push[k]/call[k]: maior stack efetivo (bb, base 36, ate 20)
 * em que a mao da all-in com k jogadores atras / em que o BB paga esse all-in.
 * Equilibrio aproximado em chipEV, stacks iguais, sem ante, ignorando pagadores multiplos. */
var DATA = /*DATA*/{"order":[0,14,28,42,56,1,2,13,70,3,26,84,4,39,98,15,5,52,16,112,6,7,17,27,65,126,8,9,29,10,40,78,11,30,18,12,140,91,53,43,19,117,104,41,20,31,154,130,44,57,21,143,22,54,32,156,66,23,45,58,168,24,55,71,25,33,34,79,46,35,59,85,72,67,92,36,68,105,69,37,47,99,48,118,38,86,60,80,73,49,131,81,82,50,83,144,113,51,61,100,93,87,157,74,106,62,127,63,94,119,95,97,96,114,64,132,75,101,88,76,145,107,128,111,158,141,120,110,77,108,109,115,89,133,102,90,146,125,129,121,159,142,124,123,155,122,134,103,116,139,147,160,138,137,135,136,148,152,153,161,151,149,150,162,165,166,167,164,163],"push":{"1":"kkkkkkkkkkkkkkkkkkkkkkkkkjkkkkkkkkkkeeckkkkkkkkjgea8kkkkkkkkkda75kkkkkkkkke743kiccjkkkkj722kfa89aekkkb22kf96546akkg72ke8643327kkc2kd75322222k71kc753221111k1kb7432111111k","2":"kkkkkkkkkkkkkkkkkkkhhb8876kkkkkkh775433kkkkkkj733332kihikkkc32222k8658kkf22222i74333kha2222g633222kd2221e6322222k8211g53222221k211e432221111k11c4322111111k1c42221111100k","3":"kkkkkkkifhhddkkkkkke765544kkkkkj8333333kkfkkj9333222khabkke322222e5433kf322222c43322k722222a432222k2222194322222k2221a32222222k2219322221111k2183222111111k1732221111111f","4":"kkkkkkgdbcb99kkkkkg5544333kgkkje4333332keakkd3322222g954kf9322222a4333ka322222943222k3222227332222k2222163222222k2221732222222i2216322221111f2153222111111d1532221111111b","5":"kkkkkgda89866kkkkhb4443333kckhea3333322k94kf93322222d543kb332222284333k3322222733222k3222226322222g2222153222222g2221532222222d2225322221112b2143222111111a14322211111118","6":"kkkkic9767655kkkhd54333333k9kcb43333222h64kc33322222a433k4332222273333k3322222633222h3222225322222d2222143222222c2221432222222b222432222111292143222111111714222211111116","7":"kkkjfa7655554kkgda43333333j7ka833333222e53k9333222228433k4332222263332i3222222533222f3222225322222b2222143222222a22214322222229222432222111272143222111111614222211111115","8":"kkkhd86555444kkea843333333h6k8533333222b43k5332222227433k3332222253332g3222222533222d3222224322222a2222143222222922214322222227222432222111262133222111111513222211111114"},"call":{"1":"kkkkkkkkkkkkkkkkkkkhfedcbakkkkkfdaa9877kkjkida876655kkfckb9765544khb98k8654443kd9765k654433kc86554k54433kb754444k4433ka6543333k443i964333333k33g8543322333k3f85433222222f","2":"kkkkkkkhggedckkkkgb8877666kkkeb87555554kf9k976544444kb87k76544443j8655k6544433g65444k554433e644444k54433c6433344k5443b54333334k543a543333333j4395433333333f3843333323332c","3":"kkkkigddbbba9kkheb87666555kdka976555444ka7k865544444g865k65544443d6544k6544333b54444k5544339543444k5443384433334i5443843333333g4438433333333d4374333333333b37433332223329","4":"kkkheba999887kkda865555544kak8765444444g86k765444443c655k65544333a5444k5544333844444j5544337433344g5443374333334e5443743333333c4436433333333a4364333333333936333332223328","5":"kkkeb98877766kka8765554444h8k7655444444c65k655444443a555k6554433384444j5544333744444f5544336433344d5443354333334b4433643333333a443543333333394353333333333835333332223327","6":"kkhc987766665kk97655544444e7k6655444444a65k6554444438555k5544433374444g5544333644444d5444335433344b5443354333334a44335433333338443533333333373353333333333735333332223326","7":"kkfa876666555kk87655544444c6k6655444443955k6554444337555k5544433364444f5544333544444c5443335433344a5443354333334844335433333337443533333333373343333333333634333332223326","8":"kkd9866655555kk76654444444b6k6554444443855k6544444336545i5544433364444d5444333544444b544333543334494443354333334844335333333337443433333333363343333333333634333332223326"}}/*END*/;
var PCT = new Float64Array(169), ALL = [], ORDER = [];
(function () {
  ORDER = DATA.order.length ? DATA.order : HANDS.map(function (_, i) { return i; });
  var c = 0;
  ORDER.forEach(function (k) { c += CLASS[k].length; PCT[k] = c / 13.26; ALL = ALL.concat(CLASS[k]); });
})();
var winCache = {};
function pctWindow(lo, hiP) { // combos entre os percentis lo e hiP
  lo = Math.max(0, Math.round(lo)); hiP = Math.max(lo + 1, Math.min(100, Math.round(hiP)));
  var key = lo + '-' + hiP;
  if (!winCache[key]) {
    var l = ORDER.filter(function (k) { return PCT[k] > lo && PCT[k] - CLASS[k].length / 13.26 < hiP; });
    winCache[key] = classesToCombos(l);
  }
  return winCache[key];
}

/* ================= 5. EQUIDADE ================= */
function eqIds(hero, board, ranges, iters, rng) {
  var used = new Uint8Array(52), i, j, k, nv = ranges.length;
  hero.concat(board).forEach(function (c) { used[c] = 1; });
  var rs = ranges.map(function (r) {
    var f = r.filter(function (p) { return !used[p >> 6] && !used[p & 63]; });
    return f.length ? f : ALL.filter(function (p) { return !used[p >> 6] && !used[p & 63]; });
  });
  var win = 0, tie = 0, eq = 0, n = 0, need = 5 - board.length, b = [0, 0, 0, 0];
  board.forEach(function (c) { b[c & 3] |= 1 << (c >> 2); });
  function sc(c1, c2) {
    var s0 = m[0], s1 = m[1], s2 = m[2], s3 = m[3];
    switch (c1 & 3) { case 0: s0 |= 1 << (c1 >> 2); break; case 1: s1 |= 1 << (c1 >> 2); break; case 2: s2 |= 1 << (c1 >> 2); break; default: s3 |= 1 << (c1 >> 2); }
    switch (c2 & 3) { case 0: s0 |= 1 << (c2 >> 2); break; case 1: s1 |= 1 << (c2 >> 2); break; case 2: s2 |= 1 << (c2 >> 2); break; default: s3 |= 1 << (c2 >> 2); }
    return evalMasks(s0, s1, s2, s3);
  }
  var m = b.slice();
  if (nv === 1 && need === 0) { // river: exato
    var h0 = sc(hero[0], hero[1]);
    rs[0].forEach(function (p) { var v = sc(p >> 6, p & 63); n++; if (h0 > v) { win++; eq++; } else if (h0 === v) { tie++; eq += 0.5; } });
    return { win: win / n, tie: tie / n, equity: eq / n, iterations: n, exact: true };
  }
  var hand = new Int32Array(nv), stamp = new Int32Array(52), st = 0, tries = 0, maxTries = iters * 40;
  while (n < iters && tries++ < maxTries) {
    st++; var ok = true;
    for (i = 0; i < nv; i++) {
      var p = rs[i][(rng() * rs[i].length) | 0], x = p >> 6, y = p & 63;
      if (stamp[x] === st || stamp[y] === st) { ok = false; break; }
      stamp[x] = stamp[y] = st; hand[i] = p;
    }
    if (!ok) continue;
    m[0] = b[0]; m[1] = b[1]; m[2] = b[2]; m[3] = b[3];
    for (j = 0; j < need;) { k = (rng() * 52) | 0; if (used[k] || stamp[k] === st) continue; stamp[k] = st; m[k & 3] |= 1 << (k >> 2); j++; }
    var hs = sc(hero[0], hero[1]), same = 1, lose = false;
    for (i = 0; i < nv; i++) { var vs = sc(hand[i] >> 6, hand[i] & 63); if (vs > hs) { lose = true; break; } if (vs === hs) same++; }
    n++;
    if (!lose) { if (same === 1) { win++; eq++; } else { tie++; eq += 1 / same; } }
  }
  if (!n) return eqIds(hero, board, ranges.map(function () { return ALL; }), iters, rng);
  return { win: win / n, tie: tie / n, equity: eq / n, iterations: n, exact: false };
}
/* villainRanges: strings, listas de combos, ou null (mao aleatoria). Um numero N = N maos aleatorias. */
function equity(heroCards, board, villainRanges, iterations, rng) {
  var h = toIds(heroCards), b = toIds(board || []);
  if (h.length !== 2) throw new Error('equity precisa de 2 cartas do herói');
  if (b.length > 5) throw new Error('O board tem no máximo 5 cartas');
  toIds(h.concat(b));
  if (typeof villainRanges === 'number') villainRanges = new Array(villainRanges).fill(null);
  if (!villainRanges || !villainRanges.length) villainRanges = [null];
  return eqIds(h, b, villainRanges.map(packRange), iterations || 5000, rng || Math.random);
}

/* ================= 6. TABELAS PRE-FLOP ================= */
var RFI = {
  UTG: '66+,A9s+,A5s-A4s,KTs+,QTs+,JTs,T9s,AJo+,KQo',
  UTG1: '55+,A8s+,A5s-A3s,KTs+,QTs+,J9s+,T9s,98s,AJo+,KQo',
  MP: '44+,A7s+,A5s-A2s,K9s+,QTs+,J9s+,T9s,98s,87s,ATo+,KQo',
  LJ: '33+,A2s+,K8s+,Q9s+,J9s+,T9s,98s,87s,76s,ATo+,KJo+',
  HJ: '22+,A2s+,K6s+,Q9s+,J9s+,T8s+,97s+,87s,76s,65s,ATo+,KTo+,QJo',
  CO: '22+,A2s+,K3s+,Q6s+,J8s+,T7s+,97s+,86s+,76s,65s,54s,A8o+,A5o,KTo+,QTo+,JTo',
  BTN: '22+,A2s+,K2s+,Q2s+,J4s+,T6s+,96s+,85s+,75s+,64s+,53s+,A2o+,K8o+,Q9o+,J9o+,T8o+,98o',
  SB: '22+,A2s+,K2s+,Q4s+,J6s+,T6s+,96s+,86s+,75s+,65s,54s,A2o+,K8o+,Q9o+,J9o+,T9o',
  BTN_HU: '22+,A2s+,K2s+,Q2s+,J2s+,T2s+,94s+,84s+,74s+,63s+,53s+,43s,A2o+,K2o+,Q3o+,J6o+,T6o+,96o+,86o+,76o'
};
var BEHIND = { UTG: 8, UTG1: 7, MP: 6, LJ: 5, HJ: 4, CO: 3, BTN: 2, SB: 1, BTN_HU: 1 };
var OGROUP = { UTG: 'EP', UTG1: 'EP', MP: 'EP', LJ: 'MP', HJ: 'MP', CO: 'CO', BTN: 'BTN', SB: 'SB', BB: 'SB', BB_HU: 'SB', BTN_HU: 'HU' };
var VSR = { // [re-aumento, pagar]
  IP: {
    EP: ['QQ+,AKs,AKo,A5s', '66-JJ,ATs-AQs,KJs-KQs,QJs,JTs,T9s,AQo'],
    MP: ['JJ+,AQs+,AKo,A5s-A4s', '55-TT,ATs-AJs,KTs-KQs,QTs+,JTs,T9s,98s,AQo'],
    CO: ['TT+,AJs+,AQo+,A5s-A3s,KQs,K9s,76s', '22-99,A8s-ATs,KTs-KJs,QTs+,J9s+,T9s,98s,87s,AJo,KQo'],
    BTN: ['99+,ATs+,AJo+,A5s-A3s,KJs+,QJs', '22-88,A7s-A9s,KTs,QTs,JTs,T9s,ATo,KQo'],
    SB: ['TT+,AQs+,AQo+', '22-99,A2s-AJs,K9s+,Q9s+,J9s+,T9s,98s,ATo-AJo,KJo+']
  },
  SB: {
    EP: ['QQ+,AKs,AKo,A5s', '99-JJ,AJs-AQs,KQs'],
    MP: ['JJ+,AQs+,AKo,A5s-A4s,KQs', '88-TT,ATs-AJs,KJs,QJs,AQo'],
    CO: ['TT+,AJs+,AQo+,A5s-A4s,KQs,KJs', '66-99,ATs,KTs,QJs,JTs,AJo,KQo'],
    BTN: ['88+,ATs+,AJo+,A5s-A2s,KTs+,KQo,QJs,JTs', '44-77,A7s-A9s,QTs,T9s,98s,ATo,KJo'],
    SB: ['TT+,AQs+,AKo', '22-99,A8s-AJs,KTs+,QJs,AJo-AQo']
  },
  BB: {
    EP: ['QQ+,AKs,AKo,A5s-A4s', '22-JJ,A2s-AQs,K9s+,Q9s+,J9s+,T8s+,97s+,87s,76s,65s,54s,AJo-AQo,KQo'],
    MP: ['JJ+,AQs+,AKo,A5s-A4s', '22-TT,A2s-AJs,K7s+,Q8s+,J8s+,T8s+,97s+,86s+,76s,65s,54s,ATo-AQo,KJo+,QJo'],
    CO: ['TT+,AJs+,AQo+,A5s-A3s,KQs', '22-99,A2s-ATs,K4s-KJs,Q7s+,J7s+,T7s+,97s+,86s+,75s+,65s,54s,A9o-AJo,KTo+,QTo+,JTo'],
    BTN: ['99+,ATs+,AJo+,A5s-A2s,KJs+,QJs,J9s,T8s', '22-88,A6s-A9s,K2s-KTs,Q4s-QTs,J6s+,T6s+,96s+,85s+,75s+,64s+,54s,43s,A4o-ATo,K9o+,Q9o+,J9o+,T9o,98o'],
    SB: ['99+,ATs+,AJo+,A5s-A2s,KJs+,K9o,T7s,86s', '22-88,A6s-A9s,K2s-KTs,Q2s+,J4s+,T6s+,96s+,85s+,75s+,64s+,53s+,43s,A2o-ATo,K7o-K8o,KTo+,Q8o+,J8o+,T8o+,97o+,87o'],
    HU: ['88+,A9s+,ATo+,A5s-A2s,KTs+,KQo,QJs,J8s,T7s', '22-77,A6s-A8s,K2s-K9s,Q2s+,J3s+,T5s+,95s+,84s+,74s+,63s+,53s+,43s,A2o-A9o,K4o+,Q7o+,J8o+,T8o+,97o+,87o,76o']
  }
};
var V3B = {
  EP: ['KK+,AKs,A5s', 'TT-QQ,AJs-AQs,KQs,AKo'],
  MP: ['QQ+,AKs,AKo,A5s', '99-JJ,ATs-AQs,KJs+,QJs,JTs,AQo'],
  LP: ['QQ+,AKs,AKo,A5s-A4s,KTs', '55-JJ,A8s-AQs,KJs+,QTs+,J9s+,T9s,98s,87s,AJo-AQo,KQo']
};
function setAll(o, str, act, filt) { parseHands(str).forEach(function (k) { if (!filt || filt(k)) o[HANDS[k]] = act; }); }
function speculative(k) { // pares baixos e conectores naipados pequenos: precisam de stack fundo
  var h = HANDS[k], a = RANKS.indexOf(h[0]), b = RANKS.indexOf(h[1]);
  return a === b ? a < 3 : (h[2] === 's' && a <= 7);
}
function thr(kind, k, h) { var s = (DATA[kind] || {})[k]; return s ? parseInt(s[h], 36) : 0; }
var chartCache = {};
/* position: UTG UTG1 MP LJ HJ CO BTN SB BB BTN_HU BB_HU
 * situation: 'rfi' | 'push' | 'callPush:POS' | 'vsRaise:POS' | 'vs3bet' | 'vs4bet' | 'vsLimp'
 * retorna { 'AA':'raise'|'call'|'allin'|'check'|'fold', ... } (169 entradas) */
function preflopChart(position, situation, stackBB) {
  position = String(position || 'BTN').toUpperCase().replace('+', '');
  if (position === 'BB_HU' || position === 'BB') { } else if (!BEHIND[position]) throw new Error('Posição desconhecida: ' + position);
  var parts = String(situation || 'rfi').split(':'), sit = parts[0], opener = (parts[1] || '').toUpperCase().replace('+', '');
  var S = stackBB == null ? 100 : +stackBB; if (!(S > 0)) S = 1;
  if (!opener) opener = position === 'BB_HU' ? 'BTN_HU' : position === 'SB' || position === 'BB' ? 'BTN' : 'HJ';
  if (!OGROUP[opener]) throw new Error('Posição do agressor desconhecida: ' + opener);
  var key = [position, sit, opener, Math.round(S * 2)].join('|');
  if (chartCache[key]) return Object.assign({}, chartCache[key]);
  var o = {}, isBB = position === 'BB' || position === 'BB_HU', i;
  HANDS.forEach(function (h) { o[h] = 'fold'; });
  if (sit === 'rfi' && isBB) sit = 'vsLimp';
  if (sit === 'rfi' && S <= 12) sit = 'push';
  if (sit === 'vsRaise' && S <= 12) sit = 'reshove';
  var early = BEHIND[position] >= 5;
  var filt = S < 40 ? function (k) { return !speculative(k) || (S >= 20 && !early && HANDS[k][0] === HANDS[k][1]) || position === 'BTN' || position === 'SB' || position === 'BTN_HU'; } : null;
  switch (sit) {
    case 'rfi': setAll(o, RFI[position], 'raise', filt); break;
    case 'push': for (i = 0; i < 169; i++) if (thr('push', BEHIND[position] || 1, i) >= Math.min(20, Math.ceil(S))) o[HANDS[i]] = 'allin'; break;
    case 'callPush': case 'reshove':
      var eff = Math.min(20, Math.ceil(isBB ? S : S * 1.2)), ob = BEHIND[opener] || 1;
      for (i = 0; i < 169; i++) if (thr('call', ob, i) >= eff) o[HANDS[i]] = sit === 'reshove' ? 'allin' : 'call';
      break;
    case 'vsRaise':
      var role = isBB ? 'BB' : position === 'SB' ? 'SB' : 'IP', g = OGROUP[opener], t = VSR[role][g] || VSR[role].BTN || VSR[role].SB;
      setAll(o, t[1], 'call', S < 40 ? function (k) { return !speculative(k) || (isBB && S >= 20); } : null);
      setAll(o, t[0], S <= 22 ? 'allin' : 'raise', S < 40 ? function (k) { return PCT[k] <= 25; } : null);
      break;
    case 'vs3bet':
      var v = V3B[early ? 'EP' : position === 'HJ' ? 'MP' : 'LP'];
      setAll(o, v[1], 'call', S < 40 ? function (k) { return PCT[k] <= 12; } : null);
      setAll(o, v[0], S <= 45 ? 'allin' : 'raise', S < 40 ? function (k) { return PCT[k] <= 12; } : null);
      if (S <= 25) setAll(o, 'TT+,AQs+,AKo', 'allin');
      break;
    case 'vs4bet': setAll(o, 'QQ,AKo', S <= 60 ? 'allin' : 'call'); setAll(o, 'KK+,AKs', 'allin'); break;
    case 'vsLimp':
      if (isBB) HANDS.forEach(function (h) { o[h] = 'check'; });
      else setAll(o, '22-88,A2s-A9s,K9s,Q9s,J9s,T8s+,97s+,87s,76s,65s', BEHIND[position] <= 3 && S >= 25 ? 'call' : 'fold');
      setAll(o, isBB ? '99+,ATs+,AJo+,KJs+,KQo,QJs' : BEHIND[position] >= 4 ? '99+,ATs+,AJo+,KJs+,KQo' : '77+,A8s+,ATo+,KTs+,KJo+,QTs+,JTs', S <= 12 ? 'allin' : 'raise');
      break;
    default: throw new Error('Situação desconhecida: ' + situation);
  }
  chartCache[key] = o;
  return Object.assign({}, o);
}
function chartPct(chart) { var n = 0; HANDS.forEach(function (h, k) { if (chart[h] !== 'fold' && chart[h] !== 'check') n += CLASS[k].length; }); return n / 13.26; }
var RFIPCT = {};
Object.keys(RFI).forEach(function (p) { RFIPCT[p] = parseHands(RFI[p]).reduce(function (s, k) { return s + CLASS[k].length; }, 0) / 13.26; });

/* ================= 6b. SOLUCAO CALCULADA (6 lugares, 100 bb, taxa de 5%) =================
 * content/preflop6.js: n[historia] = [posicao, acoes, valores, frequencias, perdas, chegada, frequencia da situacao].
 * historia = acoes em ordem desde o LJ: f desiste, c paga, r aumenta. */
function S6() { return root.PREFLOP6 || null; }
var POS6 = ['LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'], s6Cache = {};
function solved(key) {
  var D = S6(), t = D && D.n[key]; if (!t) return null;
  if (s6Cache[key]) return s6Cache[key];
  var n = t[1].length, o = { key: key, pos: t[0], actions: [], reach: new Float32Array(169) }, a, h;
  for (a = 0; a < n; a++) {
    var x = { k: t[1][a], action: t[1][a] === 'r' ? t[2][a] >= 100 ? 'allin' : 'raise' : t[1][a] === 'c' ? 'call' : 'fold', bb: t[2][a], freq: new Float32Array(169), loss: new Float32Array(169) };
    for (h = 0; h < 169; h++) {
      if (a < n - 1) x.freq[h] = parseInt(t[3][a * 169 + h], 36) / 35;
      else { var f = 1; for (var b = 0; b < n - 1; b++) f -= o.actions[b].freq[h]; x.freq[h] = f < 0.01 ? 0 : f; }
      x.loss[h] = parseInt(t[4].substr((a * 169 + h) * 2, 2), 36) / 100;
    }
    o.actions.push(x);
  }
  for (h = 0; h < 169; h++) o.reach[h] = parseInt(t[5][h], 36) / 35;
  return s6Cache[key] = o;
}
function solvedHand(key, hand) { // [{action,bb,freq,loss}] da mais usada para a menos usada
  var o = solved(key), k = HIDX[hand]; if (!o || k == null) return null;
  return o.actions.map(function (x) { return { action: x.action, bb: x.bb, freq: x.freq[k], loss: x.loss[k] }; }).sort(function (x, y) { return y.freq - x.freq || x.loss - y.loss; });
}
function solvedPct(key, action) { // % das maos que chegam aqui e fazem a acao (sem action: tudo menos fold)
  var o = solved(key), n = 0, d = 0; if (!o) return null;
  o.actions.forEach(function (x) { for (var h = 0; h < 169; h++) { var w = o.reach[h] * CLASS[h].length; if (x.k === 'f') d += w; if (action ? x.action === action : x.k !== 'f') n += w * x.freq[h]; } });
  return d ? 100 * n / d : null;
}
function rfiPct(p) { var i = POS6.indexOf(p), v = i >= 0 && i < 5 && S6() ? solvedPct('fffff'.slice(0, i)) : null; return v || RFIPCT[p] || 22; }
function solvedRange(key, pos) { // [carta, carta, peso] de quem esta em pos depois da historia
  var w = new Float32Array(169).fill(1), r = [], i, h;
  for (i = 0; i < key.length; i++) { var t = solved(key.slice(0, i)); if (!t) return null; if (t.pos === pos) { var x = t.actions.filter(function (y) { return y.k === key[i]; })[0]; for (h = 0; h < 169; h++) w[h] *= x.freq[h]; } }
  for (h = 0; h < 169; h++) if (w[h] > 0.02) CLASS[h].forEach(function (p) { r.push([toStr(p >> 6), toStr(p & 63), Math.round(w[h] * 100) / 100]); });
  return r;
}
/* Acompanha as acoes de antes do flop na arvore calculada. seat: guarda a chegada de cada classe desse jogador.
 * Volta null quando a situacao foge do calculo (limp, outro tamanho, outro stack, ante, dois jogadores). */
function solvedPath(view, seat, full) {
  if (!S6() || view.numPlayers < 3 || view.ante || !(view.bb > 0)) return null;
  var N = view.players.length, ord = [], i, s = view.button, P = view.players;
  for (i = 0; i < N; i++) { s = (s + 1) % N; if (!P[s].out) ord.push(s); }
  if (ord.length < 3) return null;
  var ps = ord.length > 6 ? ord.slice(2, ord.length - 4) : [], key = '', cb = 1, tcb = 1, dev = 1, w = seat == null ? null : new Float32Array(169).fill(1);
  var early = {}; ps.forEach(function (x) { early[x] = 1; });
  for (i = ord.length; i < 6; i++) key += 'f';
  var sbP = ord[0], start = function (p) { return (p.stack + p.total) / view.bb; };
  if (view.sb != null && Math.abs(view.sb / view.bb - 0.5) > 0.11) return null;
  for (i = 0; i < view.actions.length; i++) {
    var a = view.actions[i]; if (a.street !== 'preflop') break;
    var t = solved(key), c = a.type === 'fold' ? 'f' : a.type === 'call' ? 'c' : a.type === 'raise' || a.type === 'bet' || a.type === 'allin' ? 'r' : null;
    if (early[a.seat]) { if (c !== 'f') return null; continue; }
    if (!t || !c) return null;
    var x = t.actions.filter(function (y) { return y.k === c; })[0]; if (!x) return null;
    if (c === 'r') {
      var to = a.to / view.bb, q = to / cb / (x.bb / tcb);
      if (x.bb >= 100 ? !(a.allIn || to > 60) : q < 0.72 || q > 1.42 || to > 45) return null;
      if (x.bb < 100) dev = Math.max(dev, q, 1 / q); cb = to; tcb = x.bb;
    }
    if (w && a.seat === seat) for (var h = 0; h < 169; h++) w[h] *= x.freq[h];
    key += c;
  }
  var me = P[seat == null ? view.seat : seat], mx = 0;
  P.forEach(function (p) { if (p !== me && !p.out && (!p.folded || p.total > 0)) mx = Math.max(mx, start(p)); });
  var ef = Math.min(start(me), mx);
  if (ef < 70 || ef > 160) return null;
  return { key: key, dev: dev, cb: cb, tcb: tcb, eff: ef, weights: w };
}
function solvedCombos(w, min) { // combos inteiros: classes misturadas entram em parte
  var r = []; for (var h = 0; h < 169; h++) { var c = CLASS[h], n = Math.round(w[h] * c.length); if (w[h] >= (min || 0.03) && !n) n = 1; for (var i = 0; i < n; i++) r.push(c[i]); }
  return r;
}

/* ================= 7. LEITURA DE MAO E BOARD ================= */
function boardTexture(board) {
  var b = board.map(toId), s = [0, 0, 0, 0], m = 0, i;
  if (b.length < 3) return { label: 'pré-flop', wet: 0, paired: false, suited: 0, connected: false, high: -1 };
  b.forEach(function (c) { s[c & 3]++; m |= 1 << (c >> 2); });
  var mx = Math.max.apply(null, s), paired = POP[m] < b.length, best = 0, mm = (m << 1) | ((m >> 12) & 1);
  for (i = 0; i < 10; i++) best = Math.max(best, POP[(mm >> i) & 31]);
  var conn = best >= 3, wet = (mx >= 3 ? 2 : mx === 2 && b.length < 5 ? 1 : 0) + (best >= 4 ? 2 : best === 3 ? 1 : 0);
  var l = [mx >= 4 ? 'quatro cartas do mesmo naipe' : mx === 3 ? (b.length === 3 ? 'monocromático' : 'com flush possível') : mx === 2 && b.length < 5 ? 'com projeto de flush possível' : 'sem projeto de flush', conn ? 'conectado' : 'desconectado'];
  if (paired) l.push('pareado');
  return { label: (wet >= 2 ? 'Board molhado' : wet === 1 ? 'Board intermediário' : 'Board seco') + ' (' + l.join(', ') + ')', wet: wet, paired: paired, suited: mx, connected: conn, high: hi(m) };
}
function readHand(hole, board) {
  var h = hole.map(toId), b = board.map(toId), all = h.concat(b), s = evalIds(all, all.length), cat = catOf(s);
  var bs = evalIds(b, b.length), bcat = catOf(bs), bm = 0, hm = 0, sc = [0, 0, 0, 0], i;
  b.forEach(function (c) { bm |= 1 << (c >> 2); sc[c & 3]++; }); h.forEach(function (c) { hm |= 1 << (c >> 2); });
  var top = hi(bm), r0 = h[0] >> 2, r1 = h[1] >> 2, pocket = r0 === r1, lab, tier; // tier 0..6
  var name = b.length >= 3 ? handName(s) : '';
  if (cat > bcat && cat >= 5) { lab = name; tier = 6; }
  else if (cat > bcat && cat === 4) { lab = (pocket ? 'Set: ' : '') + name; tier = 5; }
  else if (cat === 3 && cat > bcat && bcat === 1) { lab = name; tier = 5; }
  else if (cat > bcat && (cat === 2 || cat === 3)) {
    if (pocket) { lab = r0 > top ? 'Overpair (' + name + ')' : 'Par na mão abaixo da carta mais alta'; tier = r0 > top ? 4 : 2; }
    else {
      var pr = (bm >> r0) & 1 && !((bm >> r1) & 1 && r1 > r0) ? r0 : r1, k = pr === r0 ? r1 : r0;
      if (pr === top) { tier = k >= 9 ? 4 : 3; lab = 'Top pair, kicker ' + RN_S[k]; }
      else { tier = 2; lab = 'Par médio ou baixo (' + RN_P[pr] + ')'; }
    }
  } else if (cat >= 5 && s > bs) { lab = name + ' (parte já está no board)'; tier = 3; }
  else { tier = Math.max(r0, r1) === 12 ? 1 : 0; lab = bcat > 1 ? name + ' formado pelo board' : 'Sem par, ' + RN_S[Math.max(r0, r1)] + ' como carta alta'; }
  var fd = false, sdr = 0;
  if (b.length < 5 && b.length >= 3) {
    if (cat < 6) for (i = 0; i < 4; i++) { var hc = h.filter(function (c) { return (c & 3) === i; }).length; if (hc && hc + sc[i] === 4) fd = true; }
    if (cat < 5) sdr = POP[SDRAW[bm | hm] & ~SDRAW[bm] & 8191];
  }
  var outs = (fd ? 9 : 0) + (sdr >= 2 ? (fd ? 6 : 8) : sdr === 1 ? (fd ? 3 : 4) : 0), dn = [];
  if (fd) dn.push('projeto de flush'); if (sdr >= 2) dn.push('projeto de sequência com duas pontas ou dupla gaveta'); else if (sdr) dn.push('projeto de sequência na gaveta');
  return { score: s, category: cat, label: lab, tier: tier, flushDraw: fd, straightDraw: sdr >= 2 ? 'aberta' : sdr ? 'gaveta' : null, outs: outs, draws: dn };
}

/* ================= 8. ESTIMATIVA DE RANGES (so informacao publica) ================= */
function strengthOn(p, b) {
  var s = [0, 0, 0, 0], i, x = p >> 6, y = p & 63;
  for (i = 0; i < b.length; i++) s[b[i] & 3] |= 1 << (b[i] >> 2);
  s[x & 3] |= 1 << (x >> 2); s[y & 3] |= 1 << (y >> 2);
  var v = evalMasks(s[0], s[1], s[2], s[3]);
  if (b.length < 5 && v < 0x2C0000) {
    var m = s[0] | s[1] | s[2] | s[3], sx = POP[s[x & 3]], sy = POP[s[y & 3]];
    if (sx === 4 || sy === 4) v = Math.max(v, 0x2C0000); else if (POP[SDRAW[m]] >= 2) v = Math.max(v, 0x290000);
  }
  return v;
}
function narrow(combos, b, top, rest) {
  if (combos.length < 12) return combos;
  var u = {}; b.forEach(function (c) { u[c] = 1; });
  var a = [], i;
  for (i = 0; i < combos.length; i++) { var p = combos[i]; if (!u[p >> 6] && !u[p & 63]) a.push(strengthOn(p, b) * 4096 + p); }
  if (a.length < 12) return combos;
  var f = Float64Array.from(a).sort(), n = f.length, cut = Math.floor(n * (1 - top)), out = [];
  for (i = n - 1; i >= cut; i--) out.push(f[i] % 4096);
  if (rest > 0) { var step = 1 / rest; for (var z = 0; z < cut; z += step) out.push(f[Math.floor(z)] % 4096); }
  return out;
}
function thinTop(combos, b) { // check: maos fortes ficam menos provaveis (metade dos 20% melhores)
  if (combos.length < 12) return combos;
  var v = combos.map(function (p) { return strengthOn(p, b); }), cut = Float64Array.from(v).sort()[Math.floor(v.length * 0.8)], n = 0;
  return combos.filter(function (p, i) { return v[i] <= cut || (n++ & 1); });
}
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function statFactor(st, key, base, minHands) { // aproxima do observado conforme cresce a amostra
  if (!st || st.hands < (minHands || 15)) return 1;
  var w = st.hands / (st.hands + 25), f = clamp((st[key] / st.hands) / base, 0.4, 2.5);
  return 1 + (f - 1) * w;
}
var NB = { flop: 3, turn: 4, river: 5 };
function estimateRange(view, seat) {
  var P = view.players[seat], lo = 0, hiP = 100, raises = 0, desc = 'range completo', s = view.stats[seat];
  var fv = statFactor(s, 'vpip', 0.25), fr = statFactor(s, 'pfr', 0.18), hu = view.numPlayers === 2, acts = view.actions, i, a;
  for (i = 0; i < acts.length; i++) {
    a = acts[i]; if (a.street !== 'preflop') continue;
    var agg = a.type === 'raise' || a.type === 'bet';
    if (a.seat === seat) {
      var bbs = (a.stackBefore + a.to - a.added) / view.bb;
      if (agg) {
        var base;
        if (raises === 0) { base = a.allIn && bbs <= 20 ? chartPct(preflopChart(P.chartPos === 'BB' || P.chartPos === 'BB_HU' ? 'SB' : P.chartPos, 'push', bbs)) : rfiPct(P.chartPos); desc = a.allIn ? 'all-in direto' : 'abriu com aumento'; }
        else if (raises === 1) { base = a.allIn && bbs <= 25 ? 14 : hu ? 14 : 8; desc = '3-bet'; }
        else { base = raises === 2 ? 4.5 : 3; desc = '4-bet ou mais'; }
        lo = 0; hiP = Math.min(hiP, clamp(base * fr, 2, 100));
      } else if (a.type === 'call') {
        if (raises === 0) { lo = 7 / fv; hiP = Math.min(hiP, 55 * fv); desc = 'entrou de limp'; }
        else if (raises === 1) { lo = a.allIn ? 0 : 4; hiP = Math.min(hiP, (hu ? 60 : P.position === 'BB' ? 45 : 24) * fv * (a.allIn || a.added > 8 * view.bb ? 0.6 : 1)); desc = 'pagou um aumento'; }
        else { lo = a.allIn ? 0 : 1.5; hiP = Math.min(hiP, 12 * fv); desc = 'pagou um re-aumento'; }
        if (hiP < lo + 3) hiP = lo + 3;
      } else if (a.type === 'check') { lo = raises ? lo : 8; desc = 'viu o flop de graça no BB'; }
    }
    if (agg) raises++;
  }
  var sp = (!s || (fv > 0.72 && fv < 1.4 && fr > 0.7 && fr < 1.45)) ? solvedPath(view, seat) : null, sc = sp && solvedCombos(sp.weights), W = null;
  if (sc && sc.length >= 6) { W = sp.weights; hiP = sc.length / 13.26; lo = 0; }
  var r = W ? sc : pctWindow(lo, hiP), ps = s && s.aggr + s.passive >= 15 ? clamp(s.aggr / (s.aggr + s.passive) / 0.35, 0.5, 2) : 1, line = [];
  for (i = 0; i < acts.length; i++) {
    a = acts[i]; if (a.seat !== seat || a.street === 'preflop') continue;
    var bd = view.boardIds.slice(0, NB[a.street]), big = a.added >= 0.85 * a.potBefore;
    if (a.type === 'bet') { r = narrow(r, bd, clamp((big ? 0.4 : 0.55) * ps, 0.15, 0.95), 0.22); line.push('apostou no ' + a.street); }
    else if (a.type === 'raise') { r = narrow(r, bd, clamp(0.24 * ps, 0.08, 0.8), 0.07); line.push('aumentou no ' + a.street); }
    else if (a.type === 'check') r = thinTop(r, bd);
    else if (a.type === 'call') { r = narrow(r, bd, big ? 0.42 : 0.6, 0.08); line.push('pagou no ' + a.street); }
  }
  return { combos: r, pct: Math.round(hiP - lo), desc: desc, line: line, weights: W };
}

/* ================= 9. CONCEITOS ================= */
var CONCEPTS = {
  posicao: ['Posição', 'Agir por último dá mais informação e controle do tamanho do pote.'],
  range_abertura: ['Range de abertura', 'Conjunto de mãos com que se entra aumentando, mais amplo quanto menos jogadores faltam agir.'],
  push_fold: ['Push/fold', 'Com stack muito curto, a escolha pré-flop se reduz a all-in ou fold.'],
  pot_odds: ['Pot odds', 'Preço do call: valor a pagar dividido pelo pote final. A equidade precisa superar esse preço.'],
  equidade: ['Equidade', 'Parcela do pote que a mão ganha em média se for até o showdown.'],
  spr: ['SPR', 'Stack efetivo dividido pelo pote. SPR baixo favorece ir até o fim com uma boa mão de um par.'],
  textura: ['Textura do board', 'Boards molhados pedem apostas maiores; boards secos aceitam apostas pequenas.'],
  valor: ['Aposta por valor', 'Apostar para ser pago por mãos piores.'],
  semi_blefe: ['Semi-blefe', 'Apostar com um projeto: ganha com o fold ou quando o projeto bate.'],
  cbet: ['C-bet', 'Aposta de continuação de quem aumentou por último no pré-flop.'],
  tres_bet: ['3-bet', 'Re-aumento sobre a primeira abertura, por valor ou como blefe selecionado.'],
  defesa_bb: ['Defesa do big blind', 'O BB já investiu 1 bb e paga com desconto, por isso defende mais mãos.'],
  implied_odds: ['Odds implícitas', 'Fichas extras que se pode ganhar nas próximas ruas quando o projeto completa.'],
  controle_pote: ['Controle do pote', 'Manter o pote pequeno com mãos médias.'],
  fold: ['Fold disciplinado', 'Desistir quando o preço não compensa evita as perdas que mais pesam no longo prazo.'],
  isolamento: ['Isolar limpers', 'Aumentar contra quem só completou para jogar em posição e mano a mano.'],
  multiway: ['Pote com vários jogadores', 'Contra mais adversários blefa-se menos e a força necessária sobe.'],
  bluff_catch: ['Pagar blefes', 'Mão que só vence blefes: o call depende do preço e da frequência de blefe.']
};
Object.keys(CONCEPTS).forEach(function (k) { CONCEPTS[k] = { id: k, title: CONCEPTS[k][0], text: CONCEPTS[k][1] }; });
var DISC6 = 'Solução calculada para mesa de 6, 100 bb e taxa de 5%, com um tamanho de aumento por situação. Contra quem erra muito, desviar dela pode render mais.';
var DISCLAIMER = 'Conselho heurístico: usa tabelas aproximadas, ranges estimados e simulação. Não é uma solução GTO.';

/* ================= 10. CONSELHEIRO ================= */
function pc(x) { return Math.round(x * 100) + '%'; }
function bbTxt(x, bb) { return String(Math.round(x / bb * 10) / 10).replace('.', ',') + ' bb'; }
function live(view) { return view.players.filter(function (p) { return !p.out && !p.folded && p.seat !== view.seat; }); }
function sizeTo(view, to) { // ajusta ao permitido; vira all-in se comprometer quase tudo
  var L = view.legal, bet = view.players[view.seat].bet;
  to = Math.round(to); if (to < L.minTo) to = L.minTo;
  if (to - bet >= 0.6 * (L.maxTo - bet)) to = L.maxTo;
  return Math.min(to, L.maxTo);
}
function preInfo(view) {
  var me = view.seat, raises = 0, opener = null, lastR = null, limpers = 0, callers = 0, mine = 0;
  view.actions.forEach(function (a) {
    if (a.street !== 'preflop') return;
    if (a.type === 'raise' || a.type === 'bet') { raises++; if (raises === 1) opener = a.seat; lastR = a.seat; callers = 0; if (a.seat === me) mine++; }
    else if (a.type === 'call' && a.seat !== me) { if (!raises) limpers++; else callers++; }
  });
  return { raises: raises, opener: opener, last: lastR, limpers: limpers, callers: callers, mine: mine };
}
function effStack(view) {
  var me = view.players[view.seat], o = live(view), m = 0;
  o.forEach(function (p) { m = Math.max(m, p.stack + p.bet); });
  return Math.min(me.stack + me.bet, m);
}
function inPosition(view) { // ultimo a agir pos-flop entre os que ainda podem agir
  var n = view.players.length, d = function (s) { return (s - view.button + n - 1) % n; };
  return live(view).every(function (p) { return p.allIn || d(p.seat) < d(view.seat); });
}
function adviseView(view, opt) {
  opt = opt || {};
  if (!view || !view.legal || view.legal.seat !== view.seat) return null;
  var L = view.legal, me = view.players[view.seat], bb = view.bb, opp = live(view);
  var rng = opt.rng || seededRng(hashStr(view.hole.join('') + view.board.join('') + view.handNo + ':' + view.actions.length));
  var iters = opt.iterations || 2000, pot = view.pot, toCall = L.toCall, potOdds = toCall ? toCall / (pot + toCall) : 0;
  // o que excede o stack do heroi nao e ganho por ele
  if (toCall && L.callIsAllIn) { var elig = 0; view.players.forEach(function (p) { elig += Math.min(p.total, me.total + toCall); }); pot = elig; potOdds = toCall / (elig + toCall); }
  var est = opp.map(function (p) { return estimateRange(view, p.seat); });
  var hole = view.hole.map(toId);
  var E = eqIds(hole, view.boardIds, est.map(function (e) { return e.combos; }), iters, rng).equity;
  var eff = effStack(view), effBB = eff / bb, reasons = [], concepts = [], alts = [], ip = inPosition(view);
  var R = { action: null, amount: 0, confidence: 0.6 };
  function set(act, to, conf) {
    if (act === 'raise' || act === 'bet' || act === 'allin') {
      if (!L.canRaise) act = toCall ? 'call' : 'check';
      else { to = act === 'allin' ? L.maxTo : sizeTo(view, to); act = to === L.maxTo ? 'allin' : view.currentBet > 0 ? 'raise' : 'bet'; }
    }
    if (act === 'fold' && !toCall) act = 'check';
    if (act === 'call' && !toCall) act = 'check';
    if (act === 'check' && toCall) act = 'fold';
    R.action = act; R.amount = act === 'call' ? me.bet + toCall : act === 'check' || act === 'fold' ? me.bet : to; R.confidence = clamp(conf, 0.35, 0.97);
  }
  function alt(act, to, note) {
    if ((act === 'raise' || act === 'bet' || act === 'allin')) { if (!L.canRaise) return; to = act === 'allin' ? L.maxTo : sizeTo(view, to); act = to === L.maxTo ? 'allin' : view.currentBet > 0 ? 'raise' : 'bet'; }
    else { if (toCall ? act === 'check' : act !== 'check') return; to = act === 'call' ? me.bet + toCall : me.bet; }
    alts.push({ action: act, amount: to, note: note });
  }
  function add(c) { for (var i = 0; i < arguments.length; i++) if (concepts.indexOf(arguments[i]) < 0) concepts.push(arguments[i]); }

  if (view.street === 'preflop') {
    var I = preInfo(view), hc = handClass(view.hole[0], view.hole[1]), pos = me.chartPos, chart, sit, oPos = I.opener != null ? view.players[I.opener].chartPos : null;
    var rest = opp.every(function (p) { return p.allIn; }) || L.callIsAllIn, commit = toCall >= 0.4 * (me.stack);
    reasons.push('Você tem ' + hc + ' na posição ' + me.positionLabel + ', com stack efetivo de ' + bbTxt(eff, bb) + '.');
    add('posicao');
    var SP = solvedPath(view, null), SN = SP && solved(SP.key), SH = SN && SN.pos === pos ? solvedHand(SP.key, hc) : null;
    if (SH) {
      var mix = SH.filter(function (x) { return x.freq >= 0.04; }), top = mix[0], NOME = { fold: 'desistir', call: 'pagar', raise: 'aumentar', allin: 'ir all-in' };
      var toOf = function (x) { return x.action === 'allin' ? L.maxTo : x.bb / SP.tcb * SP.cb * bb; };
      sit = 'solucao'; R.sol = SH.map(function (x) { return { action: x.action, amount: x.action === 'raise' ? sizeTo(view, toOf(x)) : x.action === 'allin' ? L.maxTo : 0, freq: x.freq, loss: x.loss }; });
      R.solInfo = { key: SP.key, dev: SP.dev, eff: SP.eff };
      reasons.push(I.raises === 0 ? 'Todos antes desistiram. A solução calculada entra com ' + pc(solvedPct(SP.key) / 100) + ' das mãos daqui.' : I.raises === 1 ? view.players[I.opener].positionLabel + ' aumentou para ' + bbTxt(view.currentBet, bb) + '. A solução calculada continua com ' + pc(solvedPct(SP.key) / 100) + ' das mãos daqui.' : 'Já houve ' + I.raises + ' aumentos. Das mãos que chegam aqui, a solução calculada continua com ' + pc(solvedPct(SP.key) / 100) + '.');
      reasons.push(mix.length > 1 ? hc + ' mistura: ' + mix.map(function (x) { return NOME[x.action] + ' ' + pc(x.freq); }).join(', ') + '. As opções valem quase o mesmo.' : hc + ' aqui é sempre ' + NOME[top.action] + '.');
      var seg = SH.filter(function (x) { return x !== top && x.freq < 0.04; }).sort(function (x, y) { return x.loss - y.loss; })[0];
      if (seg) reasons.push((seg.action === 'fold' ? 'Desistir' : seg.action === 'call' ? 'Pagar' : seg.action === 'allin' ? 'Ir all-in' : 'Aumentar') + (seg.loss < 0.015 ? ' custa quase nada' : ' custa cerca de ' + String(Math.round(seg.loss * 100) / 100).replace('.', ',') + ' bb') + ' em média.');
      if (SP.dev > 1.15) reasons.push('O tamanho das apostas nesta mão é diferente do usado no cálculo, então tome a resposta como aproximada.');
      if (SP.eff > 125 || SP.eff < 85) reasons.push('O cálculo é para 100 bb. Com ' + String(Math.round(SP.eff)) + ' bb, tome a resposta como aproximada.');
      add(I.raises === 0 ? 'range_abertura' : I.raises === 1 ? /^BB/.test(pos) ? 'defesa_bb' : 'tres_bet' : 'tres_bet'); if (top.action === 'fold') add('fold');
      set(top.action, toOf(top), 0.45 + 0.5 * top.freq * (SP.dev > 1.15 ? 0.85 : 1));
      mix.slice(1).forEach(function (x) { alt(x.action, toOf(x), 'A solução usa esta jogada em ' + pc(x.freq) + ' das vezes.'); });
    } else if (I.raises >= 1 && toCall && (rest || commit)) {
      // decisao por preco: all-in ou aposta que compromete o stack
      var need = potOdds + 0.015 + 0.02 * (opp.length - 1), d = E - need;
      sit = 'preco';
      reasons.push('Pagar custa ' + bbTxt(toCall, bb) + ' para disputar ' + bbTxt(pot + toCall, bb) + ': você precisa de cerca de ' + pc(potOdds) + ' de equidade.');
      reasons.push('Contra os ranges estimados, sua equidade é de cerca de ' + pc(E) + '.');
      add('pot_odds', 'equidade');
      if (d >= 0) {
        if (!rest && E > 0.5) { set('allin', 0, 0.6 + 2.5 * d); reasons.push('Pagar já comprometeria boa parte do stack, então é melhor ir all-in.'); alt('call', 0, 'Pagar também é possível, mas deixa um stack difícil de jogar.'); add('spr'); }
        else { set('call', 0, 0.55 + 3 * d); if (d < 0.04) alt('fold', 0, 'Decisão próxima.'); }
      } else { set('fold', 0, 0.55 - 3 * d); if (d > -0.04) alt('call', 0, 'Decisão próxima.'); add('fold'); }
    } else {
      if (I.raises === 0) {
        if (I.limpers) { sit = 'vsLimp'; add('isolamento'); } else { sit = 'rfi'; add('range_abertura'); }
        if (sit === 'rfi' && effBB <= 12 && !/^BB/.test(pos)) { sit = 'push'; add('push_fold'); }
      } else if (I.raises === 1) { sit = 'vsRaise:' + oPos; add(/^BB/.test(pos) ? 'defesa_bb' : 'tres_bet'); }
      else if (I.raises === 2) { sit = I.mine ? 'vs3bet' : 'vs4bet'; add('tres_bet'); }
      else sit = 'vs4bet';
      chart = preflopChart(pos, sit, effBB);
      var act = chart[hc], raiseTo;
      var cp = Math.round(chartPct(chart));
      if (I.raises === 0) raiseTo = bb * ((effBB < 25 ? 2.2 : pos === 'SB' ? 3 : 2.5) + I.limpers * 1 + (/^BB/.test(pos) || pos === 'SB' ? I.limpers ? 1 : 0 : 0));
      else raiseTo = view.currentBet * (I.raises === 1 ? (ip ? 3 : 3.8) : 2.3) + I.callers * view.currentBet;
      // borda da tabela: ha maos vizinhas com outra acao?
      var k = HIDX[hc], edge = act !== 'allin' && [k - 1, k + 1, k - 13, k + 13].some(function (q) { return q >= 0 && q < 169 && chart[HANDS[q]] !== act; });
      var conf = edge ? 0.62 : 0.88;
      if (sit === 'push') {
        var th = thr('push', BEHIND[pos] || 1, k); conf = clamp(0.6 + Math.abs(th - effBB) * 0.05, 0.55, 0.95);
        reasons.push('Com ' + bbTxt(eff, bb) + ', a tabela de push/fold desta posição vai all-in com ' + cp + '% das mãos.');
        reasons.push(act === 'allin' ? hc + ' está dentro desse range.' : hc + ' fica fora desse range.');
        if (act !== 'allin' && th >= effBB - 3 && th > 0) alt('allin', 0, 'All-in fica próximo do limite da tabela.');
      } else if (sit === 'rfi') {
        reasons.push('Ninguém entrou no pote. A tabela abre com cerca de ' + cp + '% das mãos nesta posição, e ' + hc + (act === 'fold' ? ' fica fora.' : ' faz parte dela.'));
        if (edge && act === 'fold') alt('raise', raiseTo, 'Mão na borda da tabela: abrir é aceitável contra blinds passivos.');
        if (edge && act === 'raise') alt('fold', 0, 'Mão na borda da tabela: fold custa pouco contra blinds agressivos.');
      } else if (sit === 'vsLimp') {
        reasons.push(I.limpers + (I.limpers > 1 ? ' jogadores entraram' : ' jogador entrou') + ' de limp. ' + (act === 'raise' || act === 'allin' ? hc + ' é forte o bastante para aumentar e isolar.' : act === 'call' ? hc + ' joga bem barato, em pote com vários jogadores.' : act === 'check' ? 'Sem mão para aumentar, veja o flop de graça.' : hc + ' não é forte o bastante para entrar.'));
        if (act === 'raise') alt(toCall ? 'call' : 'check', 0, 'Linha mais passiva, perde valor.');
      } else if (I.raises === 1) {
        var opL = view.players[I.opener].positionLabel;
        reasons.push('Houve um aumento de ' + opL + ' para ' + bbTxt(view.currentBet, bb) + '.');
        // ajuste ao tamanho do aumento
        var big = view.currentBet / bb;
        if (act === 'call' && big > 4.5 && PCT[k] > 60 / big) { act = 'fold'; conf = 0.65; reasons.push('O aumento é grande demais para pagar com esta mão.'); }
        if (act === 'fold' && toCall && potOdds < 0.2 && E > potOdds + 0.12) { act = 'call'; conf = 0.55; reasons.push('O preço é muito bom, o que permite pagar com mais mãos.'); add('pot_odds'); }
        if (act === 'raise' || act === 'allin') { reasons.push(PCT[k] <= 9 ? hc + ' re-aumenta por valor contra esse range.' : hc + ' funciona como re-aumento de blefe: bloqueia mãos fortes ou joga bem se for pago.'); alt('call', 0, 'Pagar é uma linha alternativa, mais cautelosa.'); add('tres_bet'); }
        else if (act === 'call') { reasons.push(hc + ' tem valor para pagar, mas não para re-aumentar.'); add('pot_odds'); if (edge) alt('fold', 0, 'Mão na borda da tabela.'); }
        else { reasons.push(hc + ' fica fora do range de defesa contra essa posição.'); add('fold'); if (edge) alt('call', 0, 'Mão na borda da tabela.'); }
      } else {
        reasons.push('Já houve ' + I.raises + ' aumentos: os ranges são muito fortes.');
        reasons.push(act === 'fold' ? hc + ' não compensa continuar.' : act === 'call' ? hc + ' pode pagar e jogar o flop.' : hc + ' é forte o bastante para aumentar de novo.');
        if (act === 'fold') add('fold'); if (act === 'raise' || act === 'allin') alt('call', 0, 'Pagar esconde a força da mão.');
      }
      set(act, raiseTo, conf);
    }
  } else {
    var H = readHand(view.hole, view.board), T = boardTexture(view.board), nO = opp.length, spr = eff > 0 ? (eff - me.bet) / Math.max(1, view.pot) : 0, river = view.street === 'river';
    var cont = est.map(function (e) { return narrow(e.combos, view.boardIds, 0.5, 0.05); });
    var Ec = eqIds(hole, view.boardIds, cont, Math.round(iters * 0.6), rng).equity; // equidade contra quem continua
    var fair = 1 / (nO + 1), lastAgg = preInfo(view).last === view.seat, canAct = opp.some(function (p) { return !p.allIn; });
    reasons.push('Sua mão: ' + H.label + (H.draws.length ? ', com ' + H.draws.join(' e ') : '') + '.');
    reasons.push(T.label + '. SPR de ' + String(Math.round(spr * 10) / 10).replace('.', ',') + '.');
    reasons.push('Equidade estimada de ' + pc(E) + ' contra ' + (nO > 1 ? nO + ' adversários.' : 'o range provável do adversário (' + [est[0].desc].concat(est[0].line).join(', ') + ').'));
    add('equidade', 'textura');
    if (nO > 1) add('multiway');
    var frac = T.wet >= 2 ? 0.7 : T.wet === 1 ? 0.55 : 0.36; if (river) frac = Ec > 0.7 ? 0.75 : 0.5;
    if (!toCall) {
      var betTo = me.bet + view.pot * frac, vt = 0.5 + 0.03 * (nO - 1) + (river && !ip ? 0.02 : 0) - (nO > 1 ? 0.12 * Math.min(2, nO - 1) : 0);
      var value = (H.tier >= 3 || (river && H.tier >= 2)) && Ec > vt;
      if (value) {
        set(spr <= 1.1 ? 'allin' : 'bet', betTo, 0.6 + (Ec - vt) * 1.4);
        reasons.push('Sua mão ainda vence boa parte das mãos que pagariam (' + pc(Ec) + '), então aposte por valor.');
        add('valor'); if (spr < 3) add('spr'); alt('check', 0, 'Dar check esconde a força, mas perde valor e pode dar carta grátis.');
      } else if (!river && H.outs >= 8 && nO <= 2 && canAct) {
        set('bet', me.bet + view.pot * Math.max(0.5, frac), 0.62);
        reasons.push('Com cerca de ' + H.outs + ' outs, o semi-blefe ganha com o fold ou quando o projeto completa.');
        add('semi_blefe'); alt('check', 0, 'Check vê a próxima carta de graça.');
      } else if (view.street === 'flop' && lastAgg && nO === 1 && T.wet <= 1 && (T.high >= 9 || H.tier >= 1) && canAct && E > 0.3) {
        set('bet', me.bet + view.pot * 0.33, 0.58);
        reasons.push('Você foi o agressor no pré-flop e o board favorece uma aposta de continuação pequena.');
        add('cbet'); alt('check', 0, 'Check é aceitável com mãos sem projeto ou de valor médio.');
      } else {
        set('check', 0, clamp(0.62 + (0.5 - Ec) * 0.7, 0.5, 0.92));
        if (H.tier >= 2) { reasons.push('Mão de força média: apostar tende a afastar as piores e ser pago pelas melhores.'); add('controle_pote'); if (Ec > vt - 0.08) alt('bet', betTo, 'Aposta fina por valor: decisão próxima.'); }
        else { reasons.push('Sem força nem projeto suficiente para apostar.'); add('controle_pote'); if (nO === 1 && lastAgg && canAct) alt('bet', me.bet + view.pot * 0.4, 'Blefe ocasional é possível.'); }
      }
    } else {
      var nd = potOdds, adj = 0, betFrac = toCall / Math.max(1, pot - toCall);
      if (!river && H.outs >= 8 && spr > 2 && !L.callIsAllIn) { adj -= 0.05; add('implied_odds'); }
      if (!river && !ip && H.outs < 8 && !L.callIsAllIn) adj += 0.025;
      if (nO > 1) adj += 0.015; if (!river && H.tier <= 1 && H.outs < 4 && !L.callIsAllIn) adj += 0.05;
      var need2 = nd + adj, df = E - need2;
      reasons.push('Pagar custa ' + bbTxt(toCall, bb) + ' para um pote final de ' + bbTxt(pot + toCall, bb) + ': pot odds de ' + pc(potOdds) + '.');
      add('pot_odds');
      var raiseT = view.currentBet * (ip ? 2.8 : 3.3) + (nO > 1 ? view.currentBet * 0.5 : 0);
      var rv = L.canRaise && H.tier >= 4 && Ec > (H.tier >= 5 ? 0.55 : spr < 1.5 ? 0.5 : 0.66) - 0.08 * (nO - 1);
      if (rv) {
        set(spr < 1.2 ? 'allin' : 'raise', raiseT, 0.58 + (Ec - 0.5) * 0.9);
        reasons.push('Você está à frente mesmo das mãos que continuariam (' + pc(Ec) + '): aumente por valor.');
        add('valor'); if (spr < 3) add('spr'); alt('call', 0, 'Pagar mantém os blefes do adversário no pote.');
      } else if (!river && H.outs >= 12 && nO === 1 && L.canRaise) {
        set('raise', raiseT, 0.58); reasons.push('Projeto muito forte (cerca de ' + H.outs + ' outs): aumentar junta a chance de fold com muita equidade.');
        add('semi_blefe'); alt('call', 0, 'Pagar também é lucrativo com tantos outs.');
      } else if (df >= 0) {
        set('call', 0, 0.55 + df * 1.6); reasons.push('Sua equidade supera o preço ajustado de ' + pc(need2) + ', então o call compensa.');
        if (river && H.tier <= 3) add('bluff_catch'); if (df < 0.05) alt('fold', 0, 'Decisão próxima: fold é aceitável contra jogador passivo.');
      } else {
        set('fold', 0, 0.55 - df * 1.8); reasons.push('Sua equidade fica abaixo do preço ajustado de ' + pc(need2) + '. Desistir é o melhor aqui.');
        add('fold'); if (df > -0.05) alt('call', 0, 'Decisão próxima: call é aceitável contra jogador agressivo.');
      }
      if (betFrac > 1) reasons.push('A aposta é maior que o pote, o que costuma indicar mão muito forte ou blefe.');
    }
  }
  if (toCall && opp.length > 1 && view.street === 'preflop' && preInfo(view).raises && preInfo(view).callers) add('multiway');
  R.confidence = Math.round(R.confidence * 100) / 100;
  return {
    action: R.action, amount: R.amount, confidence: R.confidence, equity: Math.round(E * 1000) / 1000, potOdds: Math.round(potOdds * 1000) / 1000,
    alternatives: alts.filter(function (a) { return a.action !== R.action; }), reasons: reasons, concepts: concepts,
    callEV: Math.round((E * (pot + toCall) - toCall) * 10) / 10, // aproximado, em fichas, sem acoes futuras
    context: { street: view.street, pot: view.pot, toCall: toCall, bet: me.bet, currentBet: view.currentBet, maxTo: L.maxTo, bb: bb, effBB: Math.round(effBB * 10) / 10, position: me.position, situation: sit || null, handPct: Math.round(PCT[CLASSOF[hole[0] * 64 + hole[1]]] * 10) / 10 },
    villainRanges: opp.map(function (p, i) { return { seat: p.seat, name: p.name, pct: Math.round(est[i].combos.length / 13.26), description: [est[i].desc].concat(est[i].line).join(', ') }; }),
    solution: R.sol || null, solutionInfo: R.solInfo || null,
    method: R.sol ? 'solucao' : 'heuristica', disclaimer: R.sol ? DISC6 : DISCLAIMER
  };
}
function advise(table, seat, opt) {
  var v = table.viewFor ? table.viewFor(seat) : table;
  return v.legal ? adviseView(v, opt) : null;
}

/* ================= 11. NOTA DA DECISAO ================= */
var ACT_PT = { fold: 'fold', check: 'check', call: 'call', bet: 'aposta', raise: 'aumento', allin: 'all-in' };
function gradeDecision(advice, actual) {
  if (!advice) throw new Error('Conselho ausente');
  if (typeof actual === 'string') actual = { type: actual };
  var c = advice.context, t = actual.type || actual.action, to = actual.amount;
  function kind(a, amt) {
    if (a === 'allin') return c.maxTo > c.bet + c.toCall ? 'agg' : 'call';
    return a === 'bet' || a === 'raise' ? 'agg' : a;
  }
  if (t === 'allin') to = c.maxTo;
  var ka = kind(advice.action), kt = kind(t), pot = Math.max(1, c.pot), G, why, sc;
  var levels = { excelente: 100, boa: 85, imprecisao: 60, erro: 30, erro_grave: 5 };
  var label = { excelente: 'Excelente', boa: 'Boa', imprecisao: 'Imprecisão', erro: 'Erro', erro_grave: 'Erro grave' };
  var sol = advice.solution, solX = null;
  if (sol) {
    var ks = sol.filter(function (x) { return kind(x.action) === kt; }).sort(function (a, b) { return a.loss - b.loss; });
    solX = ks[0] || null;
  }
  var inAlt = advice.alternatives.filter(function (a) { return kind(a.action) === kt; })[0], ev = advice.callEV / pot;
  if (t === 'fold' && !c.toCall) { G = 'erro'; why = 'Desistir quando o check é grátis abre mão do pote sem necessidade.'; }
  else if (ka === kt) {
    G = 'excelente'; why = 'Sua decisão coincide com a recomendação: ' + ACT_PT[advice.action] + '.';
    if (kt === 'agg' && to != null) {
      var r = (to - c.bet) / Math.max(1, advice.amount - c.bet), over = (to - c.bet) / pot;
      if (r > 3 && over > 1.5) { G = 'erro'; why = 'Aumentar está certo, mas o tamanho foi muito maior que o necessário: arrisca fichas demais e afasta mãos piores.'; }
      else if (r > 1.75 || r < 0.55) { G = 'imprecisao'; why = 'A agressão está certa, mas o tamanho foi ' + (r > 1 ? 'grande' : 'pequeno') + ' demais. Sugestão: ' + bbTxt(advice.amount, c.bb) + '.'; }
      else if (r > 1.35 || r < 0.75) { G = 'boa'; why = 'Boa decisão, com tamanho um pouco ' + (r > 1 ? 'maior' : 'menor') + ' que os ' + bbTxt(advice.amount, c.bb) + ' sugeridos.'; }
    }
  } else if (solX && !(kt === 'agg' && to != null && to - c.bet > 1.75 * Math.max(1, solX.amount - c.bet))) {
    var lo = solX.loss, cst = lo < 0.015 ? 'quase nada' : 'cerca de ' + String(Math.round(lo * 100) / 100).replace('.', ',') + ' bb';
    G = solX.freq >= 0.2 ? 'excelente' : solX.freq >= 0.04 || lo <= 0.05 ? 'boa' : lo <= 0.12 ? 'imprecisao' : lo <= 1 ? 'erro' : 'erro_grave';
    why = solX.freq >= 0.04 ? 'A solução mistura aqui: a sua jogada aparece em ' + pc(solX.freq) + ' das vezes, e ' + ACT_PT[advice.action] + ' em ' + pc(sol[0].freq) + '.' : 'A solução prefere ' + ACT_PT[advice.action] + '. A sua jogada custa ' + cst + ' em média.';
  } else if (inAlt && !(kt === 'agg' && to != null && to - c.bet > 2.2 * Math.max(1, inAlt.amount - c.bet))) {
    G = advice.confidence >= 0.8 ? 'imprecisao' : 'boa';
    why = 'A recomendação principal era ' + ACT_PT[advice.action] + ', mas a sua escolha é uma alternativa possível. ' + inAlt.note;
  } else if (kt === 'fold') {
    G = ka === 'agg' ? (advice.confidence > 0.75 ? 'erro_grave' : 'erro') : ev > 0.25 ? 'erro_grave' : ev > 0.08 ? 'erro' : 'imprecisao';
    if (c.street === 'preflop' && c.toCall <= 1.5 * c.bb && G === 'erro_grave' && c.handPct > 10) G = 'erro';
    why = 'Você desistiu de uma mão que deveria continuar. Equidade estimada de ' + pc(advice.equity) + (c.toCall ? ', com preço de ' + pc(advice.potOdds) : '') + '.';
  } else if (kt === 'call' && ka === 'fold') {
    G = ev < -0.12 || c.toCall > 20 * c.bb ? 'erro_grave' : ev < -0.03 || advice.confidence > 0.8 ? 'erro' : 'imprecisao';
    if (G === 'erro_grave' && c.toCall <= 1.5 * c.bb) G = 'erro';
    why = 'O call não compensa: preço de ' + pc(advice.potOdds) + ' e equidade estimada de ' + pc(advice.equity) + (ev >= 0 ? ', que é difícil de realizar até o showdown.' : '.');
  } else if (kt === 'agg') {
    var risk = ((to == null ? c.maxTo : to) - c.bet) / c.bb;
    G = ka === 'fold' ? (risk > 25 ? 'erro_grave' : 'erro') : risk > 30 && advice.equity < 0.5 ? 'erro_grave' : advice.confidence > 0.78 ? 'erro' : 'imprecisao';
    why = 'Agressão sem base suficiente aqui. A recomendação era ' + ACT_PT[advice.action] + '.';
  } else { // passivo quando era para apostar/aumentar
    G = advice.confidence > 0.82 ? 'erro' : 'imprecisao';
    why = 'Linha passiva demais: era hora de ' + (advice.action === 'allin' ? 'ir all-in' : advice.action === 'bet' ? 'apostar' : 'aumentar') + ' para ' + bbTxt(advice.amount, c.bb) + '.';
  }
  var main = c.street === 'preflop' ? advice.reasons[advice.reasons.length - 1] : advice.reasons[Math.min(3, advice.reasons.length - 1)];
  return { grade: G, label: label[G], score: levels[G], explanation: why + (main && G !== 'excelente' && !solX ? ' ' + main : ''), recommended: { action: advice.action, amount: advice.amount }, concepts: advice.concepts.slice() };
}

/* ================= 12. BOTS ================= */
/* vpip/pfr/threeBet em % das maos; agg 0..1; bluff 0..1; loose = quanto aceita pagar abaixo do preco */
var BOT_PROFILES = {
  nit: { id: 'nit', name: 'Nit', nick: 'Seu Cofre', description: 'Joga pouquíssimas mãos e só coloca muitas fichas com jogo forte.', counter: 'Roube os blinds dele e desista quando ele aumentar.', vpip: 13, pfr: 10, threeBet: 3, agg: 0.45, bluff: 0.03, loose: -0.06, size: 0.6 },
  tag: { id: 'tag', name: 'TAG (sólido e agressivo)', nick: 'Dona Régua', description: 'Escolhe bem as mãos e joga de forma agressiva quando entra.', counter: 'Respeite os aumentos e dispute os potes pequenos em posição.', vpip: 21, pfr: 17, threeBet: 6.5, agg: 0.7, bluff: 0.13, loose: -0.01, size: 0.6 },
  lag: { id: 'lag', name: 'LAG (solto e agressivo)', nick: 'Ventania', description: 'Entra em muitos potes, re-aumenta com frequência e pressiona em todas as ruas.', counter: 'Pague mais com mãos médias e deixe que ele blefe.', vpip: 32, pfr: 26, threeBet: 11, agg: 0.82, bluff: 0.27, loose: 0.02, size: 0.7 },
  station: { id: 'station', name: 'Pagador (calling station)', nick: 'Tio Paga-Tudo', description: 'Paga demais, aumenta pouco e quase nunca desiste de um par.', counter: 'Não blefe. Aposte por valor com mais mãos e tamanhos maiores.', vpip: 48, pfr: 7, threeBet: 1.5, agg: 0.25, bluff: 0.03, loose: 0.16, size: 0.45 },
  maniac: { id: 'maniac', name: 'Maníaco', nick: 'Pavio Curto', description: 'Aposta e aumenta com quase qualquer coisa, muitas vezes em tamanhos exagerados.', counter: 'Espere uma mão boa e pague até o fim.', vpip: 60, pfr: 45, threeBet: 20, agg: 0.92, bluff: 0.5, loose: 0.07, size: 0.95 },
  regular: { id: 'regular', name: 'Regular equilibrado', nick: 'Professora Média', description: 'Segue tabelas de posição, calcula o preço e varia as jogadas próximas.', counter: 'Não há falha óbvia: jogue sólido e em posição.', vpip: 24, pfr: 19, threeBet: 8, agg: 0.7, bluff: 0.18, loose: 0, size: 0.6, usesAdvice: true },
  recreativo: { id: 'recreativo', name: 'Recreativo passivo', nick: 'Primo do Churrasco', description: 'Entra de limp, joga pelo prazer de ver o flop e desiste quando não acerta nada.', counter: 'Isole os limps dele em posição e faça apostas de continuação.', vpip: 38, pfr: 9, threeBet: 2, agg: 0.35, bluff: 0.07, loose: 0.04, size: 0.5 }
};
function resolveProfile(p) {
  if (!p) return null;
  var o = typeof p === 'string' ? BOT_PROFILES[p] : p.id && BOT_PROFILES[p.id] ? Object.assign({}, BOT_PROFILES[p.id], p) : p;
  if (!o) throw new Error('Perfil de bot desconhecido: ' + p);
  return Object.assign({}, BOT_PROFILES.tag, o);
}
/* Decide SO com a view do proprio assento (sem cartas alheias nem baralho). */
function decideBot(view, pf, rng) {
  var L = view.legal, me = view.players[view.seat], bb = view.bb, opp = live(view), toCall = L.toCall, eff = effStack(view), effBB = eff / bb;
  if (pf.usesAdvice) {
    var a = adviseView(view, { iterations: 260, rng: rng });
    if (a.solution) { var z = rng(), q0 = a.solution.filter(function (x) { return z > 0 && (z -= x.freq) <= 0; })[0] || a.solution[0]; return q0.action === 'raise' && view.legal.canRaise ? { type: 'raise', amount: q0.amount } : q0.action === 'allin' && view.legal.canRaise ? { type: 'allin' } : q0.action === 'raise' || q0.action === 'allin' ? { type: 'call' } : { type: q0.action }; }
    if (a.confidence < 0.66 && a.alternatives.length && rng() < 0.35) return { type: a.alternatives[0].action, amount: a.alternatives[0].amount };
    return { type: a.action, amount: a.amount };
  }
  var fold = { type: toCall ? 'fold' : 'check' }, call = { type: toCall ? 'call' : 'check' };
  function raise(to) { return L.canRaise ? { type: 'raise', amount: sizeTo(view, to * (0.9 + 0.2 * rng())) } : call; }
  if (view.street === 'preflop') {
    var I = preInfo(view), k = HIDX[handClass(view.hole[0], view.hole[1])], q = PCT[k], b = BEHIND[me.chartPos] || 2;
    var pm = view.numPlayers <= 3 ? 1.7 : b >= 7 ? 0.6 : b >= 5 ? 0.75 : b === 4 ? 0.9 : b === 3 ? 1.15 : 1.6;
    if (/^BB/.test(me.chartPos)) pm = view.numPlayers === 2 ? 1.9 : 1.3;
    if (I.raises === 0) {
      if (effBB <= 12 && toCall) return thr('push', BEHIND[me.chartPos] || 1, k) >= effBB / (1 + pf.loose * 3 + (pf.vpip - 24) / 80) && L.canRaise ? { type: 'allin' } : pf.agg < 0.4 && q < pf.vpip * 0.7 ? call : fold;
      if (q <= pf.pfr * pm * (I.limpers ? 0.8 : 1)) return raise(bb * ((effBB < 25 ? 2.1 : 2.2 + pf.size * 0.6) + I.limpers));
      if (!toCall) return call;
      var limpable = pf.vpip - pf.pfr > 12 || I.limpers > 0 || me.chartPos === 'SB';
      return limpable && q <= pf.vpip * pm ? call : fold;
    }
    var size = view.currentBet / bb, heavy = toCall >= 0.35 * me.stack;
    if (heavy || L.callIsAllIn || !L.canRaise) {
      var e = eqIds(view.hole.map(toId), [], opp.map(function (p) { return estimateRange(view, p.seat).combos; }), 250, rng).equity, po = toCall / (view.pot + toCall);
      if (e < po + 0.03 - pf.loose) return fold;
      return e > 0.55 && L.canRaise ? { type: 'allin' } : call;
    }
    var tb = pf.threeBet * (I.raises === 1 ? 1 : 0.4) * (view.numPlayers === 2 ? 1.7 : 1);
    if (q <= tb || (I.raises === 1 && q < 45 && rng() < pf.bluff * 0.12)) return raise(view.currentBet * (I.raises === 1 ? 3 + I.callers + (inPosition(view) ? 0 : 0.7) : 2.3));
    var cr = pf.vpip * (I.raises === 1 ? 0.85 : 0.35) * (/^BB/.test(me.chartPos) ? 1.5 : 1) * clamp(3 / size, 0.35, 1.25) * (view.numPlayers === 2 ? 1.5 : 1);
    return q <= cr ? call : fold;
  }
  var H = readHand(view.hole, view.board), T = boardTexture(view.board), river = view.street === 'river', pot = view.pot;
  var E = eqIds(view.hole.map(toId), view.boardIds, opp.map(function (p) { return estimateRange(view, p.seat).combos; }), 220, rng).equity, n = opp.length;
  var fr = pf.size * (0.75 + 0.5 * rng()) * (T.wet >= 2 ? 1.1 : 0.9), strong = E > 0.62 - 0.08 * (n - 1);
  if (!toCall) {
    if (!L.canRaise) return call;
    if (strong && H.tier >= 2 && rng() < 0.45 + pf.agg * 0.6) return raise(me.bet + pot * fr);
    if (H.outs >= 8 && rng() < pf.agg * 0.6) return raise(me.bet + pot * fr);
    var cb = view.street === 'flop' && preInfo(view).last === view.seat ? 0.35 * pf.agg : 0;
    if (rng() < (pf.bluff + cb) / n) return raise(me.bet + pot * fr);
    return call;
  }
  var price = toCall / (pot + toCall), need = price - pf.loose + (H.tier <= 1 && H.outs < 8 ? 0.05 : 0) - (!river && H.outs >= 8 ? 0.05 : 0);
  if (L.canRaise && H.tier >= 4 && E > 0.72 - pf.agg * 0.12 && rng() < 0.2 + pf.agg * 0.6) return raise(view.currentBet * (2.4 + pf.size));
  if (L.canRaise && n === 1 && rng() < pf.bluff * (H.outs >= 8 ? 0.6 : 0.18)) return raise(view.currentBet * (2.4 + pf.size));
  return E >= need ? call : fold;
}
function sanitize(d, L) { // garante acao legal
  var t = d.type;
  if (t === 'allin') { if (L.actions.indexOf('allin') >= 0) return { type: 'allin' }; t = 'call'; }
  if (t === 'raise' || t === 'bet') {
    if (L.canRaise) { var to = Math.round(clamp(d.amount, L.minTo, L.maxTo)); return to >= L.maxTo ? { type: 'allin' } : { type: L.currentBet > 0 ? 'raise' : 'bet', amount: to }; }
    t = 'call';
  }
  if (t === 'call' && !L.toCall) t = 'check';
  if (t === 'check' && L.toCall) t = 'fold';
  if (t === 'fold' && !L.toCall) t = 'check';
  return { type: t };
}

/* ================= 13. MESA ================= */
var EARLY = { 2: [], 3: [], 4: ['CO'], 5: ['HJ', 'CO'], 6: ['LJ', 'HJ', 'CO'], 7: ['MP', 'LJ', 'HJ', 'CO'], 8: ['UTG1', 'MP', 'LJ', 'HJ', 'CO'], 9: ['UTG', 'UTG1', 'MP', 'LJ', 'HJ', 'CO'] };
var STREETS = ['preflop', 'flop', 'turn', 'river'];
function isInt(x) { return typeof x === 'number' && isFinite(x) && Math.floor(x) === x; }

function createTable(o) {
  o = o || {};
  var N = o.seats || 6, rng = o.rng || Math.random;
  if (!isInt(N) || N < 2 || N > 9) throw new Error('A mesa aceita de 2 a 9 lugares');
  var botRng = seededRng(Math.floor(rng() * 4294967296)); // separado do baralho
  var S = {
    handNo: 0, street: null, board: [], pot: 0, currentBet: 0, minRaise: 0, button: -1, sbSeat: -1, bbSeat: -1, toAct: -1,
    handOver: true, sb: o.sb == null ? 50 : o.sb, bb: o.bb == null ? 100 : o.bb, ante: o.ante || 0, players: [], pots: [], winners: []
  };
  function checkBlinds() { if (!isInt(S.sb) || !isInt(S.bb) || !isInt(S.ante) || S.bb <= 0 || S.sb < 0 || S.sb > S.bb || S.ante < 0) throw new Error('Blinds ou ante inválidos: use números inteiros, com sb <= bb'); }
  checkBlinds();
  var bots = o.bots || [], direct = bots.length === N, cyc = ['tag', 'station', 'lag', 'nit', 'regular', 'recreativo', 'maniac', 'tag'];
  var profiles = [], holes = [], deck = [], stats = [], hist = [], log = null, lastBB = -1, prevCount = 0, vp = {}, pr = {};
  var nameCount = {};
  for (var i = 0; i < N; i++) {
    var pf = direct ? resolveProfile(bots[i]) : i === 0 ? null : resolveProfile(i - 1 < bots.length ? bots[i - 1] : cyc[(i - 1) % cyc.length]);
    profiles.push(pf);
    var nm = o.names && o.names[i] || (pf ? pf.nick || pf.name : 'Você');
    nameCount[nm] = (nameCount[nm] || 0) + 1; if (nameCount[nm] > 1) nm += ' ' + nameCount[nm];
    var stk = o.stacks ? o.stacks[i] : o.stack == null ? 10000 : o.stack;
    if (!isInt(stk) || stk < 0) throw new Error('Stack inválido');
    S.players.push({ seat: i, name: nm, isBot: !!pf, profileId: pf ? pf.id || 'custom' : null, stack: stk, bet: 0, total: 0, folded: true, allIn: false, out: stk === 0, position: null, positionLabel: null, chartPos: null, acted: false, lastLevel: 0, lastAction: null, shown: null });
    stats.push({ hands: 0, vpip: 0, pfr: 0, aggr: 0, passive: 0 }); holes.push(null);
  }
  function P(i) { return S.players[i]; }
  function inHand() { return S.players.filter(function (p) { return !p.out && !p.folded; }); }
  function nextSeat(from, test) { for (var i = 1; i <= N; i++) { var p = P((from + i) % N); if (test(p)) return p.seat; } return -1; }
  function notOut(p) { return !p.out; }
  function put(p, n) { n = Math.min(n, p.stack); p.stack -= n; p.bet += n; p.total += n; S.pot += n; if (p.stack === 0) p.allIn = true; return n; }
  function maxOther(p) { return inHand().reduce(function (m, q) { return q === p ? m : Math.max(m, q.bet); }, 0); }
  function needs(p) {
    if (p.out || p.folded || p.allIn) return false;
    var act = inHand().filter(function (q) { return !q.allIn; });
    if (act.length === 1 && p.bet >= maxOther(p)) return false;
    return !p.acted || p.bet < S.currentBet;
  }
  function legalActions() {
    if (S.handOver || S.toAct < 0) return null;
    var p = P(S.toAct), others = inHand().filter(function (q) { return q !== p; }), allAll = others.every(function (q) { return q.allIn; });
    var level = allAll ? Math.min(S.currentBet, maxOther(p)) : S.currentBet, due = Math.max(0, level - p.bet), toCall = Math.min(due, p.stack);
    var reopened = !p.acted || S.currentBet - p.lastLevel >= S.minRaise;
    var canRaise = !allAll && reopened && p.stack > due, maxTo = p.bet + p.stack, minTo = Math.min(maxTo, S.currentBet + S.minRaise);
    var A = ['fold']; if (toCall) A.push('call'); else A.push('check');
    if (canRaise) A.push(S.currentBet > 0 ? 'raise' : 'bet');
    if (canRaise || (toCall && toCall === p.stack)) A.push('allin');
    return { seat: p.seat, actions: A, toCall: toCall, callTo: p.bet + toCall, callIsAllIn: toCall > 0 && toCall === p.stack, canCheck: !toCall, canRaise: canRaise, minTo: canRaise ? minTo : null, maxTo: canRaise ? maxTo : null, currentBet: S.currentBet, pot: S.pot, bet: p.bet, stack: p.stack };
  }
  function startHand(setup) {
    setup = setup || {};
    if (!S.handOver) throw new Error('A mão atual ainda não terminou');
    S.players.forEach(function (p) { p.out = p.stack <= 0; });
    var A = S.players.filter(notOut), n = A.length;
    if (n < 2) return null;
    // baralho: Fisher-Yates; "setup" permite montar situacoes de treino
    var used = {}, k, j, all = [];
    holes = S.players.map(function () { return null; });
    if (setup.holes) Object.keys(setup.holes).forEach(function (s) { if (setup.holes[s] && !P(+s).out) { holes[s] = setup.holes[s].map(toId); all = all.concat(holes[s]); if (holes[s].length !== 2) throw new Error('Cada jogador recebe 2 cartas'); } });
    var fixed = (setup.board || []).map(toId); toIds(all.concat(fixed)).forEach(function (c) { used[c] = 1; });
    deck = []; for (k = 0; k < 52; k++) if (!used[k]) deck.push(k);
    for (k = deck.length - 1; k > 0; k--) { j = Math.floor(rng() * (k + 1)); var t = deck[k]; deck[k] = deck[j]; deck[j] = t; }
    // botao
    if (setup.button != null) { if (!P(setup.button) || P(setup.button).out) throw new Error('Botão inválido'); S.button = setup.button; }
    else if (S.button < 0) S.button = o.button != null && !P(o.button).out ? o.button : A[Math.floor(rng() * n)].seat;
    else {
      S.button = nextSeat(S.button, notOut);
      if (n === 2 && prevCount > 2 && nextSeat(S.button, notOut) === lastBB) S.button = lastBB; // ninguem paga BB duas vezes seguidas
    }
    prevCount = n; S.handNo++;
    S.sbSeat = n === 2 ? S.button : nextSeat(S.button, notOut); S.bbSeat = nextSeat(S.sbSeat, notOut); lastBB = S.bbSeat;
    var names = n === 2 ? ['BTN', 'BB'] : ['BTN', 'SB', 'BB'].concat(EARLY[n]), s = S.button;
    S.players.forEach(function (p) { p.bet = p.total = 0; p.folded = p.out; p.allIn = false; p.acted = false; p.lastLevel = 0; p.lastAction = null; p.shown = null; p.position = p.positionLabel = p.chartPos = null; });
    names.forEach(function (nm, idx) {
      var p = P(s); p.position = nm; p.chartPos = n === 2 ? nm + '_HU' : nm;
      p.positionLabel = n === 2 && nm === 'BTN' ? 'BTN/SB' : n >= 7 && idx === 3 ? 'UTG' : nm === 'UTG1' ? 'UTG+1' : nm;
      s = nextSeat(s, notOut);
    });
    S.street = 'preflop'; S.board = []; S.pot = 0; S.pots = []; S.winners = []; S.handOver = false; S.currentBet = 0; S.minRaise = S.bb;
    vp = {}; pr = {}; A.forEach(function (p) { stats[p.seat].hands++; });
    log = { handNo: S.handNo, button: S.button, sbSeat: S.sbSeat, bbSeat: S.bbSeat, sb: S.sb, bb: S.bb, ante: S.ante,
      players: A.map(function (p) { return { seat: p.seat, name: p.name, isBot: p.isBot, profileId: p.profileId, position: p.position, positionLabel: p.positionLabel, startStack: p.stack }; }),
      posts: [], actions: [], board: [], uncalled: null, pots: [], showdown: [], winners: [], results: {}, holeCards: null, complete: false };
    if (S.ante) A.forEach(function (p) { var a = put(p, S.ante); p.bet = 0; log.posts.push({ seat: p.seat, type: 'ante', amount: a }); });
    [[S.sbSeat, S.sb, 'sb'], [S.bbSeat, S.bb, 'bb']].forEach(function (x) { if (x[1] > 0) log.posts.push({ seat: x[0], type: x[2], amount: put(P(x[0]), x[1]) }); });
    S.currentBet = S.bb;
    for (k = 0; k < 2; k++) { s = S.button; for (j = 0; j < n; j++) { s = nextSeat(s, notOut); if (!holes[s]) holes[s] = []; if (holes[s].length < 2) holes[s].push(deck.pop()); } }
    // o board fixado (treino) sai primeiro
    for (k = fixed.length - 1; k >= 0; k--) deck.push(fixed[k]);
    advance(S.bbSeat);
    return S;
  }
  function advance(from) {
    if (inHand().length === 1) return finish();
    var nx = nextSeat(from, needs);
    if (nx >= 0) { S.toAct = nx; return; }
    refund();
    S.toAct = -1;
    var st = STREETS.indexOf(S.street);
    if (st === 3) return finish();
    S.street = STREETS[st + 1];
    for (var i = 0; i < (st === 0 ? 3 : 1); i++) S.board.push(toStr(deck.pop()));
    log.board = S.board.slice();
    S.players.forEach(function (p) { p.bet = 0; p.acted = false; p.lastLevel = 0; if (!p.folded) p.lastAction = null; });
    S.currentBet = 0; S.minRaise = S.bb;
    if (inHand().filter(function (p) { return !p.allIn; }).length <= 1) inHand().forEach(function (p) { p.shown = holes[p.seat].map(toStr); }); // all-in: cartas abertas
    advance(S.button);
  }
  function refund() { // devolve a parte nao paga
    var a = S.players.filter(notOut).sort(function (x, y) { return y.total - x.total; }), d = a[0].total - a[1].total;
    if (d > 0 && !a[0].folded) {
      a[0].total -= d; a[0].bet = Math.max(0, a[0].bet - d); a[0].stack += d; a[0].allIn = false; S.pot -= d;
      log.uncalled = { seat: a[0].seat, amount: d };
    }
  }
  function finish() {
    refund(); S.toAct = -1;
    var L = inHand(), show = L.length > 1, sc = {}, dist = function (s) { return (s - S.button - 1 + N) % N; };
    if (show) L.slice().sort(function (a, b) { return dist(a.seat) - dist(b.seat); }).forEach(function (p) {
      var c = holes[p.seat].concat(S.board.map(toId)), v = evalIds(c, c.length); sc[p.seat] = v; p.shown = holes[p.seat].map(toStr);
      log.showdown.push({ seat: p.seat, cards: p.shown.slice(), score: v, hand: handName(v) });
    });
    var lv = L.map(function (p) { return p.total; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).sort(function (a, b) { return a - b; }), prev = 0, wins = {};
    lv.forEach(function (l, idx) {
      var top = idx === lv.length - 1, amt = 0;
      S.players.forEach(function (p) { if (!p.out) amt += (top ? p.total : Math.min(p.total, l)) - Math.min(p.total, prev); });
      prev = l; if (!amt) return;
      var el = L.filter(function (p) { return p.total >= l; }), best = show ? Math.max.apply(null, el.map(function (p) { return sc[p.seat]; })) : 0;
      var w = (show ? el.filter(function (p) { return sc[p.seat] === best; }) : el).sort(function (a, b) { return dist(a.seat) - dist(b.seat); });
      var share = Math.floor(amt / w.length), odd = amt - share * w.length;
      S.pots.push({ amount: amt, eligible: el.map(function (p) { return p.seat; }), winners: w.map(function (p, i) { var x = share + (i < odd ? 1 : 0); p.stack += x; wins[p.seat] = (wins[p.seat] || 0) + x; return { seat: p.seat, amount: x }; }) });
    });
    S.winners = Object.keys(wins).map(function (s) { return { seat: +s, name: P(+s).name, amount: wins[s], hand: show ? handName(sc[s]) : null }; });
    log.pots = S.pots; log.winners = S.winners; log.board = S.board.slice(); log.holeCards = {};
    log.players.forEach(function (p) { log.results[p.seat] = P(p.seat).stack - p.startStack; log.holeCards[p.seat] = holes[p.seat].map(toStr); });
    log.complete = true; S.handOver = true; S.pot = 0; hist.push(log);
    S.players.forEach(function (p) { p.bet = 0; p.allIn = false; });
  }
  function act(a) {
    if (typeof a === 'string') a = { type: a };
    var L = legalActions(); if (!L) throw new Error('Não há ação pendente');
    var p = P(S.toAct), t = String(a && a.type).toLowerCase(), to;
    if (t === 'allin') { if (L.actions.indexOf('allin') < 0) throw new Error('All-in não é permitido agora'); if (L.canRaise) { t = 'raise'; to = L.maxTo; } else t = 'call'; }
    else if (t === 'bet' || t === 'raise') {
      if (!L.canRaise) throw new Error('Não é permitido apostar ou aumentar agora');
      to = a.amount; if (!isInt(to)) throw new Error('O valor precisa ser um número inteiro de fichas');
      if (to > L.maxTo) throw new Error('Fichas insuficientes: máximo ' + L.maxTo);
      if (to < L.minTo) throw new Error('Valor mínimo: ' + L.minTo);
    } else if (t === 'check') { if (L.toCall) throw new Error('Não é possível dar check diante de uma aposta'); }
    else if (t === 'call') { if (!L.toCall) throw new Error('Não há aposta para pagar'); }
    else if (t !== 'fold') throw new Error('Ação desconhecida: ' + t);
    var rec = { street: S.street, seat: p.seat, name: p.name, position: p.position, type: t, to: p.bet, added: 0, toCall: L.toCall, potBefore: S.pot, stackBefore: p.stack, allIn: false }, st = stats[p.seat];
    if (t === 'fold') p.folded = true;
    else if (t === 'call') rec.added = put(p, L.toCall);
    else if (t === 'raise' || t === 'bet') {
      rec.type = S.currentBet > 0 ? 'raise' : 'bet'; rec.added = put(p, to - p.bet);
      var inc = to - S.currentBet; if (inc >= S.minRaise) { S.minRaise = inc; } else rec.shortAllIn = true;
      S.currentBet = to;
    }
    p.acted = true; p.lastLevel = S.currentBet; rec.to = p.bet; rec.allIn = p.allIn;
    if (S.street === 'preflop') {
      if (rec.added && !vp[p.seat]) { vp[p.seat] = 1; st.vpip++; }
      if (rec.type === 'raise' && !pr[p.seat]) { pr[p.seat] = 1; st.pfr++; }
    } else if (rec.type === 'bet' || rec.type === 'raise') st.aggr++; else st.passive++;
    p.lastAction = { type: rec.type, to: rec.to, allIn: rec.allIn };
    log.actions.push(rec);
    advance(p.seat);
    return rec;
  }
  /* Copia so com o que o assento pode ver. */
  function viewFor(seat) {
    if (!P(seat)) throw new Error('Lugar inválido');
    var L = legalActions();
    return {
      seat: seat, handNo: S.handNo, street: S.street, board: S.board.slice(), boardIds: S.board.map(toId), pot: S.pot, currentBet: S.currentBet, minRaise: S.minRaise,
      button: S.button, sb: S.sb, bb: S.bb, ante: S.ante, handOver: S.handOver, toAct: S.toAct, numPlayers: S.players.filter(notOut).length,
      hole: holes[seat] ? holes[seat].map(toStr) : [],
      players: S.players.map(function (p) { return { seat: p.seat, name: p.name, stack: p.stack, bet: p.bet, total: p.total, folded: p.folded, allIn: p.allIn, out: p.out, position: p.position, positionLabel: p.positionLabel, chartPos: p.chartPos, shown: p.shown ? p.shown.slice() : null }; }),
      actions: log ? log.actions.map(function (a) { return Object.assign({}, a); }) : [], stats: stats.map(function (s) { return Object.assign({}, s); }),
      legal: L && L.seat === seat ? L : null
    };
  }
  function botAct() {
    var L = legalActions(); if (!L) throw new Error('Não há ação pendente');
    if (!profiles[L.seat]) throw new Error('A vez é de um jogador humano');
    return act(sanitize(decideBot(viewFor(L.seat), profiles[L.seat], botRng), L));
  }
  var table = {
    state: S, startHand: startHand, legalActions: legalActions, act: act, botAct: botAct, viewFor: viewFor, history: hist,
    isBotTurn: function () { return !S.handOver && S.toAct >= 0 && !!profiles[S.toAct]; },
    runBots: function () { var r = []; while (table.isBotTurn()) r.push(table.botAct()); return r; },
    getStats: function (s) { return Object.assign({}, stats[s]); },
    setBlinds: function (b) { if (!S.handOver) throw new Error('Mude os blinds entre as mãos'); var old = [S.sb, S.bb, S.ante]; if (b.sb != null) S.sb = b.sb; if (b.bb != null) S.bb = b.bb; if (b.ante != null) S.ante = b.ante; try { checkBlinds(); } catch (e) { S.sb = old[0]; S.bb = old[1]; S.ante = old[2]; throw e; } },
    rebuy: function (s, n) { if (!S.handOver) throw new Error('Recompra só entre as mãos'); if (!isInt(n) || n <= 0) throw new Error('Valor inválido'); P(s).stack += n; P(s).out = false; },
    totalChips: function () { return S.players.reduce(function (t, p) { return t + p.stack; }, S.pot); }
  };
  Object.defineProperty(table, 'log', { enumerable: true, get: function () { return log; } });
  return table;
}

/* ================= 14. HISTORICO EM TEXTO ================= */
function handToText(log, heroSeat) {
  var nm = {}, o = [], st = null, nb = { flop: 3, turn: 4, river: 5 };
  log.players.forEach(function (p) { nm[p.seat] = p.name; });
  o.push('Mão nº ' + log.handNo + ' | Hold\'em No Limit | blinds ' + log.sb + '/' + log.bb + (log.ante ? ' ante ' + log.ante : '') + ' | fichas fictícias');
  log.players.forEach(function (p) { o.push('Lugar ' + (p.seat + 1) + ': ' + p.name + ' (' + p.positionLabel + ', ' + p.startStack + ' fichas)'); });
  log.posts.forEach(function (p) { o.push(nm[p.seat] + ' coloca ' + p.type.toUpperCase() + ' ' + p.amount); });
  if (heroSeat != null && log.holeCards && log.holeCards[heroSeat]) o.push('Cartas de ' + nm[heroSeat] + ': [' + log.holeCards[heroSeat].join(' ') + ']');
  function head(s) { o.push('*** ' + (s === 'preflop' ? 'PRÉ-FLOP' : s.toUpperCase()) + ' ***' + (nb[s] ? ' [' + log.board.slice(0, nb[s]).join(' ') + ']' : '')); }
  log.actions.forEach(function (a) {
    if (a.street !== st) { st = a.street; head(st); }
    var v = { fold: 'desiste', check: 'dá check', call: 'paga ' + a.added, bet: 'aposta ' + a.to, raise: 'aumenta para ' + a.to }[a.type];
    o.push(nm[a.seat] + ' ' + v + (a.allIn ? ' (all-in)' : ''));
  });
  if (log.board.length && (st === null || log.board.length > (nb[st] || 0))) o.push('Board final: [' + log.board.join(' ') + ']');
  if (log.uncalled) o.push('Aposta não paga devolvida a ' + nm[log.uncalled.seat] + ': ' + log.uncalled.amount);
  log.showdown.forEach(function (s) { o.push(nm[s.seat] + ' mostra [' + s.cards.join(' ') + '] ' + s.hand); });
  log.winners.forEach(function (w) { o.push(nm[w.seat] + ' ganha ' + w.amount); });
  return o.join('\n');
}

/* Ranges publicos (sem olhar cartas fechadas) no comeco de uma rua, para o solver: lista de combos em texto. */
function streetRanges(view, seat, street) {
  var ord = { preflop: 0, flop: 1, turn: 2, river: 3 }, v = Object.assign({}, view, { hole: [], actions: view.actions.filter(function (a) { return ord[a.street] < ord[street]; }) });
  var bd = view.boardIds.slice(0, NB[street]), e = estimateRange(v, seat);
  if (e.weights && street === 'flop') { // antes do flop ja calculado: cada mao com a sua frequencia
    var cw = []; for (var h = 0; h < 169; h++) if (e.weights[h] > 0.02) CLASS[h].forEach(function (p) { if (bd.indexOf(p >> 6) < 0 && bd.indexOf(p & 63) < 0) cw.push([toStr(p >> 6), toStr(p & 63), Math.round(e.weights[h] * 100) / 100]); });
    if (cw.length) return { desc: e.desc, line: e.line, combos: cw, solved: true };
  }
  return { desc: e.desc, line: e.line, combos: Array.from(e.combos).filter(function (p) { return bd.indexOf(p >> 6) < 0 && bd.indexOf(p & 63) < 0; }).map(function (p) { return [toStr(p >> 6), toStr(p & 63)]; }), solved: !!e.weights };
}

var PokerEngine = {
  version: '1.0.0', evaluate: evaluate, equity: equity, parseRange: parseRange, createTable: createTable, advise: advise, adviseView: adviseView, gradeDecision: gradeDecision, preflopChart: preflopChart, chartPercent: chartPct,
  BOT_PROFILES: BOT_PROFILES, CONCEPTS: CONCEPTS, HANDS: HANDS.slice(), DISCLAIMER: DISCLAIMER,
  POSITIONS: ['UTG', 'UTG1', 'MP', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB', 'BTN_HU', 'BB_HU'], SITUATIONS: ['rfi', 'push', 'callPush', 'vsRaise', 'vs3bet', 'vs4bet', 'vsLimp'],
  handClass: handClass, handPercentile: function (h) { return PCT[HIDX[h]]; }, boardTexture: boardTexture, readHand: readHand, decideBot: decideBot, handToText: handToText, streetRanges: streetRanges, solved: solved, solvedHand: solvedHand, solvedPct: solvedPct, solvedPath: solvedPath, solvedRange: solvedRange, openPct: rfiPct, seededRng: seededRng,
  _internal: { CLASS: CLASS, evalIds: evalIds, evalMasks: evalMasks }
};
root.PokerEngine = PokerEngine;
if (typeof module !== 'undefined' && module.exports) module.exports = PokerEngine;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
