/* PokerAnalysis — analisador de históricos de mãos de sessões JÁ ENCERRADAS (No-Limit Hold'em).
 * Só recebe texto exportado; não lê mesas ao vivo. Sem dependências. Navegador e Node. */
(function (root) {
'use strict';

/* ================= utilidades ================= */
const STREETS = ['preflop', 'flop', 'turn', 'river'];
const NOME_RUA = { preflop: 'Pré-flop', flop: 'Flop', turn: 'Turn', river: 'River' };
const RANKS = '23456789TJQKA';
const MONEY = '[$€£¥₮]?\\s?\\d[\\d.,]*';
const CUR = { '$': 'USD', '€': 'EUR', '£': 'GBP', '¥': 'CNY', '₮': 'USDT' };
const r2 = x => Math.round((x + Number.EPSILON * Math.sign(x)) * 100) / 100 + 0;
const r1 = x => Math.round(x * 10) / 10 + 0;
function num(s) {
  let t = String(s).replace(/[^\d.,]/g, '').replace(/[.,]$/, '');
  if (/^\d+,\d{1,2}$/.test(t)) t = t.replace(',', '.');      // 1,50 -> 1.50
  else t = t.replace(/,/g, '');                                 // 1,500 -> 1500
  const v = parseFloat(t);
  if (!isFinite(v)) throw new Error('valor numérico inválido: "' + s + '"');
  return v;
}
const fmt = (x, d) => Number(x).toFixed(d === undefined ? 1 : d).replace('.', ',');
const pctTxt = x => fmt(x * 100, 0) + '%';
function cards(s) {
  const a = s.trim().split(/\s+/).filter(Boolean).map(c => c.replace(/^10/, 'T'));
  a.forEach(c => { if (!/^[2-9TJQKA][cdhs]$/.test(c)) throw new Error('carta inválida: "' + c + '"'); });
  return a;
}
function comboName(cs) {
  if (!cs || cs.length !== 2) return null;
  const [a, b] = cs.slice().sort((x, y) => RANKS.indexOf(y[0]) - RANKS.indexOf(x[0]));
  return a[0] === b[0] ? a[0] + b[0] : a[0] + b[0] + (a[1] === b[1] ? 's' : 'o');
}

/* ================= salas ================= 
 * Para adicionar outra sala: PokerAnalysis.registerRoom({site, isHeader(linha), parseHeader(linha), parseHand?(linhas)}).
 * Sem parseHand, usa-se a gramática comum (PokerStars/GGPoker). */
function commonHeader(line) {
  const h = {};
  if (!/Hold'?em\s+No\s+Limit/i.test(line) || /6\+|short\s?deck/i.test(line))
    throw new Error("modalidade não suportada (só No-Limit Hold'em)");
  const d = line.match(/(\d{4})\/(\d{2})\/(\d{2}) (\d{1,2}):(\d{2}):(\d{2})(?:\s+([A-Z]{2,5}))?/);
  if (!d) throw new Error('data não encontrada no cabeçalho');
  h.date = `${d[1]}-${d[2]}-${d[3]}T${d[4].padStart(2, '0')}:${d[5]}:${d[6]}`;
  h.timezone = d[7] || null;
  const t = line.match(/Tournament #(\d+)/);
  if (t) {
    const l = line.match(/Level\s*([IVXLCDM\d]+)\s*\(([\d.,]+)\/([\d.,]+)(?:\s*\(([\d.,]+)\))?\)/i);
    if (!l) throw new Error('nível de blinds do torneio não encontrado');
    h.format = 'tournament'; h.tournamentId = t[1]; h.level = l[1]; h.currency = 'CHIPS';
    h.blinds = { sb: num(l[2]), bb: num(l[3]) }; h.headerAnte = l[4] ? num(l[4]) : 0;
    const b = line.match(new RegExp('Tournament #\\d+, (.*?)\\s*Hold', 'i'));
    h.buyIn = b ? b[1] : null;
  } else {
    const c = line.match(new RegExp(`\\((${MONEY})\\/(${MONEY})(?:\\s+([A-Z]{3,4}))?[^)]*\\)`));
    if (!c) throw new Error('blinds não encontrados no cabeçalho');
    h.format = 'cash'; h.blinds = { sb: num(c[1]), bb: num(c[2]) };
    h.currency = c[3] || CUR[c[1].trim()[0]] || 'CHIPS';
  }
  if (!(h.blinds.bb > 0)) throw new Error('big blind inválido');
  h.gameType = "No-Limit Hold'em";
  return h;
}
const rooms = [
  { site: 'PokerStars',
    isHeader: l => /^PokerStars\b[^#:]*\b(?:Hand|Game) #\d+:/.test(l),
    parseHeader(l) { const h = commonHeader(l); h.id = l.match(/#(\d+):/)[1]; h.fast = /\bZoom\b/.test(l); return h; } },
  { site: 'GGPoker',
    isHeader: l => /^Poker Hand #[A-Z]{0,4}\d+:/.test(l),
    parseHeader(l) { const h = commonHeader(l); h.id = l.match(/#([A-Z]*\d+):/)[1]; h.fast = /^RC/.test(h.id); return h; } }
];
function registerRoom(def) {
  if (!def || !def.site || !def.isHeader || !(def.parseHeader || def.parseHand)) throw new Error('definição de sala incompleta');
  rooms.unshift(def);
}
const isPT = l => /^(?:Mão|Mao|Jogo)\b.*PokerStars/i.test(l) || /^PokerStars\b.*\b(?:Mão|Jogo)\b/i.test(l) ||
  /^PokerStars\b.*(?:N\.º|nº|Nº)/.test(l);
const foreignHeader = l => !/ said, "/.test(l) && !/^(?:Table|Mesa|Seat|Dealt)\b/.test(l) &&
  (isPT(l) || /^PokerStars\b.*#\s*\d+/.test(l) || /^[^:"]{0,40}\b(?:Hand|Mão|Game)\b[^":]{0,20}#\s*[A-Z]*\d+/i.test(l));

/* ================= posições ================= */
function setPositions(hand) {
  const act = hand.seats.filter(s => s.inHand);
  const order = act.filter(s => s.seat > hand.button).concat(act.filter(s => s.seat <= hand.button));
  hand.players = order.length;
  order.forEach((s, i) => { s.postflopOrder = i; s.position = null; });
  if (order.length < 2) return;
  if (order.length === 2) {
    order.forEach(s => { s.position = s.seat === hand.button ? 'BTN' : 'BB'; });
    return;
  }
  const poster = t => { const n = hand.posts.filter(p => p.kind === t).map(p => p.player); return order.find(s => n.includes(s.name)); };
  const bb = poster('big blind'), sb = poster('small blind');
  if (sb) sb.position = 'SB';
  if (bb) bb.position = 'BB';
  const btn = order.find(s => s.seat === hand.button);
  if (btn && !btn.position) btn.position = 'BTN';
  const rest = order.filter(s => !s.position), k = rest.length;
  const tail = ['LJ', 'HJ', 'CO'];
  const labels = k <= 2 ? ['HJ', 'CO'].slice(2 - k) : k === 3 ? ['UTG', 'HJ', 'CO'] :
    Array.from({ length: k - 3 }, (_, i) => i ? 'UTG+' + i : 'UTG').concat(tail);
  rest.forEach((s, i) => { s.position = labels[i]; });
}

/* ================= corpo da mão (gramática comum) ================= */
function parseCommon(lines, room) {
  const hand = Object.assign({ site: room.site }, room.parseHeader(lines[0]));
  Object.assign(hand, { ante: hand.headerAnte || 0, table: null, maxSeats: null, button: null, seats: [], hero: null, heroCards: null,
    board: [], extraBoards: [], posts: [], actions: { preflop: [], flop: [], turn: [], river: [] }, uncalled: [], shown: {},
    results: {}, totalPot: null, rake: 0, fees: 0, cashDrop: 0, cashOut: {}, warnings: [], raw: lines.join('\n') });
  delete hand.headerAnte;
  const M = `(${MONEY})`, B = hand.blinds.bb;
  let street = 'preflop', live = {}, contrib = {}, collected = {}, stack = {}, folded = {}, names = [], summary = false, started = false;
  const boards = {};
  const pot = () => r2(Object.values(contrib).reduce((a, b) => a + b, 0) + hand.cashDrop);
  const pay = (p, amt, dead) => {
    amt = r2(amt);
    if (amt < 0) throw new Error(`valor negativo na ação de ${p}`);
    if (amt > stack[p] + 0.011) throw new Error(`${p} coloca mais fichas (${amt}) do que tem (${stack[p]})`);
    contrib[p] = r2(contrib[p] + amt); stack[p] = r2(stack[p] - amt);
    if (!dead) live[p] = r2(live[p] + amt);
  };
  const act = (p, type, line, value) => {
    if (folded[p]) throw new Error(`${p} age depois de ter desistido`);
    const maxLive = Math.max(0, ...names.map(n => live[n]));
    const target = street === 'preflop' ? Math.max(maxLive, B) : maxLive;   // BB curto não reduz o preço
    const toCall = r2(Math.min(Math.max(0, target - live[p]), stack[p]));
    const reach = contrib[p] + toCall;
    const a = { player: p, type, amount: 0, to: null, allIn: /and is all-in/.test(line), potBefore: pot(), toCall,
      potOddsPot: r2(names.reduce((s, n) => s + Math.min(contrib[n], reach), 0) + hand.cashDrop), stackBefore: stack[p],
      opponents: names.filter(n => n !== p && !folded[n] && hand.seats.find(s => s.name === n).inHand !== false).map(n => ({ name: n, stack: stack[n], live: live[n] })) };
    if (type === 'call') a.amount = value;
    if (type === 'bet') a.amount = value;
    if (type === 'raise') { a.to = value; a.amount = r2(value - live[p]); }
    if (type === 'raise' && value <= maxLive) throw new Error(`raise inválido de ${p}`);
    if (a.amount) pay(p, a.amount);
    if (type === 'bet') a.to = live[p];
    if (type === 'fold') folded[p] = street;
    if (stack[p] <= 0.001 && a.amount) a.allIn = true;
    hand.actions[street].push(a);
  };
  for (let i = 1; i < lines.length; i++) {
    const L = lines[i].replace(/\s+$/, '');
    let m;
    if (!L || / said, "/.test(L)) continue;
    if (/^\*\*\* SUMMARY \*\*\*/.test(L)) { summary = true; continue; }
    if (summary) {
      if ((m = L.match(new RegExp(`^Total pot ${M}`)))) {
        hand.totalPot = num(m[1]);
        const rk = L.match(new RegExp(`\\| Rake ${M}`)); if (rk) hand.rake = num(rk[1]);
        let f; const re = new RegExp(`\\| (?:Jackpot|Bingo|Fortune|Tax)(?: Fee)? ${M}`, 'g');
        while ((f = re.exec(L))) hand.fees = r2(hand.fees + num(f[1]));
      } else if (!/^(?:Seat \d+:|(?:FIRST |SECOND |THIRD )?Board|Hand was run|\*)/i.test(L)) hand.warnings.push('Linha ignorada no resumo: ' + L);
      continue;
    }
    if ((m = L.match(/^Table '(.*)'(?: (\d+)-max)?.*Seat #(\d+) is the button/))) {
      hand.table = m[1]; hand.maxSeats = m[2] ? +m[2] : null; hand.button = +m[3]; continue;
    }
    if (!started && (m = L.match(new RegExp(`^Seat (\\d+): (.+) \\(${M} in chips(?:, .*?)?\\)(.*)$`)))) {
      if (/out of hand/.test(m[4])) continue;
      const s = { seat: +m[1], name: m[2], stack: num(m[3]), sittingOut: /sitting out/.test(m[4]) };
      if (names.includes(s.name)) throw new Error('jogador repetido nos assentos: ' + s.name);
      hand.seats.push(s); names.push(s.name); stack[s.name] = s.stack; contrib[s.name] = live[s.name] = collected[s.name] = 0;
      continue;
    }
    if ((m = L.match(/^\*\*\* (?:(FIRST|SECOND|THIRD) )?(FLOP|TURN|RIVER) \*\*\* (.*)$/))) {
      const cs = cards(m[3].replace(/[[\]]/g, ' ')), want = { FLOP: 3, TURN: 4, RIVER: 5 }[m[2]];
      if (cs.length !== want || new Set(cs).size !== want) throw new Error('board inválido em ' + m[2]);
      boards[m[1] || 'FIRST'] = cs;
      if (!m[1] || m[1] === 'FIRST') { street = m[2].toLowerCase(); names.forEach(n => { live[n] = 0; }); }
      continue;
    }
    if (/^\*\*\* /.test(L)) { started = true; continue; }
    if ((m = L.match(/^Dealt to (.+?)(?: \[([^\]]+)\])?$/))) {
      if (m[2]) {
        if (!names.includes(m[1])) throw new Error('herói não está nos assentos');
        hand.hero = m[1]; hand.heroCards = cards(m[2]);
        if (hand.heroCards.length !== 2 || hand.heroCards[0] === hand.heroCards[1]) throw new Error('cartas do herói inválidas');
      }
      continue;
    }
    if ((m = L.match(new RegExp(`^Uncalled bet \\(${M}\\) returned to (.+)$`)))) {
      const p = m[2], v = num(m[1]);
      if (!names.includes(p)) throw new Error('aposta devolvida a jogador desconhecido');
      if (v > contrib[p] + 0.001) throw new Error('aposta devolvida maior que a investida');
      contrib[p] = r2(contrib[p] - v); stack[p] = r2(stack[p] + v); hand.uncalled.push({ player: p, amount: v }); continue;
    }
    if ((m = L.match(new RegExp(`^Cash Drop to Pot\\s*:\\s*total ${M}`, 'i')))) { hand.cashDrop = num(m[1]); continue; }
    const p = names.filter(n => L.startsWith(n + ': ') || L.startsWith(n + ' ')).sort((a, b) => b.length - a.length)[0];
    if (!p) { if (!/ (?:joins the table|leaves the table|will be allowed|has timed out|was removed|is disconnected|is connected|has returned)|^Betting is capped/.test(L)) hand.warnings.push('Linha ignorada: ' + L); continue; }
    const colon = L.startsWith(p + ': '), rest = L.slice(p.length + (colon ? 2 : 1));
    const val = re => { const x = rest.match(new RegExp(re.replace('$M', M))); return x ? num(x[1]) : null; };
    let v;
    if ((v = val('^collected $M from')) !== null) { collected[p] = r2(collected[p] + v); continue; }
    if ((v = val('^cashed out the hand for $M')) !== null) {
      hand.cashOut[p] = { mode: 'replace', amount: v }; hand.warnings.push(`${p} fez cash out: resultado calculado pelo valor do cash out.`); continue;
    }
    if (!colon) { if (!/^(?:is |has |joins|leaves|was |will |finished|wins|re-buys|said)/.test(rest)) hand.warnings.push('Linha ignorada: ' + L); continue; }
    if (/^posts|^straddle/i.test(rest)) {
      let kind;
      if ((v = val('^posts (?:the )?ante $M')) !== null) { kind = 'ante'; pay(p, v, true); hand.ante = Math.max(hand.ante, v); }
      else if ((v = val('^posts small & big blinds $M')) !== null) { kind = 'both blinds'; const lv = Math.min(v, B); pay(p, v - lv, true); pay(p, lv); }
      else if ((v = val('^posts small blind $M')) !== null) { kind = 'small blind'; pay(p, v); }
      else if ((v = val('^posts big blind $M')) !== null) { kind = 'big blind'; pay(p, v); }
      else if ((v = val('^(?:posts )?(?:a )?straddle $M')) !== null) { kind = 'straddle'; pay(p, v); }
      else if ((v = val('^posts (?:a )?(?:missed|dead) blind $M')) !== null) { kind = 'dead blind'; pay(p, v, true); }
      else throw new Error('postagem de blind não reconhecida: ' + L);
      hand.posts.push({ player: p, kind, amount: v }); continue;
    }
    if (/^folds\b/.test(rest)) act(p, 'fold', L);
    else if (/^checks\b/.test(rest)) act(p, 'check', L);
    else if ((v = val('^calls $M')) !== null) act(p, 'call', L, v);
    else if ((v = val('^bets $M')) !== null) act(p, 'bet', L, v);
    else if ((v = val(`^raises ${MONEY} to $M`)) !== null) act(p, 'raise', L, v);
    else if ((m = rest.match(/^shows \[([^\]]+)\]/))) hand.shown[p] = cards(m[1]);
    else if ((v = val('^Receives Cashout \\($M\\)')) !== null) { hand.cashOut[p] = Object.assign(hand.cashOut[p] || { mode: 'add', amount: 0 }); hand.cashOut[p].amount += v; }
    else if ((v = val('^Pays Cashout Risk \\($M\\)')) !== null) { hand.cashOut[p] = hand.cashOut[p] || { mode: 'add', amount: 0 }; hand.cashOut[p].amount -= v; }
    else if (/^(?:mucks|doesn't show|sits out|Chooses to|is sitting)/i.test(rest)) { /* sem efeito nas fichas */ }
    else throw new Error('ação não reconhecida: ' + L);
  }
  if (hand.button === null) throw new Error('linha da mesa/botão não encontrada');
  if (hand.seats.length < 2) throw new Error('menos de dois assentos reconhecidos');
  if (!summary || hand.totalPot === null) throw new Error('mão incompleta: resumo final ausente (texto cortado?)');
  if (!hand.posts.length) throw new Error('nenhum blind registrado');
  hand.board = boards.FIRST || [];
  hand.extraBoards = ['SECOND', 'THIRD'].filter(k => boards[k]).map(k => boards[k]);
  const known = (hand.heroCards || []).concat(hand.board);
  if (new Set(known).size !== known.length) throw new Error('carta repetida entre a mão do herói e o board');
  const acted = new Set(hand.posts.map(x => x.player)); STREETS.forEach(s => hand.actions[s].forEach(a => acted.add(a.player)));
  if (hand.hero) acted.add(hand.hero);
  Object.keys(hand.shown).forEach(n => acted.add(n));
  hand.seats.forEach(s => { s.inHand = acted.has(s.name); });
  STREETS.forEach(s => hand.actions[s].forEach(a => { a.opponents = a.opponents.filter(o => acted.has(o.name)); }));
  setPositions(hand);
  // Auditoria contábil: o que entrou = o que saiu + rake/taxas.
  const inTotal = pot(), out = r2(Object.values(collected).reduce((a, b) => a + b, 0) + hand.rake + hand.fees), tol = 0.021;
  const hasCO = Object.keys(hand.cashOut).length > 0;
  const off = Math.abs(inTotal - out) > tol || Math.abs(inTotal - hand.totalPot) > tol;
  if (off && !hasCO) throw new Error(`contas não fecham: investido ${inTotal}, pago + taxas ${out}, pote informado ${hand.totalPot}`);
  if (hasCO) hand.warnings.push('Cash out presente: confira o resultado desta mão no cliente da sala.');
  names.forEach(n => {
    const co = hand.cashOut[n];
    const got = co ? (co.mode === 'replace' ? co.amount : r2(collected[n] + co.amount)) : collected[n];
    hand.results[n] = { invested: contrib[n], collected: got, net: r2(got - contrib[n]) };
  });
  const alive = hand.seats.filter(s => s.inHand && !folded[s.name]);
  hand.showdown = alive.length >= 2; hand.showdownPlayers = hand.showdown ? alive.map(s => s.name) : [];
  hand.foldedOn = folded;
  hand.heroPosition = hand.hero ? hand.seats.find(s => s.name === hand.hero).position : null;
  hand.heroNet = hand.hero ? hand.results[hand.hero].net : null;
  hand.heroNetBB = hand.hero ? r2(hand.heroNet / B) : null;
  if (!hand.hero) hand.warnings.push('Herói não identificado (sem linha "Dealt to ... [cartas]"); a mão não entra nas estatísticas.');
  return hand;
}

/* ================= parse ================= */
function parse(text) {
  const out = { site: null, hands: [], errors: [] };
  const fail = (b, reason) => out.errors.push({ index: b ? b.index : 0, line: b ? b.line : 0, site: b && b.room ? b.room.site : null,
    id: b ? ((b.lines[0].match(/#\s*([A-Z]*\d+)/) || [])[1] || null) : null, reason, snippet: b ? b.lines.slice(0, 3).join('\n').slice(0, 300) : '' });
  if (typeof text !== 'string' || !text.trim()) { fail(null, 'nenhum texto de histórico recebido'); return out; }
  const blocks = []; let cur = null, sum = false;
  text.replace(/\uFEFF/g, '').split(/\r\n|\r|\n/).forEach((raw, i) => {
    const l = raw.trim();
    if (/^#/.test(l) || /^\*+ # \d+ \*+$/.test(l)) return;               // comentário / separador de exportação
    const room = rooms.find(r => r.isHeader(l));
    if (room || foreignHeader(l)) { cur = { index: blocks.length, line: i + 1, room, lines: [l] }; sum = false; blocks.push(cur); return; }
    if (!l) { if (sum || (cur && !cur.room)) cur = null; return; }
    if (!cur) { cur = { index: blocks.length, line: i + 1, room: null, orphan: true, lines: [] }; sum = false; blocks.push(cur); }
    if (/^\*\*\* SUMMARY/.test(l)) sum = true;
    cur.lines.push(raw.replace(/^\s+/, ''));
  });
  const seen = new Set();
  blocks.forEach(b => {
    if (!b.room) {
      fail(b, b.orphan ? 'texto fora de qualquer mão reconhecida' : isPT(b.lines[0])
        ? 'histórico do PokerStars em português: formato ainda não confirmado, por isso não é lido. Se possível, exporte o histórico em inglês.'
        : 'cabeçalho de sala, idioma ou formato não suportado');
      return;
    }
    try {
      const h = b.room.parseHand ? b.room.parseHand(b.lines) : parseCommon(b.lines, b.room);
      const k = h.site + h.id;
      if (seen.has(k)) return fail(b, 'mão duplicada: contada só uma vez');
      seen.add(k); out.hands.push(h);
    } catch (e) { fail(b, e.message); }
  });
  const sites = [...new Set(out.hands.map(h => h.site))];
  out.site = sites.length > 1 ? 'misto' : sites[0] || null;
  return out;
}

/* ================= estatísticas ================= */
const mk = () => ({ num: 0, den: 0, pct: null, handIds: [], oppIds: [] });
function hit(s, id, yes) { s.den++; s.oppIds.push(id); if (yes) { s.num++; s.handIds.push(id); } }
function fin(s) { s.pct = s.den ? r1(100 * s.num / s.den) : null; return s; }
const isAgg = a => a.type === 'bet' || a.type === 'raise';

function facts(h) {               // o que o herói fez/pôde fazer em uma mão
  const f = {}, me = h.hero, pre = h.actions.preflop, pos = n => h.seats.find(s => s.name === n).position;
  let raises = 0, limps = 0, callers = 0, last = null, first = null, heroOpened = false;
  const mine = pre.filter(a => a.player === me);
  if (mine.length) { f.vpip = mine.some(a => a.type === 'call' || isAgg(a)); f.pfr = mine.some(isAgg); }
  for (const a of pre) {
    if (a.player === me) {
      if (!raises && !limps && a === mine[0] && h.heroPosition !== 'BB') {
        f.rfi = isAgg(a);
        if (h.heroPosition !== 'SB' && h.players > 2) f.openLimp = a.type === 'call';
      }
      if (raises === 1 && last !== me && f.threeBet === undefined) {
        f.threeBet = isAgg(a);
        if (h.heroPosition === 'BB' && !limps && !callers && h.players > 2 && ['CO', 'BTN', 'SB'].includes(pos(first))) f.foldBBvsSteal = a.type === 'fold';
      }
      if (raises === 2 && heroOpened && last !== me && f.foldTo3Bet === undefined) f.foldTo3Bet = a.type === 'fold';
    }
    if (isAgg(a)) { raises++; last = a.player; if (raises === 1) { first = a.player; heroOpened = a.player === me; } }
    else if (a.type === 'call') { if (raises) callers++; else limps++; }
  }
  const board = h.board.length;
  f.sawFlop = board >= 3 && h.foldedOn[me] !== 'preflop';
  const firstBet = st => h.actions[st].find(isAgg);
  const myOpp = st => { const i = h.actions[st].findIndex(a => a.player === me); return i < 0 ? null : { a: h.actions[st][i], before: h.actions[st].slice(0, i) }; };
  if (f.sawFlop && last === me) {
    const o = myOpp('flop');
    if (o && !o.before.some(isAgg)) {
      f.cbetFlop = o.a.type === 'bet';
      if (f.cbetFlop && board >= 4 && h.foldedOn[me] !== 'flop') { const t = myOpp('turn'); if (t && !t.before.some(isAgg)) f.cbetTurn = t.a.type === 'bet'; }
    }
  } else if (f.sawFlop && last) {
    const b = firstBet('flop');
    if (b && b.player === last) {
      const acts = h.actions.flop, i = acts.indexOf(b), j = acts.findIndex((a, k) => k > i && a.player === me);
      if (j > 0 && !acts.slice(i + 1, j).some(isAgg)) f.foldToCbet = acts[j].type === 'fold';
    }
  }
  if (f.sawFlop) f.wtsd = h.showdownPlayers.includes(me);
  if (f.sawFlop && f.wtsd) f.wsd = h.results[me].collected > 0;
  f.agg = 0; f.calls = 0;
  ['flop', 'turn', 'river'].forEach(s => h.actions[s].forEach(a => { if (a.player === me) { if (isAgg(a)) f.agg++; else if (a.type === 'call') f.calls++; } }));
  return f;
}

const KEYS = ['vpip', 'pfr', 'rfi', 'openLimp', 'threeBet', 'foldTo3Bet', 'foldBBvsSteal', 'cbetFlop', 'cbetTurn', 'foldToCbet', 'wtsd', 'wsd'];
function tCrit(df) { // t de Student bicaudal, 95%
  const z = 1.959964, tab = [12.706, 4.303, 3.182, 2.776, 2.571];
  return tab[df - 1] || z + (z ** 3 + z) / (4 * df) + (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * df ** 2) + (3 * z ** 7 + 19 * z ** 5 + 17 * z ** 3 - 15 * z) / (384 * df ** 3);
}
function winrate(vals) {
  const n = vals.length, sum = vals.reduce((a, b) => a + b, 0);
  const o = { num: r2(sum), den: n, bb100: n ? r2(100 * sum / n) : null, sdPer100: null, ci95: null, conclusive: false, handsNeeded: null, reading: '' };
  if (n < 2) { o.reading = 'Amostra insuficiente: são necessárias pelo menos 2 mãos para calcular variância.'; return o; }
  const mean = sum / n, sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
  const half = 100 * tCrit(n - 1) * sd / Math.sqrt(n);
  o.sdPer100 = r2(sd * 10); o.ci95 = { low: r2(100 * mean - half), high: r2(100 * mean + half), halfWidth: r2(half) };
  if (sd > 0 && Math.abs(mean) > 1e-9) o.handsNeeded = Math.ceil((1.96 * sd / Math.abs(mean)) ** 2);
  const faixa = `Seu resultado foi ${fmt(o.bb100)} bb/100 em ${n} mãos; com 95% de confiança, a taxa real estaria entre ${fmt(o.ci95.low)} e ${fmt(o.ci95.high)} bb/100. `;
  const zero = o.ci95.low <= 0 && o.ci95.high >= 0;
  if (n < 1000) o.reading = faixa + 'Com menos de 1.000 mãos, poucos potes grandes dominam a conta e até esse intervalo é pouco confiável. Trate o resultado como sorte ou azar de curto prazo, não como medida de habilidade.';
  else if (zero) o.reading = faixa + 'O intervalo inclui o zero: os dados não permitem dizer se você é ganhador ou perdedor.' +
    (o.handsNeeded ? ` Se a taxa e a variância se mantivessem, seriam necessárias cerca de ${o.handsNeeded.toLocaleString('pt-BR')} mãos só para separar esse resultado de zero.` : '');
  else { o.conclusive = true; o.reading = faixa + `O intervalo fica todo ${o.ci95.low > 0 ? 'acima' : 'abaixo'} de zero: há evidência de que você foi ${o.ci95.low > 0 ? 'ganhador' : 'perdedor'} nessas condições. Isso não garante resultados futuros em outros limites ou contra outros adversários.`; }
  return o;
}
function stats(hands) {
  const all = hands || [], hs = all.filter(h => h.hero), s = { sampleSize: hs.length, skippedNoHero: all.length - hs.length, notes: [] };
  KEYS.forEach(k => { s[k] = mk(); });
  s.aggressionFactor = { num: 0, den: 0, value: null, handIds: [] };
  s.byPosition = {}; s.byStartingHand = {};
  const group = (o, k) => o[k] || (o[k] = { hands: 0, vpip: mk(), pfr: mk(), rfi: mk(), netBB: 0, bb100: null, handIds: [] });
  hs.forEach(h => {
    const f = facts(h);
    KEYS.forEach(k => { if (f[k] !== undefined) hit(s[k], h.id, f[k]); });
    s.aggressionFactor.num += f.agg; s.aggressionFactor.den += f.calls;
    if (f.agg + f.calls) s.aggressionFactor.handIds.push(h.id);
    [group(s.byPosition, h.heroPosition || '?'), group(s.byStartingHand, comboName(h.heroCards))].forEach(g => {
      g.hands++; g.netBB = r2(g.netBB + h.heroNetBB); g.handIds.push(h.id);
      ['vpip', 'pfr', 'rfi'].forEach(k => { if (f[k] !== undefined) hit(g[k], h.id, f[k]); });
    });
  });
  KEYS.forEach(k => fin(s[k]));
  [s.byPosition, s.byStartingHand].forEach(o => Object.values(o).forEach(g => { fin(g.vpip); fin(g.pfr); fin(g.rfi); g.bb100 = r2(100 * g.netBB / g.hands); }));
  const af = s.aggressionFactor; af.value = af.den ? r2(af.num / af.den) : null;
  s.winrate = winrate(hs.map(h => h.heroNet / h.blinds.bb)); s.bb100 = s.winrate.bb100;
  s.cashHands = hs.filter(h => h.format === 'cash').length; s.tournamentHands = hs.length - s.cashHands;
  s.sixMaxHands = hs.filter(h => h.players === 5 || h.players === 6).length;
  if (s.tournamentHands) s.notes.push('Há mãos de torneio: bb/100 mede fichas, não dinheiro (ICM, prêmios e bounties não entram).');
  if (s.tournamentHands && s.cashHands) s.notes.push('Cash game e torneio estão misturados; o ideal é filtrar hands por format e analisar separadamente.');
  if (hs.length && s.sixMaxHands / hs.length < 0.7) s.notes.push('Menos de 70% das mãos tiveram 5 ou 6 jogadores; as faixas de referência 6-max servem mal a esta amostra.');
  if (s.skippedNoHero) s.notes.push(`${s.skippedNoHero} mão(s) sem herói identificado ficaram fora das estatísticas.`);
  return s;
}

/* ================= vazamentos ================= */
function wilson(k, n) {
  const z = 1.96, p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, w = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
  return [Math.max(0, c - w), Math.min(1, c + w)];
}
const REF_LABEL = 'Faixa de referência APROXIMADA para cash 6-max; varia com limite, adversários e estilo';
// ref em %; min = oportunidades mínimas para concluir
const RULES = [
  { key: 'vpip', nome: 'VPIP', ref: [20, 28], min: 300,
    high: ['Você entra em potes demais', 'Mãos fracas criam decisões difíceis depois do flop, muitas vezes fora de posição e dominadas.', 'Corte primeiro as mãos offsuit fracas das posições iniciais e os calls fora do big blind.', 'Antes de cada mão, diga posição e faixa de abertura; faça 50 mãos de treino só com a decisão pré-flop.'],
    low: ['Você joga poucas mãos', 'Seleção apertada demais desperdiça posição e facilita a leitura dos adversários.', 'Amplie as aberturas no CO e no BTN, onde você terá posição.', 'Treine 50 aberturas de BTN e CO comparando com a tabela de faixas.'] },
  { key: 'pfr', nome: 'PFR', ref: [16, 23], min: 300,
    high: ['Você aumenta com mãos demais pré-flop', 'Uma faixa de aumento larga demais sofre contra 3-bets e calls em posição.', 'Reduza aberturas de UTG e HJ e 3-bets sem plano.', 'Separe suas aberturas por posição e retire as piores 10%.'],
    low: ['Você aumenta pouco pré-flop', 'Sem iniciativa, você deixa de ganhar potes sem showdown e joga mais potes sem saber onde está.', 'Quando for o primeiro a entrar, prefira aumentar ou desistir.', 'Faça 50 mãos de treino sem a opção de limp.'] },
  { key: 'openLimp', nome: 'Limp como primeiro a entrar (fora dos blinds)', ref: [0, 4], min: 80,
    high: ['Você entra de limp com frequência', 'O limp não ganha os blinds na hora e convida vários jogadores para o pote.', 'Use aumento de 2 a 3 bb com as mãos boas e desista das demais.', 'Revise as mãos listadas e decida em cada uma: aumentar ou desistir?'] },
  { key: 'threeBet', nome: '3-bet', ref: [6, 11], min: 150,
    high: ['Sua frequência de 3-bet é alta', 'Contra quem paga ou faz 4-bet bem, 3-bets em excesso incham potes com mãos frágeis.', 'Mantenha mãos de valor e blefes com bloqueadores (como A5s) e corte o resto.', 'Classifique cada 3-bet listada como valor ou blefe e escreva o plano contra um 4-bet.'],
    low: ['Você faz pouco 3-bet', 'Só pagar deixa o agressor ver o flop barato e torna suas mãos fortes previsíveis.', 'Faça 3-bet por valor com QQ+ e AK e acrescente poucos blefes com bloqueadores.', 'Treine 30 situações de BTN e blinds contra aberturas do CO e do BTN.'] },
  { key: 'foldTo3Bet', nome: 'Fold para 3-bet', ref: [40, 60], min: 50,
    high: ['Você desiste demais diante de 3-bets', 'Adversários atentos lucram ao reaumentar quase qualquer mão contra você.', 'Continue mais em posição com pares médios e broadways do mesmo naipe; abra menos lixo.', 'Revise os folds listados e calcule a equidade exigida em cada um.'],
    low: ['Você continua demais contra 3-bets', 'Pagar com mãos dominadas em potes grandes custa caro.', 'Desista mais das broadways offsuit fracas e dos ases baixos offsuit fora de posição.', 'Marque nas mãos listadas quais seriam dominadas por AK, AQ e pares altos.'] },
  { key: 'foldBBvsSteal', nome: 'Fold do BB contra tentativa de roubo', ref: [40, 62], min: 60,
    high: ['Você defende pouco o big blind', 'Você já colocou 1 bb e recebe bom preço; desistir demais entrega dinheiro.', 'Contra aberturas pequenas do BTN e SB, pague mais com mãos do mesmo naipe e conectadas.', 'Calcule as pot odds em 20 defesas de BB contra aberturas de 2 a 2,5 bb.'],
    low: ['Você defende o big blind com mãos demais', 'Bom preço não compensa mãos que não realizam equidade fora de posição.', 'Descarte as mãos offsuit desconectadas, sobretudo contra aberturas maiores.', 'Revise as defesas listadas e separe as que raramente chegam ao river.'] },
  { key: 'cbetFlop', nome: 'C-bet no flop', ref: [45, 75], min: 80,
    high: ['Você faz c-bet quase sempre no flop', 'Apostar sempre permite que adversários paguem leve ou aumentem quando o board os favorece.', 'Dê mais check em boards baixos e conectados e contra vários adversários.', 'Classifique 30 flops em favoráveis a você ou a quem pagou antes de decidir.'],
    low: ['Você aproveita pouco a iniciativa no flop', 'Quem aumentou pré-flop costuma ter vantagem em boards secos e altos; dar check demais cede equidade.', 'Use apostas pequenas (cerca de 1/3 do pote) em boards secos.', 'Procure nas mãos listadas os flops secos em que você deu check.'] },
  { key: 'cbetTurn', nome: 'C-bet no turn', ref: [40, 65], min: 50,
    high: ['Você insiste demais no turn', 'Quem paga o flop já tem uma faixa mais forte; continuar sem critério sai caro.', 'Continue com valor, projetos fortes e cartas que melhoram a sua faixa.', 'Anote quais cartas do turn ajudaram a sua faixa.'],
    low: ['Você abandona o pote no turn com frequência', 'Apostar o flop e desistir no turn incentiva o adversário a pagar uma vez e roubar depois.', 'Planeje no flop em quais turns vai apostar de novo.', 'Antes de cada c-bet, cite três cartas de turn boas para continuar.'] },
  { key: 'foldToCbet', nome: 'Fold para c-bet no flop', ref: [35, 55], min: 60,
    high: ['Você desiste demais contra c-bet', 'Uma aposta de meio pote só precisa funcionar 33% das vezes para lucrar como blefe puro.', 'Continue com pares, projetos e algumas mãos com backdoors, sobretudo em posição.', 'Nas mãos listadas, calcule as pot odds e conte seus outs.'],
    low: ['Você paga c-bets com mãos demais', 'Chegar ao turn com mãos fracas leva a perder apostas maiores depois.', 'Desista das mãos sem par, projeto ou boas cartas altas.', 'Escreva o plano para o turn antes de cada call no flop.'] },
  { key: 'wtsd', nome: 'WTSD (ida ao showdown)', ref: [24, 31], min: 200,
    high: ['Você vai demais ao showdown', 'Pode indicar calls de river com mãos que só vencem blefes.', 'Diante de apostas grandes no river, pergunte quais blefes o adversário realmente tem.', 'Revise 20 calls de river e escreva mãos piores que apostariam assim.'],
    low: ['Você chega pouco ao showdown', 'Pode indicar folds demais no turn e no river.', 'Use pot odds para pagar com suas melhores mãos médias.', 'Calcule a equidade exigida nos folds de turn e river.'] },
  { key: 'wsd', nome: 'W$SD (ganho no showdown)', ref: [48, 56], min: 100,
    high: ['Você só chega ao showdown com mãos muito fortes', 'Ganhar demais no showdown pode significar folds excessivos antes dele ou pouco valor fino.', 'Aposte por valor fino e pague um pouco mais quando o preço for bom.', 'Procure rivers em que uma mão pior poderia ter pago sua aposta.'],
    low: ['Você perde showdowns demais', 'Suas mãos chegam fracas ao final, em geral por calls leves.', 'Desista mais cedo de mãos sem chance de melhorar.', 'Liste em cada derrota a rua em que a mão ficou fraca demais, sem olhar o resultado.'] }
];
function leaks(st, hands) {
  const out = [], small = [], ids = new Set((hands || []).map(h => h.id));
  const caveat = st.notes.length ? ' Atenção: ' + st.notes.join(' ') : '';
  const keep = l => (hands ? l.filter(i => ids.has(i)) : l).slice(0, 50);
  const add = (r, side, est, lo, hi, refTxt, evid, handIds, clear, dist) => {
    const t = r[side]; if (!t) return;
    out.push({ id: r.key + (side === 'high' ? '-alto' : '-baixo'), severity: clear ? (dist >= 0.5 ? 'alta' : 'media') : 'baixa', title: t[0],
      evidence: `${evid} ${REF_LABEL}: ${refTxt}. ` + (clear ? 'O intervalo de confiança fica fora da faixa.' : 'O intervalo de confiança ainda alcança a faixa: é só um indício, não uma conclusão.') + caveat,
      explanation: t[1], howToFix: t[2], drill: t[3], handIds: keep(handIds) });
  };
  RULES.forEach(r => {
    const s = st[r.key];
    if (s.den < r.min) { small.push(`${r.nome} ${s.num}/${s.den} (mínimo ${r.min})`); return; }
    const p = s.num / s.den, [lo, hi] = wilson(s.num, s.den), a = r.ref[0] / 100, b = r.ref[1] / 100;
    if (p >= a && p <= b) return;
    const side = p > b ? 'high' : 'low', w = b - a;
    add(r, side, p, lo, hi, `${r.ref[0]}–${r.ref[1]}%`, `${r.nome}: ${s.num}/${s.den} = ${fmt(p * 100)}% (intervalo de 95%: ${fmt(lo * 100)}–${fmt(hi * 100)}%).`,
      side === 'high' ? s.handIds : s.oppIds.filter(i => !s.handIds.includes(i)), side === 'high' ? lo > b : hi < a, side === 'high' ? (p - b) / w : (a - p) / w);
  });
  const af = st.aggressionFactor, n = af.num + af.den;
  if (n < 150) small.push(`Fator de agressão ${af.num}/${af.den} (mínimo de 150 ações pós-flop, há ${n})`);
  else {
    const a = 1.8 / 2.8, b = 3.5 / 4.5, p = af.num / n, [lo, hi] = wilson(af.num, n);
    if (p < a || p > b) add({ key: 'agressao',
      high: ['Você é agressivo demais depois do flop', 'Apostas e aumentos muito mais frequentes que calls podem indicar excesso de blefes.', 'Dê check e call com mais mãos médias.', 'Classifique cada aposta como valor, semiblefe ou blefe.'],
      low: ['Você é passivo depois do flop', 'Pagar muito e apostar pouco deixa de extrair valor e de ganhar potes sem showdown.', 'Aposte por valor com mãos boas e aumente com projetos fortes.', 'Nas mãos listadas, encontre um call que poderia ser aumento.'] },
      p > b ? 'high' : 'low', p, lo, hi, '1,8–3,5', `Fator de agressão: ${af.num} apostas/aumentos para ${af.den} calls = ${af.value === null ? 'indefinido (nenhum call)' : fmt(af.value, 2)}.`, af.handIds, p > b ? lo > b : hi < a, p > b ? (p - b) / (b - a) : (a - p) / (b - a));
  }
  const rank = { alta: 0, media: 1, baixa: 2, info: 3 };
  out.sort((x, y) => rank[x.severity] - rank[y.severity]);
  if (small.length) out.push({ id: 'amostra-insuficiente', severity: 'info', title: 'Ainda não há mãos suficientes para concluir alguns pontos',
    evidence: small.join('; ') + '.' + caveat, explanation: 'Com poucas oportunidades, a porcentagem oscila muito por acaso. Apontar um erro agora seria chute.',
    howToFix: 'Continue juntando históricos de sessões encerradas e, até lá, estude mão a mão.', drill: 'Escolha 5 decisões difíceis da sessão e leia a revisão rua a rua.', handIds: [] });
  return out;
}

/* ================= força da mão ================= */
const rv = c => RANKS.indexOf(c[0]) + 2;
function isStraight(vs) { const s = new Set(vs); if (s.has(14)) s.add(1); for (let i = 1; i <= 10; i++) if ([0, 1, 2, 3, 4].every(k => s.has(i + k))) return true; return false; }
function cat(cs) { // 0 carta alta ... 8 straight flush
  const c = {}, su = {}; cs.forEach(x => { c[rv(x)] = (c[rv(x)] || 0) + 1; (su[x[1]] = su[x[1]] || []).push(rv(x)); });
  const n = Object.values(c).sort((a, b) => b - a), fl = Object.values(su).find(a => a.length >= 5);
  if (fl && isStraight(fl)) return 8;
  if (n[0] === 4) return 7;
  if (n[0] === 3 && n[1] >= 2) return 6;
  if (fl) return 5;
  if (isStraight(cs.map(rv))) return 4;
  return n[0] === 3 ? 3 : n[0] === 2 ? (n[1] === 2 ? 2 : 1) : 0;
}
const CATN = ['carta alta', 'um par', 'dois pares', 'trinca', 'sequência', 'flush', 'full house', 'quadra', 'straight flush'];
function handInfo(hole, board) {
  const all = hole.concat(board), c = cat(all), bc = cat(board), used = c > bc, bv = board.map(rv).sort((a, b) => b - a), hv = hole.map(rv);
  let desc = CATN[c] + (used || c === 0 ? '' : ' que já está na mesa'), level = used ? c : 0; // level: força relativa das cartas próprias
  if (used && c === 1) {
    if (hv[0] === hv[1]) desc = hv[0] > bv[0] ? 'overpair (par maior que a mesa)' : hv[0] > bv[1] ? 'par na mão abaixo da maior carta da mesa' : 'par na mão baixo em relação à mesa';
    else { const p = hv.find(v => bv.includes(v)); desc = p === bv[0] ? 'top pair' : p === bv[1] ? 'segundo par' : 'par baixo'; }
  }
  const strongPair = used && c === 1 && /overpair|top pair/.test(desc);
  let outs = 0; const unseen = 52 - all.length;
  if (board.length < 5 && c < 4) for (const r of RANKS) for (const s of 'cdhs') {
    const x = r + s; if (all.includes(x)) continue;
    const k = cat(all.concat(x)); if ((k === 4 || k === 5 || k === 8) && cat(board.concat(x)) < k) outs++;
  }
  return { category: c, used, level, desc, strongPair, outs, unseen };
}

/* ================= revisão de mão ================= */
function expand(txt) {
  const out = new Set(), R = RANKS;
  txt.split(',').forEach(t => {
    const a = R.indexOf(t[0]), b = R.indexOf(t[1]), plus = t.endsWith('+');
    if (a === b) { for (let i = a; i < (plus ? 13 : a + 1); i++) out.add(R[i] + R[i]); }
    else for (let i = b; i < (plus ? a : b + 1); i++) out.add(R[a] + R[i] + t[2]);
  });
  return out;
}
const OPEN = { // faixas didáticas aproximadas de abertura, 6-max, ~100 bb
  UTG: expand('55+,A3s+,K9s+,Q9s+,J9s+,T9s,98s,ATo+,KJo+'), HJ: expand('33+,A2s+,K8s+,Q9s+,J9s+,T8s+,98s,87s,76s,ATo+,KJo+,QJo'),
  CO: expand('22+,A2s+,K5s+,Q8s+,J8s+,T8s+,97s+,87s,76s,65s,A9o+,KTo+,QTo+,JTo'),
  BTN: expand('22+,A2s+,K2s+,Q4s+,J6s+,T6s+,96s+,85s+,75s+,64s+,54s,A3o+,K8o+,Q9o+,J9o+,T9o,98o'),
  SB: expand('22+,A2s+,K3s+,Q6s+,J7s+,T7s+,97s+,86s+,76s,65s,54s,A5o+,K9o+,QTo+,JTo') };
/* abertura calculada (content/preflop6.js): mãos que a solução abre pelo menos metade das vezes */
const G6 = typeof window !== 'undefined' ? window : globalThis;
function calculada(pos, n) {
  const i = pos === 'UTG' ? (n > 6 || n < 4 ? null : 6 - n) : { LJ: 0, HJ: 1, CO: 2, BTN: 3, SB: 4 }[pos], E = G6.PokerEngine, k = 'fffff'.slice(0, i);
  const t = i == null || !E || !E.solved ? null : E.solved(k); if (!t) return null;
  const r = t.actions.find(a => a.k === 'r'); return new Set(E.HANDS.filter((h, j) => r.freq[j] >= 0.5));
}
const PREMIUM = expand('QQ+,AKs,AKo');
const VERBO = { fold: 'desistiu', check: 'deu check', call: 'pagou', bet: 'apostou', raise: 'aumentou para' };

function reviewHand(hand) {
  const D = 'A revisão usa apenas o que você sabia em cada momento (suas cartas, mesa, posições, apostas e stacks). Cartas reveladas depois e resultado não influenciam a avaliação. As faixas são didáticas e aproximadas; não é uma solução de solver.';
  const out = { handId: hand.id, title: '', streets: [], disclaimer: D };
  if (!hand.hero || !hand.heroCards) { out.title = 'Sem herói identificado'; out.disclaimer = 'Não há cartas do herói nesta mão, então não é possível revisar as decisões.'; return out; }
  const me = hand.hero, bb = hand.blinds.bb, combo = comboName(hand.heroCards), pos = hand.heroPosition, B = x => fmt(x / bb) + ' bb';
  const heroSeat = hand.seats.find(s => s.name === me), rivals = hand.seats.filter(s => s.inHand && s.name !== me);
  const eff = Math.min(heroSeat.stack, Math.max(0, ...rivals.map(s => s.stack))) / bb;
  out.title = `${combo} no ${pos || '?'}, ${hand.players} jogadores, stack efetivo máximo de ${fmt(eff, 0)} bb`;
  let pfa = null;
  STREETS.forEach((st, si) => {
    const acts = hand.actions[st], mine = acts.filter(a => a.player === me);
    if (!mine.length) { acts.forEach(a => { if (st === 'preflop' && isAgg(a)) pfa = a.player; }); return; }
    const board = si ? hand.board.slice(0, si + 2) : [], comments = [], info = si ? handInfo(hand.heroCards, board) : null;
    acts.forEach((a, i) => {
      if (a.player !== me) { if (!si && isAgg(a)) pfa = a.player; return; }
      const before = acts.slice(0, i), t = []; let v = 'neutro';
      const flag = (x, txt) => { if (x === 'atencao' || v !== 'atencao') v = x; t.push(txt); };
      const need = a.toCall ? a.toCall / (a.potOddsPot + a.toCall) : 0;
      const priced = a.toCall && (si || before.some(isAgg));
      if (priced) t.push(`Para pagar ${B(a.toCall)} em um pote de ${B(a.potOddsPot)}, a equidade mínima é de ${pctTxt(need)}.`);
      if (!si) {
        const nr = before.filter(isAgg).length, limps = before.filter(x => x.type === 'call').length, own = before.some(x => x.player === me);
        const shove = a.type === 'call' && (a.toCall >= a.stackBefore - 0.001 || a.opponents.every(o => o.stack <= 0.001));
        const range = calculada(pos, hand.players) || OPEN[pos] || OPEN.UTG, normal = hand.players >= 4 && eff >= 40 && pos !== 'BB';
        if (!nr && !limps && !own && pos !== 'BB') {
          if (!normal) t.push('Com stack curto ou poucos jogadores, a tabela de abertura 6-max não se aplica; por isso não há veredito.');
          else {
            const inR = range.has(combo), posTxt = `faixa aproximada de abertura do ${pos}`;
            if (a.type === 'raise') flag(inR ? 'bom' : 'atencao', inR ? `${combo} está na ${posTxt}.` : `${combo} fica fora da ${posTxt}; é uma abertura larga.`);
            if (a.type === 'fold') flag(inR ? 'atencao' : 'bom', inR ? `${combo} está na ${posTxt}; aumentar seria razoável.` : `${combo} fica fora da ${posTxt}; desistir é natural.`);
            if (a.type === 'call') pos === 'SB' ? t.push('Completar no SB pode fazer parte de uma estratégia, desde que você tenha plano fora de posição.')
              : flag('atencao', inR ? 'Entrar de limp abre mão de ganhar os blinds na hora; com esta mão, prefira aumentar.' : 'Entrar de limp com uma mão fora da faixa de abertura costuma ser pior do que desistir.');
          }
        } else if (nr && shove) {
          PREMIUM.has(combo) ? flag('bom', `${combo} está no topo da faixa para disputar um all-in.`) : t.push('Não há mais decisões depois deste call: ele só depende de ter a equidade mínima contra a faixa de all-in do adversário.');
        } else if (nr === 1 && !own) {
          if (a.type === 'fold') PREMIUM.has(combo) ? flag('atencao', `${combo} é uma mão de valor contra uma única abertura; desistir é muito apertado.`) : t.push('Desistir contra um aumento é aceitável; compare o preço, a posição e a faixa de quem abriu.');
          if (a.type === 'call') pos === 'BB' ? t.push('No BB você já investiu 1 bb e fecha a ação com desconto, o que permite defender mais mãos.')
            : normal && !OPEN.BTN.has(combo) ? flag('atencao', `Pagar com ${combo} fora do BB é frágil: a mão raramente realiza a equidade mínima.`) : t.push('O call depende de posição e de implied odds; considere também os jogadores que ainda falam.');
          if (a.type === 'raise') PREMIUM.has(combo) ? flag('bom', '3-bet por valor com uma das mãos mais fortes.') : t.push('3-bet fora do topo da faixa: defina se é valor ou blefe com bloqueadores e tenha plano contra um 4-bet.');
        } else if (nr >= 2) {
          if (a.type === 'fold') PREMIUM.has(combo) && nr === 2 ? flag(eff <= 120 ? 'atencao' : 'neutro', `${combo} costuma continuar contra um 3-bet.`) : t.push('Diante de reaumento, a faixa adversária fica mais forte; desistir é uma opção normal com o meio da sua faixa.');
          if (a.type === 'call') t.push('Em pote reaumentado o SPR cai: decida já em quais flops você continua.');
          if (a.type === 'raise') PREMIUM.has(combo) ? flag('bom', 'Reaumentar por valor é coerente com uma mão premium.') : t.push('Reaumentar aqui representa uma faixa muito forte; exige bloqueadores e plano.');
        } else if (a.type === 'raise') t.push('Isolar quem entrou de limp faz sentido, sobretudo em posição.');
        else if (a.type === 'call') t.push('Pagar atrás de limps tende a criar pote com vários jogadores; prefira mãos que formem jogadas fortes.');
        else if (a.type === 'check') t.push('Ver o flop de graça no BB está certo quando você não quer aumentar.');
        if (a.type === 'raise' && !nr && !a.allIn) {
          const x = a.to / bb, exp = 3 + limps;
          x > exp + 1.5 ? flag('atencao', `Aumentar para ${fmt(x)} bb é grande (referência aproximada: 2 a 3 bb, mais 1 bb por limp).`) : t.push(`Tamanho de ${fmt(x)} bb.`);
        }
      } else {
        const opps = a.opponents.length;
        const later = rivals.some(s => a.opponents.some(o => o.name === s.name) && s.postflopOrder > heroSeat.postflopOrder);
        t.unshift(`${NOME_RUA[st]} ${board.join(' ')}: você tem ${info.desc}${info.outs ? ` e ${info.outs} outs para sequência ou flush` : ''}, ${later ? 'fora de posição' : 'em posição'}, contra ${opps} adversário(s).`);
        const covered = Math.max(0, ...a.opponents.map(o => o.stack));
        if (a.toCall) {
          const closes = a.toCall >= a.stackBefore - 0.001 || covered <= 0.001, two = st === 'flop' && closes, o = info.outs, u = info.unseen;
          const eq = !o ? 0 : two ? 1 - ((u - o) * (u - o - 1)) / (u * (u - 1)) : o / u;
          const weak = !info.level, draw = o > 0 && (weak || info.level === 1);
          if (draw) t.push(`Os outs aparecem em ${pctTxt(eq)} das vezes ${two ? 'até o river' : 'na próxima carta'}; nem todos garantem a vitória.`);
          if (a.type === 'call') {
            if (draw && eq >= need) flag('bom', 'Só o projeto já paga o preço.');
            else if (draw && weak) closes || need - eq > 0.15 ? flag('atencao', 'O projeto sozinho não paga o preço, e a diferença é grande para compensar com apostas futuras.') : t.push('O projeto não paga o preço imediato; o call depende de ganhar mais nas próximas ruas (implied odds).');
            else if (weak && need > 0.2) flag('atencao', `Sem par próprio nem projeto direto, o call só se sustenta se o adversário blefar ou se suas cartas altas vencerem pelo menos ${pctTxt(need)} das vezes.`);
            else if (info.level >= 3) t.push('Mão forte em termos absolutos: verifique se a mesa permite jogadas ainda melhores e compare pagar com aumentar por valor.');
            else t.push('Mão média que vence blefes: o call é bom se a faixa de aposta tiver blefes suficientes para esse preço.');
          } else if (a.type === 'fold') {
            if (draw && eq >= need) flag('atencao', 'O projeto pagava o preço; desistir aqui abre mão de valor.');
            else if (info.level >= 4 && need <= 0.34) flag('atencao', `Desistir com ${info.desc} por esse preço exige certeza de uma faixa muito forte.`);
            else if (weak) flag('bom', 'Sem par próprio nem preço para o projeto, desistir é uma decisão sólida.');
            else t.push('Fold possível com mão média; pergunte quantos blefes a linha do adversário contém.');
          } else t.push(info.level >= 2 || info.strongPair ? 'Aumentar por valor é coerente se mãos piores puderem pagar.' : info.outs >= 8 ? 'Semiblefe: ganha com fold imediato e ainda pode melhorar.' : 'Aumento com pouca equidade: funciona principalmente quando o adversário desiste.');
        }
        if (isAgg(a)) {
          const cap = Math.max(0, ...a.opponents.map(o => Math.max(0, o.stack + o.live - (a.to - a.amount))));
          const size = Math.min(a.amount, cap), risk = size / (a.potBefore + size);
          if (a.type === 'bet') {
            t.push(`Aposta efetiva de ${pctTxt(size / a.potBefore)} do pote; como blefe puro, precisaria de fold em ${pctTxt(risk)} das vezes.`);
            if (st === 'flop' && pfa === me) t.push('É uma c-bet: você mantém a iniciativa do pré-flop.');
            if (info.level >= 2 || info.strongPair) flag('bom', 'Apostar por valor é coerente com a força da sua mão.');
            else if (info.outs >= 8) flag('bom', 'Bom semiblefe: há fold equity e muitos outs.');
            else if (!info.level && opps >= 2) flag('atencao', 'Blefar contra vários adversários reduz bastante a chance de todos desistirem.');
            else t.push('Defina o objetivo: que mãos piores pagam ou que mãos melhores desistem?');
            if (size > a.potBefore * 1.2) t.push('Overbet: pede uma faixa polarizada, com mãos muito fortes e blefes escolhidos.');
          } else t.push(`Risco de ${B(size)} para disputar ${B(a.potBefore)}: sem equidade, precisaria de fold em ${pctTxt(risk)} das vezes.`);
        }
        if (a.type === 'check') {
          if (info.level >= 3 && !later && st === 'river') flag('atencao', 'Com mão forte e ninguém mais para falar no river, dar check perde a chance de receber por valor.');
          else if (pfa === me && st === 'flop') t.push('Você abriu mão da c-bet. É razoável em boards que favorecem quem pagou ou para controlar o pote.');
          else if (!later) t.push(st === 'river' ? 'Dar check em posição leva a mão ao showdown sem novo risco.' : 'Dar check em posição garante a próxima carta de graça.');
          else if (pfa === me) t.push('Você não seguiu apostando. É razoável quando a carta favorece a faixa do adversário ou para controlar o pote.');
          else t.push('Dar check fora de posição é padrão contra quem tem a iniciativa.');
        }
      }
      if (!si && isAgg(a)) pfa = me;
      const val = a.type === 'raise' ? a.to : a.amount;
      comments.push({ action: `Você ${VERBO[a.type]}${val ? ' ' + B(val) : ''}${a.allIn ? ' (all-in)' : ''}`, type: a.type, verdict: v, potBB: r2(a.potBefore / bb), toCallBB: r2(a.toCall / bb),
        equityNeeded: priced ? r1(need * 100) : null, text: t.join(' ') });
    });
    out.streets.push({ street: st, name: NOME_RUA[st], board, comments });
  });
  if (!out.streets.length) out.streets.push({ street: 'preflop', name: NOME_RUA.preflop, board: [], comments: [{ action: 'Sem decisão', type: null, verdict: 'neutro', potBB: null, toCallBB: null, equityNeeded: null, text: 'Você não precisou tomar nenhuma decisão nesta mão.' }] });
  return out;
}

/* ================= amostra FICTÍCIA ================= */
const sampleHistory = (() => {
  const mkHand = (n, btn, hole, body, total, rake, stk) => {
    const nm = i => i === 1 ? 'H' : 'F' + i, sb = btn % 6 + 1, bb = sb % 6 + 1, brd = (body.match(/\*\*\* (?:FLOP|TURN|RIVER) \*\*\* .*/g) || []).pop();
    const seats = [1, 2, 3, 4, 5, 6].map(i => `Seat ${i}: ${nm(i)} ($${(stk && stk[i]) || 10} in chips)`);
    return [`PokerStars Hand #9000000000${String(n).padStart(2, '0')}:  Hold'em No Limit ($0.05/$0.10 USD) - 2026/12/01 20:${10 + n}:00 ET`,
      `Table 'AMOSTRA FICTICIA' 6-max Seat #${btn} is the button`, ...seats, `${nm(sb)}: posts small blind $0.05`, `${nm(bb)}: posts big blind $0.10`,
      '*** HOLE CARDS ***', `Dealt to H [${hole}]`, ...body.split('|').map(x => x.trim()), '*** SUMMARY ***', `Total pot $${total} | Rake $${rake}`,
      ...(brd ? [`Board [${brd.split('*** ')[2].replace(/[[\]]/g, '')}]`] : [])].join('\n').replace(/\bF([2-6])\b/g, 'Ficticio$1').replace(/\bH\b/g, 'HeroFicticio');
  };
  const F = '# AMOSTRA FICTÍCIA — mãos inventadas para demonstração; não são de jogadores nem de mesas reais.\n\n';
  return F + [
    mkHand(1, 1, 'Ah Kd', 'F4: folds|F5: folds|F6: folds|H: raises $0.15 to $0.25|F2: folds|F3: calls $0.15|*** FLOP *** [Kc 7d 2s]|F3: checks|H: bets $0.25|F3: calls $0.25|*** TURN *** [Kc 7d 2s] [9h]|F3: checks|H: bets $0.60|F3: folds|Uncalled bet ($0.60) returned to H|H collected $1 from pot', '1.05', '0.05'),
    mkHand(2, 6, '7c 2d', 'F3: folds|F4: folds|F5: folds|F6: raises $0.15 to $0.25|H: folds|F2: folds|Uncalled bet ($0.15) returned to F6|F6 collected $0.25 from pot', '0.25', '0'),
    mkHand(3, 5, 'Js 4h', 'F2: folds|F3: folds|F4: folds|F5: folds|F6: folds|Uncalled bet ($0.05) returned to H|H collected $0.10 from pot', '0.10', '0'),
    mkHand(4, 4, 'Qs Qh', 'H: raises $0.15 to $0.25|F2: raises $0.55 to $0.80|F3: folds|F4: folds|F5: folds|F6: folds|H: calls $0.55|*** FLOP *** [Jd 8c 3h]|H: checks|F2: bets $0.90|H: calls $0.90|*** TURN *** [Jd 8c 3h] [4s]|H: checks|F2: checks|*** RIVER *** [Jd 8c 3h 4s] [2c]|H: checks|F2: checks|*** SHOW DOWN ***|H: shows [Qs Qh] (a pair of Queens)|F2: shows [Ac Kc] (high card Ace)|H collected $3.37 from pot', '3.55', '0.18'),
    mkHand(5, 3, 'As Js', 'F6: folds|H: raises $0.15 to $0.25|F2: folds|F3: raises $0.60 to $0.85|F4: folds|F5: folds|H: folds|Uncalled bet ($0.60) returned to F3|F3 collected $0.65 from pot', '0.65', '0'),
    mkHand(6, 2, '8h 8d', 'F5: raises $0.15 to $0.25|F6: folds|H: calls $0.25|F2: folds|F3: folds|F4: calls $0.15|*** FLOP *** [Ks Qd 5c]|F4: checks|F5: bets $0.40|H: folds|F4: folds|Uncalled bet ($0.40) returned to F5|F5 collected $0.76 from pot', '0.80', '0.04'),
    mkHand(7, 1, '6s 5s', 'F4: folds|F5: folds|F6: folds|H: calls $0.10|F2: calls $0.05|F3: checks|*** FLOP *** [Td 9c 2h]|F2: checks|F3: bets $0.20|H: folds|F2: folds|Uncalled bet ($0.20) returned to F3|F3 collected $0.29 from pot', '0.30', '0.01'),
    mkHand(8, 6, 'Ac Ad', 'F3: folds|F4: folds|F5: folds|F6: raises $0.15 to $0.25|H: raises $0.65 to $0.90|F2: folds|F6: calls $0.65|*** FLOP *** [9s 8s 4d]|H: bets $0.95|F6: calls $0.95|*** TURN *** [9s 8s 4d] [7s]|H: checks|F6: bets $2|H: calls $2|*** RIVER *** [9s 8s 4d 7s] [2h]|H: checks|F6: bets $6.15 and is all-in|H: folds|Uncalled bet ($6.15) returned to F6|F6 collected $7.41 from pot', '7.80', '0.39'),
    mkHand(9, 5, 'Kh Th', 'F2: folds|F3: folds|F4: folds|F5: raises $0.15 to $0.25|F6: folds|H: calls $0.15|*** FLOP *** [Qh 7h 3c]|H: checks|F5: bets $0.30|H: raises $0.70 to $1|F5: calls $0.70|*** TURN *** [Qh 7h 3c] [2h]|H: bets $1.50|F5: calls $1.50|*** RIVER *** [Qh 7h 3c 2h] [5d]|H: bets $3.50|F5: calls $3.50|*** SHOW DOWN ***|H: shows [Kh Th] (a flush, King high)|F5: mucks hand|H collected $11.93 from pot', '12.55', '0.62'),
    mkHand(10, 4, 'Td 4s', 'H: folds|F2: raises $0.15 to $0.25|F3: folds|F4: folds|F5: folds|F6: calls $0.15|*** FLOP *** [As 6c 6d]|F6: checks|F2: checks|*** TURN *** [As 6c 6d] [8d]|F6: bets $0.30|F2: folds|Uncalled bet ($0.30) returned to F6|F6 collected $0.53 from pot', '0.55', '0.02'),
    mkHand(11, 3, 'Ks Kd', 'F6: raises $2.90 to $3 and is all-in|H: raises $7 to $10 and is all-in|F2: folds|F3: folds|F4: folds|F5: calls $5.90 and is all-in|Uncalled bet ($4) returned to H|*** FLOP *** [2d 5h 9c]|*** TURN *** [2d 5h 9c] [Jc]|*** RIVER *** [2d 5h 9c Jc] [Qs]|*** SHOW DOWN ***|F5: shows [Ac Kc] (high card Ace)|H: shows [Ks Kd] (a pair of Kings)|H collected $5.80 from side pot|F6: shows [Ah As] (a pair of Aces)|F6 collected $8.75 from main pot', '15.05 Main pot $9.05. Side pot $6.', '0.50', { 5: 6, 6: 3 }),
    mkHand(12, 2, 'Ad Qc', 'F5: folds|F6: folds|H: raises $0.15 to $0.25|F2: folds|F3: folds|F4: calls $0.15|*** FLOP *** [Jh Ts 4c]|F4: checks|H: checks|*** TURN *** [Jh Ts 4c] [8h]|F4: bets $0.35|H: calls $0.35|*** RIVER *** [Jh Ts 4c 8h] [9d]|F4: bets $0.80|H: calls $0.80|*** SHOW DOWN ***|F4: shows [Kd Qh] (a straight, Nine to King)|H: mucks hand|F4 collected $2.71 from pot', '2.85', '0.14'),
    mkHand(13, 1, 'Jc Tc', 'F4: folds|F5: calls $0.10|F6: folds|H: raises $0.35 to $0.45|F2: folds|F3: folds|F5: calls $0.35|*** FLOP *** [9c 8d 3c]|F5: checks|H: bets $0.50|F5: calls $0.50|*** TURN *** [9c 8d 3c] [Kh]|F5: checks|H: bets $1.30|F5: folds|Uncalled bet ($1.30) returned to H|H collected $1.95 from pot', '2.05', '0.10'),
    mkHand(14, 5, '9d 3s', 'F2: folds|F3: folds|F4: folds|F5: folds|F6: raises $0.20 to $0.30|H: folds|Uncalled bet ($0.20) returned to F6|F6 collected $0.20 from pot', '0.20', '0')
  ].join('\n\n\n') + '\n';
})();

const API = { version: '1.0.0', parse, stats, leaks, reviewHand, sampleHistory, winrate, registerRoom, comboName, handInfo };
root.PokerAnalysis = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
