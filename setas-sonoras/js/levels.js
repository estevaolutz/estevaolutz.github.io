/* Setas Sonoras — Lutz Lab
 * levels.js: regras do tabuleiro, gerador de fases com solução garantida e solucionador.
 *
 * Modelo
 *  - Seta = caminho de células (cauda → cabeça) + direção d da cabeça (0 cima, 1 direita, 2 baixo, 3 esquerda).
 *  - Ao sair, a seta desliza como uma cobra: o corpo segue a cabeça. Por isso só importa o "raio"
 *    à frente da cabeça (até a borda), mesmo com setas dobradas.
 *  - Portais: o raio que entra num portal continua a partir do gêmeo, na mesma direção.
 *  - Giratória (rotor): seta de 1 célula que gira 90° (horário) toda vez que OUTRA seta sai.
 *  - Dupla: precisa de dois toques com caminho livre.
 *  - Trancada: só sai depois que a seta-chave de mesma cor saiu.
 *
 * Geração por construção reversa: cada seta nova só é colocada se o seu raio estiver livre de todas
 * as setas já colocadas. Assim, tirar as setas na ordem inversa da colocação sempre funciona.
 * Giratórias: a direção inicial é calculada para que, na ordem canônica, ela aponte para o lado livre
 * no momento de sair. Trancas: a chave é sempre uma seta colocada depois (sai antes) da trancada.
 */
