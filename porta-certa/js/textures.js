/* Porta Certa — texturas procedurais (canvas 2D -> PIXI.Texture).
 * Tudo é desenhado em código: blocos em 2.5D (face + lateral), brilho
 * especular, símbolos em baixo-relevo, materiais (brinquedo, madeira,
 * cristal, neon), bandeja do tabuleiro, pilares, gelo, cadeado, chave, setas.
 */
(function () {
  'use strict';
  const PC = (window.PC = window.PC || {});
  const U = PC.Util;

  const cache = new Map();
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    return c;
  }
  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  /* ---------- símbolos (um por cor) ---------- */
  function glyphPath(ctx, kind, cx, cy, s) {
    ctx.beginPath();
    const poly = (n, rot, r) => { for (let i = 0; i < n; i++) { const a = rot + (i * Math.PI * 2) / n; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); };
    switch (kind) {
      case 'circle': ctx.arc(cx, cy, s * 0.5, 0, Math.PI * 2); break;
      case 'triangle': poly(3, -Math.PI / 2, s * 0.6); break;
      case 'square': rr(ctx, cx - s * 0.44, cy - s * 0.44, s * 0.88, s * 0.88, s * 0.12); break;
      case 'diamond': poly(4, -Math.PI / 2, s * 0.6); break;
      case 'hexagon': poly(6, 0, s * 0.54); break;
      case 'star': for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? s * 0.27 : s * 0.6; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); break;
      case 'plus': { const a = s * 0.19, b = s * 0.55; ctx.moveTo(cx - a, cy - b); ctx.lineTo(cx + a, cy - b); ctx.lineTo(cx + a, cy - a); ctx.lineTo(cx + b, cy - a); ctx.lineTo(cx + b, cy + a); ctx.lineTo(cx + a, cy + a); ctx.lineTo(cx + a, cy + b); ctx.lineTo(cx - a, cy + b); ctx.lineTo(cx - a, cy + a); ctx.lineTo(cx - b, cy + a); ctx.lineTo(cx - b, cy - a); ctx.lineTo(cx - a, cy - a); ctx.closePath(); break; }
      case 'heart': { const w = s * 0.58; ctx.moveTo(cx, cy + w * 0.85); ctx.bezierCurveTo(cx - w * 1.5, cy - w * 0.1, cx - w * 0.6, cy - w * 1.2, cx, cy - w * 0.45); ctx.bezierCurveTo(cx + w * 0.6, cy - w * 1.2, cx + w * 1.5, cy - w * 0.1, cx, cy + w * 0.85); ctx.closePath(); break; }
      case 'sparkle': { const r1 = s * 0.62, r2 = s * 0.16; for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 4, r = i % 2 ? r2 : r1; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); break; }
      default: ctx.arc(cx, cy, s * 0.4, 0, Math.PI * 2);
    }
  }

  function rainbowFill(ctx, x, y, w, h) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    ['#ff4d6d', '#ff8a2a', '#ffc93c', '#2ed47a', '#12c2c9', '#3d8bff', '#9b5de5', '#ff6fd8'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
    return g;
  }

  /* ---------- bloco ---------- */
  // devolve um canvas do tamanho w*cell x h*cell (já com a lateral 2.5D dentro)
  function drawBlock(wc, hc, cell, colorIdx, material) {
    const W = wc * cell, H = hc * cell;
    const c = canvas(W, H), ctx = c.getContext('2d');
    const info = U.COLORS[colorIdx] || U.COLORS[0];
    const base = info.hex;
    const m = cell * 0.055, d = cell * 0.12, r = cell * 0.2, bw = Math.max(1.5, cell * 0.035);
    const fx = m, fy = m, fw = W - 2 * m, fh = H - 2 * m - d;
    const rainbow = !!info.rainbow;

    // lateral (profundidade)
    const sideCol = material === 'neon' ? '#0b0c18' : U.darken(base, material === 'wood' ? 0.5 : 0.42);
    rr(ctx, fx, fy + d, fw, fh, r);
    if (rainbow) { ctx.fillStyle = rainbowFill(ctx, fx, fy, fw, fh + d); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.fill(); }
    else { const sg = ctx.createLinearGradient(0, fy + fh, 0, fy + fh + d); sg.addColorStop(0, sideCol); sg.addColorStop(1, U.darken(sideCol, 0.3)); ctx.fillStyle = material === 'crystal' ? U.rgba(U.darken(base, 0.35), 0.7) : sg; ctx.fill(); }

    // face
    ctx.save();
    rr(ctx, fx, fy, fw, fh, r);
    ctx.clip();
    if (material === 'neon') {
      ctx.fillStyle = '#121426'; ctx.fillRect(fx, fy, fw, fh);
      const g = ctx.createRadialGradient(fx + fw / 2, fy + fh / 2, 0, fx + fw / 2, fy + fh / 2, Math.max(fw, fh) * 0.7);
      g.addColorStop(0, U.rgba(rainbow ? '#ffffff' : base, 0.18)); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(fx, fy, fw, fh);
    } else {
      if (rainbow) ctx.fillStyle = rainbowFill(ctx, fx, fy, fw, fh);
      else {
        const g = ctx.createLinearGradient(0, fy, 0, fy + fh);
        const top = material === 'wood' ? U.lighten(base, 0.08) : U.lighten(base, 0.22);
        g.addColorStop(0, top); g.addColorStop(0.55, base); g.addColorStop(1, U.darken(base, 0.12));
        ctx.fillStyle = g;
      }
      if (material === 'crystal') ctx.globalAlpha = 0.6;
      ctx.fillRect(fx, fy, fw, fh);
      ctx.globalAlpha = 1;
      // luz ambiente vinda do canto superior esquerdo
      const lg = ctx.createRadialGradient(fx + fw * 0.2, fy + fh * 0.15, 0, fx + fw * 0.2, fy + fh * 0.15, Math.max(fw, fh) * 0.9);
      lg.addColorStop(0, 'rgba(255,255,255,.22)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg; ctx.fillRect(fx, fy, fw, fh);

      if (material === 'wood') {
        // veios de madeira pintada, ao longo do lado maior
        ctx.globalAlpha = 0.13; ctx.strokeStyle = U.darken(base, 0.5); ctx.lineWidth = Math.max(1, cell * 0.018);
        const horiz = fw >= fh, len = horiz ? fw : fh, across = horiz ? fh : fw;
        for (let i = 0; i < 9; i++) {
          ctx.beginPath();
          const off = (i + 0.5) * (across / 9);
          for (let s = 0; s <= 24; s++) {
            const a = (s / 24) * len, wob = Math.sin(a * 0.06 + i * 1.7) * cell * 0.04 + Math.sin(a * 0.017 + i) * cell * 0.06;
            const px = horiz ? fx + a : fx + off + wob, py = horiz ? fy + off + wob : fy + a;
            s ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      if (material === 'crystal') {
        // facetas
        ctx.fillStyle = 'rgba(255,255,255,.16)';
        ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + fw * 0.6, fy); ctx.lineTo(fx, fy + fh * 0.8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.12)';
        ctx.beginPath(); ctx.moveTo(fx + fw, fy + fh * 0.35); ctx.lineTo(fx + fw, fy + fh); ctx.lineTo(fx + fw * 0.45, fy + fh); ctx.closePath(); ctx.fill();
        // aresta interna lapidada
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = Math.max(1, cell * 0.02);
        rr(ctx, fx + cell * 0.12, fy + cell * 0.1, fw - cell * 0.24, fh - cell * 0.2, r * 0.6); ctx.stroke();
      }
    }
    // bisel: aro claro em cima, escuro embaixo
    const rim = ctx.createLinearGradient(0, fy, 0, fy + fh);
    rim.addColorStop(0, material === 'neon' ? U.rgba(rainbow ? '#ffffff' : base, 0.95) : 'rgba(255,255,255,.75)');
    rim.addColorStop(0.45, 'rgba(255,255,255,0)');
    rim.addColorStop(0.75, 'rgba(0,0,0,0)');
    rim.addColorStop(1, material === 'neon' ? U.rgba(rainbow ? '#ffffff' : base, 0.6) : 'rgba(0,0,0,.28)');
    ctx.strokeStyle = rim; ctx.lineWidth = bw * 2.2;
    rr(ctx, fx, fy, fw, fh, r); ctx.stroke();
    ctx.restore();

    if (material === 'neon') {
      ctx.save();
      ctx.shadowColor = rainbow ? '#ffffff' : base; ctx.shadowBlur = cell * 0.25;
      ctx.strokeStyle = rainbow ? rainbowFill(ctx, fx, fy, fw, fh) : U.lighten(base, 0.15); ctx.lineWidth = bw * 1.6;
      rr(ctx, fx + bw, fy + bw, fw - 2 * bw, fh - 2 * bw, r * 0.85); ctx.stroke();
      ctx.restore();
    }

    // faixa de brilho (plástico/cristal) e ponto especular
    if (material === 'toy' || material === 'crystal' || material === 'neon') {
      ctx.save();
      rr(ctx, fx, fy, fw, fh, r); ctx.clip();
      const gh = Math.min(fh * 0.42, cell * 0.36);
      const sg = ctx.createLinearGradient(0, fy + bw, 0, fy + bw + gh);
      const a = material === 'neon' ? 0.12 : material === 'crystal' ? 0.5 : 0.42;
      sg.addColorStop(0, `rgba(255,255,255,${a})`); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      rr(ctx, fx + bw * 2, fy + bw * 1.4, fw - bw * 4, gh, r * 0.7); ctx.fill();
      ctx.restore();
      const sp = ctx.createRadialGradient(fx + r * 0.9, fy + r * 0.75, 0, fx + r * 0.9, fy + r * 0.75, cell * 0.12);
      sp.addColorStop(0, 'rgba(255,255,255,.95)'); sp.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sp; ctx.beginPath(); ctx.arc(fx + r * 0.9, fy + r * 0.75, cell * 0.12, 0, Math.PI * 2); ctx.fill();
    }

    // símbolo em baixo-relevo (centro da face)
    const gs = Math.min(fw, fh) * 0.36, gcx = fx + fw / 2, gcy = fy + fh / 2;
    ctx.save();
    if (material === 'neon') {
      ctx.shadowColor = rainbow ? '#fff' : base; ctx.shadowBlur = cell * 0.18;
      ctx.strokeStyle = rainbow ? '#ffffff' : U.lighten(base, 0.3); ctx.lineWidth = bw * 1.2;
      glyphPath(ctx, info.glyph, gcx, gcy, gs); ctx.stroke();
    } else {
      glyphPath(ctx, info.glyph, gcx, gcy + bw * 0.7, gs); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill();
      glyphPath(ctx, info.glyph, gcx, gcy, gs); ctx.fillStyle = rainbow ? 'rgba(255,255,255,.85)' : U.rgba(U.darken(base, 0.38), 0.6); ctx.fill();
    }
    ctx.restore();
    return c;
  }

  /* ---------- sombra suave (blur via shadowBlur, funciona em todo navegador) ---------- */
  function drawShadow(wc, hc, cell) {
    const pad = cell * 0.3, W = wc * cell, H = hc * cell;
    const c = canvas(W + pad * 2, H + pad * 2), ctx = c.getContext('2d');
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = cell * 0.18; ctx.shadowOffsetX = 10000;
    rr(ctx, pad + cell * 0.07 - 10000, pad + cell * 0.1, W - cell * 0.14, H - cell * 0.14, cell * 0.22);
    ctx.fillStyle = '#000'; ctx.fill();
    return { canvas: c, pad };
  }

  /* ---------- sobreposições ---------- */
  function drawIce(wc, hc, cell) {
    const W = wc * cell, H = hc * cell, m = cell * 0.04, d = cell * 0.12;
    const c = canvas(W, H), ctx = c.getContext('2d');
    rr(ctx, m, m, W - 2 * m, H - 2 * m, cell * 0.2);
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, 'rgba(235,252,255,.62)'); g.addColorStop(0.5, 'rgba(160,220,255,.3)'); g.addColorStop(1, 'rgba(210,245,255,.5)');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(1.5, cell * 0.04); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();
    // rachaduras
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = Math.max(1, cell * 0.018);
    const rng = PC.Engine.makeRng('ice' + wc + 'x' + hc);
    for (let k = 0; k < 3 + wc + hc; k++) {
      let x = rng() * W, y = rng() * H; ctx.beginPath(); ctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) { x += (rng() - 0.5) * cell * 0.6; y += (rng() - 0.5) * cell * 0.6; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // brilho de gelo
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.moveTo(m, m); ctx.lineTo(W * 0.5, m); ctx.lineTo(m, H * 0.55); ctx.closePath(); ctx.fill();
    ctx.restore();
    return c;
  }
  function drawPadlock(size) {
    const c = canvas(size, size), ctx = c.getContext('2d'), s = size;
    ctx.lineWidth = s * 0.11; ctx.strokeStyle = '#d9dde6'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(s / 2, s * 0.42, s * 0.2, Math.PI, 0); ctx.lineTo(s * 0.7, s * 0.5); ctx.moveTo(s * 0.3, s * 0.42); ctx.lineTo(s * 0.3, s * 0.5); ctx.stroke();
    rr(ctx, s * 0.2, s * 0.46, s * 0.6, s * 0.44, s * 0.1);
    const g = ctx.createLinearGradient(0, s * 0.46, 0, s * 0.9); g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#d99a1e');
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = s * 0.03; ctx.strokeStyle = '#8a5a10'; ctx.stroke();
    ctx.fillStyle = '#5a3a08'; ctx.beginPath(); ctx.arc(s / 2, s * 0.63, s * 0.06, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(s * 0.475, s * 0.63, s * 0.05, s * 0.14);
    return c;
  }
  function drawKey(size) {
    const c = canvas(size, size), ctx = c.getContext('2d'), s = size;
    // selo circular
    ctx.beginPath(); ctx.arc(s / 2, s / 2, s * 0.46, 0, Math.PI * 2);
    const bg = ctx.createRadialGradient(s * 0.4, s * 0.35, 0, s / 2, s / 2, s * 0.5); bg.addColorStop(0, '#fff6d0'); bg.addColorStop(1, '#ffcc3a');
    ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = s * 0.05; ctx.strokeStyle = '#a86e00'; ctx.stroke();
    ctx.save(); ctx.translate(s / 2, s / 2); ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = '#7a4a00';
    ctx.beginPath(); ctx.arc(-s * 0.17, 0, s * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-s * 0.08, -s * 0.04, s * 0.32, s * 0.08); ctx.fillRect(s * 0.14, 0, s * 0.05, s * 0.1); ctx.fillRect(s * 0.05, 0, s * 0.05, s * 0.08);
    ctx.fillStyle = '#ffe9a6'; ctx.beginPath(); ctx.arc(-s * 0.17, 0, s * 0.05, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return c;
  }
  function drawAxisArrow(wc, hc, cell, axis) {
    const W = wc * cell, H = hc * cell;
    const c = canvas(W, H), ctx = c.getContext('2d');
    const d = cell * 0.12, cx = W / 2, cy = (H - d) / 2;
    const len = (axis === 'h' ? W : H - d) * 0.5 - cell * 0.12, hw = cell * 0.13;
    ctx.save(); ctx.translate(cx, cy); if (axis === 'v') ctx.rotate(Math.PI / 2);
    const path = () => { ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(-len + hw * 1.6, -hw * 1.3); ctx.lineTo(-len + hw * 1.6, -hw * 0.45); ctx.lineTo(len - hw * 1.6, -hw * 0.45); ctx.lineTo(len - hw * 1.6, -hw * 1.3); ctx.lineTo(len, 0); ctx.lineTo(len - hw * 1.6, hw * 1.3); ctx.lineTo(len - hw * 1.6, hw * 0.45); ctx.lineTo(-len + hw * 1.6, hw * 0.45); ctx.lineTo(-len + hw * 1.6, hw * 1.3); ctx.closePath(); };
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = cell * 0.05; ctx.shadowOffsetY = cell * 0.02;
    path(); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fill();
    ctx.restore();
    return c;
  }

  /* ---------- tabuleiro ---------- */
  function drawTray(level, cell, theme) {
    const f = cell * 0.42, depth = cell * 0.22;
    const W = level.cols * cell + f * 2, H = level.rows * cell + f * 2;
    const pad = cell * 1.05; // cabe a sombra inteira (antes cortava embaixo)
    const c = canvas(W + pad * 2, H + depth + pad * 2), ctx = c.getContext('2d');
    ctx.translate(pad, pad);
    const R = cell * 0.42;
    // sombra projetada grande
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = cell * 0.55; ctx.shadowOffsetY = cell * 0.25;
    rr(ctx, 0, depth * 0.5, W, H + depth * 0.5, R); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
    // lateral da bandeja
    rr(ctx, 0, depth, W, H, R); ctx.fillStyle = U.darken(theme.frame, 0.55); ctx.fill();
    // moldura
    rr(ctx, 0, 0, W, H, R);
    const fg = ctx.createLinearGradient(0, 0, 0, H);
    fg.addColorStop(0, U.lighten(theme.frame, 0.22)); fg.addColorStop(0.5, theme.frame); fg.addColorStop(1, U.darken(theme.frame, 0.25));
    ctx.fillStyle = fg; ctx.fill();
    // textura sutil (ruído) na moldura
    const rng = PC.Engine.makeRng('tray');
    ctx.save(); rr(ctx, 0, 0, W, H, R); ctx.clip();
    for (let i = 0; i < (W * H) / 90; i++) { ctx.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; ctx.fillRect(rng() * W, rng() * H, 1.5, 1.5); }
    ctx.restore();
    // aro de luz da moldura
    ctx.lineWidth = Math.max(2, cell * 0.04);
    const rim = ctx.createLinearGradient(0, 0, 0, H); rim.addColorStop(0, 'rgba(255,255,255,.45)'); rim.addColorStop(0.3, 'rgba(255,255,255,0)'); rim.addColorStop(1, 'rgba(0,0,0,.25)');
    ctx.strokeStyle = rim; rr(ctx, ctx.lineWidth / 2, ctx.lineWidth / 2, W - ctx.lineWidth, H - ctx.lineWidth, R); ctx.stroke();

    // piso rebaixado
    const fx = f, fy = f, fw = level.cols * cell, fh = level.rows * cell;
    rr(ctx, fx - 2, fy - 2, fw + 4, fh + 4, cell * 0.16); ctx.fillStyle = U.darken(theme.frame, 0.6); ctx.fill();
    rr(ctx, fx, fy, fw, fh, cell * 0.14);
    const pg = ctx.createLinearGradient(0, fy, 0, fy + fh); pg.addColorStop(0, U.darken(theme.floor, 0.15)); pg.addColorStop(1, U.lighten(theme.floor, 0.06));
    ctx.fillStyle = pg; ctx.fill();
    ctx.save(); rr(ctx, fx, fy, fw, fh, cell * 0.14); ctx.clip();
    // ladrilhos
    for (let y = 0; y < level.rows; y++) for (let x = 0; x < level.cols; x++) {
      const tx = fx + x * cell, ty = fy + y * cell, i = cell * 0.045;
      rr(ctx, tx + i, ty + i, cell - 2 * i, cell - 2 * i, cell * 0.12);
      const tg = ctx.createLinearGradient(0, ty, 0, ty + cell);
      const alt = (x + y) % 2 ? 0.035 : 0;
      tg.addColorStop(0, U.lighten(theme.floor, 0.1 + alt)); tg.addColorStop(1, U.lighten(theme.floor, 0.02 + alt));
      ctx.fillStyle = tg; ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.stroke();
    }
    // sombra interna (borda superior do rebaixo)
    const ig = ctx.createLinearGradient(0, fy, 0, fy + cell * 0.45); ig.addColorStop(0, 'rgba(0,0,0,.45)'); ig.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ig; ctx.fillRect(fx, fy, fw, cell * 0.45);
    const il = ctx.createLinearGradient(fx, 0, fx + cell * 0.3, 0); il.addColorStop(0, 'rgba(0,0,0,.3)'); il.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = il; ctx.fillRect(fx, fy, cell * 0.3, fh);
    ctx.restore();

    // fendas das portas na moldura
    for (const d of level.doors) {
      const along = d.L * cell - cell * 0.12;
      let x, y, w, h;
      if (d.e === 0) { x = fx + d.s * cell + cell * 0.06; y = cell * 0.06; w = along; h = f - cell * 0.02; }
      if (d.e === 2) { x = fx + d.s * cell + cell * 0.06; y = fy + fh + cell * 0.02; w = along; h = f - cell * 0.08; }
      if (d.e === 3) { x = cell * 0.06; y = fy + d.s * cell + cell * 0.06; w = f - cell * 0.02; h = along; }
      if (d.e === 1) { x = fx + fw + cell * 0.02; y = fy + d.s * cell + cell * 0.06; w = f - cell * 0.08; h = along; }
      rr(ctx, x, y, w, h, cell * 0.1); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fill();
    }
    return { canvas: c, pad, frame: f, W, H, depth };
  }

  function drawPillar(cell) {
    const c = canvas(cell, cell), ctx = c.getContext('2d');
    const m = cell * 0.07, d = cell * 0.14, fw = cell - 2 * m, fh = cell - 2 * m - d;
    rr(ctx, m, m + d, fw, fh, cell * 0.16); ctx.fillStyle = '#3c4352'; ctx.fill();
    rr(ctx, m, m, fw, fh, cell * 0.16);
    const g = ctx.createLinearGradient(0, m, 0, m + fh); g.addColorStop(0, '#b9c2d3'); g.addColorStop(1, '#7c8698'); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(1.5, cell * 0.03); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke();
    // marcas de pedra + rebites
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(40,46,60,.35)'; ctx.lineWidth = Math.max(1, cell * 0.02);
    ctx.beginPath(); ctx.moveTo(m, m + fh * 0.5); ctx.lineTo(m + fw * 0.45, m + fh * 0.45); ctx.lineTo(m + fw, m + fh * 0.55); ctx.moveTo(m + fw * 0.45, m); ctx.lineTo(m + fw * 0.45, m + fh * 0.45); ctx.moveTo(m + fw * 0.7, m + fh * 0.52); ctx.lineTo(m + fw * 0.66, m + fh); ctx.stroke(); ctx.restore();
    for (const [px, py] of [[0.22, 0.22], [0.78, 0.22], [0.22, 0.78], [0.78, 0.78]]) {
      ctx.beginPath(); ctx.arc(m + fw * px, m + fh * py, cell * 0.045, 0, Math.PI * 2); ctx.fillStyle = '#596274'; ctx.fill();
      ctx.beginPath(); ctx.arc(m + fw * px - cell * 0.012, m + fh * py - cell * 0.012, cell * 0.018, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill();
    }
    return c;
  }

  // barra da porta (branca, tingida pela cor no PIXI) e símbolo
  function drawDoorBar(lenPx, thick) {
    const c = canvas(lenPx, thick), ctx = c.getContext('2d');
    rr(ctx, 0, 0, lenPx, thick, thick * 0.45);
    const g = ctx.createLinearGradient(0, 0, 0, thick); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#e8e8e8'); g.addColorStop(1, '#a8a8a8');
    ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; rr(ctx, thick * 0.3, thick * 0.12, lenPx - thick * 0.6, thick * 0.22, thick * 0.1); ctx.fill();
    return c;
  }
  function drawGlyph(colorIdx, size) {
    const c = canvas(size, size), ctx = c.getContext('2d');
    const info = U.COLORS[colorIdx] || U.COLORS[0];
    ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = size * 0.08; ctx.shadowOffsetY = size * 0.04;
    glyphPath(ctx, info.glyph, size / 2, size / 2, size * 0.62);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    return c;
  }
  function drawGlow(size, color) {
    const c = canvas(size, size), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, U.rgba(color || '#ffffff', 1)); g.addColorStop(0.35, U.rgba(color || '#ffffff', 0.4)); g.addColorStop(1, U.rgba(color || '#ffffff', 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    return c;
  }
  // luz da porta caindo no piso (branca; a cor entra no tint)
  function drawDoorLight(len, depth) {
    const c = canvas(len, depth), ctx = c.getContext('2d'), g = ctx.createLinearGradient(0, 0, 0, depth);
    g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.3, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(len * 0.12, 0); ctx.lineTo(len * 0.88, 0); ctx.lineTo(len, depth); ctx.lineTo(0, depth); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'destination-in'; const h = ctx.createLinearGradient(0, 0, len, 0);
    h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.25, '#000'); h.addColorStop(0.75, '#000'); h.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = h; ctx.fillRect(0, 0, len, depth);
    return c;
  }
  function drawChevron(size) {
    const c = canvas(size, size), ctx = c.getContext('2d');
    ctx.strokeStyle = '#fff'; ctx.lineWidth = size * 0.16; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(size * 0.25, size * 0.62); ctx.lineTo(size * 0.5, size * 0.36); ctx.lineTo(size * 0.75, size * 0.62); ctx.stroke();
    return c;
  }
  function drawSpark(size) { return drawGlow(size, '#ffffff'); }
  function drawConfetti(w, h) {
    const c = canvas(w, h), ctx = c.getContext('2d');
    rr(ctx, 0, 0, w, h, Math.min(w, h) * 0.3); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(0, h * 0.6, w, h * 0.4);
    return c;
  }
  function drawRing(size) {
    const c = canvas(size, size), ctx = c.getContext('2d');
    ctx.lineWidth = size * 0.06; ctx.strokeStyle = '#fff';
    ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - ctx.lineWidth, 0, Math.PI * 2); ctx.stroke();
    return c;
  }
  function drawSelect(wc, hc, cell) {
    const W = wc * cell, H = hc * cell, pad = cell * 0.15;
    const c = canvas(W + pad * 2, H + pad * 2), ctx = c.getContext('2d');
    ctx.shadowColor = '#fff'; ctx.shadowBlur = cell * 0.15;
    ctx.lineWidth = Math.max(2.5, cell * 0.06); ctx.strokeStyle = '#ffffff';
    rr(ctx, pad + cell * 0.02, pad + cell * 0.02, W - cell * 0.04, H - cell * 0.04, cell * 0.24); ctx.stroke();
    return { canvas: c, pad };
  }
  function drawHand(size) {
    const c = canvas(size, size), ctx = c.getContext('2d'), s = size;
    ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = s * 0.1; ctx.shadowOffsetY = s * 0.04;
    ctx.beginPath(); ctx.arc(s / 2, s / 2, s * 0.3, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.beginPath(); ctx.arc(s / 2, s / 2, s * 0.17, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,201,60,1)'; ctx.fill();
    return c;
  }

  function tex(key, make) {
    if (cache.has(key)) return cache.get(key);
    const out = make();
    const cv = out.canvas || out;
    const t = window.PIXI ? PIXI.Texture.from(cv) : null;
    const v = { tex: t, canvas: cv, pad: out.pad || 0, meta: out };
    cache.set(key, v);
    return v;
  }
  function clear(prefix) {
    for (const [k, v] of cache) if (!prefix || k.startsWith(prefix)) { if (v.tex) v.tex.destroy(true); cache.delete(k); }
  }

  PC.Tex = {
    rr, glyphPath, tex, clear,
    block: (w, h, cell, c, mat) => tex(`b|${w}|${h}|${cell}|${c}|${mat}`, () => drawBlock(w, h, cell, c, mat)),
    shadow: (w, h, cell) => tex(`s|${w}|${h}|${cell}`, () => drawShadow(w, h, cell)),
    ice: (w, h, cell) => tex(`i|${w}|${h}|${cell}`, () => drawIce(w, h, cell)),
    padlock: (size) => tex(`p|${size}`, () => drawPadlock(size)),
    key: (size) => tex(`k|${size}`, () => drawKey(size)),
    axis: (w, h, cell, a) => tex(`a|${w}|${h}|${cell}|${a}`, () => drawAxisArrow(w, h, cell, a)),
    tray: (level, cell, theme, id) => tex(`t|${id}|${cell}`, () => drawTray(level, cell, theme)),
    pillar: (cell) => tex(`pl|${cell}`, () => drawPillar(cell)),
    doorBar: (len, th) => tex(`db|${len}|${th}`, () => drawDoorBar(len, th)),
    glyph: (c, size) => tex(`g|${c}|${size}`, () => drawGlyph(c, size)),
    glow: (size, color) => tex(`gl|${size}|${color}`, () => drawGlow(size, color)),
    doorLight: () => tex('dl', () => drawDoorLight(128, 96)),
    chevron: (size) => tex(`ch|${size}`, () => drawChevron(size)),
    spark: () => tex('spark', () => drawSpark(32)),
    confetti: () => tex('conf', () => drawConfetti(14, 8)),
    ring: () => tex('ring', () => drawRing(128)),
    select: (w, h, cell) => tex(`sel|${w}|${h}|${cell}`, () => drawSelect(w, h, cell)),
    hand: (size) => tex(`hand|${size}`, () => drawHand(size)),
    // para a loja/HTML: imagem de pré-visualização de um material
    previewDataURL(material, size) {
      const c = canvas(size * 2.2, size * 1.25), ctx = c.getContext('2d');
      ctx.drawImage(drawBlock(1, 1, size, 0, material), 0, 0);
      ctx.drawImage(drawBlock(1, 1, size, 3, material), size * 0.6, size * 0.25);
      ctx.drawImage(drawBlock(1, 1, size, 2, material), size * 1.2, 0);
      return c.toDataURL('image/png');
    },
    blockDataURL(w, h, cell, color, material, overlay) {
      const c = canvas(w * cell, h * cell), ctx = c.getContext('2d');
      ctx.drawImage(drawBlock(w, h, cell, color, material), 0, 0);
      if (overlay === 'ice') ctx.drawImage(drawIce(w, h, cell), 0, 0);
      if (overlay === 'lock') { const s = cell * 0.62; ctx.drawImage(drawPadlock(s), (w * cell - s) / 2, (h * cell - cell * 0.12 - s) / 2); }
      if (overlay === 'key') { const s = cell * 0.42; ctx.drawImage(drawKey(s), w * cell - s - cell * 0.04, cell * 0.02); }
      if (overlay === 'h' || overlay === 'v') ctx.drawImage(drawAxisArrow(w, h, cell, overlay), 0, 0);
      return c.toDataURL('image/png');
    },
    pillarDataURL(cell) { return drawPillar(cell).toDataURL('image/png'); },
  };
})();
