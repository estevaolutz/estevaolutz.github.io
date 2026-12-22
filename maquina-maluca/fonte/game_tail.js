// fantasma da peça arrastada fora do palco: segue o dedo como etiqueta
const ghost = document.createElement('div');
ghost.style.cssText = 'position:fixed;pointer-events:none;z-index:9;font:20px Bangers,Impact,sans-serif;letter-spacing:.5px;background:#fff;color:#1e1b18;padding:4px 12px;border:3px solid #1e1b18;box-shadow:4px 4px 0 #1e1b18;display:none';
document.body.append(ghost);
window.addEventListener('pointermove', (e) => {
  if (drag && drag.isNew && !drag.inside) { ghost.style.display = 'block'; ghost.style.left = e.clientX + 12 + 'px'; ghost.style.top = e.clientY + 12 + 'px'; ghost.textContent = PARTS[drag.p.type].nome; }
  else ghost.style.display = 'none';
});
window.addEventListener('pointerup', () => { ghost.style.display = 'none'; });

function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(100, ts - (last || ts)); last = ts;
  if (running && sim) {
    acc += dt;
    while (acc >= STEP) {
      sim.step(); acc -= STEP;
      for (const ev of sim.st.events) {
        FX.evento(ev);
        if (ev.type !== 'bate' && (ev.type !== 'toc' || ev.v > 0.35)) spawn(ev.type === 'cama' ? 'toc' : ev.type, ev.x, ev.y, ev.v);
      }
      sim.st.fx.length = 0;
    }
    FX.continuo(sim);
    if (sim.st.won && !winShown && sim.st.t - sim.st.wonAt > 50) { winShown = true; onWin(); }
    if (sim.st.lost && !lostShown) { lostShown = true; MUS.perdeu(); toast('O ovo quebrou! Desligue e tente de outro jeito'); }
  }
  padLe(dt);
  render();
}

// ---------- vitória e fases ----------
function onWin() {
  if (level.livre) return;
  MUS.vitoria(); spawn('confete');
  if (!save.done.includes(li)) { save.done.push(li); persist(); }
  const used = placed.length;
  const nv = NIVEIS.find(n => n.id === level.nivel), fimNivel = !LEVELS[li + 1] || LEVELS[li + 1].nivel !== level.nivel;
  $('winTxt').textContent = `Você resolveu "${level.nome}" usando ${used} ${used === 1 ? 'peça' : 'peças'}` + (tries > 1 ? ` em ${tries} tentativas.` : ' na primeira tentativa!') + (li === LEVELS.length - 1 ? ' Era a última fase — agora é com o modo livre!' : fimNivel ? ` Nível ${nv.nome} completo!` : '');
  $('bProx').textContent = li === LEVELS.length - 1 ? 'Modo livre ▶' : 'Próxima ▶';
  $('mWin').classList.add('show'); $('bProx').focus({ preventScroll: true });
}
$('bProx').addEventListener('click', () => { closeModals(); loadLevel(li === LEVELS.length - 1 ? -1 : li + 1); });
$('bDeNovo').addEventListener('click', () => { closeModals(); startRun(); });
let tab = 'F';
function openFases() {
  tab = level.livre ? (tab || 'F') : level.nivel;
  const tabs = $('lvTabs'); tabs.innerHTML = '';
  NIVEIS.forEach(n => {
    const idx = LEVELS.map((L, i) => [L, i]).filter(([L]) => L.nivel === n.id);
    const done = idx.filter(([, i]) => save.done.includes(i)).length;
    const b = document.createElement('button'); b.className = 'tab t-' + n.id + (tab === n.id ? ' on' : '');
    const s1 = document.createElement('b'); s1.textContent = n.nome; const s2 = document.createElement('small'); s2.textContent = `${done}/${idx.length}`;
    b.append(s1, s2); b.addEventListener('click', () => { tab = n.id; FX.ui('ui', .3); openFases(); }); tabs.append(b);
  });
  const gEl = $('lvGrid'); gEl.innerHTML = '';
  LEVELS.forEach((L, i) => {
    if (L.nivel !== tab) return;
    const b = document.createElement('button'); if (save.done.includes(i)) b.classList.add('ok'); if (i === li && !level.livre) b.classList.add('cur');
    const h = document.createElement('b'); h.textContent = 'Fase ' + (i + 1);
    const s = document.createElement('span'); s.textContent = L.nome;
    b.append(h, s); b.addEventListener('click', () => { closeModals(); loadLevel(i); }); gEl.append(b);
  });
  $('mFases').classList.add('show'); const fc = gEl.querySelector('.cur') || gEl.querySelector('button'); if (fc && entrada !== 'mouse' && entrada !== 'toque') fc.focus({ preventScroll: true });
}
function closeModals() { document.querySelectorAll('.modal').forEach(m => m.classList.remove('show')); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); }
$('bFases').addEventListener('click', openFases);
$('bFecharF').addEventListener('click', closeModals);
document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', (e) => { if (e.target === m) closeModals(); }));
$('bLivre').addEventListener('click', () => loadLevel(-1));

