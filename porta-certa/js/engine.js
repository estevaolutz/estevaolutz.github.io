/* Porta Certa — motor do jogo (regras, gerador de fases, solucionador).
 * Lógica pura, sem DOM: roda no navegador (window.PC.Engine) e no Node (require).
 *
 * Coordenadas: grade cols x rows, x para a direita, y para baixo.
 * Bordas: 0 = topo, 1 = direita, 2 = baixo, 3 = esquerda.
 * Uma porta ocupa as casas s..s+L-1 ao longo da sua borda.
 * Um bloco desliza até bater; se parar encostado numa borda cuja porta
 * (aberta, da cor certa naquele momento) cobre todo o seu lado, ele sai.
 */
(function (root) {
  'use strict';

  const RAINBOW = 8;               // cor curinga: sai por qualquer porta
  const DIRS = ['up', 'right', 'down', 'left'];
  const DV = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
  const EDGE_OF = { up: 0, right: 1, down: 2, left: 3 };
  const DIR_OF_EDGE = ['up', 'right', 'down', 'left'];

  /* ---------- RNG com semente (xmur3 + mulberry32) ---------- */
  function seedFrom(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  }
  function makeRng(seed) {
    let a = typeof seed === 'string' ? seedFrom(seed) : seed >>> 0;
    const rnd = function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    rnd.int = (n) => Math.floor(rnd() * n);
    rnd.range = (a2, b2) => a2 + Math.floor(rnd() * (b2 - a2 + 1));
    rnd.pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    rnd.chance = (p) => rnd() < p;
    rnd.shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
    return rnd;
  }

  /* ---------- Estado e regras ---------- */
  function edgeLen(level, e) { return e === 0 || e === 2 ? level.cols : level.rows; }

  function newState(level) {
    return {
      blocks: level.blocks.map((b) => ({ ...b, alive: true })),
      moves: 0,
      exited: 0,
    };
  }
  function cloneState(s) {
    return { blocks: s.blocks.map((b) => ({ ...b })), moves: s.moves, exited: s.exited };
  }
  function doorColor(door, moves) { return door.cycle ? door.cycle[moves % 2] : door.c; }
  function doorOpen(door, state) { return state.exited >= (door.need || 0); }
  function keyAlive(state) { return state.blocks.some((b) => b.alive && b.key); }
  function iceLeft(b, state) { return Math.max(0, (b.ice || 0) - state.exited); }

  /** Motivo pelo qual o bloco não pode se mover nessa direção (ou null). */
  function blockedReason(b, state, dir) {
    if (!b || !b.alive) return 'gone';
    if (iceLeft(b, state) > 0) return 'frozen';
    if (b.lock && keyAlive(state)) return 'locked';
    if (b.axis === 'h' && (dir === 'up' || dir === 'down')) return 'axis';
    if (b.axis === 'v' && (dir === 'left' || dir === 'right')) return 'axis';
    return null;
  }

  function buildOcc(level, state, ignoreId) {
    const occ = new Int16Array(level.cols * level.rows).fill(-1);
    for (const p of level.pillars) occ[p] = -2;
    for (const b of state.blocks) {
      if (!b.alive || b.id === ignoreId) continue;
      for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) occ[y * level.cols + x] = b.id;
    }
    return occ;
  }

  /** Simula o deslize (sem alterar o estado). */
  function simulate(level, state, id, dir, occAll) {
    const b = state.blocks[id];
    const reason = blockedReason(b, state, dir);
    if (reason) return { id, dir, moved: false, exit: null, reason, x: b ? b.x : 0, y: b ? b.y : 0, dist: 0 };
    const occ = occAll || buildOcc(level, state, id);
    const [dx, dy] = DV[dir];
    let x = b.x, y = b.y, hit = 'wall', hitId = -1;
    for (;;) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx + b.w > level.cols || ny + b.h > level.rows) { hit = 'wall'; break; }
      let blockedBy = -1;
      // só as casas da face da frente importam
      if (dx !== 0) {
        const cx = dx > 0 ? nx + b.w - 1 : nx;
        for (let yy = ny; yy < ny + b.h; yy++) { const o = occ[yy * level.cols + cx]; if (o !== -1 && o !== id) { blockedBy = o; break; } }
      } else {
        const cy = dy > 0 ? ny + b.h - 1 : ny;
        for (let xx = nx; xx < nx + b.w; xx++) { const o = occ[cy * level.cols + xx]; if (o !== -1 && o !== id) { blockedBy = o; break; } }
      }
      if (blockedBy !== -1) { hit = blockedBy === -2 ? 'pillar' : 'block'; hitId = blockedBy; break; }
      x = nx; y = ny;
    }
    let exit = null;
    if (hit === 'wall') {
      const e = EDGE_OF[dir];
      const lo = e % 2 === 0 ? x : y, hi = lo + (e % 2 === 0 ? b.w : b.h);
      for (const d of level.doors) {
        if (d.e !== e || lo < d.s || hi > d.s + d.L) continue;
        if (!doorOpen(d, state)) continue;
        if (b.c === RAINBOW || doorColor(d, state.moves) === b.c) { exit = d; break; }
      }
    }
    const dist = Math.abs(x - b.x) + Math.abs(y - b.y);
    return { id, dir, moved: dist > 0 || !!exit, exit, reason: dist > 0 || exit ? null : 'stuck', x, y, dist, hit, hitId, fromX: b.x, fromY: b.y };
  }

  /** Aplica um resultado de simulate() ao estado. */
  function apply(state, res) {
    if (!res.moved) return false;
    const b = state.blocks[res.id];
    b.x = res.x; b.y = res.y;
    state.moves++;
    if (res.exit) { b.alive = false; state.exited++; }
    return true;
  }

  function isWon(state) { return !state.blocks.some((b) => b.alive); }

  function legalMoves(level, state) {
    const out = [];
    const occ = buildOcc(level, state, -99);
    for (const b of state.blocks) {
      if (!b.alive) continue;
      for (const d of DIRS) { const r = simulate(level, state, b.id, d, occ); if (r.moved) out.push(r); }
    }
    return out;
  }

  /* ---------- Solucionador (busca em profundidade com memória) ---------- */
  function stateKey(level, state) {
    let k = level.hasCycle ? (state.moves & 1) + '|' : '';
    for (const b of state.blocks) k += b.alive ? b.x + ',' + b.y + ';' : 'x;';
    return k;
  }
  /** Procura uma solução a partir de `state`. Devolve lista de {id,dir} ou null.
   *  Primeiro uma busca gulosa pela melhor opção (rápida e com soluções curtas);
   *  se não achar, uma busca em profundidade completa. */
  function solve(level, state, maxNodes) {
    maxNodes = maxNodes || 200000;
    return solveBest(level, state, Math.min(maxNodes, 60000)) || solveDfs(level, state, maxNodes);
  }

  function heuristic(level, s, moves) {
    let alive = 0; const canExit = new Set();
    for (const m of moves) if (m.exit) canExit.add(m.id);
    for (const b of s.blocks) if (b.alive) alive += canExit.has(b.id) ? 1 : 2.2;
    return alive;
  }
  function solveBest(level, state, maxNodes) {
    const heap = [];
    const push = (n) => { heap.push(n); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l].f < heap[m].f) m = l; if (r < heap.length && heap[r].f < heap[m].f) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const s0 = cloneState(state);
    if (isWon(s0)) return [];
    const mv0 = legalMoves(level, s0);
    const seen = new Set([stateKey(level, s0)]);
    push({ s: s0, mv: mv0, g: 0, f: heuristic(level, s0, mv0), parent: null, move: null });
    let nodes = 0;
    while (heap.length) {
      const n = pop();
      for (const m of n.mv) {
        const ns = cloneState(n.s); apply(ns, m);
        const child = { s: ns, g: n.g + 1, parent: n, move: { id: m.id, dir: m.dir } };
        if (isWon(ns)) { const path = []; for (let c = child; c.parent; c = c.parent) path.push(c.move); return path.reverse(); }
        const key = stateKey(level, ns);
        if (seen.has(key)) continue;
        seen.add(key);
        if (++nodes > maxNodes) return null;
        child.mv = legalMoves(level, ns);
        child.f = child.g * 0.6 + heuristic(level, ns, child.mv) * 1.0;
        push(child);
      }
    }
    return null;
  }

  function solveDfs(level, state, maxNodes) {
    // DFS iterativa (pilha explícita), com limite de profundidade e memória de estados
    const alive0 = state.blocks.filter((b) => b.alive).length;
    const maxDepth = alive0 * 4 + 12;
    const seen = new Map(); // estado -> menor profundidade em que foi visto
    let nodes = 0;
    const order = (moves) => moves.sort((a, b) => (b.exit ? 1 : 0) - (a.exit ? 1 : 0) || b.dist - a.dist);
    const s0 = cloneState(state);
    if (isWon(s0)) return [];
    const stack = [{ s: s0, moves: order(legalMoves(level, s0)), i: 0 }];
    seen.set(stateKey(level, s0), 0);
    while (stack.length) {
      const top = stack[stack.length - 1];
      if (top.i >= top.moves.length || stack.length > maxDepth) { stack.pop(); continue; }
      const m = top.moves[top.i++];
      const ns = cloneState(top.s); apply(ns, m);
      if (isWon(ns)) {
        const path = stack.map((f) => f.moves[f.i - 1]).map((r) => ({ id: r.id, dir: r.dir }));
        return path;
      }
      if (++nodes > maxNodes) return null;
      const key = stateKey(level, ns);
      const d = stack.length;
      const prev = seen.get(key);
      if (prev !== undefined && prev <= d) continue;
      seen.set(key, d);
      stack.push({ s: ns, moves: order(legalMoves(level, ns)), i: 0 });
    }
    return null;
  }

  /* ---------- Solucionador ÓTIMO (A* com heurística admissível) ---------- */
  /* h = soma, por bloco vivo, de 1 (se está alinhado com alguma porta que pode
   * aceitá-lo) ou 2 (precisa ao menos de 1 jogada de desvio antes de sair).
   * Cada jogada muda h em no máximo 1, então h é consistente e a primeira vez
   * que o objetivo sai da fila a solução é a de MENOR número de jogadas. */
  function alignedToDoor(level, b) {
    for (const d of level.doors) {
      const okColor = b.c === RAINBOW || d.c === b.c || (d.cycle && d.cycle.indexOf(b.c) >= 0);
      if (!okColor) continue;
      const horiz = d.e === 0 || d.e === 2;
      if (b.axis === 'h' && horiz) continue;
      if (b.axis === 'v' && !horiz) continue;
      const lo = horiz ? b.x : b.y, hi = lo + (horiz ? b.w : b.h);
      if (lo >= d.s && hi <= d.s + d.L) return true;
    }
    return false;
  }
  function hOpt(level, s) {
    let h = 0;
    for (const b of s.blocks) if (b.alive) h += alignedToDoor(level, b) ? 1 : 2;
    return h;
  }
  function solveOptimal(level, state, maxNodes) {
    maxNodes = maxNodes || 150000;
    const nb = state.blocks.length;
    // estado compacto: x,y por bloco (-1 = saiu); jogadas = moves0 + g
    const pack = (s) => { const a = new Int8Array(nb * 2); s.blocks.forEach((b, i) => { a[2 * i] = b.alive ? b.x : -1; a[2 * i + 1] = b.y; }); return a; };
    const tmpl = cloneState(state), moves0 = state.moves;
    const unpack = (a, g) => {
      let ex = 0;
      for (let i = 0; i < nb; i++) { const b = tmpl.blocks[i]; if (a[2 * i] < 0) { b.alive = false; ex++; } else { b.alive = true; b.x = a[2 * i]; b.y = a[2 * i + 1]; } }
      tmpl.moves = moves0 + g; tmpl.exited = ex; return tmpl;
    };
    const keyOf = (a, g) => { let k = level.hasCycle ? ((moves0 + g) & 1) + '|' : ''; for (let i = 0; i < a.length; i++) k += String.fromCharCode(a[i] + 40); return k; };
    const heap = [];
    const less = (x, y) => x.f < y.f || (x.f === y.f && x.g > y.g);
    const push = (n) => { heap.push(n); let i = heap.length - 1; while (i > 0) { const q = (i - 1) >> 1; if (!less(heap[i], heap[q])) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && less(heap[l], heap[m])) m = l; if (r < heap.length && less(heap[r], heap[m])) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const p0 = pack(state);
    const best = new Map([[keyOf(p0, 0), 0]]);
    push({ p: p0, g: 0, f: hOpt(level, state), parent: null, mid: -1, mdir: null });
    let expanded = 0;
    while (heap.length) {
      const n = pop();
      const s = unpack(n.p, n.g);
      if (isWon(s)) {
        const path = []; for (let c = n; c.parent; c = c.parent) path.push({ id: c.mid, dir: c.mdir });
        return { solution: path.reverse(), nodes: expanded, exact: true };
      }
      if (best.get(keyOf(n.p, n.g)) < n.g) continue;
      if (++expanded > maxNodes || best.size > maxNodes * 6) return { solution: null, nodes: expanded, exact: false };
      const ms = legalMoves(level, s);
      const hN = n.f - n.g;
      for (const m of ms) {
        const b = s.blocks[m.id];
        const pa = n.p.slice();
        let hC;
        if (m.exit) { pa[2 * m.id] = -1; hC = hN - 1; }
        else {
          pa[2 * m.id] = m.x; pa[2 * m.id + 1] = m.y;
          const t0 = alignedToDoor(level, b) ? 1 : 2;
          const ox = b.x, oy = b.y; b.x = m.x; b.y = m.y;
          const t1 = alignedToDoor(level, b) ? 1 : 2;
          b.x = ox; b.y = oy;
          hC = hN - t0 + t1;
        }
        const g = n.g + 1, key = keyOf(pa, g);
        const prev = best.get(key);
        if (prev !== undefined && prev <= g) continue;
        best.set(key, g);
        push({ p: pa, g, f: g + hC, parent: n, mid: m.id, mdir: m.dir });
      }
    }
    return { solution: null, nodes: expanded, exact: true }; // sem solução
  }

  /** Busca da DICA em fatias: mesma busca gulosa de solve() e
   *  estados compactos. step(ms) devolve undefined (ainda procurando), null
   *  (provado sem saída ou limite) ou a lista de jogadas. Nunca trava a tela. */
  function createSolver(level, state, opts) {
    opts = opts || {};
    const W = opts.weight || 0.6, cap = opts.maxNodes || 90000, nb = state.blocks.length, moves0 = state.moves;
    const tm = cloneState(state), a0 = new Int8Array(nb * 2);
    state.blocks.forEach((b, i) => { a0[2 * i] = b.alive ? b.x : -1; a0[2 * i + 1] = b.y; });
    const load = (n) => { let ex = 0; for (let i = 0; i < nb; i++) { const b = tm.blocks[i]; b.alive = n.p[2 * i] >= 0; if (b.alive) { b.x = n.p[2 * i]; b.y = n.p[2 * i + 1]; } else ex++; } tm.moves = moves0 + n.g; tm.exited = ex; return tm; };
    const key = (p, g) => { let k = level.hasCycle ? ((moves0 + g) & 1) + '|' : ''; for (let i = 0; i < nb; i++) k += p[2 * i] < 0 ? '!' : String.fromCharCode(48 + p[2 * i] * 12 + p[2 * i + 1]); return k; };
    const heap = [], up = (n) => { let i = heap.push(n) - 1; while (i > 0) { const q = (i - 1) >> 1; if (heap[q].f <= n.f) break; heap[i] = heap[q]; i = q; } heap[i] = n; };
    const down = () => { const top = heap[0], n = heap.pop(), L = heap.length; if (L) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= L) break; if (c + 1 < L && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= n.f) break; heap[i] = heap[c]; i = c; } heap[i] = n; } return top; };
    const seen = new Set([key(a0, 0)]); up({ p: a0, g: 0, f: 0, parent: null, m: null });
    let done, res;
    return {
      get nodes() { return seen.size; },
      get exhausted() { return done && !res && seen.size <= cap; },
      step(ms) {
        if (done) return res;
        const end = Date.now() + ms;
        for (let k = 0; ; k++) {
          if (!heap.length || seen.size > cap) { done = true; return (res = null); }
          if (Date.now() >= end) return undefined;
          const n = down(), s = load(n);
          if (isWon(s)) { done = true; res = []; for (let c = n; c.parent; c = c.parent) res.unshift(c.m); return res; }
          for (const m of legalMoves(level, s)) {
            const p = n.p.slice(); if (m.exit) p[2 * m.id] = -1; else { p[2 * m.id] = m.x; p[2 * m.id + 1] = m.y; }
            const g = n.g + 1, kk = key(p, g); if (seen.has(kk)) continue; seen.add(kk);
            const c = { p, g, f: 0, parent: n, m: { id: m.id, dir: m.dir } };
            if (!isWon(load(c))) c.f = g * W + heuristic(level, tm, legalMoves(level, tm)); else c.f = -1;
            up(c); load(n);
          }
        }
      },
    };
  }

  /* ---------- Métrica de dificuldade (ver DIFICULDADE.md) ---------- */
  function analyze(level, maxNodes, given) {
    const r = given ? { solution: given, nodes: 0, exact: true } : solveOptimal(level, newState(level), maxNodes);
    if (!r.solution) return { ok: false, nodes: r.nodes };
    const sol = r.solution;
    const n = level.blocks.length, opt = sol.length;
    // estados ao longo da solução ótima
    const states = [newState(level)];
    for (const m of sol) { const st = cloneState(states[states.length - 1]); apply(st, simulate(level, st, m.id, m.dir)); states.push(st); }
    const mv0 = legalMoves(level, states[0]);
    const free0 = new Set(mv0.filter((m) => m.exit).map((m) => m.id)).size;
    // blocos que precisam mudar de linha/coluna (não estão alinhados com porta nenhuma)
    const misaligned = level.blocks.filter((b) => !alignedToDoor(level, b)).length;
    // profundidade de dependência: a jogada k "depende" da jogada que a tornou possível
    const same = (a, b) => a.moved === b.moved && a.x === b.x && a.y === b.y && !!a.exit === !!b.exit;
    const depth = new Array(opt).fill(1);
    let branch = 0;
    for (let k = 0; k < opt; k++) {
      const m = sol[k];
      const ref = simulate(level, states[k], m.id, m.dir);
      let i = k;
      while (i > 0 && same(simulate(level, states[i - 1], m.id, m.dir), ref)) i--;
      // a jogada ficou disponível depois da jogada i-1 (de outro bloco ou do próprio)
      if (i > 0) depth[k] = depth[i - 1] + (sol[i - 1].id === m.id ? 0 : 1);
      branch += legalMoves(level, states[k]).length;
    }
    const dep = opt ? Math.max(...depth) : 0;
    const extra = opt - n;
    const blockedFrac = n ? 1 - free0 / n : 0;
    const search = Math.log2(1 + r.nodes);
    // pontuação: pesos calibrados à mão (DIFICULDADE.md)
    const D = 1.6 * extra + 1.2 * Math.max(0, dep - 1) + 3 * blockedFrac + 0.8 * misaligned + 0.35 * n + 0.5 * search;
    return {
      ok: true, exact: r.exact, opt, n, extra, free0, misaligned, depth: dep,
      branch: +(branch / Math.max(1, opt)).toFixed(1), nodes: r.nodes,
      D: +D.toFixed(1), solution: sol,
    };
  }

  /* ---------- Gerador por construção reversa ---------- */
  /*
   * Os blocos são colocados um a um. Cada bloco novo precisa ter caminho
   * livre até a sua porta considerando só os blocos colocados ANTES dele.
   * Assim, retirando os blocos na ordem inversa da colocação, cada um sai
   * com 1 jogada (ou 2, quando o colocamos "desviado": primeiro desliza
   * de lado até um batente e só então tem caminho livre).
   * A sequência de construção vira a solução de referência (par).
   */
  function generate(p, rng) {
    const { cols, rows } = p;
    for (let attempt = 0; attempt < 80; attempt++) {
      const lvl = tryGenerate(p, rng, attempt);
      if (lvl) return lvl;
    }
    // último recurso: versão bem mais simples
    return tryGenerate({ ...p, fill: 0.25, twoMove: 0, pillars: 0 }, rng, 99) ||
      tryGenerate({ ...p, cols: 5, rows: 5, ncol: 2, fill: 0.2, twoMove: 0, pillars: 0 }, rng, 100);
  }

  function tryGenerate(p, rng, attempt) {
    const { cols, rows } = p;
    const ncol = Math.min(p.ncol, 7);
    const fill = p.fill * (1 - Math.min(attempt, 40) * 0.006);
    const idx = (x, y) => y * cols + x;

    // 1) portas: espalha as cores pelas bordas
    const used = [[], [], [], []];
    const doors = [];
    const edges = rng.shuffle([0, 1, 2, 3]);
    const colors = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, ncol);
    for (let i = 0; i < ncol; i++) {
      let ok = false;
      for (let t = 0; t < 60 && !ok; t++) {
        const e = t < 20 ? edges[(i + Math.floor(t / 5)) % 4] : rng.int(4);
        const len = e % 2 === 0 ? cols : rows;
        const L = Math.min(len - 1, rng.range(p.doorMin || 2, p.doorMax || 3));
        const s = rng.int(len - L + 1);
        let clash = false;
        for (let k = -1; k <= L; k++) if (used[e][s + k]) clash = true;
        if (clash) continue;
        for (let k = 0; k < L; k++) used[e][s + k] = 1;
        doors.push({ c: colors[i], e, s, L, cycle: null, need: 0 });
        ok = true;
      }
      if (!ok) return null;
    }

    // 2) pilares (não colados na frente de portas)
    const occ = new Int16Array(cols * rows).fill(-1);
    const pillars = [];
    const inFrontOfDoor = (x, y) => (y === 0 && used[0][x]) || (y === rows - 1 && used[2][x]) || (x === 0 && used[3][y]) || (x === cols - 1 && used[1][y]);
    for (let t = 0; t < 200 && pillars.length < (p.pillars || 0); t++) {
      const x = rng.int(cols), y = rng.int(rows);
      if (occ[idx(x, y)] !== -1 || inFrontOfDoor(x, y)) continue;
      occ[idx(x, y)] = -2; pillars.push(idx(x, y));
    }

    // 3) blocos
    const blocks = [];
    const plan = []; // por bloco: lista de jogadas na ordem de execução
    const target = Math.round(cols * rows * fill);
    let cellsUsed = 0;
    const free = (x, y, w, h) => {
      if (x < 0 || y < 0 || x + w > cols || y + h > rows) return false;
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (occ[idx(xx, yy)] !== -1) return false;
      return true;
    };
    const pathClear = (e, x, y, w, h) => {
      if (e === 0) return free(x, 0, w, y);
      if (e === 2) return free(x, y + h, w, rows - y - h);
      if (e === 3) return free(0, y, x, h);
      return free(x + w, y, cols - x - w, h);
    };
    const doorOverlap = (e, lo, hi) => doors.some((d) => d.e === e && lo < d.s + d.L && d.s < hi);

    for (let t = 0; t < 4000 && cellsUsed < target; t++) {
      const d = rng.pick(doors);
      const horiz = d.e === 0 || d.e === 2;
      const along = 1 + rng.int(Math.min(p.maxLen || 2, d.L));
      const perp = 1 + rng.int(p.maxPerp || 2);
      const a0 = d.s + rng.int(d.L - along + 1);
      const lenPerp = horiz ? rows : cols;
      const q = rng.int(lenPerp - perp + 1);
      const w = horiz ? along : perp, h = horiz ? perp : along;
      const x = horiz ? a0 : q, y = horiz ? q : a0;
      if (!free(x, y, w, h) || !pathClear(d.e, x, y, w, h)) continue;

      const exitDir = DIR_OF_EDGE[d.e];
      let px = x, py = y, moves = [exitDir];
      // desvio em vários passos (construção reversa): a partir da posição de
      // saída, "desliza para trás" em direções perpendiculares, sempre parando
      // num batente que já existe (parede sem porta, pilar ou bloco anterior).
      let steps = 0;
      const maxSteps = p.detour || (p.twoMove ? 1 : 0);
      while (steps < maxSteps && rng.chance(steps === 0 ? (p.twoMove || 0) : (p.detourMore || 0))) steps++;
      for (let s = 0; s < steps; s++) {
        const last = moves[0];
        const side = last === 'up' || last === 'down' ? rng.shuffle(['left', 'right']) : rng.shuffle(['up', 'down']);
        let placed = false;
        for (const sd of side) {
          const [sx, sy] = DV[sd];
          const bx = px + sx, by = py + sy;
          let stopper = false;
          if (bx < 0 || by < 0 || bx + w > cols || by + h > rows) {
            const e2 = EDGE_OF[sd];
            const lo = e2 % 2 === 0 ? px : py, hi = lo + (e2 % 2 === 0 ? w : h);
            stopper = !doorOverlap(e2, lo, hi);
          } else {
            if (sx !== 0) { const cx = sx > 0 ? px + w : px - 1; for (let yy = py; yy < py + h; yy++) if (occ[idx(cx, yy)] !== -1) stopper = true; }
            else { const cy = sy > 0 ? py + h : py - 1; for (let xx = px; xx < px + w; xx++) if (occ[idx(xx, cy)] !== -1) stopper = true; }
          }
          if (!stopper) continue;
          const opts = [];
          for (let k = 1; k < 7; k++) {
            const nx = px - sx * k, ny = py - sy * k;
            if (!free(nx, ny, w, h)) break;
            opts.push([nx, ny]);
          }
          // prefere posições de onde a saída direta está bloqueada (exige pensar)
          const inSpan = (nx, ny) => { const lo = horiz ? nx : ny; return lo >= d.s && lo + along <= d.s + d.L; };
          const pool = opts.filter(([nx, ny]) => !(inSpan(nx, ny) && pathClear(d.e, nx, ny, w, h)));
          if (!pool.length) continue;
          [px, py] = rng.pick(pool); moves.unshift(sd); placed = true; break;
        }
        if (!placed) break;
      }
      const id = blocks.length;
      for (let yy = py; yy < py + h; yy++) for (let xx = px; xx < px + w; xx++) occ[idx(xx, yy)] = id;
      blocks.push({ id, c: d.c, x: px, y: py, w, h, ice: 0, lock: false, key: false, axis: null });
      plan.push({ id, moves, door: d });
      cellsUsed += w * h;
    }
    if (cellsUsed < target * 0.7) return null;
    if (blocks.length < Math.max(1, p.minBlocks || 1)) return null;
    const colorsUsed = new Set(blocks.map((b) => b.c));
    if (colorsUsed.size < ncol) return null;

    // 4) solução de referência: ordem inversa da colocação
    const solution = [];
    for (let i = plan.length - 1; i >= 0; i--) for (const m of plan[i].moves) solution.push({ id: plan[i].id, dir: m });

    // tempos: quantas saídas antes do 1º movimento de cada bloco, e em que jogada cada um sai
    const firstMoveExited = {}, exitMoveIndex = {};
    {
      let exited = 0, t = 0;
      for (let i = plan.length - 1; i >= 0; i--) {
        firstMoveExited[plan[i].id] = exited;
        t += plan[i].moves.length;
        exitMoveIndex[plan[i].id] = t - 1; // jogadas feitas antes da jogada de saída
        exited++;
      }
    }

    const level = { cols, rows, doors, pillars, blocks, solution, par: solution.length, mech: [] };

    // 5) mecânicas decorativas (todas preservam a solução de referência)
    const singleMove = (b) => plan[b.id].moves.length === 1;
    const exitDirOf = (b) => plan[b.id].moves[plan[b.id].moves.length - 1];

    if (p.ice) {
      const cands = rng.shuffle(blocks.filter((b) => firstMoveExited[b.id] >= 1));
      for (const b of cands.slice(0, p.ice)) b.ice = rng.range(1, Math.min(p.iceMax || 3, firstMoveExited[b.id]));
      if (cands.length) level.mech.push('ice');
    }
    if (p.lock) {
      const cands = rng.shuffle(blocks.filter((b) => firstMoveExited[b.id] >= 1 && !b.ice));
      if (cands.length) {
        const locked = cands.slice(0, p.lock);
        const minFirst = Math.min(...locked.map((b) => firstMoveExited[b.id]));
        // a chave precisa sair antes do primeiro bloco trancado se mexer
        const keyC = blocks.filter((b) => !locked.includes(b) && firstMoveExited[b.id] < minFirst);
        if (keyC.length) {
          const k = rng.pick(keyC);
          k.key = true;
          for (const b of locked) b.lock = true;
          level.mech.push('lock');
        }
      }
    }
    if (p.arrows) {
      let n = 0;
      for (const b of rng.shuffle(blocks.slice())) {
        if (!singleMove(b) || b.key || !rng.chance(p.arrows)) continue;
        const ed = exitDirOf(b);
        b.axis = ed === 'up' || ed === 'down' ? 'v' : 'h'; n++;
      }
      if (n) level.mech.push('arrow');
    }
    if (p.rainbow) {
      const counts = {};
      blocks.forEach((b) => (counts[b.c] = (counts[b.c] || 0) + 1));
      let n = 0;
      for (const b of rng.shuffle(blocks.slice())) {
        if (n >= p.rainbow) break;
        if (counts[b.c] < 2 || b.key || b.lock) continue;
        counts[b.c]--; b.c = RAINBOW; n++;
      }
      if (n) level.mech.push('rainbow');
    }
    if (p.cycle) {
      let n = 0;
      for (const d of rng.shuffle(doors.slice())) {
        if (n >= p.cycle) break;
        const times = plan.filter((pl) => pl.door === d && blocks[pl.id].c !== RAINBOW).map((pl) => exitMoveIndex[pl.id]);
        if (!times.length) continue;
        const par0 = times[0] & 1;
        if (times.some((t) => (t & 1) !== par0)) continue;
        const others = doors.filter((o) => o.c !== d.c).map((o) => o.c);
        if (!others.length) continue;
        const other = rng.pick(others);
        d.cycle = par0 === 0 ? [d.c, other] : [other, d.c];
        n++;
      }
      if (n) { level.mech.push('cycle'); }
    }
    if (p.gates) {
      let n = 0;
      for (const d of rng.shuffle(doors.slice())) {
        if (n >= p.gates) break;
        const firsts = plan.filter((pl) => pl.door === d).map((pl) => exitMoveIndex[pl.id]);
        if (!firsts.length) continue;
        // quantos blocos já saíram antes da primeira saída por esta porta
        const firstExitBlock = plan.filter((pl) => pl.door === d).sort((a, b) => exitMoveIndex[a.id] - exitMoveIndex[b.id])[0];
        const before = firstMoveExited[firstExitBlock.id];
        if (before < 1) continue;
        d.need = rng.range(1, Math.min(4, before));
        n++;
      }
      if (n) level.mech.push('gate');
    }
    if (pillars.length) level.mech.push('pillar');
    level.hasCycle = doors.some((d) => d.cycle);

    // conferência: a solução de referência precisa funcionar
    const st = newState(level);
    for (const m of solution) { const r = simulate(level, st, m.id, m.dir); if (!r.moved) return null; apply(st, r); }
    if (!isWon(st)) return null;
    // fase não pode estar resolvida "sem querer" já na primeira jogada
    return level;
  }

  /* ---------- Curva de dificuldade ---------- */
  const CHAPTER_SIZE = 20;
  const CHAPTERS = [
    { key: 'workshop', mech: null },
    { key: 'pillars', mech: 'pillar' },
    { key: 'glacier', mech: 'ice' },
    { key: 'vault', mech: 'lock' },
    { key: 'oneway', mech: 'arrow' },
    { key: 'chameleon', mech: 'cycle' },
    { key: 'rainbow', mech: 'rainbow' },
    { key: 'gates', mech: 'gate' },
    { key: 'night', mech: null },
    { key: 'coral', mech: null },
    { key: 'volcano', mech: null },
    { key: 'cosmos', mech: null },
  ];
  const TOTAL_LEVELS = CHAPTERS.length * CHAPTER_SIZE; // 240
  const MECH_ORDER = ['pillar', 'ice', 'lock', 'arrow', 'cycle', 'rainbow', 'gate'];

  function paramsFor(L) {
    const k = Math.floor((L - 1) / CHAPTER_SIZE);
    const within = (L - 1) % CHAPTER_SIZE;
    const t = within / (CHAPTER_SIZE - 1);
    const boss = L % 10 === 0;
    const rng = makeRng('pc-params-' + L);
    // tabuleiro cresce cedo; blocos grandes (até 3 casas) desde a fase 6
    const g = Math.min(1, (L - 4) / 60); // 0 na fase 4 → 1 na fase 64
    let cols = Math.min(7, 5 + (L >= 8 ? 1 : 0) + (L >= 45 ? 1 : 0) + (boss && L < 45 ? 1 : 0));
    let rows = Math.min(9, cols + (L >= 12 ? 1 : 0) + (t > 0.5 && L >= 30 ? 1 : 0));
    const p = {
      cols, rows,
      ncol: Math.min(6, 3 + (L >= 10 ? 1 : 0) + (L >= 40 ? 1 : 0) + (L >= 100 && t > 0.5 ? 1 : 0)),
      // tabuleiros grandes: menos ocupação (blocos demais vira trabalho braçal, não raciocínio)
      fill: Math.min(cols * rows > 50 ? 0.52 : 0.6, 0.46 + 0.1 * g + (boss ? 0.04 : 0)),
      // chance de cada bloco começar desviado, e de o desvio ter mais passos
      twoMove: Math.min(0.92, 0.6 + 0.3 * g + (boss ? 0.05 : 0)),
      detour: L < 25 ? 2 : 3,
      detourMore: Math.min(0.65, 0.3 + 0.3 * g + (boss ? 0.1 : 0)),
      maxLen: L < 6 ? 2 : 3, maxPerp: 2,
      pillars: 0, ice: 0, lock: 0, arrows: 0, cycle: 0, rainbow: 0, gates: 0,
    };
    if (L <= 3) Object.assign(p, { ncol: 2, fill: 0.22, twoMove: 0 });
    // mecânicas já apresentadas até este capítulo
    const avail = MECH_ORDER.filter((m) => {
      const ch = CHAPTERS.findIndex((c) => c.mech === m);
      return ch >= 0 && ch <= k;
    });
    const intro = CHAPTERS[k] && CHAPTERS[k].mech;
    let active;
    if (k <= 7) {
      // capítulo de apresentação: a mecânica nova sempre; as antigas às vezes
      active = avail.filter((m) => m === intro || rng.chance(0.35 + 0.3 * t));
    } else {
      active = rng.shuffle(avail.slice()).slice(0, 2 + Math.round(t * 2) + (boss ? 1 : 0));
    }
    const easeIn = intro && within < 3; // primeiras fases de uma mecânica nova: mais leves
    if (easeIn) { p.fill *= 0.9; p.ncol = Math.max(3, p.ncol - 1); p.detourMore *= 0.6; }
    for (const m of active) {
      if (m === 'pillar') p.pillars = Math.round(cols * rows * (0.04 + 0.04 * t));
      if (m === 'ice') { p.ice = 1 + Math.round(t * 2) + (k > 8 ? 1 : 0); p.iceMax = 2 + Math.round(t); }
      if (m === 'lock') p.lock = 1 + (t > 0.5 ? 1 : 0);
      if (m === 'arrow') p.arrows = 0.25 + 0.25 * t;
      if (m === 'cycle') p.cycle = 1 + (t > 0.6 ? 1 : 0);
      if (m === 'rainbow') p.rainbow = 1 + (t > 0.7 ? 1 : 0);
      if (m === 'gate') p.gates = 1 + (t > 0.5 ? 1 : 0);
    }
    p.chapter = k; p.intro = intro && within === 0 ? intro : null; p.boss = boss;
    return p;
  }

  /* ---------- Fases do tutorial (feitas à mão) ---------- */
  function tutorialLevel(L) {
    const mk = (o) => {
      const lvl = Object.assign({ pillars: [], mech: [], hasCycle: false }, o);
      lvl.blocks = lvl.blocks.map((b, i) => Object.assign({ id: i, ice: 0, lock: false, key: false, axis: null }, b));
      lvl.doors = lvl.doors.map((d) => Object.assign({ cycle: null, need: 0 }, d));
      lvl.par = lvl.solution.length;
      return lvl;
    };
    if (L === 1) return mk({
      cols: 4, rows: 5,
      doors: [{ c: 0, e: 1, s: 2, L: 2 }],
      blocks: [{ c: 0, x: 0, y: 2, w: 1, h: 2 }],
      solution: [{ id: 0, dir: 'right' }],
      tutorial: 'tut1',
    });
    if (L === 2) return mk({
      cols: 5, rows: 5,
      doors: [{ c: 0, e: 1, s: 1, L: 2 }, { c: 3, e: 0, s: 3, L: 2 }],
      blocks: [{ c: 0, x: 0, y: 1, w: 2, h: 2 }, { c: 3, x: 3, y: 1, w: 1, h: 2 }],
      solution: [{ id: 1, dir: 'up' }, { id: 0, dir: 'right' }],
      tutorial: 'tut2',
    });
    if (L === 3) return mk({
      cols: 5, rows: 6,
      doors: [{ c: 2, e: 0, s: 0, L: 2 }, { c: 1, e: 3, s: 2, L: 2 }],
      blocks: [
        { c: 2, x: 3, y: 4, w: 1, h: 1 },   // amarelo: precisa desviar para a esquerda e então subir
        { c: 1, x: 0, y: 2, w: 1, h: 2 },   // verde: tampa a coluna da porta amarela
      ],
      solution: [{ id: 1, dir: 'left' }, { id: 0, dir: 'left' }, { id: 0, dir: 'up' }],
      tutorial: 'tut3',
    });
    return null;
  }

  /* ---------- Curva-alvo de dificuldade (pontos D da métrica) ---------- */
  // pontos de apoio (fase → D) interpolados; ver DIFICULDADE.md
  const CURVE = [[4, 13], [6, 15], [10, 19], [20, 23], [40, 27], [80, 29], [160, 32], [240, 34]];
  function targetD(L) {
    if (L <= 3) return 0;
    let base = CURVE[CURVE.length - 1][1];
    for (let i = 0; i < CURVE.length - 1; i++) {
      const [l0, d0] = CURVE[i], [l1, d1] = CURVE[i + 1];
      if (L >= l0 && L <= l1) { base = d0 + (d1 - d0) * (L - l0) / (l1 - l0); break; }
    }
    const r = L % 10;
    // ritmo dentro de cada dezena: sobe, respira depois da chefe, chefe no fim
    const wave = { 1: -4, 2: -2, 3: -1, 4: 0, 5: 2, 6: -2, 7: 0, 8: 1, 9: 2, 0: 6 }[r];
    const within = (L - 1) % CHAPTER_SIZE;
    const intro = CHAPTERS[Math.floor((L - 1) / CHAPTER_SIZE)].mech;
    const ease = intro && within < 3 ? -3 : 0; // mecânica nova: primeiras fases mais leves
    return Math.max(8, +(base + wave + ease).toFixed(1));
  }
  const CANDIDATES = 10;        // candidatos gerados por fase
  const EVAL_NODES = 25000;     // limite do A* ao avaliar um candidato
  function candidate(L, c) {
    const p = paramsFor(L);
    const lvl = generate(p, makeRng('porta-certa-v2-level-' + L + '-' + c));
    lvl.chapter = p.chapter; lvl.intro = p.intro; lvl.boss = p.boss;
    return lvl;
  }
  /** Gera os candidatos de uma fase e escolhe o que fica mais perto da faixa-alvo. */
  function pickCandidate(L, opts) {
    opts = opts || {};
    const T = targetD(L), out = [];
    let best = null;
    for (let c = 0; c < (opts.candidates || CANDIDATES); c++) {
      const lvl = candidate(L, c);
      const a = analyze(lvl, opts.nodes || EVAL_NODES);
      if (!a.ok) { out.push({ c, ok: false }); continue; }
      let cost = Math.abs(a.D - T);
      if (L >= 4 && a.extra < 1) cost += 50;           // a partir da fase 4: sempre exige desvio
      if (L >= 4 && L < 10 && a.extra < 2) cost += 30; // fases 4–9: ao menos 2 jogadas de desvio
      if (L >= 10 && a.extra < 3) cost += 20;          // a partir da 10: vários desvios
      if (a.free0 > Math.ceil(a.n / 2)) cost += 5;     // poucos blocos saindo de cara
      if (L < 10 && a.free0 * 2 > a.n) cost += 5;      // começo: no máximo metade sai direto
      out.push({ c, ok: true, D: a.D, cost });
      if (!best || cost < best.cost) best = { c, cost, a, lvl };
    }
    return { best, all: out, target: T };
  }
  const DIRCH = { up: 'u', right: 'r', down: 'd', left: 'l' };
  const CHDIR = { u: 'up', r: 'right', d: 'down', l: 'left' };
  // jogada = 1 caractere para o bloco (código 48 + id: '0'..'9', ':'..'@', 'A'..) + 1 para a direção (u r d l)
  function encodeSolution(sol) { return sol.map((m) => String.fromCharCode(48 + m.id) + DIRCH[m.dir]).join(''); }
  function decodeSolution(str) {
    const out = [];
    for (let i = 0; i + 1 < str.length; i += 2) out.push({ id: str.charCodeAt(i) - 48, dir: CHDIR[str[i + 1]] });
    return out;
  }
  function verifies(lvl, sol) {
    const st = newState(lvl);
    for (const m of sol) { const r = simulate(lvl, st, m.id, m.dir); if (!r.moved) return false; apply(st, r); }
    return isWon(st);
  }
  function levelTable() {
    if (root.PC && root.PC.LevelTable) return root.PC.LevelTable;
    if (typeof require === 'function') { try { return require('./levels.js'); } catch (e) { /* sem tabela */ } }
    return null;
  }

  const cache = new Map();
  /** Fase L. Usa a tabela pré-calculada (tools/build_levels.js): qual candidato
   *  foi escolhido e a solução ótima. Sem tabela (ou tabela desatualizada),
   *  escolhe na hora. */
  function getLevel(L) {
    if (cache.has(L)) return cache.get(L);
    let lvl = tutorialLevel(L);
    if (!lvl) {
      const tab = levelTable(), row = tab && tab.levels && tab.levels[L];
      if (row) {
        lvl = candidate(L, row[0]);
        const sol = decodeSolution(row[1]);
        if (verifies(lvl, sol) && sol.length <= lvl.par) { lvl.refSolution = lvl.solution; lvl.solution = sol; lvl.par = sol.length; lvl.diff = row[2]; }
        else lvl = null;
      }
      if (!lvl) {
        const pk = pickCandidate(L);
        if (pk.best) { lvl = pk.best.lvl; lvl.refSolution = lvl.solution; lvl.solution = pk.best.a.solution; lvl.par = pk.best.a.opt; lvl.diff = pk.best.a.D; }
        else lvl = candidate(L, 0); // fallback: solução de referência como meta
      }
    } else { lvl.chapter = 0; lvl.diff = 0; }
    lvl.number = L;
    cache.set(L, lvl);
    return lvl;
  }

  function dateKey(d) {
    d = d || new Date();
    const z = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  }
  const dailyCache = new Map();
  const DAILY_CANDIDATES = 4, DAILY_T = 28;
  // gerador dos candidatos do dia: a sequência do sorteio é sempre a mesma
  function dailyMaker(key) {
    const rng = makeRng('porta-certa-daily-' + key);
    const base = paramsFor(60 + rng.int(120));
    const p = Object.assign({}, base, { cols: 6, rows: 8, ncol: 5, fill: 0.5, twoMove: 0.85, detour: 3, detourMore: 0.5 });
    return { rng, next: () => generate(p, rng) };
  }
  /** Avalia os candidatos do dia com o A* (lento: 0,2 a 2 s no Node). */
  function pickDaily(key) {
    const mk = dailyMaker(key);
    let best = null;
    for (let c = 0; c < DAILY_CANDIDATES; c++) {
      const lvl = mk.next();
      const a = analyze(lvl, 8000);
      if (!a.ok) { if (!best) best = { c, lvl, a: null, cost: 1e9 }; continue; }
      const cost = Math.abs(a.D - DAILY_T) + (a.extra < 3 ? 20 : 0);
      if (!best || cost < best.cost) best = { c, lvl, a, cost };
    }
    best.chapter = 8 + mk.rng.int(4);
    return best;
  }
  function dailyTable() {
    if (root.PC && root.PC.DailyTable) return root.PC.DailyTable;
    if (typeof require === 'function') { try { return require('./dailies.js'); } catch (e) { /* sem tabela */ } }
    return null;
  }
  /** Desafio do dia. Usa a tabela pronta (tools/build_dailies.js), para não rodar
   *  o A* no aparelho; fora do período da tabela, escolhe na hora. */
  function getDaily(key) {
    key = key || dateKey();
    if (dailyCache.has(key)) return dailyCache.get(key);
    let lvl = null, chapter = 8;
    const tab = dailyTable(), row = tab && tab.days && tab.days[key];
    if (row) {
      const mk = dailyMaker(key);
      for (let c = 0; c <= row[0]; c++) lvl = mk.next();
      const sol = decodeSolution(row[2]);
      if (verifies(lvl, sol) && sol.length <= lvl.par) { lvl.parExact = true; lvl.refSolution = lvl.solution; lvl.solution = sol; lvl.par = sol.length; lvl.diff = row[3]; chapter = row[1]; lvl.fromTable = true; }
      else lvl = null;
    }
    if (!lvl) {
      const best = pickDaily(key);
      lvl = best.lvl; chapter = best.chapter;
      lvl.parExact = !!best.a;
      if (best.a) { lvl.refSolution = lvl.solution; lvl.solution = best.a.solution; lvl.par = best.a.opt; lvl.diff = best.a.D; }
    }
    lvl.number = 0; lvl.daily = key; lvl.chapter = chapter;
    dailyCache.set(key, lvl);
    return lvl;
  }

  const Engine = {
    RAINBOW, DIRS, DV, EDGE_OF, CHAPTERS, CHAPTER_SIZE, TOTAL_LEVELS, MECH_ORDER,
    makeRng, seedFrom, newState, cloneState, simulate, apply, isWon, legalMoves, solve,
    doorColor, doorOpen, keyAlive, iceLeft, blockedReason, edgeLen,
    generate, paramsFor, getLevel, getDaily, pickDaily, dateKey,
    solveOptimal, createSolver, analyze, alignedToDoor, targetD, pickCandidate, candidate,
    encodeSolution, decodeSolution, verifies, CURVE,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  else { root.PC = root.PC || {}; root.PC.Engine = Engine; }
})(typeof window !== 'undefined' ? window : globalThis);
