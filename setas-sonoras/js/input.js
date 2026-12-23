/* Setas Sonoras (EN: Arrowtone) — Lutz Lab
 * input.js: joystick e navegação por foco (joystick e teclado) em todas as telas e janelas.
 * Botões (índice da Gamepad API): X 0, Círculo 1, Quadrado 2, Triângulo 3, LB 4, RB 5, LT 6, RT 7, Select 8, Start 9, direcional 12–15.
 * Na fase: direcional/analógico levam o cursor à próxima seta naquele lado; LB/RB percorrem todas; X solta; Triângulo dica;
 * Start ou Círculo pausa; Select recomeça. Nos menus: X confirma, Círculo volta, LB/RB trocam de mundo no mapa.
 */
(function (SS) {
  'use strict';
  const UI = SS.UI, G = SS.Game, I = { pad: false };
  const ant = {}; let dir = null, tRep = 0, eixo = null;
  const visivel = e => !e.disabled && e.offsetParent !== null && e.getClientRects().length > 0;
  const raiz = () => document.getElementById(UI.modalOpen ? 'modalCard' : UI.screen);
  const focaveis = () => [...raiz().querySelectorAll('button, input, select')].filter(visivel);
  function focar(e) { if (!e) return; e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  function usar(tipo) { UI.keyboardUser = true; I.pad = tipo === 'pad'; const c = document.documentElement.classList; c.add('nav'); c.toggle('pad', I.pad); }
  I.toque = function () { UI.keyboardUser = false; I.pad = false; document.documentElement.classList.remove('nav', 'pad'); };
  /** Leva o foco ao elemento mais próximo naquele lado. Em barras e listas, esquerda/direita mudam o valor. */
  I.navegar = function (dx, dy) {
    const L = focaveis(), a = document.activeElement; if (!L.length) return;
    if (!L.includes(a)) { focar(raiz().querySelector('.btn.primary:not([disabled]), .lv.cur, .wcard.sel') || L[0]); return; }
    if (dx && a.type === 'range') { a.value = +a.value + dx * +a.step; a.dispatchEvent(new Event('input')); a.dispatchEvent(new Event('change')); return; }
    if (dx && a.tagName === 'SELECT') { mudar(a, dx); return; }
    const r = a.getBoundingClientRect(); let m = null, mb = 1e9;
    for (const e of L) {
      if (e === a) continue; const q = e.getBoundingClientRect();
      const d = dx ? (dx > 0 ? q.left - r.right : r.left - q.right) : (dy > 0 ? q.top - r.bottom : r.top - q.bottom); if (d < -4) continue;   // tem de estar mesmo daquele lado
      const cruz = dx ? Math.max(0, q.top - r.bottom, r.top - q.bottom) : Math.max(0, q.left - r.right, r.left - q.right);
      const meio = dx ? Math.abs(q.top + q.bottom - r.top - r.bottom) / 2 : Math.abs(q.left + q.right - r.left - r.right) / 2;
      if (dx && cruz > 0) continue; const s = Math.max(0, d) + cruz * 2 + meio * 0.3; if (s < mb) { mb = s; m = e; }
    }
    if (m) focar(m);
  };
  function mudar(sel, dx) { sel.selectedIndex = (sel.selectedIndex + dx + sel.options.length) % sel.options.length; refocar(sel, () => sel.dispatchEvent(new Event('change'))); }
  // telas que se redesenham ao clicar (loja, ajustes, mapa) perdem o foco: volta para o mesmo botão
  function refocar(e, f) {
    const at = e.id ? '#' + e.id : (k => k ? `[${k.name}="${k.value}"]` : null)([...e.attributes].find(x => /^data-/.test(x.name))); f();
    const volta = () => { if (!UI.keyboardUser || UI.screen === 'splash' || focaveis().includes(document.activeElement)) return; const r = raiz(); focar((at && r.querySelector(at + ':not([disabled])')) || focaveis()[0]); };
    volta(); setTimeout(volta, 80);   // de novo depois: algumas telas se redesenham só depois de uma promessa
  }
  I.ativar = function () {
    const a = document.activeElement; if (!focaveis().includes(a)) { I.navegar(0, 1); return; }
    if (a.tagName === 'SELECT') mudar(a, 1); else if (a.type !== 'range') refocar(a, () => a.click());
  };
  I.voltar = function () { const a = UI.modalOpen || (UI.screen !== 'menu' && UI.screen !== 'play'); if (a) SS.Audio.sfx('volta'); UI.escape(); };
  I.mundo = function (d) { if (UI.screen !== 'map' || UI.modalOpen) return false; const n = SS.WORLDS.length; document.querySelector(`#worlds [data-w="${(UI.mapWorld + d + n) % n}"]`).click(); return true; };
  I.mover = function (dx, dy) { if (UI.screen === 'play' && !UI.modalOpen) G.moveCursor(dx, dy); else I.navegar(dx, dy); };
  I.usar = usar;

  function botao(k) {
    usar('pad'); SS.Audio.unlock();
    if (UI.screen === 'splash') { document.getElementById('splash').click(); return; }
    const jogo = UI.screen === 'play' && !UI.modalOpen;
    if (k === 0) jogo ? G.tapCursor() : I.ativar();
    else if (k === 1) I.voltar();
    else if (k === 3 && jogo) UI.hintPressed();
    else if (k === 4 || k === 5) { const d = k === 4 ? -1 : 1; if (jogo) G.cicloCursor(d); else I.mundo(d); }
    else if (k === 8 && jogo) UI.recomecar();
    else if (k === 9) { if (UI.screen === 'play') UI.escape(); else if (UI.screen === 'menu' && !UI.modalOpen) document.getElementById('bPlay').click(); }
  }
  /** Lido a cada quadro. */
  I.ler = function (dt) {
    if (!navigator.getGamepads) return; let pads; try { pads = navigator.getGamepads(); } catch (e) { return; }
    let d = null, viu = false;
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i]; if (!p || !p.connected) continue; viu = true;
      for (let k = 0; k < 10; k++) { const on = !!(p.buttons[k] && p.buttons[k].pressed), id = i * 32 + k; if (on && !ant[id]) { ant[id] = true; botao(k); } else if (!on) ant[id] = false; }
      const b = k => p.buttons[k] && p.buttons[k].pressed; if (b(12)) d = 'c'; else if (b(13)) d = 'b'; else if (b(14)) d = 'e'; else if (b(15)) d = 'd';
      if (!d) { // analógico esquerdo: zona morta radial e folga para não pular entre direções
        const x = p.axes[0] || 0, y = p.axes[1] || 0, m = Math.hypot(x, y); if (m < (eixo ? 0.3 : 0.5)) eixo = null; else { const ax = Math.abs(x), ay = Math.abs(y), h = eixo && (eixo === 'e' || eixo === 'd'); eixo = ax * (h ? 1.35 : 1) > ay * (h === false ? 1.35 : 1) ? (x < 0 ? 'e' : 'd') : (y < 0 ? 'c' : 'b'); } d = eixo;
      }
      if (d) break;
    }
    if (!viu) { dir = null; return; }
    if (d !== dir) { dir = d; tRep = 0.34; if (d) andar(d); } else if (d) { tRep -= dt; if (tRep <= 0) { tRep = 0.12; andar(d); } }
  };
  function andar(d) { usar('pad'); if (UI.screen === 'splash') return; I.mover(d === 'e' ? -1 : d === 'd' ? 1 : 0, d === 'c' ? -1 : d === 'b' ? 1 : 0); }
  SS.Input = I;
})(window.SS);
