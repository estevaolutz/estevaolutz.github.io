/* Cenários: cada música tem o seu. A parte parada é desenhada uma vez e guardada. */
{
let guarda = { k: '', c: null };
const parado = (k, W, H, f) => { if (guarda.k !== k + W + 'x' + H) { const c = document.createElement('canvas'); c.width = W; c.height = H; f(c.getContext('2d')); guarda = { k: k + W + 'x' + H, c }; } return guarda.c; };
const rnd = s => { const x = Math.sin(s * 127.1) * 43758.5; return x - Math.floor(x); };
const CHAO = .74;
const poli = (g, cor, ...p) => { g.fillStyle = cor; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.fill(); };
const P = {
  carnaval(g, W, H, b, pul) {
    g.drawImage(parado('car', W, H, g => { g.fillStyle = '#ff4f9a'; g.fillRect(0, 0, W, H); for (let i = 0; i < 16; i++) if (i % 2) { const a = i * Math.PI / 8, a2 = a + Math.PI / 8, R = W; poli(g, '#ff6cad', [W / 2, H * CHAO], [W / 2 + Math.cos(a) * R, H * CHAO + Math.sin(a) * R], [W / 2 + Math.cos(a2) * R, H * CHAO + Math.sin(a2) * R]); } g.fillStyle = '#ffd23f'; g.fillRect(0, H * CHAO, W, H); g.fillStyle = '#ffbf1f'; g.fillRect(0, H * CHAO, W, H * .012); }), 0, 0);
    const cs = ['#fff8e4', '#0fb5c9', '#ffd23f', '#3a2bd0', '#2fbf5b'];
    for (let l = 0; l < 3; l++) { const y0 = H * (.13 + l * .07), n = 22, sag = H * (.07 + l * .015); g.strokeStyle = '#3a0a24'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y0); g.quadraticCurveTo(W / 2, y0 + sag * 2, W, y0); g.stroke(); for (let i = 0; i < n; i++) { const t = (i + .5 + l * .3) / n, x = W * t, y = y0 + sag * 4 * t * (1 - t), w = W / n * .62, h = w * 1.05, d = Math.sin(b * Math.PI / 2 + i + l) * w * .14; poli(g, cs[(i + l * 2) % 5], [x - w / 2, y], [x + w / 2, y], [x + w / 2 + d, y + h], [x + d, y + h * .68], [x - w / 2 + d, y + h]); } }
    for (let i = 0; i < 60; i++) { const y = (rnd(i) * H + b * H * .05 * (1 + rnd(i + 9))) % H, x = rnd(i + 50) * W + Math.sin(b + i) * 14; g.fillStyle = cs[i % 5]; g.save(); g.translate(x, y); g.rotate(b + i); g.fillRect(-5, -3, 10, 6); g.restore(); }
  },
  lagoa(g, W, H, b, pul) {
    g.drawImage(parado('lag', W, H, g => { g.fillStyle = '#ffe14d'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff3a8'; g.beginPath(); g.arc(W * .5, H * .4, H * .27, 0, 7); g.fill();
      const m = (cor, pts) => { g.fillStyle = cor; g.beginPath(); g.moveTo(-10, H * .6); for (let i = 0; i < pts.length; i++) { const [x, y] = pts[i], [px, py] = pts[i - 1] || [-.02, .6]; g.bezierCurveTo((px + (x - px) * .5) * W, py * H, (px + (x - px) * .5) * W, y * H, x * W, y * H); } g.lineTo(W + 10, H * .62); g.lineTo(-10, H * .62); g.fill(); };
      m('#3fc3b0', [[.07, .42], [.15, .5], [.235, .2], [.31, .5], [.5, .54], [.62, .47], [.75, .52], [.9, .4], [1.02, .5]]); g.strokeStyle = '#3fc3b0'; g.lineWidth = H * .006; g.beginPath(); g.moveTo(W * .235, H * .21); g.lineTo(W * .235, H * .15); g.moveTo(W * .235 - H * .025, H * .168); g.lineTo(W * .235 + H * .025, H * .168); g.stroke();
      m('#0d8a86', [[.1, .55], [.3, .56], [.6, .57], [.79, .3], [.835, .4], [.875, .26], [.96, .53], [1.02, .57]]); g.fillStyle = '#0fb5c9'; g.fillRect(0, H * .6, W, H); g.fillStyle = '#ff9d5c'; g.fillRect(0, H * CHAO, W, H); g.fillStyle = '#f5823c'; for (let x = 0; x < W; x += W / 14) g.fillRect(x, H * CHAO, 3, H); g.fillStyle = '#fff'; g.fillRect(0, H * CHAO, W, H * .014); }), 0, 0);
    g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 26; i++) { const y = H * (.615 + .115 * rnd(i)), w = W * (.03 + .05 * rnd(i + 5)) * (1 + pul * .5); g.fillRect((rnd(i + 20) * W + Math.sin(b * .8 + i) * 20) % W, y, w, 3); }
  },
  disco(g, W, H, b, pul) {
    g.fillStyle = '#0c6b52'; g.fillRect(0, 0, W, H); const cx = W / 2, cy = H * .17, r = H * .085;
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + b * .12; g.fillStyle = i % 2 ? 'rgba(255,158,203,.16)' : 'rgba(255,225,77,.13)'; poli(g, g.fillStyle, [cx, cy], [cx + Math.cos(a) * W, cy + Math.sin(a) * W], [cx + Math.cos(a + .2) * W, cy + Math.sin(a + .2) * W]); }
    for (let i = 0; i < 46; i++) { const a = rnd(i) * 6.28 + b * .15, d = W * (.12 + .5 * rnd(i + 7)); g.fillStyle = 'rgba(255,255,255,' + (.18 + .3 * rnd(i + Math.floor(b))) + ')'; g.beginPath(); g.ellipse(cx + Math.cos(a) * d, H * .34 + Math.sin(a) * d * .45, H * .013, H * .009, a, 0, 7); g.fill(); }
    g.strokeStyle = '#032a20'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, cy); g.stroke(); g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = '#c8dfe6'; g.fill(); g.clip(); for (let i = -6; i < 7; i++) for (let j = -6; j < 7; j++) { const k = rnd(i * 13 + j * 7 + Math.floor(b * 2)); g.fillStyle = k > .8 ? '#fff' : k > .5 ? '#ff9ecb' : k > .3 ? '#8fb8c4' : '#5f8b98'; const y = cy + Math.sin(j / 7 * 1.57) * r, w = Math.cos(j / 7 * 1.57); g.fillRect(cx + Math.sin(((i + (b * .5) % 1) / 7) * 1.57) * r * w, y, r * .14 * w + 1, r * .16); } g.restore(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    const hy = H * CHAO, n = 10, cs = ['#ff9ecb', '#ffd23f', '#19c3a0', '#ff6a4d']; g.fillStyle = '#032a20'; g.fillRect(0, hy, W, H);
    for (let j = 0; j < 4; j++) { const y0 = hy + (H - hy) * (j / 4) ** 1.4, y1 = hy + (H - hy) * ((j + 1) / 4) ** 1.4, k0 = 1 + (j / 4) ** 1.4 * .7, k1 = 1 + ((j + 1) / 4) ** 1.4 * .7; for (let i = -n; i < n; i++) { const q = rnd(i * 5 + j * 11 + Math.floor(b) * 3), w = W / n * .62; poli(g, cs[Math.floor(q * 4)] + (q > .45 ? 'ff' : '55'), [cx + i * w * k0 + 2, y0 + 2], [cx + (i + 1) * w * k0 - 2, y0 + 2], [cx + (i + 1) * w * k1 - 2, y1 - 1], [cx + i * w * k1 + 2, y1 - 1]); } }
  },
  rock(g, W, H, b, pul) {
    g.fillStyle = '#2246c8'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) { const x = W * (i + .5) / 6, a = Math.sin(b * .39 + i * 1.3) * .35, L = H * .9; poli(g, i % 2 ? 'rgba(255,122,26,.5)' : 'rgba(255,240,200,.26)', [x - 8, 0], [x + 8, 0], [x + Math.sin(a) * L + W * .07, L], [x + Math.sin(a) * L - W * .07, L]); g.fillStyle = '#07123c'; g.fillRect(x - 18, 0, 36, 20); }
    const c = parado('rock', W, H, g => { const hy = H * CHAO, w = W / 9; for (let i = 0; i < 9; i++) { const h = H * (i === 0 || i === 8 ? .4 : i === 1 || i === 7 ? .3 : .19); g.fillStyle = '#0b1030'; g.fillRect(i * w + 3, hy - h, w - 6, h); g.fillStyle = '#ff7a1a'; g.fillRect(i * w + 3, hy - h, w - 6, H * .02); const n = Math.max(1, Math.round((h - H * .03) / (w * .85))); for (let j = 0; j < n; j++) { const s = Math.min((h - H * .03) / n, w) * .82; g.fillStyle = '#1b2454'; g.beginPath(); g.arc((i + .5) * w, hy - (j + .5) * (h - H * .03) / n, s / 2, 0, 7); g.fill(); g.fillStyle = '#07123c'; g.beginPath(); g.arc((i + .5) * w, hy - (j + .5) * (h - H * .03) / n, s / 5, 0, 7); g.fill(); } } g.fillStyle = '#ff7a1a'; g.fillRect(0, hy, W, H); g.fillStyle = '#e0620a'; for (let y = hy; y < H; y += H * .05) g.fillRect(0, y, W, 4); }); g.drawImage(c, 0, 0);
  },
  paredao(g, W, H, b, pul) {
    const hy = H * CHAO; g.fillStyle = '#1b1f24'; g.fillRect(0, 0, W, H); const s = Math.min(hy / 3.05, W / 8.2), n = Math.ceil(W / s / 2) * 2, x0 = (W - n * s) / 2;
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const x = x0 + (i + .5) * s, y = hy - (j + .5) * s, gr = j < 2, k = gr ? 1 + pul * .09 : 1; g.fillStyle = '#2a3037'; g.beginPath(); g.roundRect(x - s * .48, y - s * .48, s * .96, s * .96, s * .07); g.fill(); if (gr) { g.fillStyle = '#b9f227'; g.beginPath(); g.arc(x, y, s * .4, 0, 7); g.fill(); g.fillStyle = '#111417'; g.beginPath(); g.arc(x, y, s * .37, 0, 7); g.fill(); g.fillStyle = '#333b44'; g.beginPath(); g.arc(x, y, s * .3 * k, 0, 7); g.fill(); g.fillStyle = '#b9f227'; g.globalAlpha = .35 + pul * .65; g.beginPath(); g.arc(x, y, s * .11 * k, 0, 7); g.fill(); g.globalAlpha = 1; } else { for (const q of [-.22, .22]) { g.fillStyle = '#111417'; g.beginPath(); g.arc(x + q * s, y, s * .17, 0, 7); g.fill(); g.fillStyle = (i + Math.floor(b)) % 3 ? '#454f5a' : '#ff4f9a'; g.beginPath(); g.arc(x + q * s, y, s * .08, 0, 7); g.fill(); } } }
    g.fillStyle = '#b9f227'; g.fillRect(0, hy, W, H); g.fillStyle = '#9fd615'; for (let i = 0; i < 9; i++) g.fillRect(W * i / 9, hy, W / 18, H);
  },
  barras(g, W, H, b, pul) {
    g.fillStyle = '#ff6a3d'; g.fillRect(0, 0, W, H); const n = 18, w = W / n; for (let i = 0; i < n; i++) { const h = H * (.12 + .3 * rnd(i + Math.floor(b * 2) * 3) * (.45 + pul * .55) + .1 * Math.sin(i * .9 + b)); g.fillStyle = i % 2 ? '#ff8a5e' : '#ffd23f'; g.fillRect(i * w + 5, H * CHAO - h, w - 10, h); } g.fillStyle = '#1f7a8c'; g.fillRect(0, H * CHAO, W, H); g.fillStyle = '#186373'; g.fillRect(0, H * CHAO, W, H * .014);
  },
  sala(g, W, H, b) { // tela inicial
    g.drawImage(parado('sala', W, H, g => { g.fillStyle = '#ffd23f'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffdd66'; g.beginPath(); g.arc(W * .74, H * .4, H * .47, 0, 7); g.fill(); g.fillStyle = '#ff4f9a'; g.fillRect(0, H * .7, W, H); }), 0, 0);
  },
};
window.Palco = { CHAO, fundo: (g, W, H, nome, b, pul) => P[nome](g, W, H, b, pul) };
}
