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
        sfx(ev.type, ev.v);
        if (ev.type !== 'toc' || ev.v > 0.35) spawn(ev.type === 'cama' ? 'toc' : ev.type, ev.x, ev.y, ev.v);
      }
      sim.st.fx.length = 0;
    }
    if (sim.st.won && !winShown && sim.st.t - sim.st.wonAt > 50) { winShown = true; onWin(); }
  }
  render();
}

// ---------- vitória e fases ----------
function onWin() {
  if (level.livre) return;
  sfx('vitoria'); MUS.abaixar(3); spawn('confete');
  if (!save.done.includes(li)) { save.done.push(li); persist(); }
  const used = placed.length;
  const nv = NIVEIS.find(n => n.id === level.nivel), fimNivel = !LEVELS[li + 1] || LEVELS[li + 1].nivel !== level.nivel;
  $('winTxt').textContent = `Você resolveu "${level.nome}" usando ${used} ${used === 1 ? 'peça' : 'peças'}` + (tries > 1 ? ` em ${tries} tentativas.` : ' na primeira tentativa!') + (li === LEVELS.length - 1 ? ' Era a última fase — agora é com o modo livre!' : fimNivel ? ` Nível ${nv.nome} completo!` : '');
  $('bProx').textContent = li === LEVELS.length - 1 ? 'Modo livre ▶' : 'Próxima ▶';
  $('mWin').classList.add('show'); $('bProx').focus();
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
    b.append(s1, s2); b.addEventListener('click', () => { tab = n.id; openFases(); }); tabs.append(b);
  });
  const gEl = $('lvGrid'); gEl.innerHTML = '';
  LEVELS.forEach((L, i) => {
    if (L.nivel !== tab) return;
    const b = document.createElement('button'); if (save.done.includes(i)) b.classList.add('ok'); if (i === li && !level.livre) b.classList.add('cur');
    const h = document.createElement('b'); h.textContent = 'Fase ' + (i + 1);
    const s = document.createElement('span'); s.textContent = L.nome;
    b.append(h, s); b.addEventListener('click', () => { closeModals(); loadLevel(i); }); gEl.append(b);
  });
  $('mFases').classList.add('show');
}
function closeModals() { document.querySelectorAll('.modal').forEach(m => m.classList.remove('show')); }
$('bFases').addEventListener('click', openFases);
$('bFecharF').addEventListener('click', closeModals);
document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', (e) => { if (e.target === m) closeModals(); }));
$('bLivre').addEventListener('click', () => loadLevel(-1));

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
window.__mm = { get sim() { return sim; }, get placed() { return placed; }, set placed(v) { placed = v; rebuildEdit(); renderBin(); }, startRun, stopRun, loadLevel, get AC() { return AC; } };
}
