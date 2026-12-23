/* Porta Certa — controle do dedo: lógica pura do arrasto (sem DOM; testada no Node).
 *
 * O bloco cola no dedo (1:1, no mesmo quadro) ao longo de um eixo, dentro do
 * trecho que a regra permite. A regra não muda: um bloco sempre desliza até
 * bater. Soltar no meio do caminho completa o deslize; voltar ao ponto de
 * partida cancela sem gastar jogada.
 *   - quina: encostado no batente (ou a menos de 0,3 casa dele), virar o dedo
 *     confirma a jogada e já começa o próximo deslize, sem soltar;
 *   - perto da origem dá para trocar de eixo sem soltar;
 *   - na porta certa, passar 0,4 casa do batente já engole o bloco;
 *   - contra parede, gelo, cadeado ou seta o bloco cede pouco (elástico).
 */
(function (root) {
  'use strict';
  const CFG = {
    slop: 4,          // px para decidir o eixo
    swap: 0.25,       // casas: até aqui dá para trocar de eixo
    corner: 0.3,      // casas: folga antes do batente para virar a quina
    turn: 0.3,        // casas de lado para confirmar a quina
    exitPush: 0.4,    // casas além do batente para a porta engolir
    commit: 0.35,     // casas: soltar depois disso completa o deslize
    flick: 0.3,       // px/ms: petelegada curta também vale
    give: 0.12,       // casas: quanto cede contra um obstáculo
  };
  const H = { x: ['left', 'right'], y: ['up', 'down'] };
  const dirOf = (axis, v) => H[axis][v > 0 ? 1 : 0];

  /** query(dir) → { dist, exit, reason } a partir da posição atual do bloco (em casas).
   *  hooks: commit(dir, v, info) → true se a jogada valeu; blocked(dir, reason); touch(dir, v); dir(dir) */
  function create(o) {
    const cell = o.cell, hooks = o.hooks;
    let ax = o.x, ay = o.y, axis = null, off = 0, cross0 = null, touched = false, over = false;
    let last = { x: o.x, y: o.y }, samples = [{ x: o.x, y: o.y, t: o.t }], cache = {}, told = {}, lastDir = null, moved = false;
    const q = (dir) => cache[dir] || (cache[dir] = o.query(dir));
    const lim = (dir) => { const r = q(dir); return r.reason && !r.exit ? 0 : r.dist * cell; };
    const free = (dir) => { const r = q(dir); return r.dist > 0 || !!r.exit; };
    const speed = (ax2) => {
      const b = samples[samples.length - 1]; let a = b;
      for (let i = samples.length - 2; i >= 0 && b.t - samples[i].t <= 80; i--) a = samples[i];
      const dt = b.t - a.t; return dt > 0 ? (b[ax2] - a[ax2]) / dt : 0;
    };
    const out = () => (axis === 'x' ? { x: off, y: 0 } : axis === 'y' ? { x: 0, y: off } : { x: 0, y: 0 });
    const setAxis = (a) => { axis = a; cross0 = null; touched = false; };
    function place(main) {
      const dir = dirOf(axis, main), L = lim(dir), s = main > 0 ? 1 : -1, m = Math.abs(main);
      const ex = q(dir).exit && !q(dir).reason ? cell * CFG.exitPush : 0;
      if (m <= L + ex) off = main;
      else off = s * (L + ex + cell * CFG.give * (1 - Math.exp(-(m - L - ex) / (cell * 0.6))));
      if (dir !== lastDir && m > CFG.slop) { lastDir = dir; if (hooks.dir) hooks.dir(dir, free(dir)); }
      if (m >= L && !ex) {
        if (!touched) { touched = true; if (L > 0 && hooks.touch) hooks.touch(dir, Math.abs(speed(axis))); }
        if (L === 0 && m > cell * 0.3 && !told[dir]) { told[dir] = true; hooks.blocked(dir, q(dir).reason); }
      } else if (m < L - cell * 0.2) touched = false;
      return { dir, L, m, ex };
    }
    function move(x, y, t) {
      if (over) return out();
      last = { x, y }; samples.push({ x, y, t }); if (samples.length > 24) samples.shift();
      for (let guard = 0; guard < 3; guard++) {
        const dx = x - ax, dy = y - ay;
        if (!axis) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) < CFG.slop) return out();
          let a = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'; const b = a === 'x' ? 'y' : 'x';
          const va = a === 'x' ? dx : dy, vb = b === 'x' ? dx : dy;
          // diagonal contra parede: vale o eixo que anda
          if (!free(dirOf(a, va)) && Math.abs(vb) > Math.abs(va) * 0.6 && free(dirOf(b, vb))) a = b;
          setAxis(a); moved = true;
        }
        const main = axis === 'x' ? dx : dy, cross = axis === 'x' ? dy : dx, other = axis === 'x' ? 'y' : 'x';
        // perto da origem: troca de eixo sem soltar
        if (Math.abs(off) <= cell * CFG.swap && Math.abs(main) <= cell * (CFG.swap + 0.15) + (free(dirOf(axis, main)) ? 0 : cell * 2) &&
            Math.abs(cross) > Math.max(CFG.slop * 2, Math.abs(main) * 1.2) && free(dirOf(other, cross))) {
          setAxis(other); hooks.jump && hooks.jump(); continue;
        }
        const r = place(main);
        // a porta engole
        if (r.ex && r.m > r.L + r.ex) { over = true; hooks.commit(r.dir, Math.abs(speed(axis)), { exit: true, touched: false }); return out(); }
        // quina: confirma a jogada e segue no outro eixo com o mesmo dedo
        if (!r.ex && r.L > 0 && r.m >= r.L - cell * CFG.corner) {
          if (cross0 === null || Math.abs(cross) < Math.abs(cross0) && cross * cross0 > 0) cross0 = cross;
          const side = cross - cross0;
          if (Math.abs(side) > cell * CFG.turn && hooks.canTurn(r.dir, dirOf(other, side))) {
            if (!hooks.commit(r.dir, Math.abs(speed(axis)), { corner: true, touched })) { over = true; return out(); }
            cache = {}; told = {}; lastDir = null;
            if (axis === 'x') { ax = x; ay = ay + cross0; } else { ay = y; ax = ax + cross0; }
            off = 0; setAxis(other); hooks.jump && hooks.jump(); continue;
          }
        } else cross0 = null;
        return out();
      }
      return out();
    }
    /** Soltou: 'move' (completou), 'back' (volta), 'tap' ou 'done'. */
    function end(x, y, t, cancel) {
      if (over) return 'done';
      if (!cancel) { move(x, y, t); if (over) return 'done'; }
      over = true;
      if (!axis) return moved ? 'back' : 'tap';
      if (cancel) { off = 0; return 'back'; }
      const s = off > 0 ? 1 : -1, dir = dirOf(axis, off), m = Math.abs(off), v = speed(axis) * s;
      if (!free(dir)) { const mm = Math.abs(axis === 'x' ? x - ax : y - ay); if (mm > 12 && !told[dir]) hooks.blocked(dir, q(dir).reason); return 'back'; }
      const far = m > cell * CFG.commit || m > lim(dir) * 0.5 && lim(dir) > 0;
      if ((far && v > -0.15) || (v > CFG.flick && m > 6)) { hooks.commit(dir, Math.max(0, v), { touched: touched && m >= lim(dir) - 1 && !q(dir).exit }); return 'move'; }
      return 'back';
    }
    return { move, end, get offset() { return out(); }, get axis() { return axis; }, get over() { return over; }, get speed() { return axis ? Math.abs(speed(axis)) : 0; } };
  }
  const Drag = { create, CFG };
  if (typeof module !== 'undefined' && module.exports) module.exports = Drag;
  else { root.PC = root.PC || {}; root.PC.Drag = Drag; }
})(typeof window !== 'undefined' ? window : globalThis);
