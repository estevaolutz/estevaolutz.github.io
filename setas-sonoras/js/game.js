/* Setas Sonoras (EN: Arrowtone) — Lutz Lab
 * game.js: a partida. Estado do tabuleiro, toques, erros (as vidas são globais: lives.js), dicas, animações das setas,
 * sincronia entre a nota quantizada e a luz no tabuleiro, tutorial e fim de fase.
 */
(function (SS) {
  'use strict';
  const LV = SS.Levels;
  const G = {
    level: null, st: null, vis: [], mistakes: 0, melody: [], mode: 'campaign', index: 0,
    over: false, won: false, paused: false, hintId: -1, cursor: { x: 0, y: 0, on: false }, pointer: null,
    fx: [], startedAt: 0, tutorial: 0,
    onHud: null, onWin: null, onFail: null, onMsg: null
  };
  const angleOf = d => (d - 1) * Math.PI / 2;

  // o desafio do dia é gerado na hora: guarda para não gerar de novo a cada recomeço.
  // Gerar leva de 1 a vários segundos num celular: é feito antes, num Worker, para a página e o som não pararem.
  let dia = null; function diario() { const h = SS.today(); if (!dia || dia.h !== h) dia = { h, L: LV.daily(h) }; return dia.L; }
  G.prepararDiario = function () {
    const h = SS.today(); if (dia && dia.h === h) return;
    try {
      const base = ['core', 'worlds', 'levels'].map(f => { const e = document.querySelector('script[src$="js/' + f + '.js"]'); return e && e.src; }); if (base.some(u => !u)) return;   // arquivo único (preview): gera na hora
      const w = new Worker(URL.createObjectURL(new Blob(['self.window=self;importScripts(' + base.map(u => JSON.stringify(u)).join() + ');const L=SS.Levels.daily(' + JSON.stringify(h) + ');delete L.proof;postMessage(L)'], { type: 'text/javascript' })));
      w.onmessage = e => { if (!dia || dia.h !== h) dia = { h, L: e.data }; w.terminate(); }; w.onerror = () => w.terminate();
    } catch (e) { /* sem Worker: gera na hora */ }
  };

  G.start = function (index, mode) {
    G.mode = mode || 'campaign';
    G.index = index;
    G.level = G.mode === 'daily' ? diario() : G.mode === 'demo' ? G.demoLevel(index) : LV.get(index);
    G.st = LV.newState(G.level);
    const world = SS.WORLDS[G.level.world];
    G.mistakes = 0; G.moves = 0; G.timeMs = 0; G.timerOn = false;
    G.minMoves = G.level.arrows.reduce((s, a) => s + (a.taps || 1), 0);   // menor nº de lances: um toque por seta (dois nas duplas)
    G.melody = []; G.over = false; G.won = false; G.paused = false; G.hintId = -1; G.fx = [];
    G.startedAt = performance.now();
    G.tutorial = G.mode === 'campaign' && index < 3 ? index + 1 : 0;
    G.vis = G.level.arrows.map(a => ({
      id: a.id, cells: a.cells, alive: true, leaving: null, rotor: a.rotor,
      dir: LV.dirOf(G.level, G.st, a), angle: angleOf(LV.dirOf(G.level, G.st, a)), targetAngle: angleOf(LV.dirOf(G.level, G.st, a)),
      col: SS.Renderer.noteColor(a.color), taps: a.taps, armed: 0, lock: a.lock, key: a.key, locked: a.lock >= 0, lockOpen: 0,
      bump: 0, bumpDist: 0, flash: 0, shake: 0, hint: 0, appear: -a.id * 0.035 - 0.15
    }));
    G.cursor = { x: Math.floor(G.level.w / 2), y: Math.floor(G.level.h / 2), on: false };
    G.demoT = 0; SS.Renderer.limparMarcas();
    if (G.mode === 'demo') return;
    SS.Audio.startMusic(world);
    SS.Audio.setProgress(0);
    G.updatePointer();
    if (G.onHud) G.onHud();
    if (G.onMsg) G.onMsg(G.tutorial ? SS.t('tut' + G.tutorial) : SS.t('tapFree'), !!G.tutorial);
  };

  /** Tabuleiro decorativo do menu (modo atração): as setas saem sozinhas, em silêncio. */
  G.demoLevel = function (seed) {
    const wi = Math.floor(Math.min(SS.save.data.unlocked, SS.TOTAL_LEVELS - 1) / SS.LEVELS_PER_WORLD), lv = SS.DEMO_DATA[wi * 2 + seed % 2];   // pré-calculado (tools/build_demos.js)
    if (!lv.portalAt) lv.portalAt = new Int16Array(lv.w * lv.h).fill(-1);
    return lv;
  };
  G.demoStep = function (dt) {
    if (G.mode !== 'demo' || !G.level) return;
    G.demoT += dt;
    if (G.over) { if (G.demoT > 2.2) G.start(G.index + 1, 'demo'); return; }
    if (G.demoT > 0.55) {
      G.demoT = 0;
      const id = (G.level.solution || []).find(i => G.st.alive[i]); if (id != null) G.tap(id); else { const sol = LV.solve(G.level, G.st); if (sol && sol.length) G.tap(sol[0]); }
    }
  };

  G.restart = function () { G.start(G.index, G.mode); };
  G.left = () => G.st ? G.st.alive.reduce((a, b) => a + b, 0) : 0;

  G.updatePointer = function () {
    G.pointer = null;
    if (!G.tutorial || G.over) return;
    const sol = LV.solve(G.level, G.st);
    if (sol && sol.length) { const a = G.level.arrows[sol[0]], h = a.cells[a.cells.length - 1]; G.pointer = { x: h[0], y: h[1] }; }
  };

  /** Caminho de saída. d = direção no momento do toque (giratória: antes de LV.apply contar esta saída). */
  function pathFor(a, d) {
    const L = G.level, R = SS.Renderer, pts = a.cells.map(c => { const p = R.pathPoint(c[0], c[1]); return [p[0], p[1], false]; });
    const hd = a.cells[a.cells.length - 1];
    const ray = LV.ray(L, hd[0], hd[1], d) || [];
    ray.forEach(s => { const p = R.pathPoint(s.i % L.w, Math.floor(s.i / L.w)); pts.push([p[0], p[1], !!s.jump]); });
    const edge = pts.length - 1;
    const last = ray.length ? ray[ray.length - 1].i : hd[1] * L.w + hd[0];
    const lx = last % L.w, ly = Math.floor(last / L.w), dv = SS.DIRS[d];
    for (let k = 1; k <= a.cells.length + 6; k++) { const p = R.pathPoint(lx + dv[0] * k, ly + dv[1] * k); pts.push([p[0], p[1], false]); }
    return { path: pts, edge, s: a.cells.length - 1, t: 0 };
  }

  /** Toque numa seta. Retorna 'exit' | 'armed' | 'blocked' | null */
  G.tap = function (id) {
    if (G.over || G.paused || !G.level) return null;
    const a = G.level.arrows[id], v = G.vis[id];
    if (!a || !G.st.alive[id] || v.leaving) return null;
    const c = LV.check(G.level, G.st, id);
    if (G.mode !== 'demo') { G.moves++; G.timerOn = true; }   // todo toque conta como lance; o cronômetro parte no primeiro
    if (!c.ok) {
      G.mistakes++;
      const alive = SS.Lives.consume();             // vida global: não volta ao passar de fase
      v.flash = 1;
      if (c.reason === 'lock') { v.shake = 1; const k = G.vis[c.blocker]; if (k) k.flash = 0.8; if (G.onMsg) G.onMsg(SS.t('lockedMsg')); }
      else { v.bump = 0.001; v.bumpDist = Math.min(c.dist + 0.32, 3); v.bumpPath = a.cells.length > 1 ? pathFor(a, LV.dirOf(G.level, G.st, a)).path  : null; /* seta com várias casas anda pelo próprio caminho (cobra) até o obstáculo */ if (c.blocker >= 0) setTimeout(() => { const b = G.vis[c.blocker]; if (b) b.flash = 0.9; }, 80 + c.dist * 40); if (G.onMsg) G.onMsg(SS.t('blocked')); }
      SS.Audio.sfx('blocked'); SS.Renderer.flash(0.9); SS.Renderer.shake(0.6); SS.vibrate(45);
      if (G.onHud) G.onHud();
      if (!alive && !SS.Lives.canPlay()) { G.over = true; setTimeout(() => { if (G.onFail) G.onFail(); }, 700); }
      return 'blocked';
    }
    const W = SS.WORLDS[G.level.world];
    const exitDir = LV.dirOf(G.level, G.st, a);       // direção mostrada e conferida; LV.apply gira as giratórias depois
    const res = LV.apply(G.level, G.st, id);
    const hd = a.cells[a.cells.length - 1];
    G.hintId = -1; G.vis.forEach(q => { q.hint = 0; });
    if (res === 'armed') {
      v.taps = 1; v.armed = 1;
      const n = SS.Audio.arrowNote(a.deg);
      G.melody.push({ midi: n.midi, x: hd[0], y: hd[1], c: v.col });
      G.fx.push({ time: n.time, x: hd[0], y: hd[1], col: v.col, s: 0.6 });
      SS.vibrate(12);
      G.updatePointer();
      if (G.onHud) G.onHud();
      return 'armed';
    }
    // saída
    const second = a.taps > 1;
    const n = G.mode === 'demo' ? { time: 0, midi: 0 } : SS.Audio.arrowNote(second ? a.deg + (W.scale.length > 5 ? 4 : 3) : a.deg);
    G.melody.push({ midi: n.midi, x: hd[0], y: hd[1], c: v.col });
    G.fx.push({ time: n.time, x: hd[0], y: hd[1], col: v.col, s: 1 });
    v.leaving = pathFor(a, exitDir); v.alive = false; v.armed = 0; SS.Renderer.marcar(a.cells, v.col);
    const pan = G.mode === 'demo' ? 0 : ((hd[0] + 0.5) / G.level.w - 0.5) * 0.9;
    if (G.mode !== 'demo') { SS.Audio.sfx('whoosh', pan); if (v.leaving.path.some(q => q[2])) SS.Audio.sfx('portal', pan); SS.vibrate(12); }
    // giratórias viram 90°
    let girou = false;
    G.vis.forEach((q, i) => {
      if (q.rotor && G.st.alive[i]) { girou = true; q.targetAngle += Math.PI / 2; q.dir = LV.dirOf(G.level, G.st, G.level.arrows[i]); }
    });
    if (girou && G.mode !== 'demo') SS.Audio.sfx('gira');
    // destranca
    if (a.key >= 0) G.vis.forEach(q => { if (q.lock === a.key && q.locked) { q.locked = false; q.unlockT = 0.001; SS.Audio.sfx('unlock'); } });
    const left = G.left(), total = G.level.arrows.length;
    if (G.mode === 'demo') { if (!left) G.over = true; return 'exit'; }
    SS.Audio.setProgress(1 - left / total);
    if (G.onHud) G.onHud();
    if (left === 0) {
      G.over = true; G.won = true; G.timerOn = false;
      setTimeout(() => finish(), 650);
    } else if (G.onMsg && !G.tutorial) G.onMsg(SS.t('arrowsLeft', left));
    if (G.tutorial === 3 && left > 0) G.tutorial = 3;
    G.updatePointer();
    return 'exit';
  };

  function finish() {
    const stars = G.mistakes === 0 ? 3 : G.mistakes === 1 ? 2 : 1;
    const d = SS.save.data;
    let coins = 10 + stars * 5, streakBonus = 0, first = false;
    if (G.mode === 'campaign') {
      const prev = d.stars[G.index] || 0;
      first = !prev;
      if (!first) coins = Math.max(2, Math.round(coins * (stars > prev ? 0.5 : 0.2)));
      d.stars[G.index] = Math.max(prev, stars);
      d.unlocked = Math.max(d.unlocked, Math.min(SS.TOTAL_LEVELS - 1, G.index + 1));
      if (G.index === 2) d.tutorialDone = true;
    } else {
      const today = SS.today();
      if (d.daily.doneToday !== today) {
        d.daily.streak = d.daily.last === SS.yesterday() ? d.daily.streak + 1 : 1;
        d.daily.last = today; d.daily.doneToday = today; d.daily.best = Math.max(d.daily.best, d.daily.streak);
        streakBonus = 40 + 10 * Math.min(d.daily.streak, 7);
        d.hints += 1;
      } else coins = 5;
    }
    d.coins += coins + streakBonus;
    // recordes da fase: menos lances e menor tempo
    let rec = null;
    if (G.mode === 'campaign') {
      d.best = d.best || {};
      const b = d.best[G.index] || {};
      rec = { moves: b.m || 0, time: b.t || 0 };
      d.best[G.index] = { m: b.m ? Math.min(b.m, G.moves) : G.moves, t: b.t ? Math.min(b.t, Math.round(G.timeMs)) : Math.round(G.timeMs) };
    }
    SS.save.write();
    SS.Monetization.log('level_complete', { index: G.index, mode: G.mode, stars, mistakes: G.mistakes, secs: Math.round((performance.now() - G.startedAt) / 1000) });
    if (G.onWin) G.onWin({ stars, coins, streakBonus, first, melody: G.melody.slice(), moves: G.moves, minMoves: G.minMoves, timeMs: G.timeMs, rec });
  }

  /** Depois de ganhar vida na tela de recarga: continua a fase de onde parou. */
  G.continueWithLife = function () { G.over = false; if (G.onHud) G.onHud(); };

  G.hint = function () {
    if (G.over || !G.level) return 'none';
    const sol = LV.solve(G.level, G.st);
    if (!sol || !sol.length) { if (G.onMsg) G.onMsg(SS.t('noExit')); return 'stuck'; }
    G.hintId = sol[0];
    G.vis.forEach(q => { q.hint = 0; });
    G.vis[sol[0]].hint = 6;
    return 'ok';
  };

  /** Toque na tela (coordenadas CSS). */
  G.tapAt = function (px, py) {
    if (!G.level || G.over) return null;
    const [fx, fy] = SS.Renderer.toCell(px, py);
    const gx = Math.round(fx), gy = Math.round(fy), L = G.level;
    let id = -1;
    if (gx >= 0 && gy >= 0 && gx < L.w && gy < L.h) id = G.st.occ[gy * L.w + gx];
    if (id < 0) { // tolerância: célula ocupada mais próxima
      let best = 0.8;
      for (let y = Math.max(0, gy - 1); y <= Math.min(L.h - 1, gy + 1); y++) for (let x = Math.max(0, gx - 1); x <= Math.min(L.w - 1, gx + 1); x++) {
        const o = G.st.occ[y * L.w + x]; if (o < 0) continue;
        const dd = Math.hypot(fx - x, fy - y); if (dd < best) { best = dd; id = o; }
      }
    }
    return id >= 0 ? G.tap(id) : null;
  };

  const idEm = () => G.st.occ[G.cursor.y * G.level.w + G.cursor.x];
  /** Cursor (joystick e teclado): vai para a seta mais próxima naquele lado, em vez de andar casa por casa. */
  G.moveCursor = function (dx, dy) {
    if (!G.level) return;
    const c = G.cursor, L = G.level, id = idEm(), primeira = !c.on; c.on = true;
    if (primeira && id >= 0) return;                       // o primeiro toque só mostra onde está
    let mb = 1e9, mx = c.x, my = c.y;
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
      const o = G.st.occ[y * L.w + x]; if (o < 0 || o === id) continue;
      const f = (x - c.x) * dx + (y - c.y) * dy, l = Math.abs((x - c.x) * dy) + Math.abs((y - c.y) * dx); if (f <= 0 && !primeira) continue;
      const s = Math.abs(f) + l * 2.2; if (s < mb) { mb = s; mx = x; my = y; }
    }
    c.x = mx; c.y = my;
  };
  /** LB/RB: percorre todas as setas que restam, na ordem de leitura (nenhuma fica fora do alcance). */
  G.cicloCursor = function (d) {
    if (!G.level) return; G.cursor.on = true;
    const L = G.level, pts = L.arrows.filter(a => G.st.alive[a.id]).map(a => ({ id: a.id, c: a.cells[a.cells.length - 1] })).sort((a, b) => a.c[1] - b.c[1] || a.c[0] - b.c[0]); if (!pts.length) return;
    const id = idEm(); let i = pts.findIndex(p => p.id === id);
    if (i < 0) { i = pts.findIndex(p => p.c[1] * L.w + p.c[0] >= G.cursor.y * L.w + G.cursor.x); if (i < 0) i = 0; else if (d > 0) i--; }
    const p = pts[(i + d + pts.length) % pts.length]; G.cursor.x = p.c[0]; G.cursor.y = p.c[1];
  };
  G.tapCursor = function () {
    if (!G.level) return;
    G.cursor.on = true;
    const id = G.st.occ[G.cursor.y * G.level.w + G.cursor.x];
    if (id >= 0) G.tap(id);
  };

  G.update = function (dt) {
    if (!G.level) return null;
    if (G.timerOn && !G.over) { G.timeMs += dt * 1000; if (G.onClock) G.onClock(); }
    const now = SS.Audio.now(), audioOk = SS.Audio.ready();
    for (let i = G.fx.length - 1; i >= 0; i--) {
      const f = G.fx[i];
      if (!audioOk || now >= f.time - 0.01) {
        SS.Renderer.ripple(f.x, f.y, f.col, f.s);
        SS.Renderer.burst(f.x, f.y, f.col, Math.round(12 * f.s), 250);
        G.fx.splice(i, 1);
      }
    }
    G.vis.forEach(v => {
      if (v.appear < 1) v.appear += dt * 3.2;
      if (v.bump > 0) { v.bump += dt * 3.4; if (v.bump >= 1) v.bump = 0; }
      if (v.flash > 0) v.flash = Math.max(0, v.flash - dt * 2.5);
      if (v.shake > 0) v.shake = Math.max(0, v.shake - dt * 3);
      if (v.hint > 0) v.hint = Math.max(0, v.hint - dt);
      if (v.armed > 0) v.armed = Math.max(0.35, v.armed - dt);
      if (v.unlockT) { v.unlockT += dt * 2; v.lockOpen = Math.min(1, v.unlockT); if (v.unlockT >= 1.6) { v.unlockT = 0; v.lock = -1; } }
      if (v.rotor) v.angle += (v.targetAngle - v.angle) * Math.min(1, dt * (SS.reducedMotion() ? 30 : 10));
      if (v.leaving) {
        const lv = v.leaving; lv.t += dt;
        lv.s += (9 + 42 * lv.t) * dt;
        if (lv.s - (v.cells.length - 1) > lv.path.length - 1) v.leaving = null;
      }
    });
    return { level: G.level, vis: G.vis, cursor: G.cursor, cursorId: G.cursor.on ? G.st.occ[G.cursor.y * G.level.w + G.cursor.x] : -1, pointer: G.pointer };
  };

  SS.Game = G;
})(window.SS);
