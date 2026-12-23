/* Porta Certa — cena em WebGL com PixiJS 7.4.2.
 * Camadas: fundo (gradiente + luzes "bokeh") > decoração do menu > tabuleiro
 * (bandeja, portas, piso mascarado com sombras e blocos) > efeitos > confete.
 * Os blocos têm "juice": esticam ao deslizar, achatam ao bater (mola),
 * empurram de leve o vizinho, a tela treme pouco nas batidas fortes,
 * faíscas na porta, confete ao limpar a fase. Tudo respeita
 * prefers-reduced-motion (ou o ajuste do jogo).
 */
(function () {
  'use strict';
  const PC = (window.PC = window.PC || {});
  const U = PC.Util, T = PC.Tex, E = PC.Engine;

  let app = null, RES = 1;
  let lightLayer, moteLayer, bgLayer, bokehLayer, decorLayer, boardRoot, trayLayer, doorLayer, floor, floorMask, pillarLayer, shadowLayer, blockLayer, hintLayer, fxLayer, topLayer;
  let bgSprite = null, themeIdx = 0;
  let level = null, cell = 48, material = 'toy';
  let views = new Map(); // id -> view
  let doorViews = [];
  let particles = [];
  let bokeh = [];
  let decor = [];
  let area = { top: 90, bottom: 120 };
  let reduced = false;
  let shakeT = 0, shakeAmp = 0;
  let time = 0;
  let selected = null, selView = null;
  let hint = null, hand = null;
  let lastState = null;
  let boardBase = { x: 0, y: 0 };
  let lastTrayKey = '';

  const ADD = () => PIXI.BLEND_MODES.ADD;
  function spr(texObj, anchor) {
    const s = new PIXI.Sprite(texObj.tex);
    s.scale.set(1 / RES);
    if (anchor !== undefined) s.anchor.set(anchor);
    return s;
  }
  const colorHex = (c) => (U.COLORS[c] ? U.COLORS[c].hex : '#ffffff');

  /* ---------- inicialização ---------- */
  function init(parent) {
    RES = Math.min(2, window.devicePixelRatio || 1);
    app = new PIXI.Application({
      resizeTo: window, antialias: RES < 1.5, // em tela densa as bordas já saem lisas backgroundColor: 0x0f1530,
      resolution: RES, autoDensity: true, powerPreference: 'high-performance',
    });
    app.view.id = 'stage';
    app.view.setAttribute('aria-hidden', 'true');
    parent.appendChild(app.view);

    bgLayer = new PIXI.Container();
    bokehLayer = new PIXI.Container(); moteLayer = new PIXI.Container();
    decorLayer = new PIXI.Container();
    boardRoot = new PIXI.Container();
    fxLayer = new PIXI.Container();
    topLayer = new PIXI.Container();
    app.stage.addChild(bgLayer, bokehLayer, moteLayer, decorLayer, boardRoot, fxLayer, topLayer);

    trayLayer = new PIXI.Container();
    doorLayer = new PIXI.Container();
    floor = new PIXI.Container();
    pillarLayer = new PIXI.Container();
    shadowLayer = new PIXI.Container(); lightLayer = new PIXI.Container();
    blockLayer = new PIXI.Container();
    hintLayer = new PIXI.Container();
    floorMask = new PIXI.Graphics();
    floor.addChild(lightLayer, pillarLayer, shadowLayer, blockLayer, floorMask);
    floor.mask = floorMask;
    boardRoot.addChild(trayLayer, floor, doorLayer, hintLayer);

    setTheme(0, true);
    makeBokeh();
    app.ticker.maxFPS = 0; app.ticker.add(update);
    window.addEventListener('resize', () => setTimeout(onResize, 30));
    return app;
  }

  /* ---------- fundo ---------- */
  function bgTexture(theme) {
    const w = Math.ceil(window.innerWidth / 2), h = Math.ceil(window.innerHeight / 2);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, theme.bg[0]); g.addColorStop(1, theme.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const r1 = ctx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, Math.max(w, h) * 0.6);
    r1.addColorStop(0, U.rgba(theme.glow, 0.28)); r1.addColorStop(1, U.rgba(theme.glow, 0));
    ctx.fillStyle = r1; ctx.fillRect(0, 0, w, h);
    const r2 = ctx.createRadialGradient(w * 0.1, h * 0.05, 0, w * 0.1, h * 0.05, w * 0.7);
    r2.addColorStop(0, 'rgba(255,255,255,.10)'); r2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = r2; ctx.fillRect(0, 0, w, h);
    // vinheta
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    // grão fino
    const rng = E.makeRng('grain');
    for (let i = 0; i < (w * h) / 40; i++) { ctx.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.04)'; ctx.fillRect(rng() * w, rng() * h, 1, 1); }
    return PIXI.Texture.from(c);
  }
  function setTheme(idx, instant) {
    themeIdx = ((idx % U.THEMES.length) + U.THEMES.length) % U.THEMES.length;
    const theme = U.THEMES[themeIdx];
    const s = new PIXI.Sprite(bgTexture(theme));
    s.width = app.screen.width; s.height = app.screen.height;
    s.alpha = instant ? 1 : 0;
    bgLayer.addChild(s);
    const old = bgSprite; bgSprite = s;
    if (instant) { if (old) { bgLayer.removeChild(old); old.destroy(true); } }
    else U.Tween.to(s, { alpha: 1 }, 600, U.Ease.inOutQuad).then(() => { if (old) { bgLayer.removeChild(old); old.destroy(true); } });
    const glow = U.toNum(theme.glow);
    setMotes(themeIdx);
    bokeh.forEach((b, i) => (b.s.tint = i % 3 ? glow : 0xffffff));
  }
  /* fundo vivo, um por capítulo: [quantos, vx, vy (alturas/s), balanço, tamanho, brilho, pisca, cores] */
  const AIR = [
    [16, 0.004, -0.012, 14, 7, 0.4, 0.3, ['#ffd9a0', '#ffffff']],     // Oficina: serragem na luz
    [14, 0.006, -0.008, 10, 6, 0.32, 0.3, ['#c8e6ff']],               // Pilares: poeira de pedra
    [26, 0.006, 0.05, 22, 8, 0.6, 0.1, ['#ffffff', '#dff4ff']],       // Geleira: neve
    [16, 0, -0.01, 6, 6, 0.6, 0.9, ['#ffd27a', '#fff2c0']],           // Cofre: reflexos de ouro
    [18, 0.06, 0, 5, 6, 0.4, 0.2, ['#ff9be4', '#ffffff']],            // Mão Única: tudo vai para um lado
    [16, 0.004, -0.006, 34, 10, 0.75, 1, ['#b6ff7a', '#e8ffb0']],     // Camaleão: vaga-lumes
    [20, 0.003, -0.02, 16, 8, 0.55, 0.4, ['#ff7f9a', '#ffd36e', '#7af0b0', '#7ab8ff', '#d79bff']], // Arco-Íris
    [14, 0.01, -0.012, 12, 7, 0.4, 0.4, ['#ffb070']],                 // Portões: poeira quente
    [30, 0, 0, 0, 5, 0.75, 1, ['#ffffff', '#b8c8ff']],                // Noite: estrelas
    [20, 0, -0.045, 12, 9, 0.42, 0.2, ['#bff6ff', '#ffffff']],        // Recife: bolhas
    [24, 0.006, -0.08, 22, 7, 0.8, 0.6, ['#ff8a3c', '#ffc46b']],      // Vulcão: brasas
    [32, 0.002, -0.002, 2, 5, 0.8, 0.9, ['#ffffff', '#c9b0ff']],      // Cosmos: estrelas à deriva
  ];
  let motes = [], air = AIR[0];
  function setMotes(i) {
    air = AIR[i % AIR.length]; const n = quality > 1 ? 0 : quality ? air[0] >> 1 : air[0], tx = T.spark().tex;
    while (motes.length > n) motes.pop().s.destroy();
    while (motes.length < n) { const s = new PIXI.Sprite(tx); s.anchor.set(0.5); s.blendMode = ADD(); moteLayer.addChild(s); motes.push({ s, x: Math.random(), y: Math.random(), k: 0.5 + Math.random(), ph: Math.random() * 6.28 }); }
    motes.forEach((m, j) => { m.s.tint = U.toNum(air[7][j % air[7].length]); });
  }
  /* celular fraco: se o quadro médio passar de 21 ms, baixa a resolução e corta enfeites (nunca sobe de volta) */
  let quality = 0, qLock = false, qSum = 0, qN = 0;
  function watch(ms) {
    if (qLock || quality > 1 || document.hidden || ms > 250) return;
    qSum += ms; if (++qN < 90) return;
    const avg = qSum / qN; qSum = qN = 0; if (avg < 21) return;
    quality++; app.renderer.resolution = quality === 1 ? Math.min(RES, 1.5) : 1; app.renderer.resize(app.screen.width, app.screen.height);
    setMotes(themeIdx); bokeh.splice(quality === 1 ? 8 : 4).forEach((b) => b.s.destroy()); document.body.classList.add('low');
  }
  function makeBokeh() {
    const tx = T.glow(128, '#ffffff');
    for (let i = 0; i < 16; i++) {
      const s = new PIXI.Sprite(tx.tex); s.anchor.set(0.5); s.blendMode = ADD();
      const b = { s, x: Math.random(), y: Math.random(), sp: 0.004 + Math.random() * 0.01, size: 30 + Math.random() * 120, ph: Math.random() * 6.28, a: 0.05 + Math.random() * 0.12 };
      bokeh.push(b); bokehLayer.addChild(s);
    }
    setTheme(themeIdx, true);
  }

  /* ---------- decoração do menu (blocos flutuando) ---------- */
  function setDecor(on) {
    if (on && decor.length) return;
    if (!on) { decor.forEach((d) => { U.Tween.to(d.s, { alpha: 0 }, 300).then(() => d.s.destroy()); }); decor = []; return; }
    const W = app.screen.width, H = app.screen.height, c = Math.round(Math.min(W, H) * 0.16);
    const spots = [[0.1, 0.17, 1, 1], [0.93, 0.21, 1, 2], [-0.03, 0.47, 2, 1], [1.0, 0.6, 1, 1], [0.08, 0.9, 1, 1], [0.9, 0.93, 2, 1], [0.5, 1.03, 1, 1]];
    spots.forEach(([px, py, w, h], i) => {
      const t = T.block(w, h, Math.round(c * RES), i % 8, material);
      const sh = T.shadow(w, h, Math.round(c * RES));
      const ctn = new PIXI.Container();
      const shadow = spr(sh); shadow.x = -w * c / 2 - sh.pad / RES; shadow.y = -h * c / 2 - sh.pad / RES + c * 0.15; shadow.alpha = 0.6;
      const body = spr(t); body.x = -w * c / 2; body.y = -h * c / 2;
      ctn.addChild(shadow, body);
      ctn.x = px * W; ctn.y = py * H; ctn.alpha = 0; ctn.rotation = (i % 2 ? 1 : -1) * 0.18;
      decorLayer.addChild(ctn);
      decor.push({ s: ctn, bx: px, by: py, ph: i * 1.3, rot: ctn.rotation });
      U.Tween.to(ctn, { alpha: 0.95 }, 500 + i * 80);
    });
  }

  /* ---------- tabuleiro ---------- */
  function computeCell(lvl) {
    const W = app.screen.width, H = app.screen.height;
    const availW = W - 24, availH = H - area.top - area.bottom - 16;
    const c = Math.floor(Math.min(availW / (lvl.cols + 0.84 + 0.1), availH / (lvl.rows + 0.84 + 0.35), 92));
    return Math.max(24, c);
  }

  function buildBoard(lvl, state, opts) {
    opts = opts || {};
    level = lvl; lastState = state;
    material = opts.material || material;
    clearBoard(true);
    const trayKey = (lvl.daily || lvl.number) + '|' + themeIdx;
    if (trayKey !== lastTrayKey) { T.clear('t|'); lastTrayKey = trayKey; }
    const newCell = computeCell(lvl);
    if (newCell !== cell) { T.clear('b|'); T.clear('s|'); T.clear('i|'); T.clear('a|'); T.clear('sel|'); T.clear('pl|'); T.clear('db|'); }
    cell = newCell;
    const pc = Math.round(cell * RES);
    const theme = U.THEMES[themeIdx];

    // bandeja
    const trayT = T.tray(lvl, pc, theme, trayKey);
    const meta = trayT.meta;
    const tray = spr(trayT);
    const f = meta.frame / RES;
    tray.x = -meta.pad / RES - f; tray.y = -meta.pad / RES - f;
    trayLayer.addChild(tray);

    floorMask.clear(); floorMask.beginFill(0xffffff); floorMask.drawRect(0, -2, lvl.cols * cell, lvl.rows * cell + 2); floorMask.endFill();

    // pilares
    for (const p of lvl.pillars) {
      const x = p % lvl.cols, y = Math.floor(p / lvl.cols);
      const shT = T.shadow(1, 1, pc), sh = spr(shT); sh.x = x * cell - shT.pad / RES; sh.y = y * cell - shT.pad / RES; sh.alpha = 0.7;
      const s = spr(T.pillar(pc)); s.x = x * cell; s.y = y * cell;
      pillarLayer.addChild(sh, s);
    }

    // portas
    doorViews = lvl.doors.map((d, i) => makeDoor(d, i, f, pc));

    // blocos
    for (const b of state.blocks) if (b.alive) views.set(b.id, makeBlockView(b, pc));

    layout();
    updateStatus(state, true);
    if (opts.animateIn) introAnim();
  }

  function makeDoor(d, i, f, pc) {
    const ctn = new PIXI.Container();
    const along = d.L * cell - cell * 0.22, thick = Math.max(6, f * 0.42);
    const bar = new PIXI.Sprite(T.doorBar(Math.round(along * RES), Math.round(thick * RES)).tex);
    bar.scale.set(1 / RES); bar.anchor.set(0.5);
    const glow = new PIXI.Sprite(T.glow(128, '#ffffff').tex); glow.anchor.set(0.5); glow.blendMode = ADD();
    glow.width = along * 1.5; glow.height = cell * 1.3; glow.alpha = 0.55;
    const gsz = Math.round(cell * 0.24 * RES);
    const glyph = new PIXI.Sprite(T.glyph(d.c, gsz).tex); glyph.anchor.set(0.5); glyph.scale.set(1 / RES);
    // medalhão com o símbolo da cor (acessível para daltônicos)
    const medal = new PIXI.Graphics();
    medal.beginFill(0x000000, 0.35).drawCircle(0, cell * 0.025, cell * 0.175).endFill();
    medal.beginFill(0x161a33).lineStyle(Math.max(2, cell * 0.035), 0xffffff, 0.95).drawCircle(0, 0, cell * 0.16).endFill();
    const chevs = [];
    const chT = T.chevron(Math.round(cell * 0.26 * RES));
    for (let k = 0; k < 2; k++) { const c = new PIXI.Sprite(chT.tex); c.anchor.set(0.5); c.scale.set(1 / RES); c.alpha = 0; chevs.push(c); }
    ctn.addChild(glow, ...chevs, bar, medal, glyph);
    // posição/rotação: barra ao longo da borda, no meio da moldura
    const cx = d.e % 2 === 0 ? (d.s + d.L / 2) * cell : d.e === 1 ? level.cols * cell + f * 0.5 : -f * 0.5;
    const cy = d.e % 2 === 1 ? (d.s + d.L / 2) * cell : d.e === 2 ? level.rows * cell + f * 0.45 : -f * 0.5;
    ctn.x = cx; ctn.y = cy;
    const light = new PIXI.Sprite(T.doorLight().tex); light.anchor.set(0.5, 0); light.blendMode = ADD();
    light.width = d.L * cell * 1.06; light.height = cell * 1.5; light.rotation = [0, Math.PI / 2, Math.PI, -Math.PI / 2][d.e];
    light.x = d.e % 2 === 0 ? cx : d.e === 1 ? level.cols * cell : 0; light.y = d.e % 2 === 1 ? cy : d.e === 2 ? level.rows * cell : 0; lightLayer.addChild(light);
    if (d.e % 2 === 1) { bar.rotation = Math.PI / 2; glow.rotation = Math.PI / 2; }
    chevs.forEach((c) => (c.rotation = [0, Math.PI / 2, Math.PI, -Math.PI / 2][d.e]));
    // contador do portão
    let gateText = null, gateBg = null;
    if (d.need) {
      gateBg = new PIXI.Graphics(); gateBg.beginFill(0x111522, 0.92).lineStyle(2, 0xffffff, 0.85).drawCircle(0, 0, cell * 0.2).endFill();
      gateText = new PIXI.Text(String(d.need), { fontFamily: 'system-ui, sans-serif', fontWeight: '900', fontSize: Math.round(cell * 0.24), fill: 0xffffff });
      gateText.anchor.set(0.5); gateText.resolution = RES * 1.5;
      const off = d.e % 2 === 0 ? [along / 2 + cell * 0.05, 0] : [0, along / 2 + cell * 0.05];
      gateBg.x = gateText.x = off[0] * 0; gateBg.y = gateText.y = 0;
      ctn.addChild(gateBg, gateText);
    }
    // indicador da próxima cor (porta camaleão)
    let nextDot = null;
    if (d.cycle) {
      nextDot = new PIXI.Graphics(); ctn.addChild(nextDot);
      const o = d.e % 2 === 0 ? [along / 2 - cell * 0.02, 0] : [0, along / 2 - cell * 0.02];
      nextDot.x = o[0]; nextDot.y = o[1];
    }
    doorLayer.addChild(ctn);
    return { d, ctn, light, wantA: 0, bar, glow, glyph, medal, chevs, gateText, gateBg, nextDot, flash: 0, color: -1, open: true, ph: i * 0.7, pc, gsz };
  }

  function makeBlockView(b, pc) {
    const c = new PIXI.Container();
    const W = b.w * cell, H = b.h * cell;
    const body = spr(T.block(b.w, b.h, pc, b.c, material));
    body.x = -W / 2; body.y = -H / 2;
    c.addChild(body);
    const shT = T.shadow(b.w, b.h, pc);
    const shadow = spr(shT); shadow.alpha = 0.75;
    const v = { id: b.id, b: { ...b }, c, body, shadow, shPad: shT.pad / RES, W, H, x: 0, y: 0, anim: null, sq: 0, sqv: 0, axis: 'x', ox: 0, oy: 0, ovx: 0, ovy: 0, drag: { x: 0, y: 0 }, lag: { x: 0, y: 0 }, tau: 34, lift: 0, held: false, ice: null, iceText: null, lock: null, key: null, axisS: null, iceVal: 0, locked: false };
    if (b.ice) {
      v.ice = spr(T.ice(b.w, b.h, pc)); v.ice.x = -W / 2; v.ice.y = -H / 2;
      v.iceText = new PIXI.Text(String(b.ice), { fontFamily: 'system-ui, sans-serif', fontWeight: '900', fontSize: Math.round(cell * 0.27), fill: 0x1d5f8f });
      v.iceText.anchor.set(0.5); v.iceText.resolution = RES * 1.5;
      v.iceBadge = new PIXI.Graphics();
      v.iceBadge.beginFill(0xffffff).lineStyle(Math.max(2, cell * 0.035), 0x5bb8e8).drawCircle(0, 0, cell * 0.17).endFill();
      v.iceBadge.x = v.iceText.x = -W / 2 + cell * 0.26; v.iceBadge.y = v.iceText.y = -H / 2 + cell * 0.25;
      c.addChild(v.ice, v.iceBadge, v.iceText);
    }
    if (b.axis) { v.axisS = spr(T.axis(b.w, b.h, pc, b.axis)); v.axisS.x = -W / 2; v.axisS.y = -H / 2; v.axisS.alpha = 0.9; c.addChild(v.axisS); }
    if (b.lock) {
      const s = Math.round(cell * 0.62 * RES);
      v.lockDim = new PIXI.Graphics(); v.lockDim.beginFill(0x000000, 0.28).drawRoundedRect(-W / 2 + cell * 0.055, -H / 2 + cell * 0.055, W - cell * 0.11, H - cell * 0.11 - cell * 0.12, cell * 0.2).endFill();
      v.lock = spr(T.padlock(s), 0.5); v.lock.y = -cell * 0.06;
      c.addChild(v.lockDim, v.lock);
    }
    if (b.key) { const s = Math.round(cell * 0.44 * RES); v.key = spr(T.key(s), 0.5); v.key.x = W / 2 - cell * 0.24; v.key.y = -H / 2 + cell * 0.22; c.addChild(v.key); }
    shadowLayer.addChild(shadow);
    blockLayer.addChild(c);
    setViewPos(v, b.x, b.y);
    return v;
  }
  function setViewPos(v, gx, gy) { v.x = (gx + v.b.w / 2) * cell; v.y = (gy + v.b.h / 2) * cell; }

  function layout() {
    if (!level) return;
    const f = cell * 0.42;
    const W = level.cols * cell + 2 * f, H = level.rows * cell + 2 * f + cell * 0.22;
    const availH = app.screen.height - area.top - area.bottom;
    boardBase.x = Math.round((app.screen.width - W) / 2 + f);
    boardBase.y = Math.round(area.top + Math.max(0, (availH - H) / 2) + f);
    boardRoot.x = boardBase.x; boardRoot.y = boardBase.y;
  }

  function onResize() {
    if (!app) return;
    if (bgSprite) { bgSprite.width = app.screen.width; bgSprite.height = app.screen.height; }
    if (level && lastState) {
      const nc = computeCell(level);
      if (nc !== cell) buildBoard(level, lastState, {});
      else layout();
    }
  }

  function clearBoard(instant) {
    for (const v of views.values()) { v.c.destroy({ children: true }); v.shadow.destroy(); }
    views.clear();
    doorViews.forEach((d) => d.ctn.destroy({ children: true }));
    doorViews = [];
    trayLayer.removeChildren().forEach((c) => c.destroy());
    lightLayer.removeChildren().forEach((c) => c.destroy());
    pillarLayer.removeChildren().forEach((c) => c.destroy());
    hintLayer.removeChildren().forEach((c) => c.destroy());
    ghost = null; hint = null; hand = null; selView = null; selected = null;
  }
  function hideBoard() { boardRoot.visible = false; }
  function showBoardRoot() { boardRoot.visible = true; }

  /* ---------- animações de entrada / vitória ---------- */
  function introAnim() {
    boardRoot.visible = true;
    if (reduced) { boardRoot.alpha = 0; U.Tween.to(boardRoot, { alpha: 1 }, 250); return; }
    boardRoot.alpha = 0;
    U.Tween.to(boardRoot, { alpha: 1 }, 260);
    let i = 0;
    const list = Array.from(views.values()).sort((a, b) => a.y - b.y || a.x - b.x);
    for (const v of list) {
      const delay = 120 + i++ * 28;
      v.c.scale.set(0.01); v.dropY = -cell * 0.8; v.c.alpha = 0;
      setTimeout(() => {
        if (v.c.destroyed || views.get(v.id) !== v) return; // tabuleiro refeito no meio da entrada
        U.Tween.to(v.c, { alpha: 1 }, 120);
        U.Tween.to(v, { dropY: 0 }, 300, U.Ease.outCubic).then(() => { v.sqv = 0; v.sq = -0.1; v.axis = 'y'; });
        U.Tween.to(v.c.scale, { x: 1, y: 1 }, 320, U.Ease.outBack);
        if (i % 3 === 0) PC.Audio.play('pop');
      }, delay);
    }
    doorViews.forEach((dv, k) => { dv.ctn.alpha = 0; setTimeout(() => U.Tween.to(dv.ctn, { alpha: 1 }, 300), 200 + k * 60); });
  }

  function winAnim() {
    // brilho atravessando o tabuleiro
    const g = new PIXI.Graphics();
    const w = cell * 1.4, h = level.rows * cell * 2.2;
    for (let i = 0; i < 12; i++) { g.beginFill(0xffffff, 0.035 * (6 - Math.abs(6 - i))); g.drawRect(i * w / 12, -h / 2, w / 12 + 0.5, h); g.endFill(); }
    g.rotation = 0.5; g.blendMode = ADD();
    g.x = -cell * 2; g.y = level.rows * cell / 2;
    floor.addChild(g);
    U.Tween.to(g, { x: level.cols * cell + cell * 2 }, 700, U.Ease.inOutQuad).then(() => g.destroy());
    if (!reduced) {
      U.Tween.to(boardRoot.scale, { x: 1.03, y: 1.03 }, 140, U.Ease.outQuad).then(() => U.Tween.to(boardRoot.scale, { x: 1, y: 1 }, 400, U.Ease.outElastic));
      confetti(140);
    } else confetti(30);
  }

  /* ---------- movimentos ---------- */
  /* Deslize: parte da posição em que o bloco ESTÁ (inclusive arrastado) com a
   * velocidade do dedo e acelera até bater; nunca recomeça do zero. */
  const ACC = 120, V0 = 8; // casas/s², casas/s
  function moveBlock(res, opts) {
    const v = views.get(res.id);
    if (!v) return;
    opts = opts || {};
    const [dx, dy] = E.DV[res.dir];
    const fromX = v.x + v.drag.x + v.lag.x, fromY = v.y + v.drag.y + v.lag.y;
    v.drag.x = v.drag.y = v.lag.x = v.lag.y = 0;
    setViewPos(v, res.x, res.y);
    let toX = v.x, toY = v.y;
    if (res.exit) { const ex = (dx ? v.b.w : v.b.h) + 0.6; toX += dx * ex * cell; toY += dy * ex * cell; }
    const cells = Math.max(0, dx ? (toX - fromX) * dx : (toY - fromY) * dy) / cell;
    const v0 = Math.max(V0, Math.min(40, (opts.speed || 0) * 1000 / cell));
    const dur = reduced ? Math.min(120, cells * 60) : ((-v0 + Math.sqrt(v0 * v0 + 2 * ACC * cells)) / ACC) * 1000;
    v.anim = { fx: fromX, fy: fromY, tx: toX, ty: toY, t: 0, dur: Math.max(1, dur), v0, cells: Math.max(0.001, cells), dir: res.dir, exit: !!res.exit, res, door: res.exit, dist: res.dist, done: opts.onDone, quiet: !!opts.touched };
    v.axis = dx ? 'x' : 'y';
    v.x = fromX; v.y = fromY;
    v.b.x = res.x; v.b.y = res.y;
    return dur;
  }
  // quina: a jogada valeu, a base muda de casa e o bloco continua no dedo
  function rebase(id, gx, gy) { const v = views.get(id); if (!v) return; v.b.x = gx; v.b.y = gy; setViewPos(v, gx, gy); v.drag.x = v.drag.y = 0; }
  // pega o bloco: termina a animação em curso sem pulo e o levanta de leve
  function grab(id) {
    const v = views.get(id); if (!v) return;
    if (v.anim && !v.anim.exit) { const px = v.x, py = v.y, a = v.anim; v.x = a.tx; v.y = a.ty; a.quiet = true; onArrive(v); v.lag.x += px - v.x; v.lag.y += py - v.y; }
    v.held = true; blockLayer.addChild(v.c);
  }
  function release(id) {
    const v = views.get(id); if (!v) return;
    v.held = false; clearGhost();
    if (!v.anim) { v.lag.x += v.drag.x; v.lag.y += v.drag.y; v.drag.x = v.drag.y = 0; }
  }
  // troca de eixo ou quina: a diferença vira um atraso que some em ~0,1 s
  function dragTo(id, px, py, jump) {
    const v = views.get(id); if (!v || v.anim) return;
    if (jump) { v.lag.x += jump.x - px; v.lag.y += jump.y - py; }
    v.drag.x = px; v.drag.y = py;
  }
  // onde o bloco vai parar (contorno discreto) enquanto o dedo segura
  let ghost = null;
  function showGhost(res) {
    clearGhost();
    const b = views.get(res.id); if (!b || !res.moved || (!res.dist && !res.exit)) return;
    const col = U.toNum(colorHex(b.b.c)), g = new PIXI.Graphics(), m = cell * 0.09;
    g.lineStyle(Math.max(1.5, cell * 0.035), col, 0.75).beginFill(col, 0.13).drawRoundedRect(res.x * cell + m, res.y * cell + m, b.W - 2 * m, b.H - 2 * m, cell * 0.18).endFill();
    ghost = g; pillarLayer.addChild(g);
    if (res.exit) { const dv = doorViews.find((d) => d.d === res.exit); if (dv) dv.want = 1; }
  }
  function clearGhost() { if (ghost) { ghost.destroy(); ghost = null; } doorViews.forEach((d) => (d.want = 0)); }
  function onArrive(v) {
    const a = v.anim; v.anim = null;
    const [dx, dy] = E.DV[a.dir];
    if (a.exit) {
      // saída: faíscas na porta e remoção
      const dv = doorViews.find((q) => q.d === a.door);
      if (dv) {
        dv.flash = 1;
        const gp = doorGlobal(dv);
        burst(gp.x, gp.y, colorHex(v.b.c === E.RAINBOW ? Math.floor(Math.random() * 8) : v.b.c), reduced ? 8 : 26, dx, dy);
        ring(gp.x, gp.y, colorHex(v.b.c === E.RAINBOW ? 2 : v.b.c));
      }
      views.delete(v.id);
      v.c.destroy({ children: true }); v.shadow.destroy();
      if (selView === v) { selView = null; selected = null; }
    } else if (a.dist > 0) {
      if (!a.quiet) { v.sq = -Math.min(0.2, 0.08 + a.dist * 0.03); v.sqv = 0; }
      if (!reduced && !a.quiet) {
        // poeira na face de contato
        const gx = v.x + dx * (v.b.w * cell / 2) + boardRoot.x, gy = v.y + dy * (v.b.h * cell / 2) + boardRoot.y;
        dust(gx, gy, dx, dy, dx ? v.b.h : v.b.w);
        if (a.dist >= 3) shake(2.5, 140);
      }
      // empurrãozinho no vizinho
      if (a.res.hit === 'block' && !a.quiet) { const n = views.get(a.res.hitId); if (n) { n.ovx += dx * cell * 0.9; n.ovy += dy * cell * 0.9; } }
    }
    if (a.done) a.done();
  }
  function doorGlobal(dv) { return { x: boardRoot.x + dv.ctn.x, y: boardRoot.y + dv.ctn.y }; }

  function nudge(id, dir, kind) {
    const v = views.get(id); if (!v) return;
    if (kind === 'frozen' && v.ice) { v.ice.alpha = 1; v.iceFlash = 1; }
    if (kind === 'locked' && v.lock) v.lockShake = 1;
    if (reduced) return;
    const [dx, dy] = E.DV[dir || 'right'];
    if (kind === 'stuck' || kind === 'axis' || !kind) { v.ovx += dx * cell * 0.7; v.ovy += dy * cell * 0.7; }
    else { v.ovx += (dy ? 1 : 0) * cell * 0.6; v.ovy += (dx ? 1 : 0) * cell * 0.6; v.wobble = 1; }
  }

  // encostou no batente com o dedo: achata e levanta poeira na hora
  function touch(id, dir, v01) {
    const v = views.get(id); if (!v) return;
    const [dx, dy] = E.DV[dir];
    v.axis = dx ? 'x' : 'y'; v.sq = -0.05 - 0.1 * v01; v.sqv = 0;
    if (!reduced && v01 > 0.25) dust(v.c.x + dx * v.W / 2 + boardRoot.x, v.c.y + dy * v.H / 2 + boardRoot.y, dx, dy, dx ? v.b.h : v.b.w);
  }
  // desfazer: o bloco volta deslizando de onde estava
  function slideFrom(id, gx, gy) {
    const v = views.get(id); if (!v || reduced) return;
    v.lag.x = (gx - v.b.x) * cell; v.lag.y = (gy - v.b.y) * cell; v.tau = 62;
  }

  /* ---------- estado visual (gelo, cadeado, portas) ---------- */
  function updateStatus(state, instant) {
    lastState = state;
    const keyAlive = E.keyAlive(state);
    for (const v of views.values()) {
      const b = state.blocks[v.id];
      if (v.iceText) {
        const left = E.iceLeft(b, state);
        if (left !== v.iceVal) {
          const prev = v.iceVal; v.iceVal = left;
          if (left <= 0) {
            if (!instant) {
              PC.Audio.play('melt', panOf(v));
              U.Tween.to(v.ice, { alpha: 0 }, 350); U.Tween.to(v.iceText, { alpha: 0 }, 200); U.Tween.to(v.iceBadge, { alpha: 0 }, 200);
              shards(v, '#d8f6ff');
            } else { v.ice.alpha = 0; v.iceText.alpha = 0; v.iceBadge.alpha = 0; }
          } else {
            v.iceText.text = String(left);
            if (!instant && prev > left) { PC.Audio.play('crack', panOf(v)); v.iceText.scale.set(1.5); U.Tween.to(v.iceText.scale, { x: 1, y: 1 }, 300, U.Ease.outBack); shards(v, '#ffffff', 6); }
            v.ice.alpha = 1; v.iceText.alpha = 1; v.iceBadge.alpha = 1;
          }
        }
      }
      if (v.lock) {
        const locked = !!(b.lock && keyAlive);
        if (v.locked !== locked) {
          v.locked = locked;
          if (!locked && !instant) {
            U.Tween.to(v.lock.scale, { x: 1.6 / RES, y: 1.6 / RES }, 250, U.Ease.outQuad);
            U.Tween.to(v.lock, { alpha: 0, y: v.lock.y - cell * 0.4 }, 380);
            U.Tween.to(v.lockDim, { alpha: 0 }, 300);
            const gp = { x: boardRoot.x + v.x, y: boardRoot.y + v.y };
            burst(gp.x, gp.y, '#ffd34d', reduced ? 4 : 14);
          } else { v.lock.alpha = locked ? 1 : 0; v.lockDim.alpha = locked ? 1 : 0; }
        }
      }
    }
    let ticked = false;
    for (const dv of doorViews) {
      const col = E.doorColor(dv.d, state.moves);
      if (col !== dv.color) {
        if (dv.color !== -1 && !instant) { ticked = true; dv.flash = Math.max(dv.flash, 0.6); }
        dv.color = col;
        dv.bar.tint = U.toNum(colorHex(col)); dv.glow.tint = dv.light.tint = dv.bar.tint;
        dv.chevs.forEach((c) => (c.tint = dv.bar.tint));
        dv.glyph.texture = T.glyph(col, dv.gsz).tex;
      }
      if (dv.nextDot) {
        const nx = E.doorColor(dv.d, state.moves + 1);
        dv.nextDot.clear().lineStyle(2, 0xffffff, 0.9).beginFill(U.toNum(colorHex(nx))).drawCircle(0, 0, cell * 0.09).endFill();
      }
      const open = E.doorOpen(dv.d, state);
      if (dv.gateText) {
        const left = Math.max(0, (dv.d.need || 0) - state.exited);
        dv.gateText.text = String(left);
        if (open && dv.open === false && !instant) { PC.Audio.play('gateOpen', 0); dv.flash = 1; }
        dv.gateText.visible = dv.gateBg.visible = !open;
        dv.glyph.visible = dv.medal.visible = open;
      }
      dv.open = open;
      dv.bar.alpha = open ? 1 : 0.35; dv.glyph.alpha = open ? 1 : 0.4;
    }
    if (ticked) PC.Audio.play('doorTick');
  }
  function panOf(v) { return level ? ((v.x / (level.cols * cell)) * 2 - 1) * 0.7 : 0; }

  /* ---------- seleção, dica, tutorial ---------- */
  function setSelected(id) {
    if (selView && selView.sel) { selView.sel.destroy(); selView.sel = null; }
    selected = id; selView = id == null ? null : views.get(id) || null;
    if (selView) {
      const st = T.select(selView.b.w, selView.b.h, Math.round(cell * RES));
      const s = spr(st); s.x = -selView.W / 2 - st.pad / RES; s.y = -selView.H / 2 - st.pad / RES;
      s.blendMode = ADD();
      selView.c.addChild(s); selView.sel = s;
    }
  }
  function showHint(id, dir) {
    clearHint();
    const v = views.get(id); if (!v) return;
    const [dx, dy] = E.DV[dir];
    const g = new PIXI.Graphics();
    const L = cell * 0.55, w = cell * 0.22;
    g.beginFill(0xffffff, 0.95).lineStyle(Math.max(2, cell * 0.04), 0x000000, 0.25);
    g.moveTo(-L / 2, -w / 2).lineTo(L * 0.1, -w / 2).lineTo(L * 0.1, -w * 1.25).lineTo(L / 2 + w * 0.2, 0).lineTo(L * 0.1, w * 1.25).lineTo(L * 0.1, w / 2).lineTo(-L / 2, w / 2).closePath().endFill();
    g.rotation = Math.atan2(dy, dx);
    const glow = new PIXI.Sprite(T.glow(128, '#fff6b0').tex); glow.anchor.set(0.5); glow.blendMode = ADD(); glow.width = v.W + cell; glow.height = v.H + cell;
    hintLayer.addChild(glow, g);
    hint = { id, dx, dy, g, glow, t: 0 };
  }
  function clearHint() { if (hint) { hint.g.destroy(); hint.glow.destroy(); hint = null; } }
  function tutorialHand(id, dir) {
    clearTutorial();
    const v = views.get(id); if (!v) return;
    const s = spr(T.hand(Math.round(cell * 0.9 * RES)), 0.5);
    hintLayer.addChild(s);
    hand = { id, dir, s, t: 0 };
  }
  function clearTutorial() { if (hand) { hand.s.destroy(); hand = null; } }

  /* ---------- partículas ---------- */
  function particle(tex, x, y, o) {
    const s = new PIXI.Sprite(tex); s.anchor.set(0.5); s.x = x; s.y = y;
    if (o.tint !== undefined) s.tint = o.tint;
    if (o.add) s.blendMode = ADD();
    s.scale.set(o.scale || 1); s.rotation = o.rot || 0;
    (o.layer || fxLayer).addChild(s);
    particles.push({ s, vx: o.vx || 0, vy: o.vy || 0, g: o.g || 0, life: 0, max: o.max || 600, spin: o.spin || 0, drag: o.drag || 0.985, sc0: o.scale || 1, shrink: o.shrink !== false, flip: o.flip || 0 });
  }
  function burst(x, y, color, n, dx, dy) {
    const tx = T.spark().tex, tint = U.toNum(color);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 5.5;
      particle(tx, x, y, { tint, add: true, vx: Math.cos(a) * sp + (dx || 0) * 3, vy: Math.sin(a) * sp + (dy || 0) * 3, g: 0.08, max: 450 + Math.random() * 400, scale: 0.25 + Math.random() * 0.5 });
    }
    // estilhaços coloridos (não aditivos) para dar corpo
    const ct = T.confetti().tex;
    for (let i = 0; i < n / 2; i++) {
      const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 4;
      particle(ct, x, y, { tint, vx: Math.cos(a) * sp + (dx || 0) * 2.5, vy: Math.sin(a) * sp + (dy || 0) * 2.5 - 1, g: 0.18, max: 700, scale: 0.7 + Math.random() * 0.5, spin: (Math.random() - 0.5) * 0.4, rot: Math.random() * 6 });
    }
  }
  function ring(x, y, color) {
    const r = new PIXI.Sprite(T.ring().tex); r.anchor.set(0.5); r.x = x; r.y = y; r.tint = U.toNum(color); r.blendMode = ADD();
    r.width = r.height = cell * 0.5; fxLayer.addChild(r);
    U.Tween.to(r, { width: cell * 2.4, height: cell * 2.4, alpha: 0 }, 480, U.Ease.outCubic).then(() => r.destroy());
  }
  function dust(x, y, dx, dy, span) {
    const tx = T.spark().tex;
    for (let i = 0; i < 4 + span * 2; i++) {
      const off = (Math.random() - 0.5) * span * cell * 0.9;
      particle(tx, x + (dy ? off : 0), y + (dx ? off : 0), { tint: 0xffffff, add: true, vx: -dx * (0.5 + Math.random()) + (dy ? (Math.random() - 0.5) * 2 : 0), vy: -dy * (0.5 + Math.random()) + (dx ? (Math.random() - 0.5) * 2 : 0), max: 260, scale: 0.18 + Math.random() * 0.2, drag: 0.9 });
    }
  }
  function shards(v, color, n) {
    const ct = T.confetti().tex, gx = boardRoot.x + v.x, gy = boardRoot.y + v.y;
    for (let i = 0; i < (n || 14); i++) {
      const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3.5;
      particle(ct, gx + (Math.random() - 0.5) * v.W * 0.8, gy + (Math.random() - 0.5) * v.H * 0.8, { tint: U.toNum(color), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, g: 0.2, max: 650, scale: 0.6 + Math.random() * 0.6, spin: (Math.random() - 0.5) * 0.5, rot: Math.random() * 6 });
    }
  }
  function confetti(n) {
    const ct = T.confetti().tex, W = app.screen.width;
    const cols = U.COLORS.slice(0, 8).map((c) => U.toNum(c.hex));
    for (let i = 0; i < n; i++) {
      const fromLeft = i % 2 === 0;
      particle(ct, fromLeft ? -10 : W + 10, app.screen.height * (0.35 + Math.random() * 0.25), {
        tint: cols[i % cols.length], vx: (fromLeft ? 1 : -1) * (4 + Math.random() * 7), vy: -(7 + Math.random() * 8), g: 0.22, max: 2200 + Math.random() * 900,
        scale: 0.9 + Math.random() * 0.8, spin: (Math.random() - 0.5) * 0.35, rot: Math.random() * 6, drag: 0.988, shrink: false, flip: 0.15 + Math.random() * 0.2, layer: topLayer,
      });
    }
  }
  function shake(amp, ms) { if (reduced) return; shakeAmp = amp; shakeT = ms; }

  /* ---------- laço principal ---------- */
  function update() {
    const dt = Math.min(100, app.ticker.elapsedMS); watch(app.ticker.elapsedMS);
    time += dt;
    U.Tween.update(dt);
    const k = dt / 16.667;

    // fundo
    const W = app.screen.width, H = app.screen.height;
    for (const b of bokeh) {
      if (!reduced) { b.y -= b.sp * 0.02 * k; if (b.y < -0.15) { b.y = 1.15; b.x = Math.random(); } }
      b.s.x = b.x * W + Math.sin(time * 0.0003 + b.ph) * 20; b.s.y = b.y * H;
      b.s.width = b.s.height = b.size; b.s.alpha = b.a * (0.6 + 0.4 * Math.sin(time * 0.001 + b.ph));
    }
    for (const m of motes) {
      if (!reduced) { m.x += air[1] * m.k * dt / 1000; m.y += air[2] * m.k * dt / 1000; if (m.x > 1.05) m.x = -0.05; if (m.y < -0.05) m.y = 1.05; if (m.y > 1.05) m.y = -0.05; }
      m.s.x = m.x * W + Math.sin(time * 0.0006 * m.k + m.ph) * air[3]; m.s.y = m.y * H; m.s.width = m.s.height = air[4] * (0.7 + m.k * 0.6);
      m.s.alpha = air[5] * (1 - air[6] * (0.5 + 0.5 * Math.sin(time * 0.0016 * m.k + m.ph)));
    }
    for (const d of decor) {
      if (reduced) continue;
      d.s.y = d.by * H + Math.sin(time * 0.0012 + d.ph) * 10;
      d.s.x = d.bx * W + Math.cos(time * 0.0009 + d.ph) * 6;
      d.s.rotation = d.rot + Math.sin(time * 0.0007 + d.ph) * 0.06;
    }

    // tremor
    if (shakeT > 0) { shakeT -= dt; const a = shakeAmp * Math.max(0, shakeT / 140); boardRoot.x = boardBase.x + (Math.random() - 0.5) * 2 * a; boardRoot.y = boardBase.y + (Math.random() - 0.5) * 2 * a; }
    else if (level) { boardRoot.x = boardBase.x; boardRoot.y = boardBase.y; }

    // blocos
    for (const v of Array.from(views.values())) {
      let stretch = 0;
      if (v.anim) {
        const a = v.anim; a.t += dt;
        const p = Math.min(1, a.t / a.dur), ts = a.t / 1000;
        const e = p >= 1 ? 1 : reduced ? p : Math.min(1, (a.v0 * ts + 0.5 * ACC * ts * ts) / a.cells);
        v.x = a.fx + (a.tx - a.fx) * e; v.y = a.fy + (a.ty - a.fy) * e;
        stretch = reduced ? 0 : Math.sin(Math.min(1, p * 1.15) * Math.PI) * 0.09;
        if (p >= 1) { onArrive(v); if (!views.has(v.id)) continue; }
      }
      // mola do achatamento
      const ks = 0.22, damp = 0.72;
      v.sqv = (v.sqv - v.sq * ks) * damp; v.sq += v.sqv * k;
      if (Math.abs(v.sq) < 0.001 && Math.abs(v.sqv) < 0.001) v.sq = v.sqv = 0;
      // mola do deslocamento
      v.ovx = (v.ovx - v.ox * 0.25) * 0.7; v.ox += v.ovx * 0.016 * k;
      v.ovy = (v.ovy - v.oy * 0.25) * 0.7; v.oy += v.ovy * 0.016 * k;
      const s = v.sq + stretch;
      const along = 1 + s, perp = 1 - s * 0.6;
      const dropY = v.dropY || 0;
      if (v.c.scale.x > 0.02 || !v.dropY) {
        if (v.axis === 'x') v.c.scale.set(along, perp); else v.c.scale.set(perp, along);
      }
      if (v.wobble) { v.wobble = Math.max(0, v.wobble - dt / 300); v.c.rotation = Math.sin(time * 0.06) * 0.06 * v.wobble; } else v.c.rotation = 0;
      if (v.lockShake && v.lock) { v.lockShake = Math.max(0, v.lockShake - dt / 350); v.lock.rotation = Math.sin(time * 0.08) * 0.35 * v.lockShake; }
      if (v.iceFlash && v.ice) { v.iceFlash = Math.max(0, v.iceFlash - dt / 300); v.ice.tint = v.iceFlash > 0.01 ? 0xbff6ff : 0xffffff; }
      if (v.lag.x || v.lag.y) { const q = Math.exp(-dt / v.tau); v.lag.x *= q; v.lag.y *= q; if (Math.abs(v.lag.x) + Math.abs(v.lag.y) < 0.15) { v.lag.x = v.lag.y = 0; v.tau = 34; } }
      const liftTo = v.held && !reduced ? 1 : 0; v.lift += (liftTo - v.lift) * (1 - Math.exp(-dt / 45)); if (v.lift < 0.004 && !liftTo) v.lift = 0;
      if (v.lift) { v.c.scale.x *= 1 + 0.03 * v.lift; v.c.scale.y *= 1 + 0.03 * v.lift; }
      const px = v.x + v.ox + v.drag.x + v.lag.x, py = v.y + v.oy + v.drag.y + v.lag.y + dropY - v.lift * cell * 0.035;
      v.c.x = px; v.c.y = py;
      v.shadow.x = px - v.W / 2 - v.shPad + v.lift * cell * 0.03; v.shadow.y = py - v.H / 2 - v.shPad + v.lift * cell * 0.11;
      if (v.sel) v.sel.alpha = 0.55 + 0.45 * Math.sin(time * 0.008);
      if (v.key && !reduced) v.key.rotation = Math.sin(time * 0.004 + v.id) * 0.12;
    }

    // portas
    for (const dv of doorViews) {
      dv.flash = Math.max(0, dv.flash - dt / 500);
      const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(time * 0.004 + dv.ph);
      dv.glow.alpha = (dv.open ? 0.35 + 0.25 * pulse : 0.1) + dv.flash * 0.9 + dv.wantA * 0.35;
      dv.wantA += ((dv.want ? 1 : 0) - dv.wantA) * (1 - Math.exp(-dt / 70));
      dv.light.alpha = dv.ctn.alpha * ((dv.open ? 0.26 + 0.07 * pulse : 0.05) + dv.wantA * 0.4 + dv.flash * 0.55);
      const bs = 1 + dv.flash * 0.12; dv.bar.scale.set(bs / RES);
      const [dx, dy] = E.DV[['up', 'right', 'down', 'left'][dv.d.e]];
      dv.chevs.forEach((c, i) => {
        if (!dv.open || reduced) { c.alpha = 0; return; }
        const ph = ((time * 0.0012 + i * 0.5 + dv.ph) % 1);
        const inward = -cell * 0.42 + ph * cell * 0.5;
        c.x = dx * inward; c.y = dy * inward;
        c.alpha = Math.sin(ph * Math.PI) * 0.75;
      });
    }

    // dica
    if (hint) {
      const v = views.get(hint.id);
      if (!v) clearHint();
      else {
        hint.t += dt;
        const o = (Math.sin(hint.t * 0.008) * 0.5 + 0.5) * cell * 0.25;
        const ex = hint.dx * (v.W / 2 + cell * 0.35 + o), ey = hint.dy * (v.H / 2 + cell * 0.35 + o);
        hint.g.x = v.c.x + ex; hint.g.y = v.c.y + ey;
        hint.glow.x = v.c.x; hint.glow.y = v.c.y; hint.glow.alpha = 0.35 + 0.25 * Math.sin(hint.t * 0.006);
      }
    }
    if (hand) {
      const v = views.get(hand.id);
      if (!v) clearTutorial();
      else {
        hand.t += dt;
        const cyc = (hand.t % 1600) / 1600, [dx, dy] = E.DV[hand.dir];
        const p = U.Ease.inOutQuad(Math.min(1, Math.max(0, (cyc - 0.15) / 0.6)));
        hand.s.x = v.c.x + dx * p * cell * 1.6; hand.s.y = v.c.y + dy * p * cell * 1.6;
        hand.s.alpha = cyc < 0.1 ? cyc * 10 : cyc > 0.85 ? (1 - cyc) / 0.15 : 1;
        hand.s.scale.set((cyc < 0.15 ? 1.15 - cyc : 1) / RES);
      }
    }

    // partículas
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      p.vx *= Math.pow(p.drag, k); p.vy = p.vy * Math.pow(p.drag, k) + p.g * k;
      p.s.x += p.vx * k; p.s.y += p.vy * k; p.s.rotation += p.spin * k;
      const t = p.life / p.max;
      if (p.flip) p.s.scale.y = p.sc0 * Math.cos(p.life * p.flip * 0.05);
      if (p.shrink) p.s.scale.x = p.s.scale.y = p.sc0 * (1 - t * 0.7);
      p.s.alpha = t > 0.7 ? (1 - t) / 0.3 : 1;
      if (t >= 1 || p.s.y > H + 40) { p.s.destroy(); particles.splice(i, 1); }
    }
  }

  /* ---------- consulta de posição (toque) ---------- */
  function toCell(clientX, clientY) {
    if (!level) return null;
    const r = app.view.getBoundingClientRect();
    const x = clientX - r.left - boardBase.x, y = clientY - r.top - boardBase.y;
    return { x: x / cell, y: y / cell };
  }
  function pick(clientX, clientY, state) {
    const p = toCell(clientX, clientY); if (!p) return -1;
    let best = -1, bestD = 1e9;
    for (const b0 of state.blocks) {
      if (!b0.alive) continue;
      const m = 0.25; // folga para dedos
      // bloco ainda deslizando: vale onde o jogador o VÊ
      const v = views.get(b0.id), b = v && v.anim ? { id: b0.id, x: (v.x - v.W / 2) / cell, y: (v.y - v.H / 2) / cell, w: b0.w, h: b0.h } : b0;
      if (p.x >= b.x - m && p.x <= b.x + b.w + m && p.y >= b.y - m && p.y <= b.y + b.h + m) {
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2, d = Math.abs(p.x - cx) / b.w + Math.abs(p.y - cy) / b.h;
        const inside = p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
        const score = inside ? d - 10 : d;
        if (score < bestD) { bestD = score; best = b.id; }
      }
    }
    return best;
  }

  PC.Render = {
    init, setTheme, setDecor, buildBoard, clearBoard, hideBoard, showBoardRoot, introAnim, winAnim, moveBlock, nudge, grab, release, rebase, dragTo, touch, slideFrom, showGhost, clearGhost, updateStatus,
    setSelected, showHint, clearHint, tutorialHand, clearTutorial, burst, confetti, shake, pick, toCell, layout,
    setArea(a) { area = a; layout(); },
    lockQuality() { qLock = true; }, get quality() { return quality; },
    setReduced(r) { reduced = r; },
    setMaterial(m) { material = m; },
    get cell() { return cell; },
    get app() { return app; },
    get busy() { for (const v of views.values()) if (v.anim) return true; return false; },
    viewPan(id) { const v = views.get(id); return v ? panOf(v) : 0; },
    visual(id) { const v = views.get(id); return v ? { x: v.c.x, y: v.c.y } : null; },
    blockScreenRect(id) { const v = views.get(id); if (!v) return null; const r = app.view.getBoundingClientRect(); return { x: r.left + boardRoot.x + v.x - v.W / 2, y: r.top + boardRoot.y + v.y - v.H / 2, w: v.W, h: v.H }; },
    get boardScreenRect() { if (!level) return null; const r = app.view.getBoundingClientRect(); return { x: r.left + boardBase.x, y: r.top + boardBase.y, w: level.cols * cell, h: level.rows * cell }; },
  };
})();
