/* Porta Certa — joystick e navegação por direcional/setas.
 *
 * No tabuleiro: Direcional ou analógico esquerdo escolhe o bloco; X segura (e
 * então o direcional desliza) — vale segurar o X apertado ou tocar nele;
 * analógico direito desliza direto o bloco escolhido. LB/RB bloco anterior/próximo,
 * Quadrado desfaz, Triângulo dica, Select reinicia, Start pausa, Círculo solta/volta.
 * Nos menus: Direcional/analógico anda pelos botões, X confirma, Círculo volta,
 * LB/RB pulam de capítulo no mapa.
 * Índices (padrão do navegador): 0 X, 1 Círculo, 2 Quadrado, 3 Triângulo, 4 LB, 5 RB,
 * 6 LT, 7 RT, 8 Select, 9 Start, 12–15 Direcional.
 */
(function () {
  'use strict';
  const PC = (window.PC = window.PC || {});
  const DEAD = 0.5, FREE = 0.32, FIRST = 380, REPEAT = 130;
  let prev = [], raf = 0, on = false, grab = null, stick = { l: null, r: null }, rep = { dir: null, t: 0 }, lastDir = 0, name = '';

  /* ---------- navegação espacial nos menus ---------- */
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  function rootEl() {
    const ad = document.querySelector('.ad-sim'); if (ad) return ad;
    const m = PC.UI.topModal(); if (m) return m.el;
    return document.querySelector('#scr-' + PC.UI.current);
  }
  const items = (root) => Array.from(root.querySelectorAll('button, select, input, [tabindex="0"]')).filter((e) => !e.disabled && e.tabIndex >= 0 && e.id !== 'board-focus' && shown(e));
  function focus(e) { document.body.classList.add('keys'); e.focus({ preventScroll: true }); if (e.closest('.scroll')) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  function first(root) { return root.querySelector('[data-autofocus]') || root.querySelector('.node.current') || items(root).find((e) => !e.matches('[data-back]')) || items(root)[0]; }
  function navigate(dir) {
    const root = rootEl(); if (!root) return false;
    const L = items(root), a = document.activeElement; if (!L.length) return false;
    if (!L.includes(a)) { focus(first(root)); return true; }
    if ((dir === 'left' || dir === 'right') && change(a, dir === 'right' ? 1 : -1)) return true;
    const c = a.getBoundingClientRect(), x = c.left + c.width / 2, y = c.top + c.height / 2, [dx, dy] = PC.Engine.DV[dir];
    let best = null, bd = 1e9;
    for (const e of L) {
      if (e === a) continue;
      const r = e.getBoundingClientRect(), ex = r.left + r.width / 2, ey = r.top + r.height / 2;
      const along = dx ? (dx > 0 ? r.left - c.right : c.left - r.right) : dy > 0 ? r.top - c.bottom : c.top - r.bottom;
      const center = (ex - x) * dx + (ey - y) * dy; if (center <= 2 || along < -Math.min(c.height, r.height) * 0.6) continue;
      const over = dx ? Math.max(0, Math.max(r.top - c.bottom, c.top - r.bottom)) : Math.max(0, Math.max(r.left - c.right, c.left - r.right));
      const d = Math.max(0, along) + over * (dx ? 3 : 0.9) + Math.abs(dx ? ey - y : ex - x) * 0.35; if (d < bd) { bd = d; best = e; }
    }
    if (best) { focus(best); PC.Audio.play('select', 0); return true; }
    const sc = a.closest('.scroll'); if (sc && dy) sc.scrollBy({ top: dy * sc.clientHeight * 0.5, behavior: 'smooth' }); // texto sem botão: rola
    return true;
  }
  function change(e, d) {
    if (e.type === 'range') { e.value = +e.value + d * (+e.step || 0.05); e.dispatchEvent(new Event('input', { bubbles: true })); PC.Audio.play('tick', 0); return true; }
    if (e.tagName === 'SELECT') { const n = e.selectedIndex + d; if (n >= 0 && n < e.options.length) { const id = e.id; e.selectedIndex = n; e.dispatchEvent(new Event('change', { bubbles: true })); if (!document.contains(e)) { const q = document.getElementById(id); if (q) focus(q); } } return true; }
    return false;
  }
  function confirm() {
    const root = rootEl(); if (!root) return;
    const L = items(root), a = document.activeElement;
    if (!L.includes(a)) { const f = first(root); if (f) { focus(f); if (PC.UI.topModal() && !document.querySelector('.ad-sim')) f.click(); } return; }
    if (a.tagName === 'SELECT') change(a, a.selectedIndex === a.options.length - 1 ? -a.selectedIndex : 1); else a.click();
  }
  function chapter(d) {
    const box = document.querySelector('#map-scroll'), n = document.activeElement, L = n && n.dataset.l ? +n.dataset.l : PC.Storage.data.unlocked;
    const max = PC.Storage.data.unlocked, k = Math.floor((L - 1) / 20) + d; if (!box || k < 0 || k * 20 + 1 > max) return;
    const e = box.querySelector(`.node[data-l="${k * 20 + 1}"]`); if (e) { focus(e); PC.Audio.play('select', 0); }
  }
  function back() {
    const ad = document.querySelector('.ad-sim');
    if (ad) { const b = ad.querySelector('[data-a="no"]') || ad.querySelector('[data-a="done"]:not([disabled])'); if (b) b.click(); return; }
    const m = PC.UI.topModal(); if (m && m.locked) { const b = m.el.querySelector('[data-act="map"]'); if (b) b.click(); return; }
    PC.UI.back();
  }

  /* ---------- tabuleiro ---------- */
  const board = () => PC.UI.current === 'game' && !PC.UI.blocked();
  function drop() { if (grab === null) return; PC.Game.hold(null); grab = null; }
  function direction(dir) {
    if (!board()) { drop(); navigate(dir); return; }
    if (grab !== null) { grab.used = true; if (PC.Game.slideSelected(dir) === 'out') drop(); } else PC.Game.chooseDir(dir);
  }
  function press(b) {
    const g = board();
    document.body.classList.add('pad'); PC.UI.keyboardUser = true;
    if (b === 0) { if (!g) confirm(); else if (grab !== null) { drop(); } else if (PC.Game.hold(true)) grab = { used: false, t: performance.now() }; }
    else if (b === 1) { if (g && grab !== null) drop(); else back(); }
    else if (b === 9) { drop(); if (PC.UI.current === 'game' && !document.querySelector('.ad-sim')) { const m = PC.UI.topModal(); if (!m) PC.Game.pause(); else if (!m.locked) m.close(); } else confirm(); }
    else if (g) {
      if (b === 2) { drop(); PC.Game.undo(); } else if (b === 3) { drop(); PC.Game.useHint(); } else if (b === 8) { drop(); PC.Game.restart(); }
      else if (b === 4 || b === 6) { drop(); PC.Game.chooseNext(-1); } else if (b === 5 || b === 7) { drop(); PC.Game.chooseNext(1); }
    } else if (PC.UI.current === 'map' && !PC.UI.blocked()) { if (b === 4 || b === 6) chapter(-1); if (b === 5 || b === 7) chapter(1); }
  }
  function unpress(b) { if (b === 0 && grab && (grab.used || performance.now() - grab.t > 350)) drop(); } // segurando o X: soltar larga
  // analógico com histerese: não pula entre direções na diagonal
  function read(x, y, was) {
    const m = Math.hypot(x, y); if (m < (was ? FREE : DEAD)) return null;
    const ax = Math.abs(x), ay = Math.abs(y), h = was === 'left' || was === 'right', v = was === 'up' || was === 'down';
    if (h && ax > ay * 0.65) return x > 0 ? 'right' : 'left'; if (v && ay > ax * 0.65) return y > 0 ? 'down' : 'up';
    return ax > ay ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up';
  }
  function poll() {
    raf = requestAnimationFrame(poll);
    const P = navigator.getGamepads ? Array.from(navigator.getGamepads()).find((p) => p && p.connected) : null; if (!P) return;
    const now = performance.now(), B = P.buttons.map((b) => b.pressed || b.value > 0.5);
    const active = B.some(Boolean) || P.axes.slice(0, 4).some((a) => Math.abs(a) > DEAD);
    if (active) PC.Audio.unlock();
    for (let i = 0; i < B.length; i++) { if (i >= 12 && i <= 15) continue; if (B[i] && !prev[i]) press(i); if (!B[i] && prev[i]) unpress(i); }
    prev = B;
    stick.l = read(P.axes[0] || 0, P.axes[1] || 0, stick.l);
    const r = read(P.axes[2] || 0, P.axes[3] || 0, stick.r);
    if (r && r !== stick.r) { document.body.classList.add('pad'); lastDir = now; if (board()) { drop(); PC.Game.slideSelected(r); } else navigate(r); }
    stick.r = r;
    const dir = B[12] ? 'up' : B[13] ? 'down' : B[14] ? 'left' : B[15] ? 'right' : stick.l;
    if (dir !== rep.dir) { rep.dir = dir; rep.t = now + FIRST; if (dir) { document.body.classList.add('pad'); lastDir = now; direction(dir); } }
    else if (dir && now >= rep.t && grab === null) { rep.t = now + REPEAT; lastDir = now; direction(dir); } // repete na escolha e nos menus, nunca nas jogadas
  }
  function start(e) { if (e && e.gamepad) name = e.gamepad.id; if (!on) { on = true; poll(); } }
  window.addEventListener('gamepadconnected', start);
  window.addEventListener('gamepaddisconnected', () => { const any = Array.from(navigator.getGamepads ? navigator.getGamepads() : []).some((p) => p); if (!any) { cancelAnimationFrame(raf); on = false; prev = []; drop(); document.body.classList.remove('pad'); if (board()) PC.Game.pause(); } });
  window.addEventListener('pointerdown', () => document.body.classList.remove('pad', 'keys'), true);

  PC.Pad = { navigate, confirm, drop, start, back, get grabbed() { return grab !== null; }, get name() { return name; }, recent: () => performance.now() - lastDir < 90 };
})();