// ---------- joystick (nomes do Estevão: X, Círculo, Quadrado, Triângulo, LB, RB, LT, RT, Select, Start) ----------
// X confirma (nos menus e no palco: pega a peça / solta no lugar). Com uma peça "na mão" a alavanca esquerda leva a peça.
const PAD = { ant: [], rep: {}, giro: 0 };
function padLe(dt) {
  const gps = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null;
  for (const g of gps) if (g && g.connected && g.buttons.length >= 10) { gp = g; break; }
  if (!gp) return;
  const now = performance.now(), eixo = (i) => { const v = gp.axes[i] || 0; return Math.abs(v) < 0.22 ? 0 : (v - Math.sign(v) * 0.22) / 0.78; };
  const lx = eixo(0), ly = eixo(1), rx = eixo(2);
  const est = []; for (let i = 0; i < 16; i++) est[i] = !!(gp.buttons[i] && gp.buttons[i].pressed);
  const dir = [est[12] || ly < -0.6, est[13] || ly > 0.6, est[14] || lx < -0.6, est[15] || lx > 0.6];   // cima, baixo, esquerda, direita (direcional ou alavanca) para os menus
  const cur = est.slice(0, 16).concat(dir);
  const press = (i) => cur[i] && !PAD.ant[i];
  const repete = (i, d1, d2) => { if (!cur[i]) return false; if (!PAD.ant[i]) { PAD.rep[i] = now + (d1 || 320); return true; } if (now >= PAD.rep[i]) { PAD.rep[i] = now + (d2 || 70); return true; } return false; };
  if (cur.some(Boolean) || lx || ly || rx) { if (entrada !== 'pad') { entrada = 'pad'; document.body.classList.add('pad'); ajuda(); } }
  const fim = () => { PAD.ant = cur; };
  if (press(0) || press(9)) { ensureAudio(); MUS.iniciar(); }
  const modal = document.querySelector('.modal.show');
  if (modal) {
    const els = [...modal.querySelectorAll('button:not([disabled]),input')].filter(e => e.offsetParent), foco = els.includes(document.activeElement) ? document.activeElement : null;
    const vai = (dx, dy) => {
      if (!foco) { if (els[0]) els[0].focus(); return; }
      if (foco.tagName === 'INPUT' && dx) { foco.value = +foco.value + dx * 5; foco.dispatchEvent(new Event('input', { bubbles: true })); return; }
      const a = foco.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let melhor = null, md = 1e9;
      for (const e of els) { if (e === foco) continue; const r = e.getBoundingClientRect(), ex = r.left + r.width / 2 - ax, ey = r.top + r.height / 2 - ay, ao = ex * dx + ey * dy, lado = Math.abs(ex * dy) + Math.abs(ey * dx); if (ao < 6) continue; const d = ao + lado * 2.5; if (d < md) { md = d; melhor = e; } }
      if (melhor) { melhor.focus(); FX.ui('ui', .25); }
    };
    if (repete(16)) vai(0, -1); if (repete(17)) vai(0, 1); if (repete(18)) vai(-1, 0); if (repete(19)) vai(1, 0);
    if (press(0)) { if (foco) foco.click(); else if (els[0]) els[0].focus(); }
    else if (press(1)) closeModals();
    else if (press(9) && modal.id === 'mWin') $('bProx').click();
    else if ((press(4) || press(5)) && modal.id === 'mFases') { const i = NIVEIS.findIndex(n => n.id === tab); tab = NIVEIS[(i + (press(5) ? 1 : NIVEIS.length - 1)) % NIVEIS.length].id; openFases(); const b = $('lvGrid').querySelector('button'); if (b) b.focus(); }
    return fim();
  }
  if (press(9)) toggleRun();
  if (press(8)) { openFases(); return fim(); }
  if (running) { if (press(0)) toggleRun(); return fim(); }
  const tipos = Object.keys(level.bin);
  if (drag && drag.kb) {
    const v = 7.5 * Math.min(3, (dt || 16.7) / 16.7);
    drag.fx = Math.max(10, Math.min(W - 10, drag.fx + lx * Math.abs(lx) * v + (repete(15, 260, 60) ? 5 : 0) - (repete(14, 260, 60) ? 5 : 0)));
    drag.fy = Math.max(10, Math.min(H - 10, drag.fy + ly * Math.abs(ly) * v + (repete(13, 260, 60) ? 5 : 0) - (repete(12, 260, 60) ? 5 : 0)));
    const nx = snap(drag.fx), ny = snap(drag.fy); let mudou = nx !== drag.p.x || ny !== drag.p.y; drag.p.x = nx; drag.p.y = ny;
    if (repete(4, 300, 90)) { act('rotL'); mudou = true; } if (repete(5, 300, 90)) { act('rotR'); mudou = true; }
    if (rx && PARTS[drag.p.type].rot) { PAD.giro += rx * (dt || 16.7) * 0.09; const g = Math.trunc(PAD.giro); if (g) { PAD.giro -= g; drag.p.angle = normAng((drag.p.angle || 0) + g); mudou = true; } }
    if (press(2)) { act('flip'); mudou = true; }
    if (press(3) && PARTS[drag.p.type].pw) { drag.p.botao = !drag.p.botao; toast(drag.p.botao ? 'Só liga quando um botão for apertado' : 'Liga sozinha quando a máquina começa'); }
    if (mudou) { drag.ok = validAt(drag.p, drag.idx); $('selName').textContent = PARTS[drag.p.type].nome + (PARTS[drag.p.type].rot ? ` · ${drag.p.angle || 0}°` : '') + ' — X solta, Círculo cancela'; }
    if (press(0)) {
      if (drag.ok) { const d = drag; drag = null; if (d.isNew) { placed.push(d.p); sel = placed.length - 1; } else placed[d.idx] = d.p; storePlaced(); rebuildEdit(); renderBin(); updSel(); FX.ui('solta', .5); }
      else { toast('Não cabe aí — está encostando em outra peça'); FX.ui('erro', .35); }
    } else if (press(1)) { const novo = drag.isNew; drag = null; rebuildEdit(); renderBin(); updSel(); FX.ui(novo ? 'devolve' : 'ui', .3); }
    return fim();
  }
  const leva = (p, idx) => { drag = { p: Object.assign({}, p), orig: Object.assign({}, p), idx, isNew: idx < 0, kb: true, inside: true, ok: false, fx: p.x, fy: p.y }; drag.ok = validAt(drag.p, idx); rebuildEdit(idx < 0 ? undefined : idx); FX.ui('pega', .3); $('selName').textContent = PARTS[p.type].nome + ' — X solta, Círculo cancela'; };
  if (repete(12) || repete(13)) { const d = cur[13] ? 1 : -1; binFoco = ((binFoco < 0 ? (d > 0 ? -1 : 0) : binFoco) + d + tipos.length) % tipos.length; sel = -1; renderBin(); updSel(); const it = $('bin').querySelector('.foco'); if (it) it.scrollIntoView({ block: 'nearest', inline: 'nearest' }); FX.ui('ui', .25); }
  if (press(14) || press(6)) { binFoco = -1; renderBin(); ciclo(-1); } if (press(15) || press(7)) { binFoco = -1; renderBin(); ciclo(1); }
  if (press(0)) {
    if (binFoco >= 0) { const t = tipos[binFoco]; if (remaining(t) <= 0) { toast('Acabaram as peças desse tipo'); FX.ui('erro', .35); } else { const p = freeSpot(novaPeca(t)) || Object.assign(novaPeca(t), { x: W / 2, y: H / 2 }); sel = -1; leva(p, -1); } }
    else if (sel >= 0) leva(placed[sel], sel);
    else if (tipos.length) { binFoco = 0; renderBin(); }
  }
  if (sel >= 0 && !drag && (lx || ly)) leva(placed[sel], sel);
  if (press(1)) act('del');
  if (press(2)) act('flip');
  if (press(3)) { if (sel >= 0 && PARTS[placed[sel].type].pw) act('pw'); else $('bSol').click(); }
  if (repete(4, 300, 90)) act('rotL'); if (repete(5, 300, 90)) act('rotR');
  fim();
}
window.addEventListener('gamepadconnected', () => toast('Joystick ligado: X pega e solta, Start liga a máquina'));
// linha de ajuda: muda conforme o jeito de jogar
function ajuda() {
  const el = $('help'); if (!el) return;
  el.innerHTML = entrada === 'pad'
    ? 'Joystick · <kbd>↑↓</kbd> escolhem na caixa, <kbd>X</kbd> pega e solta, alavanca leva a peça, <kbd>LB</kbd>/<kbd>RB</kbd> giram, <kbd>Quadrado</kbd> espelha, <kbd>Triângulo</kbd> ⚡ ou dica, <kbd>Círculo</kbd> devolve, <kbd>LT</kbd>/<kbd>RT</kbd> trocam de peça, <kbd>Start</kbd> liga e desliga, <kbd>Select</kbd> fases.'
    : 'Clique ou arraste peças da caixa · gire pela alça amarela ou com <kbd>Q</kbd>/<kbd>E</kbd> (5°; com Shift, 1°) · setas movem a peça escolhida, <kbd>Z</kbd>/<kbd>X</kbd> trocam de peça, <kbd>1</kbd>–<kbd>9</kbd> pegam da caixa, <kbd>G</kbd> espelha, <kbd>B</kbd> ⚡, <kbd>D</kbd> dica, <kbd>M</kbd> música, <kbd>F</kbd> tela cheia, <kbd>Espaço</kbd> liga e desliga. Peças sem contorno são da fase e não se mexem.';
}
ajuda();

