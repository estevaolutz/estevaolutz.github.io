{
const { W, H, STEP, PARTS, createSim, partBodies, overlaps, M } = window.TIM;
const { LEVELS, NIVEIS, FREE } = window.TIM_LEVELS;
FREE.bin = Object.fromEntries(Object.keys(PARTS).map(k => [k, Infinity]));
const $ = (id) => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d'), stage = $('stage');


// ---------- estado ----------
let save = { done: [], placed: {}, g: 1, ar: 1, som: true, musica: true, vSom: 0.8, vMus: 0.7 };
try { const s = JSON.parse(localStorage.getItem('maquinaMaluca.v3')); if (s) save = Object.assign(save, s); } catch (e) {}
const persist = () => { try { localStorage.setItem('maquinaMaluca.v3', JSON.stringify(save)); } catch (e) {} };

let li = 0, level = LEVELS[0], placed = [], sel = -1, running = false, sim = null, editSim = null;
let drag = null, acc = 0, last = 0, winShown = false, lostShown = false, showSol = false, tries = 0, binFoco = -1, entrada = 'mouse';
const keyOf = () => level.livre ? 'livre' : String(li);

function loadLevel(i) {
  stopRun();
  li = i; level = i < 0 ? FREE : LEVELS[i];
  // peças guardadas: só as que ainda existem na caixa desta fase (as fases mudam; o progresso salvo continua valendo)
  const conta = {};
  placed = ((save.placed[keyOf()]) || []).filter(p => PARTS[p.type] && (level.bin[p.type] || 0) > (conta[p.type] || 0) && (conta[p.type] = (conta[p.type] || 0) + 1)).map(p => { const q = Object.assign({}, p); delete q.len; return q; });
  if (typeof FX !== 'undefined') FX.preparar(level);
  sel = -1; winShown = false; lostShown = false; showSol = false; tries = 0; layerKey = null; fxList = []; binFoco = -1; drag = null;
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
    it.className = 'item' + (r <= 0 ? ' empty' : '') + (Object.keys(level.bin)[binFoco] === t ? ' foco' : ''); it.dataset.t = t;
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
// em tela pequena a alça de giro e a folga do toque crescem (em unidades do palco) para continuarem do tamanho de um dedo
const cssW = () => cv.getBoundingClientRect().width || W;
const UIK = () => Math.max(1, Math.min(2.4, 0.86 * W / cssW()));
const px2w = (px) => px * W / cssW();
function validAt(p, idx) {
  if (p.x < 10 || p.x > W - 10 || p.y < 10 || p.y > H - 10) return false;
  const others = (level.fixed || []).concat(placed.filter((_, k) => k !== idx));
  return !overlaps(p, others);
}
function hitPart(p, pt) {
  const bs = partBodies(p), f = entrada === 'toque' ? Math.max(8, px2w(9)) : 6;
  for (const dx of [0, -f, f]) for (const dy of [0, -f, f]) {
    const q = { x: pt.x + dx, y: pt.y + dy };
    for (const b of bs) { const parts = b.parts.length > 1 ? b.parts.slice(1) : [b]; if (M.Query.point(parts, q).length) return true; }
  }
  return false;
}

// ---------- arrastar ----------
const tipoDe = (e) => { entrada = e.pointerType === 'touch' ? 'toque' : 'mouse'; document.body.classList.remove('pad'); };
function novaPeca(t) { const p = { type: t, x: -999, y: -999, angle: 0 }; if (PARTS[t].flip) p.flip = false; return p; }
function binDown(e, t) {
  tipoDe(e);
  if (running) { toast('Desligue a máquina para mexer'); return; }
  if (remaining(t) <= 0) { toast('Acabaram as peças desse tipo'); FX.ui('erro', .35); return; }
  if (e.pointerType !== 'touch') e.preventDefault();
  drag = { p: novaPeca(t), idx: -1, isNew: true, off: { x: 0, y: 0 }, ok: false, pid: e.pointerId, sx: e.clientX, sy: e.clientY, far: false, toque: e.pointerType === 'touch' };
  sel = -1; updSel();
  rebuildEdit();
  moveDrag(e);
}
const normAng = (v) => { v = ((v + 180) % 360 + 360) % 360 - 180; return Math.round(v); };
function handleOf(p) {
  if (!p || !PARTS[p.type].rot) return null;
  const bb = bbDe(Object.assign({}, p, { angle: 0 }));
  const r = Math.max(bb.x1 - p.x, p.x - bb.x0, 14) + 28 * UIK();
  const a = (p.angle || 0) * Math.PI / 180;
  return { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, r };
}
cv.addEventListener('pointerdown', (e) => {
  tipoDe(e);
  if (running) return;
  if (drag && drag.kb) { drag = null; rebuildEdit(); }
  const pt = toWorld(e);
  const h = sel >= 0 ? handleOf(placed[sel]) : null;
  if (h && Math.hypot(pt.x - h.x, pt.y - h.y) < Math.max(26, px2w(e.pointerType === 'touch' ? 26 : 16))) {
    e.preventDefault();
    drag = { p: Object.assign({}, placed[sel]), orig: Object.assign({}, placed[sel]), idx: sel, isNew: false, rot: true, ok: true, moved: false, inside: true, pid: e.pointerId, ua: placed[sel].angle || 0 };
    rebuildEdit(sel);
    return;
  }
  for (let k = placed.length - 1; k >= 0; k--) {
    if (hitPart(placed[k], pt)) {
      e.preventDefault();
      if (sel !== k) FX.ui('pega', .3);
      sel = k; updSel();
      drag = { p: Object.assign({}, placed[k]), orig: Object.assign({}, placed[k]), idx: k, isNew: false, off: { x: pt.x - placed[k].x, y: pt.y - placed[k].y }, ok: true, moved: false, pid: e.pointerId, sx: e.clientX, sy: e.clientY, toque: e.pointerType === 'touch', inside: true };
      rebuildEdit(k);
      return;
    }
  }
  const f = (level.fixed || []).find(p => hitPart(p, pt));
  if (f) toast(PARTS[f.type].nome + ' — peça fixa da fase');
  sel = -1; updSel();
});
function moveDrag(e) {
  if (!drag || drag.kb || e.pointerId !== drag.pid) return;
  const pt = toWorld(e);
  if (drag.isNew && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 10) { if (!drag.far) FX.ui('pega', .3); drag.far = true; }
  if (drag.rot) {
    let ang = Math.atan2(pt.y - drag.p.y, pt.x - drag.p.x) * 180 / Math.PI;
    const near = Math.round(ang / 45) * 45; if (Math.abs(ang - near) < 3) ang = near;
    drag.p.angle = normAng(ang); drag.moved = drag.p.angle !== (drag.orig.angle || 0);
    if (Math.abs(drag.p.angle - drag.ua) >= 5) { drag.ua = drag.p.angle; FX.ui('gira', .25); }
    drag.ok = validAt(drag.p, drag.idx);
    $('selName').textContent = PARTS[drag.p.type].nome + ` · ${drag.p.angle}°`;
    return;
  }
  drag.inside = pt.inside;
  // no toque a peça sobe um pouco acima do dedo (senão o dedo a esconde)
  if (drag.toque && !drag.sobe && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) drag.sobe = true;
  // (perto do chão do palco a subida diminui até zero: assim o dedo alcança o palco inteiro sem sair dele)
  const sobe = drag.sobe ? px2w(44) * Math.max(0, Math.min(1, (H - pt.y) / px2w(120))) : 0;
  const nx = snap(pt.x - drag.off.x), ny = snap(pt.y - drag.off.y - sobe);
  if (!drag.isNew && (Math.abs(nx - drag.orig.x) > 2 || Math.abs(ny - drag.orig.y) > 2)) drag.moved = true;
  if (nx === drag.p.x && ny === drag.p.y && drag.insideAnt === pt.inside) return;   // o dedo mexeu menos que a grade: nada a refazer
  drag.p.x = nx; drag.p.y = ny; drag.insideAnt = pt.inside;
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
  if (!drag || drag.kb || e.pointerId !== drag.pid) return;
  const d = drag; drag = null;
  if (d.isNew && !d.far && !d.inside) {
    // clique no ícone: coloca a peça no lugar livre mais perto do meio do palco
    const spot = freeSpot(d.p);
    if (spot) { placed.push(spot); sel = placed.length - 1; FX.ui('solta', .5); toast('Arraste a peça para onde quiser'); }
    else { toast('Não há espaço livre no palco'); FX.ui('erro', .35); }
  } else if (d.isNew) {
    if (d.inside && d.ok) { placed.push(d.p); sel = placed.length - 1; FX.ui('solta', .5); }
    else if (d.inside) { toast('Não cabe aí — está encostando em outra peça'); FX.ui('erro', .35); }
    else FX.ui('devolve', .3);
  } else if (d.moved) {
    if (d.ok) { placed[d.idx] = d.p; if (!d.rot) FX.ui('solta', .45); }
    else { toast(d.rot ? 'Assim encosta em outra peça' : d.inside ? 'Não cabe aí' : 'Peça voltou para onde estava'); FX.ui('erro', .35); }
  }
  storePlaced(); rebuildEdit(); renderBin(); updSel();
}
window.addEventListener('pointermove', moveDrag);
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', (e) => { if (drag && !drag.kb && e.pointerId === drag.pid) { drag = null; rebuildEdit(); } });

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
  if (running) return;
  if (drag && drag.kb) {   // peça na mão (teclado/joystick): gira e espelha a própria peça carregada
    const d = PARTS[drag.p.type];
    if (a === 'rotL' && d.rot) { drag.p.angle = normAng((drag.p.angle || 0) - 5); FX.ui('gira', .25); }
    if (a === 'rotR' && d.rot) { drag.p.angle = normAng((drag.p.angle || 0) + 5); FX.ui('gira', .25); }
    if (a === 'flip' && d.flip) drag.p.flip = !drag.p.flip;
    if (a === 'del') { drag = null; rebuildEdit(); renderBin(); FX.ui('devolve', .3); updSel(); return; }
    drag.ok = validAt(drag.p, drag.idx); return;
  }
  if (sel < 0) return;
  const p = placed[sel], d = PARTS[p.type], q = Object.assign({}, p);
  if (a === 'del') { placed.splice(sel, 1); sel = -1; storePlaced(); rebuildEdit(); renderBin(); updSel(); FX.ui('devolve', .3); return; }
  const passo = a.endsWith('1') ? 1 : 5;
  if (a.startsWith('rotL') && d.rot) q.angle = normAng((q.angle || 0) - passo);
  else if (a.startsWith('rotR') && d.rot) q.angle = normAng((q.angle || 0) + passo);
  else if (a === 'flip' && d.flip) q.flip = !q.flip;
  else if (a === 'pw' && d.pw) { q.botao = !q.botao; toast(q.botao ? 'Só liga quando um botão for apertado' : 'Liga sozinha quando a máquina começa'); }
  else return;
  if (!validAt(q, sel)) { toast('Assim não cabe'); FX.ui('erro', .35); return; }
  placed[sel] = q; storePlaced(); rebuildEdit(); updSel(); FX.ui(a.startsWith('rot') ? 'gira' : 'ui', .3);
}
$('sel').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) act(b.dataset.a); });
// empurra a peça escolhida pela grade; se o lugar estiver ocupado, pula para o próximo livre naquela direção
function nudge(dx, dy, passo) {
  if (running || sel < 0) return false;
  const p = placed[sel];
  for (let k = 1; k <= 40; k++) { const q = Object.assign({}, p, { x: p.x + dx * passo * k, y: p.y + dy * passo * k }); if (q.x < 10 || q.x > W - 10 || q.y < 10 || q.y > H - 10) break; if (validAt(q, sel)) { placed[sel] = q; storePlaced(); rebuildEdit(); updSel(); return true; } }
  return false;
}
function ciclo(d) { if (running || !placed.length) return; sel = ((sel < 0 ? (d > 0 ? -1 : 0) : sel) + d + placed.length) % placed.length; updSel(); FX.ui('ui', .3); }
// pega a peça n da caixa e põe no lugar livre mais perto do meio (teclas 1 a 9)
function pegaDaCaixa(t) {
  if (running) { toast('Desligue a máquina para mexer'); return false; }
  if (!t || remaining(t) <= 0) { toast('Acabaram as peças desse tipo'); FX.ui('erro', .35); return false; }
  const spot = freeSpot(novaPeca(t)); if (!spot) { toast('Não há espaço livre no palco'); return false; }
  placed.push(spot); sel = placed.length - 1; storePlaced(); rebuildEdit(); renderBin(); updSel(); FX.ui('solta', .5); return true;
}
function telaCheia() {
  const d = document, el = d.documentElement;
  try { if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const r = el.requestFullscreen || el.webkitRequestFullscreen; if (r) { const pr = r.call(el); if (pr && pr.catch) pr.catch(() => {}); } else toast('Este navegador não deixa a página pedir tela cheia'); } } catch (x) {}
}
$('bTela').addEventListener('click', telaCheia);
if (!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) $('bTela').hidden = true;
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'f') { if (!e.repeat) telaCheia(); return; }                       // F = tela cheia e mais nada
  if (document.querySelector('.modal.show')) { if (e.key === 'Escape') closeModals(); return; }
  entrada = 'tecla'; document.body.classList.remove('pad');
  const botao = e.target.tagName === 'BUTTON';
  if (k === ' ') { if (botao) return; e.preventDefault(); toggleRun(); }
  else if (k === 'q') act(e.shiftKey ? 'rotL1' : 'rotL'); else if (k === 'e') act(e.shiftKey ? 'rotR1' : 'rotR'); else if (k === 'g') act('flip'); else if (k === 'b') act('pw');
  else if (k === 'delete' || k === 'backspace') act('del');
  else if (k.startsWith('arrow')) { const v = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (sel < 0) { if (placed.length && !running) ciclo(1); } else if (!nudge(v[0], v[1], e.shiftKey ? 1 : 5) && !e.repeat) FX.ui('erro', .3); e.preventDefault(); }
  else if (k === 'z') ciclo(-1); else if (k === 'x') ciclo(1);
  else if (k >= '1' && k <= '9' && !e.repeat) pegaDaCaixa(Object.keys(level.bin)[+k - 1]);
  else if (k === 'd' && !e.repeat) $('bSol').click();
  else if (k === 'm' && !e.repeat) alternaMusica();
  else if (k === 'escape') { sel = -1; updSel(); }
});

