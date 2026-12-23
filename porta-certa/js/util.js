/* Porta Certa — utilidades: easing, tweens, cores, ícones SVG, tela cheia. */
(function () {
  'use strict';
  const PC = (window.PC = window.PC || {});

  /* ---------- Easing ---------- */
  const Ease = {
    linear: (t) => t,
    inQuad: (t) => t * t,
    outQuad: (t) => 1 - (1 - t) * (1 - t),
    inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inCubic: (t) => t * t * t,
    inSine: (t) => 1 - Math.cos((t * Math.PI) / 2),
    outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    outElastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
    // acelera e para seco (bloco deslizando até bater)
    slide: (t) => (t < 1 ? 0.15 * t + 0.85 * t * t : 1),
  };

  /* ---------- Tweens (atualizados pelo ticker do render) ---------- */
  const active = new Set();
  const Tween = {
    to(target, props, ms, ease, onUpdate) {
      return new Promise((resolve) => {
        const from = {};
        for (const k in props) from[k] = target[k];
        const tw = { target, props, from, ms: Math.max(1, ms), t: 0, ease: ease || Ease.outQuad, onUpdate, resolve };
        active.add(tw);
      });
    },
    wait(ms) { return Tween.to({ v: 0 }, { v: 1 }, ms); },
    update(dtMs) {
      for (const tw of active) {
        tw.t += dtMs;
        const k = Math.min(1, tw.t / tw.ms), e = tw.ease(k);
        for (const p in tw.props) tw.target[p] = tw.from[p] + (tw.props[p] - tw.from[p]) * e;
        if (tw.onUpdate) tw.onUpdate(e, k);
        if (k >= 1) { active.delete(tw); tw.resolve(); }
      }
    },
    killOf(target) { for (const tw of active) if (tw.target === target) { active.delete(tw); tw.resolve(); } },
    count() { return active.size; },
  };

  /* ---------- Cores ---------- */
  function hexToRgb(h) { h = h.replace('#', ''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgbToHex(r, g, b) { return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  function mix(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
  const lighten = (c, t) => mix(c, '#ffffff', t);
  const darken = (c, t) => mix(c, '#000000', t);
  const rgba = (c, a) => { const [r, g, b] = hexToRgb(c); return `rgba(${r},${g},${b},${a})`; };
  const toNum = (c) => parseInt(c.replace('#', ''), 16);

  // 8 cores + curinga; cada uma tem um símbolo (acessível para daltônicos)
  const COLORS = [
    { hex: '#ff4d6d', glyph: 'circle' },
    { hex: '#2ed47a', glyph: 'triangle' },
    { hex: '#ffc93c', glyph: 'star' },
    { hex: '#3d8bff', glyph: 'square' },
    { hex: '#9b5de5', glyph: 'diamond' },
    { hex: '#ff8a2a', glyph: 'hexagon' },
    { hex: '#12c2c9', glyph: 'plus' },
    { hex: '#ff6fd8', glyph: 'heart' },
    { hex: '#ffffff', glyph: 'sparkle', rainbow: true },
  ];

  /* ---------- Temas por capítulo ---------- */
  const THEMES = [
    { bg: ['#3044a6', '#11143a'], glow: '#8f7bff', frame: '#8a5a3b', floor: '#2b2940' },
    { bg: ['#1f5266', '#0a1c28'], glow: '#7fe0ff', frame: '#5d6b82', floor: '#233040' },
    { bg: ['#3d77b4', '#102644'], glow: '#c4f5ff', frame: '#9dbde0', floor: '#263a57' },
    { bg: ['#4a3822', '#140f0a'], glow: '#ffd27a', frame: '#b38a3c', floor: '#2c2620' },
    { bg: ['#45246c', '#130a24'], glow: '#ff7ad9', frame: '#6b4fa1', floor: '#282040' },
    { bg: ['#1f6645', '#08201a'], glow: '#a6ff7a', frame: '#3f8a5c', floor: '#1d3229' },
    { bg: ['#6a2160', '#1a0b24'], glow: '#ffd36e', frame: '#a34f9b', floor: '#2d1f36' },
    { bg: ['#6a4220', '#200f08'], glow: '#ff9a3c', frame: '#8f5a35', floor: '#33241c' },
    { bg: ['#1a2150', '#05060f'], glow: '#6e8bff', frame: '#3b437e', floor: '#1a1d33' },
    { bg: ['#106470', '#052226'], glow: '#ff8f7a', frame: '#d0705f', floor: '#173a3d' },
    { bg: ['#6a1818', '#1a0505'], glow: '#ff5a1f', frame: '#5e3d38', floor: '#2a1c1b' },
    { bg: ['#30186a', '#05030f'], glow: '#b48cff', frame: '#4b3a8a', floor: '#1b1533' },
  ];

  /* ---------- Ícones (SVG inline, desenhados para o jogo) ---------- */
  const P = {
    pause: '<rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/>',
    play: '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/>',
    undo: '<path d="M9 7H5V3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.5 7.2A8 8 0 1 1 4 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    restart: '<path d="M20 12a8 8 0 1 1-2.6-5.9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M18 2.5v4.5h-4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    bulb: '<path d="M12 2.5a6.5 6.5 0 0 0-3.9 11.7c.6.5.9 1.1.9 1.8V17h6v-1c0-.7.3-1.3.9-1.8A6.5 6.5 0 0 0 12 2.5z"/><rect x="9" y="18.2" width="6" height="2" rx="1"/><rect x="10" y="21" width="4" height="1.6" rx=".8"/>',
    coin: '<circle cx="12" cy="12" r="9.5" fill="#ffcf3f"/><circle cx="12" cy="12" r="7" fill="#ffb21e"/><path d="M12 7.5l1.3 2.9 3.1.3-2.4 2 .8 3.1L12 14.2l-2.8 1.6.8-3.1-2.4-2 3.1-.3z" fill="#fff3c4"/>',
    star: '<path d="M12 2.8l2.75 5.75 6.3.8-4.6 4.35 1.15 6.25L12 16.9l-5.6 3.05 1.15-6.25-4.6-4.35 6.3-.8z"/>',
    gear: '<path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4 1a7.7 7.7 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.7 7.7 0 0 0 7 6.5l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-1a7.7 7.7 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.7 7.7 0 0 0 2.6-1.5l2.4 1 2-3.4zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>',
    cart: '<path d="M3 4h2.2l2.3 10.2a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.4-1.1L21 7.5H6.3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="19.5" r="1.7"/><circle cx="17" cy="19.5" r="1.7"/>',
    map: '<path d="M3 6.5l5.5-2.5 7 2.5L21 4v13.5L15.5 20l-7-2.5L3 20z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M8.5 4v13.5M15.5 6.5V20" stroke="currentColor" stroke-width="2.1"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M3 10h18M8 2.5v5M16 2.5v5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="15.5" r="2"/>',
    flame: '<path d="M12.5 2c.6 3.3-1.4 5-3 6.8C7.8 10.7 6 12.7 6 15.6 6 19.1 8.7 22 12 22s6-2.6 6-6.3c0-2.7-1.4-4.4-2.6-5.7.1 1.7-.5 3-1.7 3.6.5-3.8-.4-8.6-1.2-11.6z"/>',
    sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    music: '<path d="M9 17.5V6l10-2.5v11.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="6.5" cy="17.5" r="2.6"/><circle cx="16.5" cy="15" r="2.6"/>',
    vibrate: '<rect x="8" y="3" width="8" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M4.5 8v8M19.5 8v8M2 10.5v3M22 10.5v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
    back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    ad: '<rect x="2.5" y="5" width="19" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 9v6l5-3z"/>',
    crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z"/>',
    gift: '<rect x="3.5" y="9" width="17" height="4" rx="1"/><rect x="5" y="13" width="14" height="8" rx="1.2"/><path d="M12 9v12" stroke="#0003" stroke-width="2"/><path d="M12 9c-1-3-5-5-6-2.5S9 9 12 9zm0 0c1-3 5-5 6-2.5S15 9 12 9z"/>',
    skip: '<path d="M5 5.5v13l9-6.5z"/><rect x="16" y="5" width="3" height="14" rx="1.2"/>',
    noads: '<rect x="2.5" y="5" width="19" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 9v6l5-3z"/><path d="M3 21L21 3" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    fullscreen: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    globe: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    motion: '<path d="M3 12h4l2-5 4 10 2-5h6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
    chest: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M3 11c0-4 4-6.5 9-6.5s9 2.5 9 6.5z" opacity=".8"/><rect x="10.5" y="11" width="3" height="4" rx="1" fill="#fff8"/>',
  };
  function icon(name, cls) {
    return `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${P[name] || ''}</svg>`;
  }

  /* ---------- Tela cheia (tecla F em qualquer tela) ---------- */
  function toggleFullscreen() {
    try {
      const d = document;
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else { const el = d.documentElement; (el.requestFullscreen || el.webkitRequestFullscreen).call(el); }
    } catch (e) { /* navegador sem suporte */ }
  }

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = (n) => n.toLocaleString(PC.I18n ? PC.I18n.locale() : 'pt-BR');

  PC.Util = { Ease, Tween, hexToRgb, rgbToHex, mix, lighten, darken, rgba, toNum, COLORS, THEMES, icon, toggleFullscreen, $, $$, el, clamp, fmt };
})();
