{
const { W, H, STEP, PARTS, createSim, partBodies, overlaps, M } = window.TIM;
const { LEVELS, NIVEIS, FREE } = window.TIM_LEVELS;
FREE.bin = Object.fromEntries(Object.keys(PARTS).map(k => [k, Infinity]));
const $ = (id) => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d'), stage = $('stage');


// ---------- estado ----------
let save = { done: [], placed: {}, g: 1, ar: 1, som: true, musica: true };
try { const s = JSON.parse(localStorage.getItem('maquinaMaluca.v3')); if (s) save = Object.assign(save, s); } catch (e) {}
const persist = () => { try { localStorage.setItem('maquinaMaluca.v3', JSON.stringify(save)); } catch (e) {} };

let li = 0, level = LEVELS[0], placed = [], sel = -1, running = false, sim = null, editSim = null;
let drag = null, acc = 0, last = 0, winShown = false, showSol = false, tries = 0;
const keyOf = () => level.livre ? 'livre' : String(li);

function loadLevel(i) {
  stopRun();
  li = i; level = i < 0 ? FREE : LEVELS[i];
  placed = ((save.placed[keyOf()]) || []).filter(p => PARTS[p.type]).map(p => { const q = Object.assign({}, p); delete q.len; return q; });
  sel = -1; winShown = false; showSol = false; tries = 0; layerKey = null; fxList = [];
  const nv = NIVEIS.find(n => n.id === level.nivel);
  $('lvName').textContent = level.livre ? 'Modo livre' : `${nv.nome} · Fase ${i + 1} — ${level.nome}`;
  document.documentElement.dataset.nivel = level.nivel; MUS.tema(level.nivel);
  $('bSol').hidden = !!level.livre; $('bSol').classList.remove('on');
  $('lvGoal').textContent = level.dica;
  $('phys').classList.toggle('show', !!level.livre);
  $('bLivre').classList.toggle('on', !!level.livre);
  const h = level.livre ? '#livre' : '#fase-' + (i + 1);
  if (location.hash !== h) history.replaceState(null, '', h);
  rebuildEdit(); renderBin(); updSel();
}
function storePlaced() { save.placed[keyOf()] = placed; persist(); }
function physOpts() { return level.livre ? { g: save.g, ar: save.ar } : {}; }
function rebuildEdit(skip) {
  editSim = createSim(level, placed.filter((_, k) => k !== skip), physOpts());
}

// ---------- caixa de peças ----------
function remaining(t) {
  const n = level.bin[t]; if (n === Infinity) return Infinity;
  return n - placed.filter(p => p.type === t).length;
}
function sampleSpec(t) {
  const d = PARTS[t]; const p = { type: t, x: 0, y: 0, angle: 0 };
  return p;
}
function renderBin() {
  const el = $('bin'); el.innerHTML = '';
  let grp = null;
  for (const t of Object.keys(level.bin)) {
    if (level.livre && PARTS[t].grupo !== grp) { grp = PARTS[t].grupo; const h = document.createElement('div'); h.className = 'grp'; h.textContent = grp; el.append(h); }
    const r = remaining(t);
    const it = document.createElement('div');
    it.className = 'item' + (r <= 0 ? ' empty' : ''); it.dataset.t = t;
    const c = document.createElement('canvas'); c.width = 124; c.height = 88;
    const info = document.createElement('div');
    const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = PARTS[t].nome;
    const ct = document.createElement('div'); ct.className = 'ct'; ct.textContent = r === Infinity ? '∞' : '× ' + r;
    info.append(nm, ct); it.append(c, info); el.append(it);
    drawIcon(c, t);
    it.addEventListener('pointerdown', (e) => binDown(e, t));
  }
}
function drawIcon(c, t) {
  const g = c.getContext('2d');
  const bs = partBodies(sampleSpec(t));
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const b of bs) { x0 = Math.min(x0, b.bounds.min.x); y0 = Math.min(y0, b.bounds.min.y); x1 = Math.max(x1, b.bounds.max.x); y1 = Math.max(y1, b.bounds.max.y); }
  if (t === 'balao') y1 += 34; if (t === 'cama') y1 += 16; if (t === 'sino') y0 -= 14; if (t === 'portal') x1 += 18; if (t === 'foguete') y1 += 4;
  const s = Math.min(1.6, (c.width - 14) / (x1 - x0), (c.height - 14) / (y1 - y0));
  g.clearRect(0, 0, c.width, c.height);
  g.save(); g.translate(c.width / 2, c.height / 2); g.scale(s, s); g.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  const keep = SC; SC = s * 0.6; pats(g);
  for (const b of bs) drawBody(g, b, 0, true);
  SC = keep; g.restore();
}