let toastT = 0;
function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1800); }

function fromHash() {
  const h = location.hash.slice(1);
  if (h === 'livre') return loadLevel(-1);
  const m = /^fase-(\d+)$/.exec(h);
  if (m && +m[1] >= 1 && +m[1] <= LEVELS.length) return loadLevel(+m[1] - 1);
  const firstOpen = LEVELS.findIndex((_, i) => !save.done.includes(i));
  loadLevel(firstOpen < 0 ? 0 : firstOpen);
}
window.addEventListener('hashchange', fromHash);
fromHash();
requestAnimationFrame(frame);
if (document.fonts) { document.fonts.ready.then(() => { renderBin(); layerKey = null; }); Promise.all(['30px "Patrick Hand"', '28px Bangers'].map(f => document.fonts.load(f).catch(() => {}))).then(() => { layerKey = null; }); }
window.addEventListener('resize', () => { layerKey = null; });
window.__mm = { get sim() { return sim; }, get placed() { return placed; }, set placed(v) { placed = v; rebuildEdit(); renderBin(); }, get sel() { return sel; }, get drag() { return drag; }, get level() { return level; }, get running() { return running; }, alca() { return sel >= 0 ? handleOf(placed[sel]) : null; }, startRun, stopRun, loadLevel, get AC() { return AC; }, SOM, MUS, FX, save };
}