// ---------- ligar / desligar ----------
function toggleRun() { running ? stopRun() : startRun(); }
function startRun() {
  if (drag) return;
  ensureAudio(); MUS.iniciar();
  sim = createSim(level, placed, physOpts());
  running = true; FX.zerar(); FX.ui('liga', .5); MUS.energia(true); acc = 0; last = 0; winShown = false; lostShown = false; tries++; fxList = []; showSol = false; $('bSol').classList.remove('on');
  $('bGo').textContent = '■ Desligar'; $('bGo').classList.add('stop');
  sel = -1; updSel();
}
function stopRun() {
  if (running) { MUS.energia(false); FX.ui('desliga', .45); } running = false; sim = null; FX.continuo(null);
  $('bGo').textContent = '▶ Ligar'; $('bGo').classList.remove('stop');
  updSel();
}
$('bGo').addEventListener('click', toggleRun);
$('bReset').addEventListener('click', () => { stopRun(); if (placed.length) FX.ui('devolve', .4); placed = []; sel = -1; drag = null; storePlaced(); rebuildEdit(); renderBin(); updSel(); toast('Peças de volta na caixa'); });

// ---------- física do modo livre ----------
$('rg').value = save.g; $('ra').value = save.ar; $('vg').textContent = (+save.g).toFixed(1); $('va').textContent = (+save.ar).toFixed(1);
$('rg').addEventListener('input', (e) => { save.g = +e.target.value; $('vg').textContent = save.g.toFixed(1); persist(); if (running) sim.engine.gravity.y = save.g; });
$('ra').addEventListener('input', (e) => { save.ar = +e.target.value; $('va').textContent = save.ar.toFixed(1); persist(); });