// ---------- coordenadas ----------
function toWorld(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height, inside: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom };
}
const snap = (v) => Math.round(v / 5) * 5;
function validAt(p, idx) {
  if (p.x < 10 || p.x > W - 10 || p.y < 10 || p.y > H - 10) return false;
  const others = (level.fixed || []).concat(placed.filter((_, k) => k !== idx));
  return !overlaps(p, others);
}
function hitPart(p, pt) {
  const bs = partBodies(p);
  for (const dx of [0, -6, 6]) for (const dy of [0, -6, 6]) {
    const q = { x: pt.x + dx, y: pt.y + dy };
    for (const b of bs) { const parts = b.parts.length > 1 ? b.parts.slice(1) : [b]; if (M.Query.point(parts, q).length) return true; }
  }
  return false;
}

// ---------- arrastar ----------
function binDown(e, t) {
  if (running) { toast('Desligue a máquina para mexer'); return; }
  if (remaining(t) <= 0) { toast('Acabaram as peças desse tipo'); return; }
  e.preventDefault();
  const d = PARTS[t];
  const p = { type: t, x: -999, y: -999, angle: 0 };
  if (d.flip) p.flip = false;
  drag = { p, idx: -1, isNew: true, off: { x: 0, y: 0 }, ok: false, pid: e.pointerId, sx: e.clientX, sy: e.clientY, far: false };
  sel = -1; updSel();
  rebuildEdit();
  moveDrag(e);
}
const normAng = (v) => { v = ((v + 180) % 360 + 360) % 360 - 180; return Math.round(v); };
function handleOf(p) {
  if (!p || !PARTS[p.type].rot) return null;
  const bb = boundsOf(partBodies(Object.assign({}, p, { angle: 0 })));
  const r = Math.max(bb.x1 - p.x, p.x - bb.x0, 14) + 28;
  const a = (p.angle || 0) * Math.PI / 180;
  return { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, r };
}
cv.addEventListener('pointerdown', (e) => {
  if (running) return;
  const pt = toWorld(e);
  const h = sel >= 0 ? handleOf(placed[sel]) : null;
  if (h && Math.hypot(pt.x - h.x, pt.y - h.y) < 26) {
    e.preventDefault();
    drag = { p: Object.assign({}, placed[sel]), orig: Object.assign({}, placed[sel]), idx: sel, isNew: false, rot: true, ok: true, moved: false, inside: true, pid: e.pointerId };
    rebuildEdit(sel);
    return;
  }
  for (let k = placed.length - 1; k >= 0; k--) {
    if (hitPart(placed[k], pt)) {
      e.preventDefault();
      sel = k; updSel();
      drag = { p: Object.assign({}, placed[k]), orig: Object.assign({}, placed[k]), idx: k, isNew: false, off: { x: pt.x - placed[k].x, y: pt.y - placed[k].y }, ok: true, moved: false, pid: e.pointerId };
      rebuildEdit(k);
      return;
    }
  }
  const f = (level.fixed || []).find(p => hitPart(p, pt));
  if (f) toast(PARTS[f.type].nome + ' — peça fixa da fase');
  sel = -1; updSel();
});
function moveDrag(e) {
  if (!drag || e.pointerId !== drag.pid) return;
  const pt = toWorld(e);
  if (drag.isNew && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 10) drag.far = true;
  if (drag.rot) {
    let ang = Math.atan2(pt.y - drag.p.y, pt.x - drag.p.x) * 180 / Math.PI;
    const near = Math.round(ang / 45) * 45; if (Math.abs(ang - near) < 3) ang = near;
    drag.p.angle = normAng(ang); drag.moved = drag.p.angle !== (drag.orig.angle || 0);
    drag.ok = validAt(drag.p, drag.idx);
    $('selName').textContent = PARTS[drag.p.type].nome + ` · ${drag.p.angle}°`;
    return;
  }
  drag.inside = pt.inside;
  const nx = snap(pt.x - drag.off.x), ny = snap(pt.y - drag.off.y);
  if (!drag.isNew && (Math.abs(nx - drag.orig.x) > 2 || Math.abs(ny - drag.orig.y) > 2)) drag.moved = true;
  drag.p.x = nx; drag.p.y = ny;
  drag.ok = pt.inside && validAt(drag.p, drag.idx);
}
function freeSpot(p0) {
  const cands = [];
  for (let y = 60; y <= H - 60; y += 20) for (let x = 60; x <= W - 60; x += 20) cands.push({ x, y, d: Math.hypot((x - W / 2) * .8, y - H * .45) });
  cands.sort((a, b) => a.d - b.d);
  for (const c of cands) { const q = Object.assign({}, p0, { x: c.x, y: c.y }); if (validAt(q, -1)) return q; }
  return null;
}
function endDrag(e) {
  if (!drag || e.pointerId !== drag.pid) return;
  const d = drag; drag = null;
  if (d.isNew && !d.far && !d.inside) {
    // clique no ícone: coloca a peça no lugar livre mais perto do meio do palco
    const spot = freeSpot(d.p);
    if (spot) { placed.push(spot); sel = placed.length - 1; sfx('toc', .5); toast('Arraste a peça para onde quiser'); }
    else toast('Não há espaço livre no palco');
  } else if (d.isNew) {
    if (d.inside && d.ok) { placed.push(d.p); sel = placed.length - 1; sfx('toc', .5); }
    else if (d.inside) toast('Não cabe aí — está encostando em outra peça');
  } else if (d.moved) {
    if (d.ok) placed[d.idx] = d.p;
    else toast(d.rot ? 'Assim encosta em outra peça' : d.inside ? 'Não cabe aí' : 'Peça voltou para onde estava');
  }
  storePlaced(); rebuildEdit(); renderBin(); updSel();
}
window.addEventListener('pointermove', moveDrag);
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.pid) { drag = null; rebuildEdit(); } });

