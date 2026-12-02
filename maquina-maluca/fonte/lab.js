// Bancada de testes das fases: avaliação, rastreio, busca
const T = require('./core.js');
const LV = require('./levels.js');
const { Composite } = T.M;

function evaluate(L, placed, steps = 900) {
  const sim = T.createSim(L, placed);
  const all = sim.all;
  const mins = (L.goals || []).map(() => Infinity);
  const pos = (id) => all.find(p => p.id === id);
  for (let i = 0; i < steps; i++) {
    sim.step();
    if (sim.st.won) return { won: true, t: i, score: -1e6 + i };
    if (sim.st.lost) return { won: false, lost: true, score: 5000 };
    if (i % 3) continue;
    const bs = sim.bodies(), dyn = bs.filter(b => !b.isStatic);
    const K = (b) => sim.metaOf(b).kind;
    L.goals.forEach((g, k) => {
      if (sim.st.goals[k]) { mins[k] = 0; return; }
      let d = Infinity;
      const near = (x, y, kind) => { for (const b of dyn) { if (kind && K(b) !== kind) continue; d = Math.min(d, Math.hypot(b.position.x - x, b.position.y - y)); } };
      if (g.type === 'cesta' || g.type === 'sino' || g.type === 'alvo' || g.type === 'gol') { const c = pos(g.id); near(c.x, c.y, g.kind); }
      else if (g.type === 'zona') near(g.zone.x + g.zone.w / 2, g.zone.y + g.zone.h / 2, g.kind);
      else if (g.type === 'estrelas') { d = 0; for (const s of bs.filter(b => K(b) === 'estrela')) { let m = Infinity; for (const b of dyn) m = Math.min(m, Math.hypot(b.position.x - s.position.x, b.position.y - s.position.y)); d += Math.min(m, 600); } }
      else if (g.type === 'acender') { for (const s of bs.filter(b => K(b) === 'botao')) near(s.position.x, s.position.y); }
      else if (g.type === 'quebrar') { const gl = bs.filter(b => K(b) === 'vidro'); d = gl.length * 100; let m = Infinity; for (const s of gl) for (const b of dyn) m = Math.min(m, Math.hypot(b.position.x - s.position.x, b.position.y - s.position.y)); if (gl.length) d += Math.min(m, 600); }
      else if (g.type === 'estourar') { const pins = bs.filter(b => K(b) === 'alfinete' || K(b) === 'canhao_bala'); for (const b of dyn) if (K(b) === 'balao') for (const p of pins) d = Math.min(d, Math.hypot(b.position.x - p.position.x, b.position.y - p.position.y)); }
      else if (g.type === 'pinos') { const c = pos(g.id); const up = dyn.filter(b => K(b) === 'pino' && Math.abs(Math.sin(b.angle)) < 0.5); d = up.length * 40; let m = Infinity; for (const b of dyn) if (K(b) !== 'pino') m = Math.min(m, Math.hypot(b.position.x - c.x, b.position.y - c.y)); if (up.length) d += Math.min(m, 600); }
      else if (g.type === 'derrubar') d = dyn.filter(b => K(b) === 'domino' && sim.metaOf(b).fixed && Math.abs(Math.sin(b.angle)) < 0.75).length * 60;
      mins[k] = Math.min(mins[k], d);
    });
  }
  return { won: false, score: mins.reduce((a, b) => a + (isFinite(b) ? b : 2000), 0) };
}
function valid(L, placed) {
  for (let i = 0; i < placed.length; i++) {
    const p = placed[i];
    if (p.x < 10 || p.x > 950 || p.y < 10 || p.y > 630) return false;
    if (T.overlaps(p, L.fixed.concat(placed.filter((_, j) => j !== i)))) return false;
  }
  return true;
}
function trace(L, placed, steps = 600, every = 30, kinds) {
  const sim = T.createSim(L, placed);
  for (let i = 0; i < steps; i++) {
    sim.step();
    if (i % every === 0) console.log(i, sim.bodies().filter(b => !b.isStatic && (!kinds || kinds.includes(sim.metaOf(b).kind))).map(b => sim.metaOf(b).kind + ':' + b.position.x.toFixed(0) + ',' + b.position.y.toFixed(0)).join(' '), sim.st.goals.join(','), sim.st.power ? 'ENERGIA' : '');
    if (sim.st.won) { console.log('VENCEU em', i); return sim; }
  }
  console.log('não venceu', sim.st.goals); return sim;
}
const rnd = (a, b) => a + Math.random() * (b - a);
function mutate(p, s) {
  const d = T.PARTS[p.type], q = { ...p };
  q.x = Math.round(q.x + rnd(-1, 1) * 60 * s); q.y = Math.round(q.y + rnd(-1, 1) * 60 * s);
  if (d.rot && Math.random() < 0.5) q.angle = Math.max(-180, Math.min(180, Math.round((q.angle || 0) + rnd(-1, 1) * 25 * s)));
  if (d.flip && Math.random() < 0.08) q.flip = !q.flip;
  return q;
}
function randomPart(type) { const d = T.PARTS[type]; const p = { type, x: Math.round(rnd(40, 920)), y: Math.round(rnd(40, 600)) }; if (d.rot) p.angle = Math.round(rnd(-75, 75)); if (d.flip) p.flip = Math.random() < .5; return p; }
function solve(L, { iters = 2000, restarts = 4, seed = null, types = null } = {}) {
  const use = types || Object.entries(L.bin).flatMap(([k, n]) => Array(n).fill(k));
  let best = null;
  for (let r = 0; r < restarts; r++) {
    let cur, tries = 0;
    do { cur = seed ? seed.map(p => ({ ...p })) : use.map(randomPart); tries++; } while (!valid(L, cur) && tries < 400);
    let ce = evaluate(L, cur);
    const n = iters / restarts;
    for (let it = 0; it < n && !ce.won; it++) {
      const cand = cur.map(p => Math.random() < 0.6 ? mutate(p, 1 - it / n * 0.7) : p);
      if (!valid(L, cand)) continue;
      const e = evaluate(L, cand);
      if (e.score <= ce.score) { cur = cand; ce = e; }
    }
    if (!best || ce.score < best.e.score) best = { p: cur, e: ce };
    if (ce.won) break;
  }
  return best;
}
function tolerance(L, sol, idx = 0) {
  let n = 0, t = 0;
  for (const dx of [-10, 0, 10]) for (const dy of [-10, 0, 10]) for (const da of [-4, 0, 4]) {
    const p = sol.map((q, k) => k === idx ? { ...q, x: q.x + dx, y: q.y + dy, angle: (q.angle || 0) + da } : q);
    if (!valid(L, p)) continue; t++; if (evaluate(L, p, 1000).won) n++;
  }
  return n + '/' + t;
}
const byName = (n) => LV.LEVELS.find(l => l.nome === n);
module.exports = { T, LV, evaluate, valid, trace, solve, tolerance, byName };
function pathOf(L, placed, kind, steps = 600) {
  const sim = T.createSim(L, placed); const out = [];
  for (let i = 0; i < steps; i++) { sim.step(); const b = sim.bodies().find(b => sim.metaOf(b).kind === kind); out.push(b ? { t: i, x: Math.round(b.position.x), y: Math.round(b.position.y) } : null); }
  return out;
}
function report(L, sol) {
  const v = valid(L, sol), e = evaluate(L, sol, 1500), z = evaluate(L, [], 1500);
  return `${L.nome}: válida=${v} vence=${e.won}${e.won ? '(t=' + e.t + ')' : ' score=' + Math.round(e.score)} vazio=${z.won}`;
}
module.exports.pathOf = pathOf; module.exports.report = report;
// varredura de uma peça só: quantas posições resolvem a fase (bom para conferir que a fase pede mais peças)
function oneGrid(L, type, { step = 30, astep = 10, steps = 700 } = {}) {
  const d = T.PARTS[type]; let n = 0, t = 0, ex = null;
  for (let y = 30; y <= 610; y += step) for (let x = 30; x <= 930; x += step) for (const a of d.rot ? [...Array(Math.floor(120 / astep) + 1)].map((_, i) => -60 + i * astep) : [0]) for (const f of d.flip ? [false, true] : [false]) {
    const p = [{ type, x, y, angle: a, flip: f }]; if (!valid(L, p)) continue; t++;
    if (evaluate(L, p, steps).won) { n++; if (!ex) ex = p[0]; }
  }
  return { n, t, ex };
}
module.exports.oneGrid = oneGrid;