// ---------- som ----------
// O contexto de áudio nasce no primeiro toque (exigência do navegador). Efeitos e música têm botão e volume separados.
let AC = null;
function ensureAudio() {
  if (!save.som && !save.musica) return;
  try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); SOM.montar(AC); volumes(); SOM.aquecer(['pega', 'solta', 'gira', 'ui', 'erro', 'liga', 'desliga', 'devolve'].flatMap(n => [[n, 0], [n, 1], [n, 2]])); FX.preparar(level); } if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; }
}
function volumes() { if (!AC) return; SOM.sfx.gain.setTargetAtTime(save.som ? save.vSom : 0, AC.currentTime, 0.05); MUS.volume(0.1); }
function updSom() {
  $('bFx').setAttribute('aria-pressed', !!save.som); $('bMus').setAttribute('aria-pressed', !!save.musica);
  $('rFx').value = Math.round(save.vSom * 100); $('rMus').value = Math.round(save.vMus * 100); $('oFx').textContent = save.som ? Math.round(save.vSom * 100) + '%' : 'mudo'; $('oMus').textContent = save.musica ? Math.round(save.vMus * 100) + '%' : 'mudo';
  $('bSom').classList.toggle('on', !save.som && !save.musica); $('bSom').textContent = !save.som && !save.musica ? 'Som ✕' : 'Som';
}
function alternaMusica() { save.musica = !save.musica; persist(); updSom(); if (save.musica) { ensureAudio(); MUS.iniciar(); } else MUS.parar(); toast(save.musica ? 'Música ligada' : 'Música desligada'); }
$('bSom').addEventListener('click', () => { closeModals(); $('mSom').classList.add('show'); $('bFecharS').focus(); });
$('bFecharS').addEventListener('click', () => closeModals());
$('bFx').addEventListener('click', () => { save.som = !save.som; persist(); updSom(); if (save.som) ensureAudio(); volumes(); FX.ui('solta', .5); });
$('bMus').addEventListener('click', () => { save.musica = !save.musica; persist(); updSom(); if (save.musica) { ensureAudio(); MUS.iniciar(); } else MUS.parar(); });
$('rFx').addEventListener('input', (e) => { save.vSom = +e.target.value / 100; save.som = save.vSom > 0; persist(); updSom(); ensureAudio(); volumes(); FX.ui('solta', .5); });
$('rMus').addEventListener('input', (e) => { save.vMus = +e.target.value / 100; const era = save.musica; save.musica = save.vMus > 0; persist(); updSom(); if (save.musica) { ensureAudio(); MUS.iniciar(); MUS.volume(0.1); } else if (era) MUS.parar(); });
if (!(save.vSom >= 0 && save.vSom <= 1)) save.vSom = 0.8; if (!(save.vMus >= 0 && save.vMus <= 1)) save.vMus = 0.7;
updSom();


$('bSol').addEventListener('click', () => {
  if (running || !level.sol) return;
  showSol = !showSol; $('bSol').classList.toggle('on', showSol); FX.ui('ui', .3);
  if (showSol) toast('Uma solução possível aparece em verde. Monte a sua!');
});