// ---------- ajustes da peça selecionada ----------
function updSel() {
  const box = $('sel'), p = placed[sel];
  const btn = (a) => box.querySelector(`[data-a=${a}]`);
  if (!p || running) {
    $('selName').textContent = running ? 'Máquina ligada…' : 'Clique numa peça da caixa (ou arraste) para pôr no palco';
    box.querySelectorAll('button').forEach(b => b.disabled = true); return;
  }
  const d = PARTS[p.type];
  $('selName').textContent = d.nome + (d.rot ? ` · ${Math.round(p.angle || 0)}° — gire pela alça amarela` : '');
  btn('flip').disabled = !d.flip;
  btn('pw').disabled = !d.pw; btn('pw').classList.toggle('on', !!(d.pw && p.botao));
  btn('pw').textContent = d.pw && p.botao ? '⚡ Espera o botão' : '⚡ Sempre ligado';
  btn('del').disabled = false;
}
function act(a) {
  if (running || sel < 0) return;
  const p = placed[sel], d = PARTS[p.type], q = Object.assign({}, p);
  if (a === 'del') { placed.splice(sel, 1); sel = -1; storePlaced(); rebuildEdit(); renderBin(); updSel(); return; }
  if (a === 'rotL' && d.rot) q.angle = normAng((q.angle || 0) - 5);
  if (a === 'rotR' && d.rot) q.angle = normAng((q.angle || 0) + 5);
  if (a === 'flip' && d.flip) q.flip = !q.flip;
  if (a === 'pw' && d.pw) { q.botao = !q.botao; toast(q.botao ? 'Só liga quando um botão for apertado' : 'Liga sozinha quando a máquina começa'); }
  if (!validAt(q, sel)) { toast('Assim não cabe'); return; }
  placed[sel] = q; storePlaced(); rebuildEdit(); updSel();
}
$('sel').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) act(b.dataset.a); });
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (document.querySelector('.modal.show')) { if (e.key === 'Escape') closeModals(); return; }
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); toggleRun(); }
  else if (k === 'q') act('rotL'); else if (k === 'e') act('rotR'); else if (k === 'f') act('flip');
  else if (k === 'delete' || k === 'backspace') act('del');
});

// ---------- ligar / desligar ----------
function toggleRun() { running ? stopRun() : startRun(); }
function startRun() {
  if (drag) return;
  ensureAudio();
  sim = createSim(level, placed, physOpts());
  running = true; MUS.energia(true); acc = 0; winShown = false; tries++; fxList = []; showSol = false; $('bSol').classList.remove('on');
  $('bGo').textContent = '■ Desligar'; $('bGo').classList.add('stop');
  sel = -1; updSel();
}
function stopRun() {
  if (running) MUS.energia(false); running = false; sim = null;
  $('bGo').textContent = '▶ Ligar'; $('bGo').classList.remove('stop');
  updSel();
}
$('bGo').addEventListener('click', toggleRun);
$('bReset').addEventListener('click', () => { stopRun(); placed = []; sel = -1; storePlaced(); rebuildEdit(); renderBin(); updSel(); toast('Peças de volta na caixa'); });

// ---------- física do modo livre ----------
$('rg').value = save.g; $('ra').value = save.ar; $('vg').textContent = (+save.g).toFixed(1); $('va').textContent = (+save.ar).toFixed(1);
$('rg').addEventListener('input', (e) => { save.g = +e.target.value; $('vg').textContent = save.g.toFixed(1); persist(); if (running) sim.engine.gravity.y = save.g; });
$('ra').addEventListener('input', (e) => { save.ar = +e.target.value; $('va').textContent = save.ar.toFixed(1); persist(); });