(function (SS) {
  'use strict';
  const D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  SS.DIRS = D;

  // ---------- regras ----------
  /** Caminha do (x,y) na direção d até a borda. Retorna [{i, portal}] ou null se entrar em laço de portais. */
  function ray(level, x, y, d) {
    const { w, h, portalAt } = level, out = [];
    const dx = D[d][0], dy = D[d][1];
    let cx = x + dx, cy = y + dy, guard = 0;
    while (cx >= 0 && cy >= 0 && cx < w && cy < h) {
      if (++guard > w * h * 2 + 8) return null;
      const i = cy * w + cx, p = portalAt ? portalAt[i] : -1;
      if (p >= 0) {
        out.push({ i, portal: true });
        out.push({ i: p, portal: true, jump: true });
        cx = (p % w) + dx; cy = Math.floor(p / w) + dy;
        continue;
      }
      out.push({ i, portal: false });
      cx += dx; cy += dy;
    }
    return out;
  }
  SS.ray = ray;

  function newState(level) {
    const n = level.arrows.length, N = level.w * level.h;
    const s = { alive: new Uint8Array(n).fill(1), taps: new Int8Array(n), exits: 0, occ: new Int16Array(N).fill(-1) };
    level.arrows.forEach(a => { s.taps[a.id] = a.taps; a.cells.forEach(c => { s.occ[c[1] * level.w + c[0]] = a.id; }); });
    return s;
  }
  function cloneState(s) {
    return { alive: s.alive.slice(), taps: s.taps.slice(), exits: s.exits, occ: s.occ.slice() };
  }
  function dirOf(level, s, a) { return a.rotor ? (a.d + s.exits) % 4 : a.d; }

  /** Pode tocar esta seta agora? {ok} ou {ok:false, reason, blocker, dist} */
  function check(level, s, id) {
    const a = level.arrows[id];
    if (!s.alive[id]) return { ok: false, reason: 'gone' };
    if (a.lock >= 0) {
      const key = level.arrows.find(k => k.key === a.lock);
      if (key && s.alive[key.id]) return { ok: false, reason: 'lock', blocker: key.id, dist: 0 };
    }
    const head = a.cells[a.cells.length - 1];
    const r = ray(level, head[0], head[1], dirOf(level, s, a));
    if (!r) return { ok: false, reason: 'loop', dist: 0 };
    for (let k = 0; k < r.length; k++) {
      const st = r[k];
      if (st.portal) continue;
      if (level.wall && level.wall[st.i]) return { ok: false, reason: 'wall', blocker: -1, dist: k, cell: st.i }; // portal virado parede (prova)
      const o = s.occ[st.i];
      if (o >= 0 && o !== id) return { ok: false, reason: 'block', blocker: o, dist: k, cell: st.i };
    }
    return { ok: true, ray: r };
  }

  /** Aplica um toque válido. Retorna 'armed' (dupla, primeiro toque) ou 'exit'. */
  function apply(level, s, id) {
    if (s.taps[id] > 1) { s.taps[id]--; return 'armed'; }
    s.alive[id] = 0; s.taps[id] = 0; s.exits++;
    level.arrows[id].cells.forEach(c => { const i = c[1] * level.w + c[0]; if (s.occ[i] === id) s.occ[i] = -1; });
    return 'exit';
  }

  /** Solucionador. Sem giratórias as regras são monotônicas (tirar uma seta nunca bloqueia outra),
   *  então o guloso basta. Com giratórias, busca em profundidade com memória. Retorna lista de toques ou null. */
  function solve(level, s0, limit) {
    limit = limit || 200000;
    const s = cloneState(s0);
    const hasRotor = level.arrows.some(a => a.rotor && s.alive[a.id]);
    const seq = [];
    const tapFull = (st, id) => { while (st.alive[id]) { seq.push(id); apply(level, st, id); } };
    if (!hasRotor) {
      let left = s.alive.reduce((a, b) => a + b, 0);
      while (left > 0) {
        let found = -1;
        for (let id = 0; id < level.arrows.length; id++) if (s.alive[id] && check(level, s, id).ok) { found = id; break; }
        if (found < 0) return null;
        tapFull(s, found); left--;
      }
      return seq;
    }
    const dead = new Set(); let nodes = 0;
    const order = level.arrows.map(a => a.id).sort((x, y) => (level.arrows[y].rotor ? 1 : 0) - (level.arrows[x].rotor ? 1 : 0));
    function dfs(st) {
      if (++nodes > limit) return false;
      let any = false;
      for (let id = 0; id < st.alive.length; id++) if (st.alive[id]) { any = true; break; }
      if (!any) return true;
      const key = st.alive.join('') + '|' + (st.exits % 4);
      if (dead.has(key)) return false;
      for (const id of order) {
        if (!st.alive[id] || !check(level, st, id).ok) continue;
        const n2 = cloneState(st); const mark = seq.length;
        while (n2.alive[id]) { seq.push(id); apply(level, n2, id); }
        if (dfs(n2)) return true;
        seq.length = mark;
      }
      dead.add(key);
      return false;
    }
    return dfs(s) ? seq : null;
  }

  /** "Profundidade": quantas rodadas de remoções simultâneas (ignorando giros). Mede a dificuldade. */
  function depth(level) {
    const s = newState(level); let rounds = 0, left = level.arrows.length;
    const fake = Object.assign({}, level, { arrows: level.arrows.map(a => Object.assign({}, a, { rotor: false, d: a.dRem })) });
    while (left > 0 && rounds < 99) {
      const free = [];
      for (let id = 0; id < fake.arrows.length; id++) if (s.alive[id] && check(fake, s, id).ok) free.push(id);
      if (!free.length) return 99;
      free.forEach(id => { s.taps[id] = 1; apply(fake, s, id); left--; });
      rounds++;
    }
    return rounds;
  }

  /** Partidas aleatórias que só tocam setas livres, na versão "fixa" da fase (giratórias paradas na
   *  direção de saída; regras monotônicas). Devolve a média de setas livres por passo, a chance de
   *  acertar um toque no chute (média de livres/restantes), a fração de passos com 1–2 livres e o
   *  log10 da chance de resolver a fase inteira chutando sem errar. */
  function fixedVersion(level) {
    return Object.assign({}, level, { arrows: level.arrows.map(a => Object.assign({}, a, { rotor: false, d: a.dRem })) });
  }
  function playStats(level, runs, seed) {
    const fake = fixedVersion(level), n = level.arrows.length;
    const rr = SS.rng(((seed || 7) ^ 0x5eed) >>> 0);
    let freeSum = 0, steps = 0, guessSum = 0, narrow = 0, logP = 0;
    for (let run = 0; run < runs; run++) {
      const s = newState(fake); s.taps.fill(1);
      for (let left = n; left > 0; left--) {
        const free = [];
        for (let id = 0; id < n; id++) if (s.alive[id] && check(fake, s, id).ok) free.push(id);
        if (!free.length) break;
        freeSum += free.length; guessSum += free.length / left; steps++;
        logP += Math.log10(free.length / left);
        if (free.length <= 2) narrow++;
        apply(fake, s, free[rr.int(free.length)]);
      }
    }
    return { avgFree: steps ? freeSum / steps : n, guess: steps ? guessSum / steps : 1, narrow: steps ? narrow / steps : 0, log10Solve: logP / runs };
  }

  /** Métrica de dificuldade v2 (0–100), calculada pelo solucionador. Ver DIFICULDADE.md.
   *  Reescalada em 20/12/2026 para ter espaço acima do que antes era o topo:
   *   chute  – 1 − chance de acertar um toque tocando ao acaso (média ao longo de 6 partidas).
   *   aperto – poucas setas livres por vez: (5 − livres em média) / 4, entre 0 e 1.
   *   gargalo– fração dos passos com só 1 ou 2 setas livres.
   *   cadeia – cadeia de dependências mais longa: log(rodadas) / log(48).
   *   setas  – tamanho: log(setas) / log(80).
   *   armad. – setas bloqueadas cujo obstáculo está a 2+ casas da ponta ou depois de um portal
   *            (parecem livres de perto): 1,5 × fração, até 1.
   *  Mecânicas somam bônus pequenos (giratória, tranca, portal, dupla). */
  function difficulty(level) {
    const A = level.arrows, n = A.length;
    const fake = fixedVersion(level);
    const s0 = newState(fake);
    let free0 = 0, traps = 0;
    for (let id = 0; id < n; id++) {
      const c = check(fake, s0, id);
      if (c.ok) { free0++; continue; }
      if (c.reason !== 'block') continue;
      const a = A[id], hd = a.cells[a.cells.length - 1];
      const r = ray(fake, hd[0], hd[1], a.dRem) || [];
      let viaPortal = false; for (let k = 0; k < c.dist; k++) if (r[k].portal) viaPortal = true;
      if (c.dist >= 2 || viaPortal) traps++;
    }
    const ps = playStats(level, 6, level.seed);
    const dep = depth(level);
    const cl = v => Math.max(0, Math.min(1, v));
    const parts = {
      chute: 1 - ps.guess,
      aperto: cl((5 - ps.avgFree) / 4),
      gargalo: ps.narrow,
      cadeia: cl(Math.log(Math.max(1, dep)) / Math.log(48)),
      setas: cl(Math.log(Math.max(1, n)) / Math.log(80)),
      armadilhas: cl(traps / n * 1.5)
    };
    let score = 100 * (0.22 * parts.chute + 0.18 * parts.aperto + 0.12 * parts.gargalo + 0.20 * parts.cadeia + 0.16 * parts.setas + 0.12 * parts.armadilhas);
    const rot = A.filter(a => a.rotor).length, lock = A.filter(a => a.lock >= 0).length, dbl = A.filter(a => a.taps > 1).length;
    score += rot * 1.5 + lock * 1 + (level.portals ? level.portals.length : 0) * 1 + dbl * 0.5;
    return { score: Math.round(Math.min(100, score) * 10) / 10, guess: ps.guess, avgFree: ps.avgFree, narrow: ps.narrow, log10Solve: ps.log10Solve, free0, traps, depth: dep, arrows: n, parts };
  }

  /** Prova de que os portais são obrigatórios. Uma seta não giratória cujo caminho de saída passa por
   *  um portal nunca sai se o portal virar parede (a direção dela não muda e paredes não somem); basta
   *  uma dessas para a fase não ter solução sem portais. Além disso, roda o solucionador na versão com
   *  paredes no lugar dos portais. Devolve { need, frac, solvableWithout }. */
  function portalProof(level, deep) {
    if (!level.portals || !level.portals.length) return null;
    const N = level.w * level.h, wall = new Uint8Array(N);
    level.portals.forEach(pp => { wall[pp.a] = 1; wall[pp.b] = 1; });
    const walled = Object.assign({}, level, { portalAt: null, wall });
    let need = 0;
    level.arrows.forEach(a => {
      if (a.rotor) return;
      const hd = a.cells[a.cells.length - 1];
      const r = ray(level, hd[0], hd[1], a.dRem) || [];
      if (r.some(st => st.portal)) need++;
    });
    // Com giratórias o solucionador é uma busca exponencial; se já existe seta presa pelo argumento
    // acima, a prova está feita e a busca é dispensada (deep = true força a busca mesmo assim).
    const hasRotor = level.arrows.some(a => a.rotor);
    let solverFound = null, method = 'seta presa';
    if (!need || !hasRotor || deep) {
      solverFound = !!solve(walled, newState(walled), deep ? 2000000 : 200000);
      method = hasRotor ? 'seta presa + busca' : 'seta presa + solucionador';
    }
    // need > 0 já é prova; se o solucionador achasse solução mesmo assim, seria erro (o teste acusa)
    const solvableWithout = need ? !!solverFound : !!solverFound;
    return { need, frac: need / level.arrows.length, solvableWithout, solverFound, method };
  }

  // ---------- gerador ----------
  /** Construção reversa com controle das setas livres. Cada seta nova sai ANTES de todas as já colocadas,
   *  então só é aceita se o raio dela estiver livre. As setas já colocadas cujo raio está vazio são as
   *  "livres" (as que o jogador poderia tocar naquele momento da solução). Para que haja só 1–2 livres em
   *  quase todo momento, a seta nova precisa cair em cima do raio das livres atuais, de preferência longe
   *  da ponta delas (armadilha: parecem livres de perto). Candidatas:
   *   A) ponta sorteada no tabuleiro (corpo cresce para trás, com dobras);
   *   B) "cobra" que começa numa casa vazia do raio de uma seta livre e se estende com dobras;
   *   C) (mundos com portal) ponta alinhada com um portal, apontando para ele. */
  function tryBuild(p, r) {
    const w = p.w, h = p.h, N = w * h;
    const occ = new Int16Array(N).fill(-1), portalAt = new Int16Array(N).fill(-1);
    const portals = [];
    const inner = i => { const x = i % w, y = (i / w) | 0; return x > 0 && y > 0 && x < w - 1 && y < h - 1; };
    const rowOf = i => (i / w) | 0, colOf = i => i % w;
    for (let k = 0; k < p.portals; k++) {
      let a = -1, b = -1;
      const clash = i => portals.some(q => [q.a, q.b].some(j => rowOf(j) === rowOf(i) || colOf(j) === colOf(i)));
      for (let t = 0; t < 400 && (a < 0 || b < 0); t++) {
        const i = r.int(N);
        if (occ[i] !== -1 || !inner(i) || (t < 300 && clash(i))) continue;
        if (a < 0) a = i;
        else if (i !== a && colOf(i) !== colOf(a) && rowOf(i) !== rowOf(a)) b = i; // nem mesma linha nem coluna: sem laços
      }
      if (a < 0 || b < 0) continue;
      occ[a] = occ[b] = -2; portalAt[a] = b; portalAt[b] = a; portals.push({ a, b });
    }
    const level = { w, h, portalAt, portals, arrows: [] };
    const freeCells = N - portals.length * 2;
    const target = Math.round(freeCells * p.coverage);
    let covered = 0;
    const want1 = p.rotors > 0 ? 0.16 : (p.want1 != null ? p.want1 : 0.04);
    const rayOwners = Array.from({ length: N }, () => []);   // setas cujo raio passa pela casa (com a distância)
    const blockedBy = [];                                     // casas de corpo no raio da seta
    const firstBlocker = [];                                  // primeira seta (menor id = a que sai por último) que bloqueia cada seta
    let freeCount = 0;
    const minRay = p.minRay != null ? p.minRay : 1;
    const randLen = () => r() < want1 ? 1 : 2 + Math.floor(Math.pow(r(), p.lenPow || 1.2) * Math.max(1, p.maxLen - 1));

    function rayClear(hi, d, bodySet) {
      const rr = ray(level, hi % w, (hi / w) | 0, d);
      if (!rr) return null;
      for (const st of rr) { if (st.portal) continue; if (occ[st.i] !== -1 || (bodySet && bodySet.has(st.i))) return null; }
      if (rr.length < minRay) return null;
      return rr;
    }
    /** Corpo para trás a partir da ponta hi (alinhado com d junto da ponta). */
    function growBack(hi, d, len, rayset) {
      const body = [hi], bodySet = new Set(body);
      let cur = hi, seg = d;
      for (let k = 1; k < len; k++) {
        const opts = [];
        if (k > 1 && r() < p.bend) opts.push((seg + (r() < 0.5 ? 1 : 3)) % 4);
        opts.push(seg);
        if (k > 1 && !p.straight) opts.push((seg + 1) % 4, (seg + 3) % 4);
        let ok = false;
        for (const sd of opts) {
          const cx = (cur % w) - D[sd][0], cy = ((cur / w) | 0) - D[sd][1];
          if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
          const ci = cy * w + cx;
          if (occ[ci] !== -1 || rayset.has(ci) || bodySet.has(ci)) continue;
          body.push(ci); bodySet.add(ci); cur = ci; seg = sd; ok = true; break;
        }
        if (!ok) break;
      }
      return body;
    }
    // A) ponta sorteada
    function candA() {
      const hi = r.int(N);
      if (occ[hi] !== -1) return null;
      for (const d of r.shuffle([0, 1, 2, 3])) {
        const rr = rayClear(hi, d);
        if (!rr) continue;
        const body = growBack(hi, d, randLen(), new Set(rr.map(st => st.i)));
        return { hi, d, body, ray: rr };
      }
      return null;
    }
    // C) ponta alinhada com um portal
    function candC() {
      if (!portals.length) return null;
      const pp = portals[r.int(portals.length)], P = r() < 0.5 ? pp.a : pp.b;
      const d = r.int(4), px = P % w, py = (P / w) | 0;
      const dist = 1 + r.int(Math.max(w, h));
      const hx = px - D[d][0] * dist, hy = py - D[d][1] * dist;
      if (hx < 0 || hy < 0 || hx >= w || hy >= h) return null;
      const hi = hy * w + hx;
      if (occ[hi] !== -1) return null;
      const rr = rayClear(hi, d);
      if (!rr) return null;
      const body = growBack(hi, d, randLen(), new Set(rr.map(st => st.i)));
      return { hi, d, body, ray: rr };
    }
    // B) cobra a partir de uma casa vazia do raio de uma seta livre
    function candB(cell) {
      const len = randLen();
      const body = [cell], set = new Set(body);
      let cur = cell, seg = r.int(4);
      for (let k = 1; k < len; k++) {
        const opts = [];
        if (r() < p.bend) opts.push((seg + (r() < 0.5 ? 1 : 3)) % 4);
        opts.push(seg);
        if (!p.straight) opts.push((seg + 1) % 4, (seg + 3) % 4);
        let ok = false;
        for (const sd of opts) {
          const cx = (cur % w) + D[sd][0], cy = ((cur / w) | 0) + D[sd][1];
          if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
          const ci = cy * w + cx;
          if (occ[ci] !== -1 || set.has(ci)) continue;
          body.push(ci); set.add(ci); cur = ci; seg = sd; ok = true; break;
        }
        if (!ok) break;
      }
      // a ponta pode ser qualquer uma das duas pontas da cobra
      const ends = [];
      const dirBetween = (from, to) => { const dx = (to % w) - (from % w), dy = ((to / w) | 0) - ((from / w) | 0); return D.findIndex(v => v[0] === dx && v[1] === dy); };
      if (body.length === 1) r.shuffle([0, 1, 2, 3]).forEach(d => ends.push({ hi: cell, d, order: body }));
      else {
        ends.push({ hi: body[body.length - 1], d: dirBetween(body[body.length - 2], body[body.length - 1]), order: body.slice().reverse() });
        ends.push({ hi: body[0], d: dirBetween(body[1], body[0]), order: body });
        if (r() < 0.5) ends.reverse();
      }
      for (const e of ends) {
        const rr = rayClear(e.hi, e.d, set);
        if (rr) return { hi: e.hi, d: e.d, body: e.order, ray: rr };
      }
      return null;
    }
    // B2) a própria casa do raio vira a ponta da seta nova (corpo cresce para trás)
    function candB2(cell) {
      for (const d of r.shuffle([0, 1, 2, 3])) {
        const rr = rayClear(cell, d);
        if (!rr) continue;
        const body = growBack(cell, d, randLen(), new Set(rr.map(st => st.i)));
        return { hi: cell, d, body, ray: rr };
      }
      return null;
    }
    function evalCand(c) {
      const hit = new Map();
      for (const ci of c.body) for (const o of rayOwners[ci]) { const prev = hit.get(o.id); if (prev == null || o.k < prev) hit.set(o.id, o.k); }
      let freeHit = 0, trap = 0, other = 0;
      hit.forEach((k, id) => { if (!blockedBy[id]) { freeHit++; if (k >= 2 || level.arrows[id].viaPortal) trap++; } else other++; });
      let bends = 0;
      for (let k = 2; k < c.body.length; k++) {
        const a = c.body[k - 2], b = c.body[k - 1], cc = c.body[k];
        if ((b - a) !== (cc - b)) bends++;
      }
      c.freeHit = freeHit;
      c.newFree = freeCount - freeHit + 1;
      c.portal = c.ray.some(st => st.portal);
      let sc = freeHit * 3 + trap * 2.2 + other * 0.4 + c.body.length * 0.45 + bends * 0.35 + (c.portal ? p.portalBias || 0 : 0) + r() * 0.6;
      if (p.rhythm) {
        // ritmo: em vez de sempre bloquear as livres, mira o número de livres desejado para este trecho
        const want = wantFree();
        sc -= freeHit * 3;
        sc -= 4.5 * Math.abs(c.newFree - want);
        if (want <= 1) sc += trap * 1.5;
      } else if (c.newFree > p.maxFree) sc -= 6 * (c.newFree - p.maxFree);
      sc += Math.min(c.ray.length, 6) * (p.rayBonus != null ? p.rayBonus : 0.5); // raio longo: espaço para a próxima seta bloquear (e armadilhas)
      return sc;
    }
    /** Ritmo da fase (p.rhythm): quantas setas livres se quer neste ponto da construção. A construção é
     *  reversa, então covered/target = 1 é o COMEÇO da solução. Cada ciclo é um "nó" (1 livre: é preciso
     *  achar a seta certa) seguido de uma "rajada" (várias livres: dá para soltar rápido). A fase começa
     *  com uma rajada. */
    function wantFree() {
      const R = p.rhythm, f = Math.min(0.999, level.arrows.length / nWant);
      const ph = (f * R.cycles) % 1;
      return ph >= R.knot ? R.burst : 1;
    }
    const nWant = p.rhythm ? Math.max(8, Math.round(freeCells * p.rhythm.density)) : 1e9;   // nº de setas pretendido
    function frontierCells() {
      const cells = [];
      for (const a of level.arrows) {
        if (blockedBy[a.id]) continue;
        a.rayCells.forEach((ci, k) => { if (occ[ci] === -1) cells.push({ ci, k }); });
      }
      return cells;
    }

    const samples = p.samples || 24;
    const maxTries = N * 400;
    let tries = 0, fails = 0;
    while (covered < target && level.arrows.length < nWant && tries < maxTries && fails < (p.maxFails || 160)) {
      const front = frontierCells();
      let best = null, bestSc = -1e9;
      for (let sIdx = 0; sIdx < samples; sIdx++) {
        tries++;
        let c = null;
        const u = r();
        if (portals.length && u < (p.portalBias ? 0.45 : 0.12)) c = candC();
        else if (front.length && u < 0.8) {
          // prefere casas longe da ponta (armadilhas)
          let f = front[r.int(front.length)];
          if (f.k < 2 && r() < 0.6) f = front[r.int(front.length)];
          c = r() < 0.5 ? candB(f.ci) : candB2(f.ci);
        } else c = candA();
        if (!c) continue;
        // a ponta precisa de 2 passos retos antes da primeira dobra (senão a cabeça da seta cobre a curva e vira um borrão)
        if (c.body.length >= 3 && (c.body[1] - c.body[0]) !== (c.body[2] - c.body[1])) continue;
        if (p.portalNeed && level.arrows.length >= 1 && !c.ray.some(st => st.portal) && r() < p.portalNeed) continue;
        const sc = evalCand(c);
        if (sc > bestSc) { bestSc = sc; best = c; }
      }
      if (!best) { fails++; continue; }
      // modo estrito: não deixa o número de setas livres passar de maxFree (folga depois de muitas falhas)
      const ra = p.relaxAfter || 25, limit = p.maxFree + (fails > ra ? 1 : 0) + (fails > ra * 3 ? 1 : 0);
      if (p.rhythm) {
        // segue o ritmo; se travar por muito tempo, aceita no máximo uma livre a mais, nunca além de burst + 1
        let allowed = Math.max(wantFree(), freeCount - (fails < 6 ? 1 : 0));
        if (fails >= 30) allowed = Math.min(p.rhythm.burst + 1, Math.max(allowed, freeCount + 1));
        if (level.arrows.length >= 2 && best.newFree > allowed) { fails++; continue; }
      }
      else if (p.strict && level.arrows.length >= 2 && best.newFree > limit && r() < p.strict) { fails++; continue; }
      fails = 0;
      const id = level.arrows.length, body = best.body;
      body.forEach(ci => {
        occ[ci] = id;
        for (const o of rayOwners[ci]) { if (!blockedBy[o.id]) { freeCount--; firstBlocker[o.id] = id; } blockedBy[o.id] = (blockedBy[o.id] || 0) + 1; }
      });
      const rayCells = [];
      best.ray.forEach((st, k) => { if (!st.portal) { rayOwners[st.i].push({ id, k }); rayCells.push(st.i); } });
      blockedBy[id] = 0; freeCount++;
      const cells = body.slice().reverse().map(ci => [ci % w, (ci / w) | 0]);
      level.arrows.push({ id, cells, d: best.d, dRem: best.d, rotor: false, taps: 1, lock: -1, key: -1, rayCells, viaPortal: best.portal });
      covered += body.length;
    }
    if (level.arrows.length < 2) return null;
    // Tapa-buracos: estende a cauda de setas para casas vazias vizinhas. Vale se todas as setas cujo raio
    // passa pela casa saem DEPOIS da seta estendida (id menor) e a casa não está no raio dela mesma.
    // Só acrescenta bloqueios (nunca cria seta livre) e deixa o tabuleiro mais cheio e entrelaçado.
    const tailMax = p.tailMax || p.maxLen + 3;
    for (let pass = 0; pass < 8; pass++) {
      let changed = false;
      const empties = [];
      for (let i = 0; i < N; i++) if (occ[i] === -1) empties.push(i);
      r.shuffle(empties);
      for (const c of empties) {
        if (occ[c] !== -1) continue;
        const cx = c % w, cy = (c / w) | 0;
        let minOwner = 1e9;
        for (const o of rayOwners[c]) if (o.id < minOwner) minOwner = o.id;
        let maxOwner = -1;
        for (const o of rayOwners[c]) if (o.id > maxOwner) maxOwner = o.id;
        // com ritmo, o tapa-buracos não pode atrasar a saída de ninguém (não desfaz as rajadas): a seta estendida
        // precisa sair antes de um bloqueio que cada dona do raio já tem
        let needId = -1, never = false;
        if (p.rhythm) for (const o of rayOwners[c]) { const fb = firstBlocker[o.id]; if (fb == null) never = true; else if (fb > needId) needId = fb; }
        if (never) continue;
        const opts = [];
        for (const a of level.arrows) {
          if (a.cells.length >= tailMax || a.id <= maxOwner || a.id < needId || a.rayCells.includes(c)) continue;
          const t0 = a.cells[0];
          if (Math.abs(t0[0] - cx) + Math.abs(t0[1] - cy) !== 1) continue;
          if ((a.cells.length <= 2 || p.straight) && (cx !== t0[0] - D[a.d][0] || cy !== t0[1] - D[a.d][1])) continue; // 2 passos retos junto da ponta
          opts.push(a);
        }
        if (!opts.length) continue;
        // prefere a seta que mais bloqueia (casa no raio de outras) e, entre elas, a mais curta
        opts.sort((x, y) => x.cells.length - y.cells.length);
        const a = opts[r() < 0.7 ? 0 : r.int(opts.length)];
        a.cells.unshift([cx, cy]); occ[c] = a.id; covered++; changed = true;
        for (const o of rayOwners[c]) blockedBy[o.id] = (blockedBy[o.id] || 0) + 1;
      }
      if (!changed) break;
    }
    level.arrows.forEach(a => { delete a.rayCells; delete a.viaPortal; });
    return level;
  }

  function decorate(level, p, r) {
    const A = level.arrows, n = A.length;
    // giratórias: d inicial tal que, na ordem canônica (inversa), aponte para dRem ao sair
    const singles = r.shuffle(A.filter(a => a.cells.length === 1));
    let rot = 0;
    for (const a of singles) {
      if (rot >= p.rotors) break;
      const before = n - 1 - a.id; // saídas antes desta na ordem canônica
      a.rotor = true; a.d = (((a.dRem - before) % 4) + 4) % 4; rot++;
    }
    // duplas
    const cand = r.shuffle(A.filter(a => !a.rotor && a.cells.length >= 2));
    for (let k = 0; k < Math.min(p.doubles, cand.length); k++) cand[k].taps = 2;
    // trancas: chave com índice maior (sai antes na ordem canônica)
    const used = new Set();
    let color = 0;
    for (let k = 0; k < p.locks * 6 && color < p.locks; k++) {
      const lockA = A[r.int(n)];
      if (lockA.rotor || used.has(lockA.id) || lockA.id >= n - 1) continue;
      const keys = A.filter(b => b.id > lockA.id && !used.has(b.id) && !b.rotor);
      if (!keys.length) continue;
      const keyA = keys[r.int(keys.length)];
      lockA.lock = color; keyA.key = color; used.add(lockA.id); used.add(keyA.id); color++;
    }
    return { rotors: rot };
  }

  function assignNotes(level, world) {
    const span = world.scale.length + Math.ceil(world.scale.length * 0.6);
    level.arrows.forEach(a => {
      const hd = a.cells[a.cells.length - 1];
      a.deg = (hd[0] + (level.h - 1 - hd[1]) + (a.cells.length > 3 ? 1 : 0)) % span;
      a.color = a.deg % 6;
    });
    level.span = span;
  }

  /** Gera a fase com parâmetros p e semente. Sempre devolve uma fase verificada pelo solucionador. */
  function generate(p, seed) {
    const r = SS.rng(seed >>> 0);
    // Gera vários candidatos (mesma semente → mesma sequência, então é determinístico) e fica com
    // o que tem a dificuldade mais perto do alvo da fase. Ver DIFICULDADE.md.
    const target = p.target != null ? p.target : 40;
    const nCand = p.candidates || 6;
    let best = null, bestErr = 1e9;
    for (let attempt = 0; attempt < nCand + 10; attempt++) {
      const lv = tryBuild(p, r);
      if (!lv) continue;
      const info = decorate(lv, p, r);
      const lacks = info.rotors < p.rotors || (p.portals && lv.portals.length < p.portals);
      if (lacks && attempt < nCand + 6) continue;
      lv.seed = (seed + attempt * 7919) >>> 0;
      let proofBad = 0, proof = null;
      if (lv.portals.length) {
        proof = portalProof(lv);
        // portais obrigatórios: sem eles a fase não pode ter solução; no mundo dos portais, ≥ 70% das setas passam por um
        if (proof.solvableWithout || !proof.need) proofBad += 100;
        if (p.portalFrac && proof.frac < p.portalFrac) proofBad += 40 + (p.portalFrac - proof.frac) * 100;
      }
      const df = difficulty(lv);
      const cov = lv.arrows.reduce((a, b) => a + b.cells.length, 0) / (lv.w * lv.h - lv.portals.length * 2);
      // erro = distância até o alvo (passar do alvo custa metade); penaliza tabuleiro ralo, falta da mecânica e portais dispensáveis
      const dd = df.score - target;
      let err = (dd < 0 ? -dd : dd * 0.5) + Math.max(0, Math.min(0.86, p.coverage) - cov) * 120 + (lacks ? 50 : 0) + proofBad;
      if (p.rhythm) err += Math.max(0, p.rhythm.minAvg - df.avgFree) * 25 + Math.max(0, df.avgFree - p.rhythm.maxAvg) * 25 + Math.max(0, p.rhythm.minNarrow - df.narrow) * 60
        + Math.max(0, 0.8 * Math.round((lv.w * lv.h - lv.portals.length * 2) * p.rhythm.density) - lv.arrows.length) * 1.5;   // fase curta demais (poucas setas) fica fácil
      if (err < bestErr) { bestErr = err; best = lv; best.depth = df.depth; best.diff = df; best.proof = proof; }
      if (attempt >= nCand - 1 && best && (bestErr < 8 || p.rhythm)) break;
      if (err <= 1.5 && attempt >= 2) break;
    }
    const world = SS.WORLDS[p.world];
    assignNotes(best, world);
    best.world = p.world; best.n = p.n; best.seed = seed; best.daily = !!p.daily;
    best.solution = solve(best, newState(best));
    if (!best.solution) throw new Error('fase sem solução (não deveria acontecer): ' + p.n);
    return best;
  }

  // ---------- fases de tutorial (feitas à mão) ----------
  function handmade(spec, n) {
    const level = { w: spec.w, h: spec.h, portalAt: new Int16Array(spec.w * spec.h).fill(-1), portals: [], arrows: [] };
    spec.arrows.forEach((s, id) => level.arrows.push({ id, cells: s[0], d: s[1], dRem: s[1], rotor: false, taps: 1, lock: -1, key: -1 }));
    assignNotes(level, SS.WORLDS[0]);
    level.world = 0; level.n = n; level.seed = 0; level.depth = depth(level); level.diff = difficulty(level);
    level.solution = solve(level, newState(level));
    return level;
  }
  const TUTORIAL = [
    { w: 3, h: 4, arrows: [[[[1, 3], [1, 2]], 0], [[[2, 0], [2, 1]], 2]] },
    { w: 4, h: 5, arrows: [[[[0, 2], [1, 2]], 1], [[[2, 4], [2, 3], [2, 2], [2, 1]], 0], [[[0, 0], [1, 0]], 1], [[[3, 3], [3, 4]], 2]] }
  ];

  const cache = new Map();
  function revive(o) {
    const lv = JSON.parse(JSON.stringify(o));
    lv.portalAt = new Int16Array(lv.w * lv.h).fill(-1);
    (lv.portals || []).forEach(q => { lv.portalAt[q.a] = q.b; lv.portalAt[q.b] = q.a; });
    return lv;
  }
  SS.Levels = {
    ray, newState, cloneState, check, apply, solve, dirOf, depth, difficulty, generate, portalProof, playStats,
    /** Fase da campanha (0..199). */
    get(n) {
      if (cache.has(n)) return cache.get(n);
      // fases pré-calculadas (www/js/leveldata.js, gerado por tools/build_levels.js): nada de geração durante o jogo
      const pre = SS.LEVEL_DATA && SS.LEVEL_DATA[n];
      const lv = pre ? revive(pre) : this.build(n);
      cache.set(n, lv);
      if (cache.size > 40) cache.delete(cache.keys().next().value);
      return lv;
    },
    /** Gera a fase de verdade (ferramentas, testes e reserva se faltar o arquivo pré-calculado). */
    build(n) {
      let lv;
      if (n < TUTORIAL.length) lv = handmade(TUTORIAL[n], n);
      else lv = generate(SS.levelParams(n), SS.hash('setas-sonoras:' + n));
      return lv;
    },
    /** Versão enxuta da fase para gravar em leveldata.js. */
    pack(lv) {
      const o = {}; for (const k of Object.keys(lv)) if (k !== 'portalAt' && k !== 'proof') o[k] = lv[k];
      if (lv.diff) o.diff = { score: lv.diff.score, avgFree: +lv.diff.avgFree.toFixed(3) };
      return o;
    },
    daily(dateStr) {
      const p = SS.dailyParams(dateStr);
      const lv = generate(p, p.seed);
      lv.n = -1; lv.date = dateStr;
      return lv;
    }
  };
})(window.SS);