// ---------- som ----------
let AC = null, lastToc = 0;
function ensureAudio() { if (!save.som && !save.musica) return; try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } }
function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
function noise(dur) { const b = AC.createBuffer(1, AC.sampleRate * dur, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = AC.createBufferSource(); s.buffer = b; return s; }
function sfx(type, v) {
  if (!save.som || !AC) return;
  const t = AC.currentTime, out = AC.destination;
  if (type === 'toc') {
    if (t - lastToc < 0.045) return; lastToc = t;
    const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = 180 + Math.random() * 120;
    env(g, t, 0.002, 0.18 * (v || .5), 0.07); o.connect(g).connect(out); o.start(t); o.stop(t + 0.1);
  } else if (type === 'cama') {
    const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.18);
    env(g, t, 0.005, 0.3, 0.25); o.connect(g).connect(out); o.start(t); o.stop(t + 0.3);
  } else if (type === 'pop') {
    const n = noise(0.15), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'highpass'; f.frequency.value = 900;
    env(g, t, 0.001, 0.6, 0.1); n.connect(f).connect(g).connect(out); n.start(t);
  } else if (type === 'sino') {
    for (const [fq, a] of [[880, .22], [1320, .12], [2210, .06]]) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = fq; env(g, t, 0.003, a, 1.4); o.connect(g).connect(out); o.start(t); o.stop(t + 1.5); }
  } else if (type === 'canhao') {
    const n = noise(0.6), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(80, t + 0.5);
    env(g, t, 0.003, 0.9, 0.5); n.connect(f).connect(g).connect(out); n.start(t);
  } else if (type === 'boom') {
    const n = noise(1.0), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(60, t + 0.9);
    env(g, t, 0.002, 1, 0.9); n.connect(f).connect(g).connect(out); n.start(t);
  } else if (type === 'vidro') {
    for (let i = 0; i < 6; i++) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = 2200 + Math.random() * 3000; env(g, t + i * 0.025, 0.001, 0.09, 0.12); o.connect(g).connect(out); o.start(t + i * 0.025); o.stop(t + i * 0.025 + 0.2); }
    const n = noise(0.25), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'highpass'; f.frequency.value = 3000; env(g, t, 0.001, 0.4, 0.2); n.connect(f).connect(g).connect(out); n.start(t);
  } else if (type === 'clique' || type === 'corte') {
    const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = type === 'clique' ? 1400 : 2600; env(g, t, 0.001, 0.15, 0.04); o.connect(g).connect(out); o.start(t); o.stop(t + 0.06);
  } else if (type === 'foguete') {
    const n = noise(2.4), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'bandpass'; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(1800, t + 2.2);
    env(g, t, 0.05, 0.4, 2.2); n.connect(f).connect(g).connect(out); n.start(t);
  } else if (type === 'estrela' || type === 'alvo') {
    [1319, 1760].forEach((fq, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = type === 'alvo' ? fq / 2 : fq; env(g, t + i * 0.07, 0.003, 0.18, 0.3); o.connect(g).connect(out); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.4); });
  } else if (type === 'portal') {
    const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.3); env(g, t, 0.005, 0.12, 0.3); o.connect(g).connect(out); o.start(t); o.stop(t + 0.35);
  } else if (type === 'mola' || type === 'bumper') {
    const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(type === 'mola' ? 180 : 600, t); o.frequency.exponentialRampToValueAtTime(type === 'mola' ? 700 : 300, t + 0.2); env(g, t, 0.003, 0.3, 0.25); o.connect(g).connect(out); o.start(t); o.stop(t + 0.3);
  } else if (type === 'ovo') {
    const n = noise(0.2), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'bandpass'; f.frequency.value = 1800; env(g, t, 0.001, 0.6, 0.15); n.connect(f).connect(g).connect(out); n.start(t);
  } else if (type === 'strike') {
    for (let i = 0; i < 7; i++) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = 300 + Math.random() * 500; env(g, t + i * 0.03, 0.001, 0.2, 0.12); o.connect(g).connect(out); o.start(t + i * 0.03); o.stop(t + i * 0.03 + 0.2); }
  } else if (type === 'vitoria') {
    [523, 659, 784, 1047].forEach((fq, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = fq; env(g, t + i * 0.11, 0.005, 0.07, 0.2); o.connect(g).connect(out); o.start(t + i * 0.11); o.stop(t + i * 0.11 + 0.3); });
  }
}
function updSom() { $('bSom').textContent = 'Som'; $('bSom').title = save.som ? 'Efeitos sonoros ligados (clique para desligar)' : 'Efeitos sonoros desligados'; $('bSom').setAttribute('aria-pressed', save.som); }
$('bSom').addEventListener('click', () => { save.som = !save.som; persist(); updSom(); if (save.som) ensureAudio(); });
updSom();


$('bSol').addEventListener('click', () => {
  if (running || !level.sol) return;
  showSol = !showSol; $('bSol').classList.toggle('on', showSol);
  if (showSol) toast('Uma solução possível aparece em verde. Monte a sua!');
});
