/* Pentaminós de Titanita — tela, peças de cristal, entrada (mouse, toque, teclado, joystick), fases e progresso.
   Núcleo (peças, solucionador) em nucleo.js; som em som.js. Decisões e como testar: CLAUDE.md. */
(() => {
'use strict';
const { SHAPES, IDS, transform, orientacaoDe, CAPITULOS, NIVEIS, NIVEL, resolve, canonica, gradeDe } = window.Pento;
const Som = window.SomPento;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const TAU = Math.PI * 2;
const fmtT = s => { s = Math.max(0, Math.round(s)); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const fmtN = n => n.toLocaleString('pt-BR');
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- configuração e progresso (localStorage) ----------
   Chaves antigas mantidas: pento-state (jogo em andamento da 1ª versão, só lido) e pento-found-<fase> (soluções achadas). */
const cfg = Object.assign({ mus: 0.7, sfx: 0.8, mudo: false, paleta: 'titanita', letras: true, qual: 'auto' }, LS.get('pento-config', {}));
const salvaCfg = () => LS.set('pento-config', cfg);
let prog = LS.get('pento-progresso', {});       // {fase: {v: vezes, t: melhor tempo sem dica}}
let andamento = LS.get('pento-andamento', null); // {fase: {tr, p:{id:[rot,flip,r,c]}, ordem, t, d, m, aj}}
if (!andamento) {
  andamento = {};
  const velho = LS.get('pento-state', null);
  if (velho && NIVEL[velho.key] && velho.pieces) {
    const p = {}, ordem = [];
    for (const id of IDS) { const q = velho.pieces[id]; if (!q) continue; p[id] = q.pos ? [q.rot | 0, q.flip ? 1 : 0, q.pos[0], q.pos[1]] : [q.rot | 0, q.flip ? 1 : 0]; if (q.pos) ordem.push(id); }
    andamento[velho.key] = { tr: !!velho.transposed, p, ordem, t: 0, d: velho.cheated ? 1 : 0, m: ordem.length, aj: !!velho.cheated };
    LS.set('pento-ultimo', velho.key);
  }
}
const achadas = id => LS.get('pento-found-' + id, []);

/* ---------- ícones ---------- */
const IC = {
  voltar: '<path d="M10 3 5 8l5 5"/>', menu: '<path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/>',
  tempo: '<circle cx="8" cy="8.6" r="5.2"/><path d="M8 5.8v3l1.8 1.2M6.4 1.8h3.2"/>',
  pecas: '<path d="M2.5 2.5h4v4h4v4h3v3h-7v-4h-4z"/>', cristal: '<path d="M8 1.6 13.5 6 8 14.4 2.5 6zM2.5 6h11M6 6l2 8.4L10 6 8 1.6 6 6"/>',
  som: '<path d="M2.5 6.2h2.3L8 3.4v9.2L4.8 9.8H2.5zM10.4 5.6a3.4 3.4 0 0 1 0 4.8M12.2 3.8a6 6 0 0 1 0 8.4"/>',
  mudo: '<path d="M2.5 6.2h2.3L8 3.4v9.2L4.8 9.8H2.5zM10.6 6l3 4M13.6 6l-3 4"/>',
  cheia: '<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/>',
  desfazer: '<path d="M5.5 3 2.5 6l3 3M2.5 6h6.7a4 4 0 0 1 0 8H6"/>', refazer: '<path d="M10.5 3l3 3-3 3M13.5 6H6.8a4 4 0 0 0 0 8H10"/>',
  girar: '<path d="M13.2 8a5.2 5.2 0 1 1-1.6-3.8M13.4 1.8v3h-3"/>', espelhar: '<path d="M8 1.8v12.4M5.6 4.4 2.2 11.6h3.4zM10.4 4.4l3.4 7.2h-3.4z"/>',
  dica: '<path d="M5.6 10.6a4.3 4.3 0 1 1 4.8 0v1.6H5.6zM6.3 14.4h3.4"/>', recolher: '<path d="M2.5 9.5v4h11v-4M8 2v7.5M5.2 6.8 8 9.6l2.8-2.8"/>'
};
function poeIcones() { $$('i[data-ic]').forEach(i => { i.innerHTML = `<svg viewBox="0 0 16 16">${IC[i.dataset.ic] || ''}</svg>`; }); }

/* ---------- cores dos cristais ----------
   Titanita (esfeno): do verde-cromo ao mel e ao conhaque. Prisma: as cores da 1ª versão. [matiz, saturação, luz] */
const PALETAS = {
  titanita: { F: [40, 88, 53], I: [152, 62, 38], L: [13, 74, 44], N: [76, 58, 36], P: [52, 92, 61], T: [92, 70, 50], U: [27, 92, 52], V: [172, 52, 40], W: [46, 58, 74], X: [24, 58, 30], Y: [126, 58, 45], Z: [64, 84, 47] },
  prisma: { F: [36, 79, 57], I: [192, 50, 58], L: [13, 59, 55], N: [260, 47, 66], P: [49, 71, 66], T: [150, 43, 60], U: [339, 51, 56], V: [215, 62, 57], W: [72, 51, 57], X: [18, 83, 65], Y: [187, 49, 69], Z: [281, 57, 72] }
};
const hsl = (h, s, l, a = 1) => `hsla(${(h % 360 + 360) % 360},${clamp(s, 0, 100)}%,${clamp(l, 0, 100)}%,${a})`;
const corDe = id => PALETAS[cfg.paleta][id];

/* ---------- tela ---------- */
const cv = $('#cv'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, LEVE = false;
let fundo = document.createElement('canvas');
let sujo = true;
const L = { c: 40, bx: 0, by: 0, pad: 12, slots: {}, t: 20, modo: 'baixo', bandeja: null };  // leiaute atual
let cena = 'abertura';
let J = null;        // jogo atual
const pilha = [];    // telas abertas por cima

function novaQualidade() {
  LEVE = cfg.qual === 'leve' || (cfg.qual === 'auto' && autoLeve);
  document.body.classList.toggle('leve', LEVE);
}
let autoLeve = false;

/* ---------- sprites das peças (um por peça/giro/espelho, no tamanho da casa do tabuleiro) ---------- */
let sprites = new Map(), spriteC = 0;
function limpaSprites() { sprites = new Map(); }
function hashId(id, rot, flip) { return id.charCodeAt(0) * 131 + rot * 17 + (flip ? 7 : 0); }

function caminhoPeca(g, cells, tem, c, m, gap, rad) {
  g.beginPath();
  for (const [r, q] of cells) {
    const e = tem(r, q - 1), d = tem(r, q + 1), a = tem(r - 1, q), b = tem(r + 1, q);
    const x0 = m + q * c + (e ? -0.5 : gap), x1 = m + (q + 1) * c - (d ? -0.5 : gap);
    const y0 = m + r * c + (a ? -0.5 : gap), y1 = m + (r + 1) * c - (b ? -0.5 : gap);
    const tl = !a && !e ? rad : 0, tr = !a && !d ? rad : 0, br = !b && !d ? rad : 0, bl = !b && !e ? rad : 0;
    g.moveTo(x0 + tl, y0); g.lineTo(x1 - tr, y0); if (tr) g.arcTo(x1, y0, x1, y0 + tr, tr);
    g.lineTo(x1, y1 - br); if (br) g.arcTo(x1, y1, x1 - br, y1, br);
    g.lineTo(x0 + bl, y1); if (bl) g.arcTo(x0, y1, x0, y1 - bl, bl);
    g.lineTo(x0, y0 + tl); if (tl) g.arcTo(x0, y0, x0 + tl, y0, tl);
    g.closePath();
  }
}

function fazSprite(id, rot, flip) {
  const cells = transform(SHAPES[id], rot, flip);
  const Wc = Math.max(...cells.map(x => x[1])) + 1, Hc = Math.max(...cells.map(x => x[0])) + 1;
  const c = spriteC, m = Math.ceil(2 * DPR);
  const cvs = document.createElement('canvas'); cvs.width = Wc * c + 2 * m; cvs.height = Hc * c + 2 * m;
  const g = cvs.getContext('2d');
  const set = new Set(cells.map(x => x[0] * 8 + x[1])), tem = (r, q) => r >= 0 && q >= 0 && set.has(r * 8 + q);
  const [h, s, l] = corDe(id);
  const gap = Math.max(0.75, c * 0.022), rad = c * 0.15, bz = c * 0.2;
  const R = rng(hashId(id, 0, false) * 977 + 13);    // mesmas "inclusões" em todos os giros

  // corpo
  caminhoPeca(g, cells, tem, c, m, gap, rad);
  const gr = g.createLinearGradient(0, 0, cvs.width * 0.8, cvs.height);
  gr.addColorStop(0, hsl(h + 5, s, l + 9)); gr.addColorStop(0.5, hsl(h, s, l)); gr.addColorStop(1, hsl(h - 9, s + 5, l - 15));
  g.fillStyle = gr; g.fill();
  g.save(); g.clip();

  // luz por dentro: o cristal é translúcido, a luz que entra em cima à esquerda sai embaixo à direita
  const lg0 = g.createRadialGradient(cvs.width * 0.72, cvs.height * 0.78, 0, cvs.width * 0.72, cvs.height * 0.78, Math.max(cvs.width, cvs.height) * 0.75);
  lg0.addColorStop(0, hsl(h + 10, s + 8, l + 20, 0.5)); lg0.addColorStop(0.5, hsl(h + 4, s, l + 6, 0.12)); lg0.addColorStop(1, hsl(h, s, l, 0));
  g.fillStyle = lg0; g.fillRect(0, 0, cvs.width, cvs.height);
  // planos de clivagem: cunhas grandes de borda viva que atravessam a peça (titanita = esfeno, "cunha")
  const big = (Wc + Hc) * c, nPl = 4 + Math.floor(R() * 2), fogo = [];
  const angs = [0.62, -0.95, 1.38, -0.3];
  for (let k = 0; k < nPl; k++) {
    const px = m + R() * Wc * c, py = m + R() * Hc * c, an = angs[k % 4] + (R() - 0.5) * 0.5 + (R() < 0.5 ? Math.PI : 0);
    const claro = k % 2 === 0, fundoF = c * (0.7 + R() * 0.9);
    g.save(); g.translate(px, py); g.rotate(an);
    const fg = g.createLinearGradient(0, 0, 0, fundoF);
    if (claro) { fg.addColorStop(0, hsl(h + 12, s + 5, l + 30, 0.34)); fg.addColorStop(1, hsl(h + 12, s, l + 30, 0)); }
    else { fg.addColorStop(0, hsl(h - 14, s + 5, l - 30, 0.4)); fg.addColorStop(1, hsl(h - 14, s, l - 30, 0)); }
    g.fillStyle = fg; g.fillRect(-big, 0, big * 2, fundoF);
    g.fillStyle = claro ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.1)'; g.fillRect(-big, -Math.max(0.6, c * 0.012), big * 2, Math.max(0.6, c * 0.012));
    g.restore();
    if (R() < 0.75) fogo.push([px, py, an, R()]);
  }
  // dispersão (o "fogo" da titanita): um fio de arco-íris ao longo de algumas arestas internas
  if (!LEVE) {
    g.globalCompositeOperation = 'lighter';
    for (const [px, py, an, u] of fogo) {
      g.save(); g.translate(px, py); g.rotate(an);
      const x0 = (u - 0.5) * c * 1.6, len = c * (0.9 + u * 0.8), e = Math.max(0.8, c * 0.024);
      [[4, 0], [42, 1], [140, 2], [215, 3], [275, 4]].forEach(([hue, i]) => {
        const sg = g.createLinearGradient(x0, 0, x0 + len, 0);
        sg.addColorStop(0, hsl(hue, 100, 60, 0)); sg.addColorStop(0.5, hsl(hue, 100, 60, 0.3)); sg.addColorStop(1, hsl(hue, 100, 60, 0));
        g.fillStyle = sg; g.fillRect(x0, i * e * 0.8, len, e);
      });
      g.restore();
    }
    g.globalCompositeOperation = 'source-over';
  }
  // emendas entre as casas (deixam contar os cinco quadrados)
  g.lineWidth = Math.max(1, c * 0.02);
  for (const [r, q] of cells) {
    const x = m + q * c, y = m + r * c;
    if (tem(r, q + 1)) { g.strokeStyle = hsl(h - 10, s, l - 26, 0.3); g.beginPath(); g.moveTo(x + c, y + bz * 0.6); g.lineTo(x + c, y + c - bz * 0.6); g.stroke();
      g.strokeStyle = hsl(h + 10, s, l + 30, 0.16); g.beginPath(); g.moveTo(x + c + g.lineWidth, y + bz * 0.6); g.lineTo(x + c + g.lineWidth, y + c - bz * 0.6); g.stroke(); }
    if (tem(r + 1, q)) { g.strokeStyle = hsl(h - 10, s, l - 26, 0.3); g.beginPath(); g.moveTo(x + bz * 0.6, y + c); g.lineTo(x + c - bz * 0.6, y + c); g.stroke();
      g.strokeStyle = hsl(h + 10, s, l + 30, 0.16); g.beginPath(); g.moveTo(x + bz * 0.6, y + c + g.lineWidth); g.lineTo(x + c - bz * 0.6, y + c + g.lineWidth); g.stroke(); }
  }
  // bisel: uma faceta por aresta de fora; luz de cima e da esquerda
  const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];   // normal (dr, dq): cima, direita, baixo, esquerda
  const LUZ = [['255,255,255', 0.62, 0.16], ['12,8,2', 0.34, 0.1], ['12,8,2', 0.56, 0.2], ['255,255,255', 0.34, 0.06]];
  const half = c / 2;
  for (const [r, q] of cells) {
    const cx = m + (q + 0.5) * c, cy = m + (r + 0.5) * c;
    for (let d = 0; d < 4; d++) {
      const [nr, nq] = DIRS[d]; if (tem(r + nr, q + nq)) continue;
      const tr = nq, tq = -nr;      // tangente (sentido horário)
      const nx = nq, ny = nr, tx = tq, ty = tr;
      const ladoI = tem(r - tr, q - tq), diagI = tem(r - tr + nr, q - tq + nq);
      const ladoF = tem(r + tr, q + tq), diagF = tem(r + tr + nr, q + tq + nq);
      const oI = !ladoI ? -(half - gap) : !diagI ? -half : -half - gap, iI = !ladoI ? oI + bz : !diagI ? oI : oI - bz;
      const oF = !ladoF ? (half - gap) : !diagF ? half : half + gap, iF = !ladoF ? oF - bz : !diagF ? oF : oF + bz;
      const P = (sv, dep) => [cx + tx * sv + nx * (half - gap - dep), cy + ty * sv + ny * (half - gap - dep)];
      const a = P(oI, 0), b = P(oF, 0), e = P(iF, bz), f = P(iI, bz);
      const [rgb, a0, a1] = LUZ[d];
      const lg = g.createLinearGradient(cx + nx * (half - gap), cy + ny * (half - gap), cx + nx * (half - gap - bz), cy + ny * (half - gap - bz));
      lg.addColorStop(0, `rgba(${rgb},${a0})`); lg.addColorStop(1, `rgba(${rgb},${a1})`);
      g.fillStyle = lg; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(e[0], e[1]); g.lineTo(f[0], f[1]); g.closePath(); g.fill();
      // quina interna do bisel
      g.strokeStyle = d === 0 || d === 3 ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.22)'; g.lineWidth = Math.max(0.75, c * 0.012);
      g.beginPath(); g.moveTo(f[0], f[1]); g.lineTo(e[0], e[1]); g.stroke();
    }
  }
  // brilho da "mesa": uma faixa de luz atravessando o cristal
  const bw = Math.hypot(cvs.width, cvs.height);
  const fx = g.createLinearGradient(0, 0, bw * 0.7, bw * 0.7);
  const p0 = 0.18 + R() * 0.2;
  fx.addColorStop(Math.max(0, p0 - 0.14), 'rgba(255,255,255,0)'); fx.addColorStop(p0, 'rgba(255,255,255,.2)'); fx.addColorStop(p0 + 0.05, 'rgba(255,255,255,.05)');
  fx.addColorStop(Math.min(1, p0 + 0.3), 'rgba(255,255,255,0)');
  g.fillStyle = fx; g.fillRect(0, 0, cvs.width, cvs.height);
  // brilho especular nos cantos de cima-esquerda
  for (const [r, q] of cells) {
    if (tem(r - 1, q) || tem(r, q - 1)) continue;
    const x = m + q * c + bz * 0.75, y = m + r * c + bz * 0.75, rr = c * 0.2;
    const rg = g.createRadialGradient(x, y, 0, x, y, rr);
    rg.addColorStop(0, 'rgba(255,255,255,.85)'); rg.addColorStop(0.35, 'rgba(255,255,255,.25)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  g.restore();
  // contorno
  caminhoPeca(g, cells, tem, c, m, gap, rad);
  g.strokeStyle = hsl(h - 8, s, Math.max(6, l - 34), 0.85); g.lineWidth = Math.max(1, c * 0.025); g.stroke();

  // sombra (silhueta borrada, feita uma vez)
  const ms = Math.ceil(c * 0.3);
  const sh = document.createElement('canvas'); sh.width = cvs.width + 2 * ms; sh.height = cvs.height + 2 * ms;
  const q2 = sh.getContext('2d');
  q2.shadowColor = 'rgba(0,0,0,1)'; q2.shadowBlur = c * 0.16; q2.shadowOffsetX = sh.width * 2; q2.shadowOffsetY = 0;
  q2.translate(ms - sh.width * 2, ms); caminhoPeca(q2, cells, tem, c, m, gap, rad); q2.fillStyle = '#000'; q2.fill();
  return { cvs, sh, ms, m, Wc, Hc, cells };
}
function sprite(id, rot, flip) {
  const k = id + rot + (flip ? 'f' : 'n');
  let s = sprites.get(k); if (!s) { s = fazSprite(id, rot, flip); sprites.set(k, s); }
  return s;
}

/* ---------- jogo ---------- */
function novoJogo(nivelId, demo) {
  const n = NIVEL[nivelId];
  J = { n, demo: !!demo, tr: false, h: n.h, w: n.w, casas: null, set: null, P: {}, ordem: [], hist: [], fut: [], t: 0, d: 0, m: 0, aj: false,
    rodando: false, resolvido: false, sel: null, mao: null, previa: null, pensando: false };
  for (const id of n.ids) J.P[id] = { id, rot: 0, flip: false, pos: null, x: 0, y: 0, s: 1, alt: 0.25, ang: 0, fl: 0, flash: 0, trem: 0, alerta: 0, a: 1, espera: 0, z: 0, nasce: true };
  orienta(false);
}
function orienta(tr) {
  const n = J.n; J.tr = tr; J.h = tr ? n.w : n.h; J.w = tr ? n.h : n.w;
  J.casas = n.casas.map(([r, c]) => tr ? [c, r] : [r, c]);
  J.set = new Set(J.casas.map(([r, c]) => r * 64 + c));
}
function transpoe() {     // troca linhas por colunas mantendo as peças onde estão
  const tr = !J.tr;
  for (const id of J.n.ids) {
    const p = J.P[id]; const cs = cel(p).map(([r, c]) => [c + (p.pos ? p.pos[1] : 0), r + (p.pos ? p.pos[0] : 0)]);
    const o = orientacaoDe(id, cs); p.rot = o.rot; p.flip = o.flip;
    if (p.pos) p.pos = [Math.min(...cs.map(x => x[0])), Math.min(...cs.map(x => x[1]))];
  }
  J.hist = []; J.fut = [];
  orienta(tr);
}
const cel = p => transform(SHAPES[p.id], p.rot, p.flip);
const dims = p => { const s = sprite(p.id, p.rot, p.flip); return [s.Wc, s.Hc]; };
function ocupacao(menos) {
  const m = new Map();
  for (const id of J.n.ids) { if (id === menos) continue; const p = J.P[id]; if (!p.pos) continue; for (const [r, c] of cel(p)) m.set((p.pos[0] + r) * 64 + p.pos[1] + c, id); }
  return m;
}
function cabe(id, pos, cells, occ) {
  occ = occ || ocupacao(id);
  for (const [r, c] of cells) { const R = pos[0] + r, C = pos[1] + c; if (R < 0 || C < 0 || !J.set.has(R * 64 + C) || occ.has(R * 64 + C)) return false; }
  return true;
}
const postas = () => J.ordem.map(id => { const p = J.P[id]; return { id, rot: p.rot, flip: p.flip, pos: p.pos }; });
const nPostas = () => J.n.ids.filter(id => J.P[id].pos).length;

function foto() { const o = {}; for (const id of J.n.ids) { const p = J.P[id]; o[id] = [p.rot, p.flip ? 1 : 0].concat(p.pos || []); } return { o, ordem: J.ordem.slice(), t: J.t, d: J.d, aj: J.aj }; }
function aplicaFoto(f) {
  for (const id of J.n.ids) { const q = f.o[id], p = J.P[id]; if (!q) continue;
    if (p.rot !== q[0] || p.flip !== !!q[1]) { p.rot = q[0]; p.flip = !!q[1]; }
    p.pos = q.length > 2 ? [q[2], q[3]] : null; }
  J.ordem = f.ordem.filter(id => J.P[id] && J.P[id].pos);
  // tempo e dicas nunca voltam atrás (desfazer um "Recolher" não zera o relógio)
  if (f.t > J.t) J.t = f.t; if (f.d > J.d) J.d = f.d; if (f.aj) J.aj = true;
}
function marca() { J.hist.push(foto()); if (J.hist.length > 300) J.hist.shift(); J.fut = []; }
function desfaz() {
  if (!J || J.demo || !J.hist.length || arr) return;
  soltaMao(true);
  J.fut.push(foto()); aplicaFoto(J.hist.pop()); J.resolvido = false; depois(); Som.fx('desfazer');
}
function refaz() {
  if (!J || J.demo || !J.fut.length || arr) return;
  soltaMao(true);
  J.hist.push(foto()); aplicaFoto(J.fut.pop()); depois(); Som.fx('refazer');
  if (nPostas() === J.n.ids.length) vence();
}
function salva() {
  if (!J || J.demo) return;
  const p = {}; for (const id of J.n.ids) { const q = J.P[id]; p[id] = [q.rot, q.flip ? 1 : 0].concat(q.pos || []); }
  const vazio = !J.ordem.length && !J.t;
  if (vazio) delete andamento[J.n.id]; else andamento[J.n.id] = { tr: J.tr, p, ordem: J.ordem, t: Math.round(J.t), d: J.d, m: J.m, aj: J.aj };
  LS.set('pento-andamento', andamento); LS.set('pento-ultimo', J.n.id);
}
function depois() {   // depois de qualquer mudança nas peças
  alvos(); atualizaHud(); salva(); sujo = true;
  Som.musica.progresso(nPostas() / J.n.ids.length);
}

/* ---------- leiaute ---------- */
function ladoSlot(id) { return id === 'I' ? 5 : 'LNY'.includes(id) ? 4 : 3; }
function empacota(ids, t, rw, rh) {
  const g = Math.max(5, t * 0.45), linhas = []; let lin = { w: 0, h: 0, it: [] };
  for (const id of ids) {
    const s = ladoSlot(id) * t + g;
    if (lin.it.length && lin.w + s > rw) { linhas.push(lin); lin = { w: 0, h: 0, it: [] }; }
    if (s > rw) return null;
    lin.it.push({ id, s }); lin.w += s; lin.h = Math.max(lin.h, s);
  }
  linhas.push(lin);
  // altura real de cada linha: as peças de 4 e 5 só ocupam a altura que mostram deitadas, mas o slot é quadrado para girar sem empurrar as outras
  const alt = linhas.reduce((a, l) => a + l.h, 0);
  if (alt > rh) return null;
  return { linhas, alt, larg: Math.max(...linhas.map(l => l.w)) };
}
function cabeBandeja(ids, rw, rh, teto) {
  if (rw < 30 || rh < 30) return null;
  let lo = 5, hi = teto, melhor = null;
  for (let i = 0; i < 14; i++) { const t = (lo + hi) / 2, e = empacota(ids, t, rw, rh); if (e) { melhor = { t, e }; lo = t; } else hi = t; }
  return melhor;
}
function ordemBandeja(ids) { return ids.slice().sort((a, b) => ladoSlot(b) - ladoSlot(a) || IDS.indexOf(a) - IDS.indexOf(b)); }

function leiaute() {
  W = window.innerWidth; H = window.innerHeight;
  novaQualidade();
  DPR = LEVE ? Math.min(window.devicePixelRatio || 1, 1.25) : Math.min(window.devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(W * DPR) || cv.height !== Math.round(H * DPR)) { cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); }
  if (!J) return;
  const n = J.n, cMax = Math.round(clamp(Math.min(W, H) / 11.5, 68, 110));     // em tela grande as casas crescem
  let melhor = null;
  if (J.demo) {
    // vitrine da abertura: só a caixa, no espaço que sobra ao lado/acima do menu
    const capa = $('.capa').getBoundingClientRect(), deit = W > H && H <= 560;
    const ar = deit ? { x: 12, y: 12, w: capa.left - 24, h: H - 24 } : { x: 12, y: 46, w: W - 24, h: capa.top - 46 - 14 };
    for (const tr of [false, true]) {
      const h = tr ? n.w : n.h, w = tr ? n.h : n.w;
      const c = Math.floor(Math.min(cMax, ar.w / (w + 0.9), ar.h / (h + 0.9)));
      if (!melhor || c > melhor.c) melhor = { c, tr, ar, modo: 'demo' };
    }
    if (melhor.tr !== J.tr) transpoe();
    const c = Math.max(8, melhor.c); L.c = c; L.pad = Math.round(c * 0.3); L.modo = 'demo'; L.bandeja = null; L.slots = {};
    L.bx = Math.round(melhor.ar.x + (melhor.ar.w - J.w * c) / 2); L.by = Math.round(melhor.ar.y + (melhor.ar.h - J.h * c) / 2);
  } else {
    const rt = $('#topo').getBoundingClientRect(), ra = $('#acoes').getBoundingClientRect();
    const lateral = ra.height > ra.width;     // ações em coluna (celular deitado)
    const ar = lateral ? { x: ra.right + 6, y: rt.bottom + 2, w: W - ra.right - 14, h: H - rt.bottom - 8 } : { x: 8, y: rt.bottom + 4, w: W - 16, h: ra.top - rt.bottom - 8 };
    const ids = ordemBandeja(n.ids), gap = 10;
    for (const minimo of [0.52, 0.3, 0]) {      // a peça solta não deve ficar menor que metade da casa; em tela muito pequena, afrouxa
    if (melhor) break;
    for (const tr of [false, true]) {
      const h = tr ? n.w : n.h, w = tr ? n.h : n.w;
      if (tr && n.h === n.w) continue;
      for (const modo of ['baixo', 'lado']) {
        for (let c = cMax; c >= 12; c--) {
          const pad = Math.round(c * 0.3), bw = w * c + 2 * pad, bh = h * c + 2 * pad;
          if (bw > ar.w || bh > ar.h) continue;
          const rw = modo === 'baixo' ? ar.w : ar.w - bw - gap, rh = modo === 'baixo' ? ar.h - bh - gap : ar.h;
          const f = cabeBandeja(ids, rw - 8, rh - 8, c * 0.8);
          if (!f || (f.t < c * minimo && c > 12)) continue;
          const natural = (W >= H) === (w >= h);     // caixa deitada em tela larga, em pé em tela alta
          const nota = (c + f.t * 0.25) * (natural ? 1.25 : 1) + (tr === J.tr ? 0.4 : 0);
          if (!melhor || nota > melhor.nota) melhor = { nota, c, tr, modo, f, pad, bw, bh, rw, rh, ar };
          break;
        }
      }
    }
    }
    if (!melhor) return;
    if (melhor.tr !== J.tr) transpoe();
    const { c, modo, f, pad, bw, bh, ar: a } = melhor;
    L.c = c; L.pad = pad; L.modo = modo; L.t = f.t;
    let tx, ty, tw, th;
    if (modo === 'baixo') {
      const sobra = a.h - bh - gap - f.e.alt - 8, folga = Math.max(0, sobra) / 3;
      L.bx = Math.round(a.x + (a.w - bw) / 2 + pad); L.by = Math.round(a.y + folga + pad);
      tw = Math.min(a.w, Math.max(f.e.larg + 14, bw)); th = f.e.alt + 8; tx = a.x + (a.w - tw) / 2; ty = a.y + folga * 2 + bh + gap;
    } else {
      const sobra = a.w - bw - gap - f.e.larg - 8, folga = Math.max(0, sobra) / 3;
      L.bx = Math.round(a.x + folga + pad); L.by = Math.round(a.y + (a.h - bh) / 2 + pad);
      tw = f.e.larg + 8; th = Math.min(a.h, Math.max(f.e.alt + 14, bh)); tx = a.x + folga * 2 + bw + gap; ty = a.y + (a.h - th) / 2;
    }
    L.bandeja = { x: tx, y: ty, w: tw, h: th };
    L.slots = {};
    let y = ty + (th - f.e.alt) / 2;
    for (const lin of f.e.linhas) {
      let x = tx + (tw - lin.w) / 2;
      for (const it of lin.it) { L.slots[it.id] = { x, y: y + (lin.h - it.s) / 2, s: it.s }; x += it.s; }
      y += lin.h;
    }
  }
  const cd = Math.round(L.c * DPR);
  if (cd !== spriteC) { spriteC = cd; limpaSprites(); }
  alvos(true);
  pintaFundo();
  sujo = true;
}

// para onde cada peça deve ir (px CSS, centro). imediato = sem animação
function alvos(imediato) {
  if (!J) return;
  for (const id of J.n.ids) {
    const p = J.P[id]; if (arr && arr.id === id && arr.movido) continue;
    const [wc, hc] = dims(p);
    if (J.mao && J.mao.id === id) { p.tx = L.bx + (J.mao.c + wc / 2) * L.c; p.ty = L.by + (J.mao.r + hc / 2) * L.c - L.c * 0.12; p.ts = 1.03; p.talt = 1; }
    else if (p.pos) { p.tx = L.bx + (p.pos[1] + wc / 2) * L.c; p.ty = L.by + (p.pos[0] + hc / 2) * L.c; p.ts = 1; p.talt = 0; }
    else { const s = L.slots[id]; if (!s) continue; p.tx = s.x + s.s / 2; p.ty = s.y + s.s / 2; p.ts = L.t / L.c; p.talt = 0.3; }
    if (imediato || p.nasce) { p.x = p.tx; p.y = p.ty; p.s = p.ts; p.alt = p.talt; p.nasce = false; }
  }
}

/* ---------- fundo: céu de Titã, Saturno, caixa ---------- */
function pintaFundo() {
  fundo.width = cv.width; fundo.height = cv.height;
  const g = fundo.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0);
  const R = rng(2276);
  // céu: índigo no alto, névoa alaranjada de Titã no horizonte
  const sk = g.createLinearGradient(0, 0, 0, H);
  sk.addColorStop(0, '#070913'); sk.addColorStop(0.45, '#0e1020'); sk.addColorStop(0.8, '#1d1516'); sk.addColorStop(1, '#3a2213');
  g.fillStyle = sk; g.fillRect(0, 0, W, H);
  // estrelas (poucas: a névoa esconde quase todas)
  for (let i = 0; i < (LEVE ? 50 : 110); i++) {
    const x = R() * W, y = R() * R() * H * 0.8, r = 0.4 + R() * 0.9;
    g.fillStyle = `rgba(${225 + R() * 30 | 0},${215 + R() * 30 | 0},${190 + R() * 60 | 0},${0.15 + R() * 0.5})`;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  // Saturno, grande e pálido, meio fora da tela
  const demo = J && J.demo, m = Math.min(W, H), sr = m * (demo ? 0.17 : 0.2);
  const sx = W > H ? W * (demo ? 0.83 : 0.9) : W * 0.78, sy = W > H ? H * (demo ? 0.22 : 0.16) : H * (demo ? 0.1 : 0.09);
  g.save(); g.translate(sx, sy); g.rotate(-0.42); g.globalAlpha = demo ? 0.92 : 0.4;
  const anel = (frente) => {
    g.save(); g.beginPath(); if (frente) g.rect(-sr * 3, 0, sr * 6, sr * 2); else g.rect(-sr * 3, -sr * 2, sr * 6, sr * 2); g.clip();
    const passo = Math.max(1, sr * 0.012);
    for (let rx = sr * 1.24; rx < sr * 2.28; rx += passo) {
      const u = (rx / sr - 1.24) / 1.04;   // 0..1 de dentro para fora
      let a = u < 0.2 ? 0.1 + u * 0.6 : u < 0.62 ? 0.5 + 0.25 * Math.sin(u * 40) * 0.4 : u < 0.68 ? 0.03 : u < 0.95 ? 0.36 + 0.1 * Math.sin(u * 90) : 0.12;
      g.strokeStyle = `rgba(${226 - u * 30 | 0},${204 - u * 30 | 0},${160 - u * 20 | 0},${a * 0.8})`; g.lineWidth = passo * 1.15;
      g.beginPath(); g.ellipse(0, 0, rx, rx * 0.24, 0, 0, TAU); g.stroke();
    }
    g.restore();
  };
  anel(false);
  const pg = g.createRadialGradient(-sr * 0.38, -sr * 0.3, sr * 0.05, 0, 0, sr * 1.05);
  pg.addColorStop(0, '#f6e8bf'); pg.addColorStop(0.45, '#d9b877'); pg.addColorStop(0.8, '#8a623a'); pg.addColorStop(1, '#2a1a12');
  g.save(); g.beginPath(); g.arc(0, 0, sr, 0, TAU); g.clip(); g.fillStyle = pg; g.fillRect(-sr, -sr, sr * 2, sr * 2);
  for (let i = 0; i < 16; i++) { const y = -sr + (i + R() * 0.6) * sr / 8, hh = sr * (0.02 + R() * 0.07); g.fillStyle = R() < 0.5 ? `rgba(120,80,40,${0.06 + R() * 0.12})` : `rgba(255,240,200,${0.05 + R() * 0.1})`; g.fillRect(-sr, y, sr * 2, hh); }
  // sombra dos anéis no planeta
  g.strokeStyle = 'rgba(20,10,5,.28)'; g.lineWidth = sr * 0.07; g.beginPath(); g.ellipse(0, 0, sr * 1.6, sr * 0.36, 0, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
  g.restore();
  anel(true);
  g.restore();
  // névoa: faixas largas e suaves
  for (let i = 0; i < 4; i++) {
    const y = H * (0.55 + i * 0.13), hz = g.createLinearGradient(0, y - H * 0.16, 0, y + H * 0.16);
    hz.addColorStop(0, 'rgba(201,119,58,0)'); hz.addColorStop(0.5, `rgba(201,119,58,${0.05 + i * 0.012})`); hz.addColorStop(1, 'rgba(201,119,58,0)');
    g.fillStyle = hz; g.fillRect(0, y - H * 0.16, W, H * 0.32);
  }
  // escurece as bordas
  const vg = g.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.hypot(W, H) * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (J) pintaCaixa(g);
}

function pintaCaixa(g) {
  const c = L.c, pad = L.pad, bx = L.bx, by = L.by, tem = (r, q) => J.set.has(r * 64 + q) && r >= 0 && q >= 0;
  // casas fechadas por dentro (janelas) fazem parte da moldura
  const fora = new Set(), fila = [];
  for (let r = -1; r <= J.h; r++) for (let q = -1; q <= J.w; q++) if (r < 0 || q < 0 || r === J.h || q === J.w) { fora.add(r * 64 + q + 9999); fila.push([r, q]); }
  while (fila.length) { const [r, q] = fila.pop(); for (const [dr, dq] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const R2 = r + dr, Q = q + dq;
    if (R2 < 0 || Q < 0 || R2 >= J.h || Q >= J.w || tem(R2, Q) || fora.has(R2 * 64 + Q + 9999)) continue; fora.add(R2 * 64 + Q + 9999); fila.push([R2, Q]); } }
  const corpo = [];
  for (let r = 0; r < J.h; r++) for (let q = 0; q < J.w; q++) if (tem(r, q) || !fora.has(r * 64 + q + 9999)) corpo.push([r, q]);
  const caminho = (cres) => { g.beginPath(); for (const [r, q] of corpo) g.rect(bx + q * c - cres, by + r * c - cres, c + 2 * cres, c + 2 * cres); };
  // bandeja de apoio das peças soltas
  if (L.bandeja) {
    const b = L.bandeja; g.beginPath(); rr(g, b.x, b.y, b.w, b.h, 16);
    g.fillStyle = 'rgba(8,10,18,.34)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; g.stroke();
  }
  // sombra da caixa
  g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = c * 0.7; g.shadowOffsetY = c * 0.22;
  g.lineJoin = 'round'; g.lineWidth = pad * 2; g.strokeStyle = '#161a2b'; caminho(0); g.stroke(); g.restore();
  // moldura: metal escuro escovado com filete dourado
  g.lineJoin = 'round';
  const mg = g.createLinearGradient(bx, by - pad, bx + J.w * c * 0.4, by + J.h * c + pad);
  mg.addColorStop(0, '#2c3350'); mg.addColorStop(0.5, '#191d30'); mg.addColorStop(1, '#0e111d');
  g.lineWidth = pad * 2; g.strokeStyle = mg; caminho(0); g.stroke(); g.fillStyle = '#191d30'; g.fill();
  g.lineWidth = pad * 2 - 2; g.strokeStyle = 'rgba(255,255,255,.035)'; caminho(0); g.stroke();
  // janelas (casas fechadas por dentro): bloco da própria moldura, em relevo
  for (const [r, q] of corpo) {
    if (tem(r, q)) continue;
    const x = bx + q * c, y = by + r * c;
    g.fillStyle = mg; g.fillRect(x - 0.5, y - 0.5, c + 1, c + 1);
    g.fillStyle = 'rgba(255,255,255,.035)'; g.fillRect(x, y, c, c);
  }
  // fundo da caixa, casa por casa
  for (const [r, q] of J.casas) {
    const x = bx + q * c, y = by + r * c;
    const fg = g.createLinearGradient(x, y, x, y + c); fg.addColorStop(0, '#080a13'); fg.addColorStop(1, '#0d101c');
    g.fillStyle = fg; g.fillRect(x, y, c, c);
    g.strokeStyle = 'rgba(255,255,255,.055)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, c - 1, c - 1);
    // sombra interna nas bordas de cima e da esquerda
    if (!tem(r - 1, q)) { const s = g.createLinearGradient(0, y, 0, y + c * 0.3); s.addColorStop(0, 'rgba(0,0,0,.55)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(x, y, c, c * 0.3); }
    if (!tem(r, q - 1)) { const s = g.createLinearGradient(x, 0, x + c * 0.22, 0); s.addColorStop(0, 'rgba(0,0,0,.4)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(x, y, c * 0.22, c); }
  }
  // filete dourado só na borda entre casa e moldura
  const og = g.createLinearGradient(bx, by, bx + J.w * c, by + J.h * c);
  og.addColorStop(0, '#f6dca0'); og.addColorStop(0.5, '#b8883c'); og.addColorStop(1, '#e7b75f');
  const borda = () => { g.beginPath(); for (const [r, q] of J.casas) { const x = bx + q * c, y = by + r * c;
    if (!tem(r - 1, q)) { g.moveTo(x, y); g.lineTo(x + c, y); } if (!tem(r + 1, q)) { g.moveTo(x, y + c); g.lineTo(x + c, y + c); }
    if (!tem(r, q - 1)) { g.moveTo(x, y); g.lineTo(x, y + c); } if (!tem(r, q + 1)) { g.moveTo(x + c, y); g.lineTo(x + c, y + c); } } };
  g.save(); g.lineCap = 'square';
  borda(); g.lineWidth = Math.max(2.5, pad * 0.3); g.strokeStyle = '#07080f'; g.stroke();
  borda(); g.lineWidth = Math.max(1, pad * 0.09); g.strokeStyle = og; g.globalAlpha = 0.85; g.stroke(); g.restore();
}
function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/* ---------- partículas ---------- */
let parts = [];
function faisca(x, y, n, cor, forca = 1) {
  if (LEVE) n = Math.ceil(n / 3);
  for (let i = 0; i < n && parts.length < 260; i++) {
    const a = Math.random() * TAU, v = (30 + Math.random() * 130) * forca;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40 * forca, t: 0, vida: 0.5 + Math.random() * 0.7, r: 1 + Math.random() * 2.4, cor, estrela: Math.random() < 0.4 });
  }
}
let brilhos = [];   // lampejos de 4 pontas {x,y,t,vida,r}
function lampejo(x, y, r, vida = 0.7) { brilhos.push({ x, y, r, t: 0, vida }); }

/* ---------- desenho ---------- */
let tAnt = 0, tGlint = 2, mediaDt = 16, nMed = 0;
function quadro(agora) {
  requestAnimationFrame(quadro);
  let dt = (agora - tAnt) / 1000; tAnt = agora; if (!(dt > 0)) dt = 0.016; if (dt > 0.1) dt = 0.1;
  joystick(agora);
  if (!J) return;
  // relógio da fase
  if (cena === 'jogo' && J.rodando && !J.resolvido && !pilha.length && !document.hidden) {
    const a = Math.floor(J.t); J.t += dt; if (Math.floor(J.t) !== a) { $('#sTempo').textContent = fmtT(J.t); if (Math.floor(J.t) % 10 === 0) salva(); }
  }
  // animação das peças
  let mexe = false;
  const k1 = 1 - Math.exp(-dt * 20), k2 = 1 - Math.exp(-dt * 13);
  for (const id of J.n.ids) {
    const p = J.P[id];
    if (p.espera > 0) { p.espera -= dt; mexe = true; if (p.espera <= 0 && p.aoChegar) { p.aoChegar(); p.aoChegar = null; } continue; }
    if (!(arr && arr.id === id && arr.movido)) {
      const dx = p.tx - p.x, dy = p.ty - p.y;
      if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) { p.x += dx * k1; p.y += dy * k1; mexe = true; } else { p.x = p.tx; p.y = p.ty; }
    }
    const ds = p.ts - p.s; if (Math.abs(ds) > 0.002) { p.s += ds * k1; mexe = true; } else p.s = p.ts;
    const da = p.talt - p.alt; if (Math.abs(da) > 0.005) { p.alt += da * k2; mexe = true; } else p.alt = p.talt;
    if (p.ang) { p.ang *= Math.exp(-dt * 17); if (Math.abs(p.ang) < 0.01) p.ang = 0; mexe = true; }
    if (p.fl) { p.fl = Math.max(0, p.fl - dt * 5.5); mexe = true; }
    if (p.flash) { p.flash = Math.max(0, p.flash - dt * 2.6); mexe = true; }
    if (p.trem) { p.trem = Math.max(0, p.trem - dt * 3.2); mexe = true; }
    if (p.alerta) { p.alerta = Math.max(0, p.alerta - dt); mexe = true; }
    if (p.a < 1) { p.a = Math.min(1, p.a + dt * 3); mexe = true; }
  }
  if (arr && arr.movido && arr.k < 1) { arr.k = Math.min(1, arr.k + dt * 11); moveArrasto(); mexe = true; }   // a peça sobe para cima do dedo
  for (const q of parts) { q.t += dt; q.vy += 260 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.985; }
  parts = parts.filter(q => q.t < q.vida);
  for (const b of brilhos) b.t += dt; brilhos = brilhos.filter(b => b.t < b.vida);
  if (parts.length || brilhos.length || onda) mexe = true;
  if (onda) { onda.t += dt; if (onda.t > onda.vida) onda = null; }
  // lampejos ociosos nos cristais (só no modo completo)
  if (!LEVE && !document.hidden) {
    tGlint -= dt;
    if (tGlint <= 0) { tGlint = 1.6 + Math.random() * 3.2; const ids = J.n.ids, p = J.P[ids[Math.floor(Math.random() * ids.length)]];
      if (p && p.espera <= 0) { const cs = cel(p), [wc, hc] = dims(p), k = cs[Math.floor(Math.random() * cs.length)], e = L.c * p.s;
        lampejo(p.x + (k[1] - wc / 2 + 0.22) * e, p.y + (k[0] - hc / 2 + 0.22) * e, e * 0.42, 0.9); } }
  }
  if (mexe) {   // mede o quadro para o modo automático
    mediaDt += (dt * 1000 - mediaDt) * 0.05; nMed++;
    if (cfg.qual === 'auto' && !autoLeve && nMed > 90 && mediaDt > 27) { autoLeve = true; leiaute(); }
  }
  if (!mexe && !sujo) return;
  sujo = false;
  desenha(agora / 1000);
}

let onda = null;   // varredura de luz da vitória
function desenha(T) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(fundo, 0, 0);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const c = L.c;
  // prévia do encaixe
  if (J.previa) {
    const pv = J.previa;
    for (const [r, q] of pv.cells) {
      const R2 = pv.pos[0] + r, Q = pv.pos[1] + q; if (!J.set.has(R2 * 64 + Q) || R2 < 0 || Q < 0) continue;
      const x = L.bx + Q * c, y = L.by + R2 * c;
      if (pv.ok) { ctx.fillStyle = 'rgba(246,220,160,.16)'; ctx.fillRect(x + 1, y + 1, c - 2, c - 2); ctx.strokeStyle = 'rgba(246,220,160,.7)'; }
      else { ctx.fillStyle = 'rgba(255,90,80,.16)'; ctx.fillRect(x + 1, y + 1, c - 2, c - 2); ctx.strokeStyle = 'rgba(255,107,107,.55)'; }
      ctx.lineWidth = 1.5; ctx.strokeRect(x + 1.5, y + 1.5, c - 3, c - 3);
    }
  }
  // peças: caixa, bandeja, em voo, na mão
  const lista = J.n.ids.map(id => J.P[id]).filter(p => p.espera <= 0);
  for (const p of lista) p.z = (arr && arr.id === p.id && arr.movido) || (J.mao && J.mao.id === p.id) ? 3 : (Math.abs(p.x - p.tx) + Math.abs(p.y - p.ty) > 1 ? 2 : p.pos ? 0 : 1);
  lista.sort((a, b) => a.z - b.z);
  for (const p of lista) desenhaPeca(p, T);
  // varredura de luz da vitória
  if (onda) {
    const u = onda.t / onda.vida, bw = J.w * c, x = L.bx - bw * 0.3 + u * bw * 1.6;
    ctx.save(); ctx.beginPath(); for (const [r, q] of J.casas) ctx.rect(L.bx + q * c, L.by + r * c, c, c); ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createLinearGradient(x - bw * 0.22, 0, x + bw * 0.22, 0);
    lg.addColorStop(0, 'rgba(255,240,200,0)'); lg.addColorStop(0.5, `rgba(255,240,200,${0.34 * Math.sin(Math.PI * Math.min(1, u * 1.1))})`); lg.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = lg; ctx.transform(1, 0, -0.35, 1, 0, 0); ctx.fillRect(L.bx - bw, L.by - c, bw * 4, J.h * c + 2 * c); ctx.restore();
  }
  // partículas e lampejos
  if (parts.length || brilhos.length) {
    ctx.globalCompositeOperation = 'lighter';
    for (const q of parts) {
      const u = q.t / q.vida, a = (1 - u) * (1 - u); ctx.fillStyle = q.cor; ctx.globalAlpha = a;
      if (q.estrela) estrela(q.x, q.y, q.r * 2.6 * (1 - u * 0.5)); else { ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1 - u * 0.6), 0, TAU); ctx.fill(); }
    }
    ctx.fillStyle = '#fff';
    for (const b of brilhos) { const u = b.t / b.vida, a = Math.sin(Math.PI * u); ctx.globalAlpha = a * 0.9; estrela(b.x, b.y, b.r * (0.5 + a * 0.7)); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}
function estrela(x, y, r) {
  const f = r * 0.16; ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.lineTo(x + f, y - f); ctx.lineTo(x + r, y); ctx.lineTo(x + f, y + f); ctx.lineTo(x, y + r); ctx.lineTo(x - f, y + f); ctx.lineTo(x - r, y); ctx.lineTo(x - f, y - f); ctx.closePath(); ctx.fill();
}
function desenhaPeca(p, T) {
  const sp = sprite(p.id, p.rot, p.flip), c = L.c;
  const w = sp.cvs.width / DPR, h = sp.cvs.height / DPR;
  let x = p.x, y = p.y;
  if (p.trem) x += Math.sin(p.trem * 34) * p.trem * c * 0.12;
  const esc = p.s * (1 + 0.035 * Math.min(1, Math.max(0, p.alt - 0.3) / 0.7));
  const fx = p.fl ? Math.cos(Math.PI * p.fl) : 1;
  ctx.save();
  if (arr && arr.movido && arr.id === p.id && J.previa && !J.previa.ok) p.a = 0.8;      // sem lugar ali: deixa ver o que está embaixo
  ctx.globalAlpha = p.a;
  // sombra: mais longe e mais larga quanto mais alta a peça
  if (p.alt > 0.02) {
    const d = p.alt * c * 0.34 * p.s + 1;
    ctx.save(); ctx.translate(x + d * 0.55, y + d); ctx.rotate(p.ang); ctx.scale(p.flY ? esc : esc * fx, p.flY ? esc * fx : esc); ctx.globalAlpha = p.a * Math.min(0.55, 0.22 + p.alt * 0.36);
    const sw = sp.sh.width / DPR, sh2 = sp.sh.height / DPR; ctx.drawImage(sp.sh, -sw / 2, -sh2 / 2, sw, sh2); ctx.restore();
  }
  ctx.translate(x, y); ctx.rotate(p.ang); ctx.scale(p.flY ? esc : esc * fx, p.flY ? esc * fx : esc);
  ctx.drawImage(sp.cvs, -w / 2, -h / 2, w, h);
  if (p.flash) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = p.a * Math.min(1, p.flash) * 0.55; ctx.drawImage(sp.cvs, -w / 2, -h / 2, w, h); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = p.a; }
  const selec = J.sel === p.id && !J.demo && !J.resolvido;
  if (selec || p.alerta) {
    const m = sp.m / DPR, set = new Set(sp.cells.map(k => k[0] * 8 + k[1])), tem = (r, q) => r >= 0 && q >= 0 && set.has(r * 8 + q);
    ctx.translate(-w / 2, -h / 2);
    caminhoPeca(ctx, sp.cells, tem, c, m, 0.5, c * 0.15);
    if (p.alerta) { ctx.strokeStyle = `rgba(255,96,84,${0.35 + 0.6 * Math.abs(Math.sin(T * 6))})`; ctx.lineWidth = 3 / esc; }
    else { ctx.strokeStyle = (modoEntrada === 'ponteiro') ? 'rgba(255,244,214,.6)' : `rgba(255,244,214,${0.65 + 0.3 * Math.sin(T * 5)})`; ctx.lineWidth = (modoEntrada === 'ponteiro' ? 1.4 : 2.4) / esc; if (modoEntrada !== 'ponteiro') sujo = true; }
    ctx.stroke(); ctx.translate(w / 2, h / 2);
  }
  ctx.restore();
  // letra (não gira nem espelha com a peça)
  if (cfg.letras && !p.ang && !p.fl && p.s * c > 15) {
    const k = sp.cells[2], e = c * esc, lx = x + (k[1] + 0.5 - sp.Wc / 2) * e, ly = y + (k[0] + 0.5 - sp.Hc / 2) * e;
    ctx.font = `600 ${Math.round(e * 0.3)}px ui-serif,Georgia,serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = `rgba(255,255,255,${0.2 * p.a})`; ctx.fillText(p.id, lx + 0.5, ly + 1.1);
    ctx.fillStyle = `rgba(20,12,4,${0.4 * p.a})`; ctx.fillText(p.id, lx, ly + 0.4);
  }
}

/* ---------- HUD ---------- */
function atualizaHud() {
  if (!J || J.demo) return;
  const n = J.n, np = nPostas();
  $('#sPecas').textContent = `${np}/${n.ids.length}`;
  $('#sTempo').textContent = fmtT(J.t);
  $('#sSol').textContent = fmtN(achadas(n.id).length); $('#sTot').textContent = ' de ' + fmtN(n.total);
  $('#bDesf').disabled = !J.hist.length; $('#bRef').disabled = !J.fut.length;
  $('#bRecolhe').disabled = !np;
  $('#bDica').disabled = J.resolvido;
}
let tAviso;
function aviso(m, ms = 2600) { const t = $('#aviso'); t.innerHTML = m; t.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => t.classList.remove('on'), ms); }

/* ---------- ações sobre as peças ---------- */
const panDe = x => clamp((x / W) * 2 - 1, -1, 1) * 0.7;
function comeca() { if (!J.rodando) { J.rodando = true; } }
function seleciona(id) { if (J.sel !== id) { J.sel = id; sujo = true; } }

// gira ou espelha a peça escolhida. pivo = índice da casa que fica no lugar (peça no tabuleiro)
function age(tipo, id, pivo) {
  if (!J || J.demo) return;
  id = id || (arr && arr.id) || (J.mao && J.mao.id) || J.sel;
  if (!id) { aviso('Escolha uma peça primeiro'); return; }
  const p = J.P[id], emArrasto = arr && arr.id === id && arr.movido, naMao = J.mao && J.mao.id === id;
  if (J.resolvido && p.pos) return;
  const antes = cel(p), [w0, h0] = dims(p);
  if (!emArrasto && !naMao) marca();
  if (tipo === 'gira') { p.rot = (p.rot + 1) % 4; p.ang = -Math.PI / 2; } else { p.flip = !p.flip; p.fl = 1; p.flY = p.rot % 2 === 1; }   // o espelho é no eixo que a peça mostra na tela
  const dep = cel(p), [w1, h1] = dims(p);
  comeca();
  if (emArrasto) { arr.cells = dep; arr.lx = clamp(arr.lx, -w1 / 2, w1 / 2); arr.ly = clamp(arr.ly, -h1 / 2, h1 / 2); moveArrasto(); }
  else if (naMao) { J.mao.r = Math.round(J.mao.r + (h0 - h1) / 2); J.mao.c = Math.round(J.mao.c + (w0 - w1) / 2); prendeMao(); }
  else if (p.pos) {
    pivo = pivo == null ? 2 : pivo;
    const base = [p.pos[0] + antes[pivo][0] - dep[pivo][0], p.pos[1] + antes[pivo][1] - dep[pivo][1]];
    const occ = ocupacao(id); let achou = null;
    // tenta no lugar; se não couber, procura um encaixe vizinho (até 2 casas)
    const cand = [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [0, 2], [0, -2], [2, 0], [-2, 0]];
    for (const [dr, dc] of cand) { const q = [base[0] + dr, base[1] + dc]; if (cabe(id, q, dep, occ)) { achou = q; break; } }
    if (achou) p.pos = achou;
    else { p.pos = null; J.ordem = J.ordem.filter(x => x !== id); aviso('Sem espaço para virar ali: a peça voltou para fora da caixa'); Som.fx('voltar', { pan: panDe(p.x) }); }
  }
  Som.fx(tipo === 'gira' ? 'girar' : 'espelhar', { id, pan: panDe(p.x) });
  seleciona(id);
  if (!emArrasto && !naMao) { depois(); if (nPostas() === J.n.ids.length) vence(); } else { alvos(); sujo = true; }
}

function poe(id, pos, silencio) {   // encaixa a peça no tabuleiro
  const p = J.P[id]; p.pos = pos; J.ordem = J.ordem.filter(x => x !== id); J.ordem.push(id); J.m++;
  p.flash = 0.7;
  if (!silencio) {
    const [wc, hc] = dims(p), cx = L.bx + (pos[1] + wc / 2) * L.c, cy = L.by + (pos[0] + hc / 2) * L.c;
    Som.fx('encaixar', { id, pan: panDe(cx), n: nPostas() / J.n.ids.length });
    const [h, s] = corDe(id); faisca(cx, cy, 7, hsl(h, s, 72), 0.5);
    vibra(8);
  }
}
function tira(id) { const p = J.P[id]; p.pos = null; J.ordem = J.ordem.filter(x => x !== id); }
function vibra(ms) { try { if (modoEntrada === 'ponteiro' && navigator.vibrate && ultimoToque) navigator.vibrate(ms); } catch (e) {} }

function recolhe() {
  if (!J || J.demo || !nPostas()) return;
  soltaMao(true); marca();
  for (const id of J.n.ids) tira(id);
  J.t = 0; J.d = 0; J.m = 0; J.aj = false; J.rodando = false;      // recolher = recomeçar
  J.resolvido = false; J.previa = null;
  Som.fx('recolher'); depois();
}

/* ---------- ponteiro (mouse e toque) ---------- */
let arr = null;              // arrasto em curso
let modoEntrada = 'ponteiro'; // 'ponteiro' | 'tecl' | 'pad'
let ultimoToque = false;
function modo(m) { if (modoEntrada === m) return; modoEntrada = m; document.body.classList.toggle('pad', m === 'pad'); document.body.classList.toggle('tecl', m === 'tecl'); sujo = true; }

function pecaEm(x, y) {
  // tabuleiro primeiro
  const c = L.c, q = Math.floor((x - L.bx) / c), r = Math.floor((y - L.by) / c);
  if (r >= 0 && q >= 0 && r < J.h && q < J.w) {
    const id = ocupacao().get(r * 64 + q);
    if (id) { const p = J.P[id], cs = cel(p); return { id, i: cs.findIndex(k => k[0] + p.pos[0] === r && k[1] + p.pos[1] === q) }; }
  }
  // peças soltas: a casa tocada, ou o slot inteiro
  let melhor = null;
  for (const id of J.n.ids) {
    const p = J.P[id]; if (p.pos) continue; const s = L.slots[id]; if (!s) continue;
    if (x >= s.x && x < s.x + s.s && y >= s.y && y < s.y + s.s) { const d = Math.hypot(x - p.tx, y - p.ty); if (!melhor || d < melhor.d) melhor = { id, d }; }
  }
  return melhor ? { id: melhor.id, i: -1 } : null;
}

cv.addEventListener('pointerdown', e => {
  Som.gesto();
  if (!J || J.demo || cena !== 'jogo' || pilha.length) return;
  modo('ponteiro'); ultimoToque = e.pointerType === 'touch';
  if (arr) { if (e.pointerId !== arr.pid && arr.movido) age('gira'); return; }   // segundo dedo = girar
  if (e.button === 2) return;
  if (e.button === 1) { e.preventDefault(); const a = pecaEm(e.clientX, e.clientY); if (a) { seleciona(a.id); age('espelha', a.id); } return; }
  soltaMao(true);
  const alvo = pecaEm(e.clientX, e.clientY);
  if (!alvo) { if (J.sel) { J.sel = null; sujo = true; } return; }
  if (J.resolvido && !J.aj) { /* solução fechada: mexer numa peça retoma a partida */ }
  e.preventDefault();
  try { cv.setPointerCapture(e.pointerId); } catch (x) {}
  const p = J.P[alvo.id]; seleciona(alvo.id);
  const [wc, hc] = dims(p), esc = L.c * p.s;
  arr = { id: alvo.id, pid: e.pointerId, toque: ultimoToque, x0: e.clientX, y0: e.clientY, t0: performance.now(), movido: false, i: alvo.i,
    lx: clamp((e.clientX - p.x) / esc, -wc / 2, wc / 2), ly: clamp((e.clientY - p.y) / esc, -hc / 2, hc / 2),
    origem: p.pos ? p.pos.slice() : null, cells: cel(p), cx: e.clientX, cy: e.clientY, k: 0, alvo: null };
  arr.espera = setTimeout(() => { if (arr && !arr.movido) levanta(); }, 190);   // segurar parado também levanta
});
function levanta() {
  const p = J.P[arr.id]; arr.movido = true; clearTimeout(arr.espera);
  if (J.resolvido) { J.resolvido = false; }
  arr.fotoAntes = foto();
  if (p.pos) tira(arr.id);
  p.ts = 1; p.talt = 1; comeca();
  Som.fx('pegar', { id: arr.id, pan: panDe(arr.cx) });
  moveArrasto(); atualizaHud();
}
cv.addEventListener('pointermove', e => {
  if (!arr || e.pointerId !== arr.pid) return;
  arr.cx = e.clientX; arr.cy = e.clientY;
  if (!arr.movido) { if (Math.hypot(e.clientX - arr.x0, e.clientY - arr.y0) < (arr.toque ? 9 : 5)) return; levanta(); }
  moveArrasto();
});
function moveArrasto() {
  if (!arr || !arr.movido) return;
  const p = J.P[arr.id], c = L.c, [wc, hc] = dims(p);
  // no toque a peça sobe para cima do dedo
  const sobe = arr.toque ? ((hc / 2 + 0.85) * c + arr.ly * c) * arr.k : 0;
  p.x = arr.cx - arr.lx * c; p.y = arr.cy - arr.ly * c - sobe;
  p.x = clamp(p.x, wc * c * 0.2, W - wc * c * 0.2); p.y = clamp(p.y, hc * c * 0.3, H - hc * c * 0.2);
  p.tx = p.x; p.ty = p.y;
  // ímã: a casa mais próxima onde a peça cabe, até 0,8 casa de distância
  const gx = (p.x - wc * c / 2 - L.bx) / c, gy = (p.y - hc * c / 2 - L.by) / c;
  const r0 = Math.round(gy), c0 = Math.round(gx), occ = ocupacao(arr.id);
  let melhor = null;
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const pos = [r0 + dr, c0 + dc], d = Math.hypot(pos[0] - gy, pos[1] - gx);
    if (d > 0.8 || (melhor && d >= melhor.d)) continue;
    if (cabe(arr.id, pos, arr.cells, occ)) melhor = { pos, d };
  }
  const antes = arr.alvo;
  arr.alvo = melhor ? melhor.pos : null;
  if (melhor) J.previa = { pos: melhor.pos, cells: arr.cells, ok: true };
  else {
    const sobre = arr.cells.some(([r, q]) => J.set.has((r0 + r) * 64 + c0 + q) && r0 + r >= 0 && c0 + q >= 0);
    J.previa = sobre ? { pos: [r0, c0], cells: arr.cells, ok: false } : null;
  }
  if (arr.alvo && (!antes || antes[0] !== arr.alvo[0] || antes[1] !== arr.alvo[1])) Som.fx('ima', { id: arr.id, pan: panDe(p.x) });
  sujo = true;
}
function fimArrasto(e, cancelado) {
  if (!arr || (e && e.pointerId !== arr.pid)) return;
  const a = arr; clearTimeout(a.espera); arr = null; J.previa = null;
  const p = J.P[a.id];
  if (!a.movido) { if (!cancelado) age('gira', a.id, a.i >= 0 ? a.i : null); return; }
  let mudou = true;
  if (a.alvo && !cancelado) { J.hist.push(a.fotoAntes); J.fut = []; poe(a.id, a.alvo); }
  else {
    // fora da caixa: devolve; em cima da caixa sem caber: volta para onde estava
    const c = L.c, sobre = p.x > L.bx - c && p.x < L.bx + J.w * c + c && p.y > L.by - c && p.y < L.by + J.h * c + c;
    if (a.origem && (sobre || cancelado)) { p.pos = a.origem; aplicaFoto(a.fotoAntes); p.trem = 1; Som.fx('erro', { pan: panDe(p.x) }); mudou = false; }
    else { if (a.origem) { J.hist.push(a.fotoAntes); J.fut = []; } else mudou = false; Som.fx('voltar', { pan: panDe(p.x) }); if (sobre && !a.origem) p.trem = 0.6; }
  }
  if (J.hist.length > 300) J.hist.shift();
  depois();
  if (mudou && nPostas() === J.n.ids.length) vence();
}
cv.addEventListener('pointerup', e => fimArrasto(e, false));
cv.addEventListener('pointercancel', e => fimArrasto(e, true));
cv.addEventListener('contextmenu', e => { e.preventDefault(); if (!J || J.demo || cena !== 'jogo') return;
  if (arr) { age('espelha'); return; } const a = pecaEm(e.clientX, e.clientY); if (a) { seleciona(a.id); age('espelha', a.id, a.i >= 0 ? a.i : null); } });
let tRoda = 0;
window.addEventListener('wheel', e => {
  if (cena !== 'jogo' || pilha.length || !J || J.demo) return;
  const agora = performance.now(); if (agora - tRoda < 110) { e.preventDefault(); return; }
  if (arr && arr.movido) { e.preventDefault(); tRoda = agora; age('gira'); }
  else if (!arr) { const a = pecaEm(e.clientX, e.clientY); if (a) { e.preventDefault(); tRoda = agora; seleciona(a.id); age('gira', a.id, a.i >= 0 ? a.i : null); } }
}, { passive: false });

/* ---------- teclado e joystick: peça "na mão" que anda casa por casa ---------- */
function listaFoco() { const soltas = ordemBandeja(J.n.ids.filter(id => !J.P[id].pos)); return soltas.concat(J.ordem); }
function focoProx(d) {
  if (J.mao) return;
  const l = listaFoco(); if (!l.length) return;
  let i = l.indexOf(J.sel); i = i < 0 ? (d > 0 ? 0 : l.length - 1) : (i + d + l.length) % l.length;
  seleciona(l[i]); Som.fx('foco', { id: l[i], pan: panDe(J.P[l[i]].x) });
}
function prendeMao() {
  const p = J.P[J.mao.id], [wc, hc] = dims(p);
  J.mao.r = clamp(J.mao.r, 0, J.h - hc); J.mao.c = clamp(J.mao.c, 0, J.w - wc);
  J.previa = { pos: [J.mao.r, J.mao.c], cells: cel(p), ok: cabe(p.id, [J.mao.r, J.mao.c], cel(p)) };
  alvos(); sujo = true;
}
function pegaOuSolta() {
  if (!J || J.demo) return;
  if (J.mao) {
    const p = J.P[J.mao.id], pos = [J.mao.r, J.mao.c];
    if (!cabe(p.id, pos, cel(p))) { p.trem = 1; Som.fx('erro', { pan: panDe(p.x) }); return; }
    J.hist.push(J.mao.foto); J.fut = []; J.mao = null; J.previa = null; poe(p.id, pos); depois();
    if (nPostas() === J.n.ids.length) vence();
    return;
  }
  if (!J.sel) { focoProx(1); if (!J.sel) return; }
  if (J.resolvido) J.resolvido = false;
  const p = J.P[J.sel], f = foto(), [wc, hc] = dims(p);
  const pos = p.pos ? p.pos.slice() : (J.ultMao || [Math.floor((J.h - hc) / 2), Math.floor((J.w - wc) / 2)]);
  if (p.pos) tira(p.id);
  J.mao = { id: p.id, r: pos[0], c: pos[1], foto: f };
  comeca(); Som.fx('pegar', { id: p.id, pan: panDe(p.x) }); prendeMao(); atualizaHud();
}
function moveMao(dr, dc) {
  if (!J.mao) { focoProx(dr + dc > 0 ? 1 : -1); return; }
  const r = J.mao.r, c = J.mao.c; J.mao.r += dr; J.mao.c += dc; prendeMao();
  if (r !== J.mao.r || c !== J.mao.c) { J.ultMao = [J.mao.r, J.mao.c]; Som.fx('passo', { id: J.mao.id, pan: panDe(J.P[J.mao.id].tx) }); }
}
function soltaMao(desiste) {   // devolve a peça da mão: desiste = volta ao que era antes de pegar
  if (!J || !J.mao) return;
  const m = J.mao; J.mao = null; J.previa = null;
  if (desiste) { aplicaFoto(m.foto); }
  else { if (m.foto.o[m.id].length > 2) { J.hist.push(m.foto); J.fut = []; } Som.fx('voltar', { pan: panDe(J.P[m.id].x) }); }
  depois();
}

window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) { if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z') && cena === 'jogo' && !pilha.length) { e.preventDefault(); e.shiftKey ? refaz() : desfaz(); } return; }
  const k = e.key, cod = e.code;
  if (cod === 'KeyF') return;                    // F = tela cheia (lib/voltar.js), e mais nada
  Som.gesto();
  if (k === 'm' || k === 'M') { alternaMudo(); return; }
  const alvoCampo = e.target && e.target.closest && e.target.closest('input,select,textarea');
  if (pilha.length || cena !== 'jogo') {         // menus
    if (k === 'Escape' || k === 'Backspace') { if (alvoCampo && k === 'Backspace') return; e.preventDefault(); volta(); return; }
    if (alvoCampo) return;
    const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k];
    if (dir) { e.preventDefault(); modo('tecl'); focoMenu(dir[0], dir[1]); }
    return;
  }
  if (!J || J.demo) return;
  if (e.target && e.target.closest && e.target.closest('button') && (k === ' ' || k === 'Enter')) return;   // botão com foco: deixa clicar
  const dir = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
  if (dir) { e.preventDefault(); modo('tecl'); moveMao(dir[0], dir[1]); return; }
  switch (k) {
    case ' ': case 'Enter': e.preventDefault(); modo('tecl'); pegaOuSolta(); break;
    case 'Tab': e.preventDefault(); modo('tecl'); if (!J.mao) focoProx(e.shiftKey ? -1 : 1); break;
    case 'r': case 'R': age('gira'); break;
    case 'e': case 'E': age('espelha'); break;
    case 'z': case 'Z': desfaz(); break;
    case 'y': case 'Y': refaz(); break;
    case 'h': case 'H': pedeDica(); break;
    case 'Backspace': case 'Delete': e.preventDefault(); if (J.mao) soltaMao(false) || 0; else if (J.sel && J.P[J.sel].pos && !J.resolvido) { marca(); tira(J.sel); Som.fx('voltar', { pan: panDe(J.P[J.sel].x) }); depois(); } break;
    case 'Escape': e.preventDefault(); if (J.mao) soltaMao(true); else if (arr) fimArrasto(null, true); else abrePausa(); break;
  }
});

// joystick — nomes do Estevão: X (0) confirma, Círculo (1) volta, Quadrado (2), Triângulo (3), LB, RB, LT, RT, Select, Start
const PAD = { X: 0, CIRCULO: 1, QUADRADO: 2, TRIANGULO: 3, LB: 4, RB: 5, LT: 6, RT: 7, SELECT: 8, START: 9, CIMA: 12, BAIXO: 13, ESQ: 14, DIR: 15 };
const padAnt = {}, padRep = {};
function joystick(agora) {
  const gps = navigator.getGamepads ? navigator.getGamepads() : [];
  let gp = null; for (const g of gps) if (g && g.connected) { gp = g; break; }
  if (!gp) return;
  const b = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
  const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  const est = { X: b(0), CIRCULO: b(1), QUADRADO: b(2), TRIANGULO: b(3), LB: b(4), RB: b(5), LT: b(6), RT: b(7), SELECT: b(8), START: b(9),
    CIMA: b(12) || ay < -0.55, BAIXO: b(13) || ay > 0.55, ESQ: b(14) || ax < -0.55, DIR: b(15) || ax > 0.55 };
  const toque = n => { const ag = est[n], an = padAnt[n]; padAnt[n] = ag; return ag && !an; };
  const repete = n => {   // direções repetem enquanto seguradas
    if (!est[n]) { padAnt[n] = false; return false; }
    if (!padAnt[n]) { padAnt[n] = true; padRep[n] = agora + 280; return true; }
    if (agora >= padRep[n]) { padRep[n] = agora + 105; return true; }
    return false;
  };
  const dx = (repete('DIR') ? 1 : 0) - (repete('ESQ') ? 1 : 0), dy = (repete('BAIXO') ? 1 : 0) - (repete('CIMA') ? 1 : 0);
  const algum = dx || dy || Object.keys(est).some(n => est[n]);
  if (algum) { modo('pad'); Som.gesto(); }
  if (pilha.length || cena !== 'jogo') {
    if (dx || dy) focoMenu(dx, dy);
    if (toque('X')) { const a = document.activeElement; if (a && a.click && a !== document.body && a.offsetParent) a.click(); else focoMenu(0, 1); }
    if (toque('CIRCULO')) volta();
    if (toque('START') && cena === 'jogo' && pilha[pilha.length - 1] === 'tPausa') volta();
    for (const n of ['QUADRADO', 'TRIANGULO', 'LB', 'RB', 'LT', 'RT', 'SELECT']) padAnt[n] = est[n];
    // barras de volume com esquerda/direita
    return;
  }
  if (!J || J.demo) return;
  if (dx || dy) moveMao(dy, dx);
  if (toque('X')) pegaOuSolta();
  if (toque('CIRCULO')) { if (J.mao) soltaMao(false); else if (J.sel && J.P[J.sel].pos && !J.resolvido) { marca(); tira(J.sel); Som.fx('voltar', {}); depois(); } }
  if (toque('QUADRADO')) age('gira');
  if (toque('TRIANGULO')) age('espelha');
  if (toque('LB')) focoProx(-1);
  if (toque('RB')) focoProx(1);
  if (toque('LT')) desfaz();
  if (toque('RT')) refaz();
  if (toque('SELECT')) pedeDica();
  if (toque('START')) abrePausa();
}
// navegação dos menus por direção: vai para o botão mais próximo naquele lado
function focaveis() {
  const raiz = pilha.length ? $('#' + pilha[pilha.length - 1]) : (cena === 'abertura' ? $('#tAbertura') : null);
  if (!raiz) return [];
  return [...raiz.querySelectorAll('button,a[href],input')].filter(el => !el.disabled && el.offsetParent);
}
function focoMenu(dx, dy) {
  const l = focaveis(); if (!l.length) return;
  const at = document.activeElement;
  if (at && at.tagName === 'INPUT' && at.type === 'range' && dx) { at.value = +at.value + dx * (+at.step || 1); at.dispatchEvent(new Event('input')); return; }
  if (!l.includes(at)) { (l.find(el => el.classList.contains('ouro')) || l.find(el => !el.hasAttribute('data-volta') && el.tagName !== 'A') || l[0]).focus(); Som.fx('foco', {}); return; }
  const a = at.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let melhor = null;
  for (const el of l) { if (el === at) continue; const b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2;
    const ddx = bx - ax, ddy = by - ay, f = ddx * dx + ddy * dy; if (f < 4) continue;
    const lat = Math.abs(ddx * dy) + Math.abs(ddy * dx), nota = f + lat * 2.5; if (!melhor || nota < melhor.nota) melhor = { el, nota }; }
  if (melhor) { melhor.el.focus(); melhor.el.scrollIntoView({ block: 'nearest' }); Som.fx('foco', {}); }
}

/* ---------- dica (solucionador num Web Worker) ---------- */
let worker = null;
function pedeSolucao(msg, cb) {
  const fim = r => { J.pensando = false; $('#bDica').classList.remove('pensa'); cb(r); };
  J.pensando = true; $('#bDica').classList.add('pensa');
  const dados = Object.assign({ h: J.h, w: J.w, casas: J.casas, ids: J.n.ids }, msg);
  const jogo = J;
  try {
    if (worker) worker.terminate();
    worker = new Worker('nucleo.js');
    const tm = setTimeout(() => { worker.terminate(); worker = null; if (J === jogo) fim({ ok: false, estouro: true }); }, 25000);
    worker.onmessage = e => { clearTimeout(tm); worker.terminate(); worker = null; if (J === jogo) fim(e.data); };
    worker.onerror = () => { clearTimeout(tm); worker = null; if (J === jogo) fim(dados.tipo === 'dica' ? window.Pento.dica(Object.assign(dados, { limite: 3e6 })) : resolve(dados)); };
    worker.postMessage(dados);
  } catch (e) { setTimeout(() => fim(dados.tipo === 'dica' ? window.Pento.dica(Object.assign(dados, { limite: 3e6 })) : resolve(dados)), 0); }
}
const nomes = ids => ids.length === 1 ? `a peça <b>${ids[0]}</b>` : `as peças <b>${ids.slice(0, -1).join('</b>, <b>')}</b> e <b>${ids[ids.length - 1]}</b>`;
function pedeDica() {
  if (!J || J.demo || J.pensando || J.resolvido || arr) return;
  soltaMao(true);
  pedeSolucao({ tipo: 'dica', postas: postas() }, d => {
    if (!d.ok) { aviso(d.estouro ? 'A busca ficou grande demais. Recolha algumas peças e peça de novo.' : 'Não achei saída para este desafio.', 3600); Som.fx('semSaida'); return; }
    J.d++; comeca();
    if (d.tirar.length) {
      for (const id of d.tirar) J.P[id].alerta = 4.5;
      aviso(`Assim a caixa não fecha. Tire ${nomes(d.tirar)}.`, 4500); Som.fx('semSaida'); salva(); sujo = true; return;
    }
    // coloca a peça que cobre a primeira casa livre (as dicas seguem uma ordem que dá para acompanhar)
    const occ = ocupacao(); let livre = null;
    for (const [r, c] of J.casas.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])) if (!occ.has(r * 64 + c)) { livre = [r, c]; break; }
    const s = d.sol.find(q => transform(SHAPES[q.id], q.rot, q.flip).some(([r, c]) => q.pos[0] + r === livre[0] && q.pos[1] + c === livre[1])) || d.sol[0];
    marca();
    const p = J.P[s.id]; p.rot = s.rot; p.flip = s.flip; poe(s.id, s.pos, true); p.flash = 1.4; seleciona(s.id);
    Som.fx('dica', { id: s.id, pan: panDe(L.bx + s.pos[1] * L.c) });
    const [wc, hc] = dims(p); lampejo(L.bx + (s.pos[1] + wc / 2) * L.c, L.by + (s.pos[0] + hc / 2) * L.c, L.c * 0.6, 0.9);
    aviso(J.ordem.length === 1 ? `Uma saída começa pela peça <b>${s.id}</b>.` : `Ainda tem saída. Coloquei a peça <b>${s.id}</b>.`, 2600);
    depois(); if (nPostas() === J.n.ids.length) vence();
  });
}
function mostraSolucao() {
  if (!J || J.demo || J.pensando) return;
  fechaTudo();
  soltaMao(true); marca();
  for (const id of J.n.ids) tira(id);
  J.resolvido = false; depois();
  pedeSolucao({ tipo: 'resolve', max: 1, embaralha: true, limite: 3e7 }, d => {
    if (!d.n) { aviso('Não consegui agora. Tente de novo.'); return; }
    J.aj = true; J.d++; J.resolvido = true; J.rodando = false;
    d.sols[0].forEach((s, i) => { const p = J.P[s.id]; p.espera = 0; setTimeout(() => { if (J.P[s.id] !== p) return; p.rot = s.rot; p.flip = s.flip; p.pos = s.pos; J.ordem.push(s.id); p.flash = 0.8;
      Som.fx('encaixar', { id: s.id, pan: panDe(L.bx + s.pos[1] * L.c), n: i / d.sols[0].length, leve: true }); depois(); }, 130 * i); });
    aviso(`Uma das ${fmtN(J.n.total)} soluções. Recolha as peças para tentar a sua.`, 4200);
  });
}

/* ---------- vitória ---------- */
function vence() {
  if (J.resolvido || J.demo) return;
  J.resolvido = true; J.rodando = false; J.sel = null;
  const n = J.n, g0 = gradeDe(J.h, J.w, postas());
  const g = J.tr ? g0[0].map((_, c) => g0.map(l => l[c])) : g0;
  const chave = canonica(g), f = achadas(n.id), nova = !f.includes(chave), limpa = !J.d && !J.aj;
  if (nova && limpa) { f.push(chave); LS.set('pento-found-' + n.id, f); }
  const pr = prog[n.id] || (prog[n.id] = { v: 0 });
  const t = Math.round(J.t); let recorde = false;
  pr.v++;
  if (limpa && t > 0 && (!pr.t || t < pr.t)) { recorde = !!pr.t; pr.t = t; }
  LS.set('pento-progresso', prog);
  delete andamento[n.id]; LS.set('pento-andamento', andamento);
  atualizaHud();
  // festa: as peças acendem uma a uma, a luz varre a caixa, o acorde abre
  const ord = J.n.ids.map(id => J.P[id]).sort((a, b) => (a.tx + a.ty * 0.3) - (b.tx + b.ty * 0.3));
  ord.forEach((p, i) => setTimeout(() => { if (!J || J.P[p.id] !== p) return; p.flash = 1.5; const [h, s] = corDe(p.id); faisca(p.tx, p.ty, 9, hsl(h, s, 74), 0.9); lampejo(p.tx + (Math.random() - 0.5) * L.c, p.ty + (Math.random() - 0.5) * L.c, L.c * 0.42, 0.55); sujo = true; }, 90 + i * 95));
  setTimeout(() => { onda = { t: 0, vida: 1.5 }; }, 90 + ord.length * 95);
  Som.fx('vitoria', { ids: ord.map(p => p.id), total: n.ids.length });
  Som.musica.cena('vitoria');
  const jogo = J;
  setTimeout(() => {
    if (J !== jogo || !J.resolvido) return;
    let msg;
    if (!limpa) msg = 'Fechada com ajuda. Esta não entra na sua coleção: tente achar uma só sua.';
    else if (!nova) msg = 'Bonita, mas esta solução você já tinha achado. Existem outras!';
    else if (n.total === 1) msg = 'Era a única maneira, e você a achou.';
    else if (f.length >= n.total) msg = `Você achou todas as ${fmtN(n.total)} soluções deste desafio.`;
    else msg = f.length === 1 ? 'Sua primeira solução deste desafio.' : `Solução nova: a sua ${fmtN(f.length)}ª deste desafio.`;
    if (n.fim && limpa) msg += `<br><small>${n.fim}</small>`;
    $('#vTit').textContent = limpa ? (n.pecas.length === 12 ? 'Caixa fechada!' : 'Encaixou!') : 'Caixa fechada';
    $('#vMsg').innerHTML = msg;
    $('#vNums').innerHTML = `<div class="${recorde ? 'rec' : ''}"><b>${fmtT(t)}</b><span>${recorde ? 'novo recorde' : 'tempo'}</span></div>` +
      (pr.t && !recorde && limpa && pr.t !== t ? `<div><b>${fmtT(pr.t)}</b><span>seu melhor</span></div>` : '') +
      `<div><b>${J.d}</b><span>${J.d === 1 ? 'dica' : 'dicas'}</span></div><div><b>${fmtN(f.length)}<small style="font-size:.6em;opacity:.7"> / ${fmtN(n.total)}</small></b><span>soluções suas</span></div>`;
    const prox = proximo(); $('#vProx').hidden = !prox; if (prox) $('#vProx').textContent = 'Próximo: ' + prox.nome;
    $('#vDeNovo').textContent = n.total > 1 ? 'Mais uma' : 'De novo';
    $('#tVitoria').dataset.pos = L.modo; abre('tVitoria');
  }, 1500 + ord.length * 95);
}
const feito = id => (prog[id] && prog[id].v > 0) || achadas(id).length > 0;
function proximo() { const i = NIVEIS.indexOf(J.n); return NIVEIS.slice(i + 1).find(n => !feito(n.id)) || NIVEIS[i + 1] || null; }

/* ---------- telas ---------- */
function abre(id) {
  if (pilha[pilha.length - 1] === id) return;
  if (pilha.length) $('#' + pilha[pilha.length - 1]).classList.remove('on');
  pilha.push(id); $('#' + id).classList.add('on'); $('#tAbertura').classList.remove('on');
  Som.fx('abrir');
  if (modoEntrada !== 'ponteiro') setTimeout(() => focoMenu(0, 1), 30); else if (document.activeElement) document.activeElement.blur();
}
function volta() {
  if (!pilha.length) return;
  const id = pilha.pop(); $('#' + id).classList.remove('on');
  if (id === 'tVitoria') Som.musica.cena('jogo');
  if (pilha.length) $('#' + pilha[pilha.length - 1]).classList.add('on');
  else if (cena === 'abertura') { $('#tAbertura').classList.add('on'); resumoAbertura(); leiaute(); }
  Som.fx('fechar');
  if (modoEntrada !== 'ponteiro') setTimeout(() => focoMenu(0, 1), 30); else if (document.activeElement) document.activeElement.blur();
  sujo = true;
}
function fechaTudo() { while (pilha.length) { $('#' + pilha.pop()).classList.remove('on'); } }
$$('[data-volta]').forEach(b => b.addEventListener('click', volta));

function vaiAbertura() {
  if (J && !J.demo) salva();
  fechaTudo(); cena = 'abertura'; document.body.classList.remove('jogando'); $('#tAbertura').classList.add('on');
  resumoAbertura(); vitrine(); Som.musica.cena('menu');
}
function resumoAbertura() {
  const ult = LS.get('pento-ultimo', null), b = $('#mContinuar');
  const emAnd = ult && NIVEL[ult] && andamento[ult];
  b.hidden = !ult || !NIVEL[ult];
  if (!b.hidden) b.textContent = (emAnd ? 'Continuar: ' : 'Jogar: ') + NIVEL[ult].nome;
  b.dataset.nivel = ult || '';
  $('#mJogar').classList.toggle('ouro', b.hidden);
  const feitos = NIVEIS.filter(n => feito(n.id)).length, sols = NIVEIS.reduce((a, n) => a + achadas(n.id).length, 0);
  $('#mResumo').textContent = feitos ? `${feitos} de ${NIVEIS.length} desafios fechados · ${fmtN(sols)} ${sols === 1 ? 'solução achada' : 'soluções achadas'}` : 'Doze peças de cinco quadrados. Uma caixa. 2.339 maneiras.';
}
// vitrine da abertura: a caixa 6 × 10 já fechada, com as peças chegando uma a uma
function vitrine() {
  novoJogo('6x10', true);
  leiaute();
  let r = resolve({ h: J.h, w: J.w, casas: J.casas, ids: J.n.ids, max: 1, embaralha: true, limite: 4e5 });
  if (!r.n) r = resolve({ h: J.h, w: J.w, casas: J.casas, ids: J.n.ids, max: 1 });
  const sol = r.sols[0].slice().sort((a, b) => (a.pos[1] + a.pos[0] * 0.4) - (b.pos[1] + b.pos[0] * 0.4));
  sol.forEach((s, i) => { const p = J.P[s.id]; p.rot = s.rot; p.flip = s.flip; p.pos = s.pos; J.ordem.push(s.id); });
  alvos(true);
  sol.forEach((s, i) => { const p = J.P[s.id]; p.espera = 0.25 + i * 0.11; p.y = p.ty - L.c * 1.6; p.a = 0; p.alt = 1; p.talt = 0; p.aoChegar = () => { p.flash = 0.5; }; });
  sujo = true;
}

function comecaNivel(id) {
  if (J && !J.demo) salva();
  fechaTudo(); cena = 'jogo'; document.body.classList.add('jogando'); $('#tAbertura').classList.remove('on');
  novoJogo(id, false);
  const s = andamento[id];
  if (s && s.p) {
    orienta(!!s.tr);
    const occ = new Set(); let ok = true;
    for (const pid of J.n.ids) { const q = s.p[pid]; if (!q) continue; const p = J.P[pid]; p.rot = q[0] & 3; p.flip = !!q[1];
      if (q.length > 2) { const cs = cel(p); for (const [r, c] of cs) { const k = (q[2] + r) * 64 + q[3] + c; if (!J.set.has(k) || occ.has(k) || q[2] + r < 0 || q[3] + c < 0) ok = false; occ.add(k); } p.pos = [q[2], q[3]]; } }
    if (!ok) for (const pid of J.n.ids) J.P[pid].pos = null;     // jogo salvo estragado: começa limpo
    J.ordem = (s.ordem || []).filter(x => J.P[x] && J.P[x].pos); for (const pid of J.n.ids) if (J.P[pid].pos && !J.ordem.includes(pid)) J.ordem.push(pid);
    J.t = s.t || 0; J.d = s.d || 0; J.m = s.m || 0; J.aj = !!s.aj;
    if (nPostas() === J.n.ids.length) { for (const pid of J.n.ids) J.P[pid].pos = null; J.ordem = []; J.t = 0; J.d = 0; J.aj = false; }
  }
  const cap = CAPITULOS.find(c => c.id === J.n.cap);
  $('#nNome').textContent = J.n.nome; $('#nSub').textContent = cap.nome;
  LS.set('pento-ultimo', id);
  leiaute(); atualizaHud();
  // as peças chegam à mesa em sequência
  ordemBandeja(J.n.ids).forEach((pid, i) => { const p = J.P[pid]; if (p.pos) return; p.a = 0; p.espera = 0.05 + i * 0.035; p.y = p.ty + 14; });
  Som.musica.cena('jogo'); Som.musica.progresso(nPostas() / J.n.ids.length); Som.fx('inicio', { total: J.n.ids.length });
  if (!LS.get('pento-viu-ajuda', false)) { LS.set('pento-viu-ajuda', true); setTimeout(() => aviso(ultimoToque || matchMedia('(pointer:coarse)').matches ? 'Arraste as peças para a caixa. Toque numa peça para girar.' : 'Arraste as peças para a caixa. Clique gira, botão direito espelha.', 5200), 700); }
}

function abrePausa() {
  if (cena !== 'jogo' || pilha.length) return;
  soltaMao(true);
  const n = J.n; $('#pNome').textContent = n.nome;
  const f = achadas(n.id).length, pr = prog[n.id];
  $('#pTxt').innerHTML = (n.txt ? n.txt + '<br>' : '') + `<small>${n.ids.length} peças · ${n.total === 1 ? 'uma única solução' : fmtN(n.total) + ' soluções'}${f ? ` · você achou ${fmtN(f)}` : ''}${pr && pr.t ? ` · melhor tempo ${fmtT(pr.t)}` : ''}</small>`;
  abre('tPausa');
}

// lista de desafios
function miniatura(n, cor) {
  const cvs = document.createElement('canvas'), d = Math.min(2, window.devicePixelRatio || 1); cvs.width = 120 * d; cvs.height = 72 * d;
  const g = cvs.getContext('2d'); g.scale(d, d);
  const deit = n.w >= n.h, h = deit ? n.h : n.w, w = deit ? n.w : n.h, c = Math.min(112 / w, 66 / h, 15), x0 = (120 - w * c) / 2, y0 = (72 - h * c) / 2;
  for (const [r0, c0] of n.casas) { const r = deit ? r0 : c0, q = deit ? c0 : r0;
    g.fillStyle = cor ? 'rgba(231,183,95,.85)' : 'rgba(236,230,214,.34)'; g.beginPath(); rr(g, x0 + q * c + 0.6, y0 + r * c + 0.6, c - 1.2, c - 1.2, Math.min(2, c * 0.2)); g.fill(); }
  return cvs;
}
function montaFases() {
  const lista = $('#fLista'); lista.innerHTML = '';
  for (const cap of CAPITULOS) {
    const sec = document.createElement('div'); sec.className = 'capit';
    sec.innerHTML = `<h3>${cap.nome}</h3><div class="csub">${cap.sub}</div>`;
    const gr = document.createElement('div'); gr.className = 'grade';
    for (const n of NIVEIS.filter(x => x.cap === cap.id)) {
      const f = achadas(n.id).length, pr = prog[n.id], ok = feito(n.id);
      const b = document.createElement('button'); b.className = 'nv' + (ok ? ' feito' : '') + (andamento[n.id] && andamento[n.id].ordem && andamento[n.id].ordem.length ? ' andando' : '');
      b.appendChild(miniatura(n, ok));
      const nn = document.createElement('span'); nn.className = 'nn'; nn.textContent = n.nome; b.appendChild(nn);
      const ni = document.createElement('span'); ni.className = 'ni';
      ni.innerHTML = `${n.ids.length} peças · ${n.total === 1 ? '1 solução' : fmtN(n.total) + ' soluções'}` + (f ? `<br>você achou <b>${fmtN(f)}</b>` : '') + (pr && pr.t ? `${f ? ' · ' : '<br>'}melhor <b>${fmtT(pr.t)}</b>` : '');
      b.appendChild(ni);
      b.addEventListener('click', () => { Som.fx('confirma'); comecaNivel(n.id); });
      gr.appendChild(b);
    }
    sec.appendChild(gr); lista.appendChild(sec);
  }
  const feitos = NIVEIS.filter(n => feito(n.id)).length;
  $('#fResumo').textContent = `${feitos} de ${NIVEIS.length}`;
}

// opções
function alternaMudo() { cfg.mudo = !cfg.mudo; salvaCfg(); Som.mudo(cfg.mudo); pintaOpcoes(); if (!cfg.mudo) Som.fx('confirma'); aviso(cfg.mudo ? 'Som desligado' : 'Som ligado', 1200); }
function pintaOpcoes() {
  $('#oMus').value = Math.round(cfg.mus * 100); $('#oSfx').value = Math.round(cfg.sfx * 100);
  $('#oMusV').textContent = Math.round(cfg.mus * 100); $('#oSfxV').textContent = Math.round(cfg.sfx * 100);
  $('#oMudo').textContent = cfg.mudo ? 'Som desligado (ligar)' : 'Som ligado (desligar)';
  $$('#oPaleta button').forEach(b => b.classList.toggle('on', b.dataset.v === cfg.paleta));
  $$('#oLetras button').forEach(b => b.classList.toggle('on', (b.dataset.v === '1') === !!cfg.letras));
  $$('#oQual button').forEach(b => b.classList.toggle('on', b.dataset.v === cfg.qual));
  const bs = $('#bSom'); bs.classList.toggle('mudo', cfg.mudo); bs.querySelector('i').dataset.ic = cfg.mudo ? 'mudo' : 'som'; poeIcones();
}
$('#oMus').addEventListener('input', e => { cfg.mus = e.target.value / 100; Som.vol('mus', cfg.mus); salvaCfg(); pintaOpcoes(); });
let tSfxTeste = 0;
$('#oSfx').addEventListener('input', e => { cfg.sfx = e.target.value / 100; Som.vol('sfx', cfg.sfx); salvaCfg(); pintaOpcoes();
  if (performance.now() - tSfxTeste > 140) { tSfxTeste = performance.now(); Som.fx('encaixar', { id: IDS[Math.floor(Math.random() * 12)], pan: 0, n: 0.5 }); } });
$('#oMudo').addEventListener('click', alternaMudo);
$$('#oPaleta button').forEach(b => b.addEventListener('click', () => { cfg.paleta = b.dataset.v; salvaCfg(); limpaSprites(); pintaOpcoes(); sujo = true; Som.fx('confirma'); }));
$$('#oLetras button').forEach(b => b.addEventListener('click', () => { cfg.letras = b.dataset.v === '1'; salvaCfg(); pintaOpcoes(); sujo = true; Som.fx('confirma'); }));
$$('#oQual button').forEach(b => b.addEventListener('click', () => { cfg.qual = b.dataset.v; autoLeve = false; nMed = 0; mediaDt = 16; salvaCfg(); pintaOpcoes(); limpaSprites(); leiaute(); Som.fx('confirma'); }));

// botões
function botao(sel, f) {    // responde no pointerdown (vale para o segundo dedo durante um arrasto) e no clique por teclado/joystick
  const b = $(sel); let t = 0;
  b.addEventListener('pointerdown', e => { if (b.disabled) return; e.preventDefault(); Som.gesto(); t = performance.now(); b.classList.add('aperto'); setTimeout(() => b.classList.remove('aperto'), 130); f(); });
  b.addEventListener('click', () => { if (performance.now() - t < 700) return; Som.gesto(); f(); });
}
botao('#bGira', () => age('gira')); botao('#bEsp', () => age('espelha'));
botao('#bDesf', desfaz); botao('#bRef', refaz); botao('#bDica', pedeDica); botao('#bRecolhe', recolhe);
const clique = (sel, f) => $(sel).addEventListener('click', () => { Som.gesto(); f(); });
clique('#bMenu', abrePausa);
clique('#bSom', alternaMudo);
function telaCheia() { const d = document, el = d.documentElement; try { if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const r = el.requestFullscreen || el.webkitRequestFullscreen; if (r) { const pr = r.call(el); if (pr && pr.catch) pr.catch(() => {}); } else aviso('Neste aparelho, use “Adicionar à Tela de Início” para jogar em tela cheia.', 4200); } } catch (e) {} }
clique('#bCheia', telaCheia);
clique('#mContinuar', () => { Som.fx('confirma'); comecaNivel($('#mContinuar').dataset.nivel); });
clique('#mJogar', () => { montaFases(); abre('tFases'); });
clique('#mLivro', () => { abre('tLivro'); try { history.replaceState(null, '', '#clarke'); } catch (e) {} });
clique('#mAjuda', () => abre('tAjuda'));
clique('#mOpcoes', () => { pintaOpcoes(); abre('tOpcoes'); });
clique('#pFases', () => { volta(); montaFases(); abre('tFases'); });
clique('#pSol', mostraSolucao);
clique('#pAjuda', () => abre('tAjuda'));
clique('#pOpcoes', () => { pintaOpcoes(); abre('tOpcoes'); });
clique('#pInicio', vaiAbertura);
clique('#vProx', () => { const p = proximo(); if (p) comecaNivel(p.id); });
clique('#vDeNovo', () => { const id = J.n.id; delete andamento[id]; comecaNivel(id); });
clique('#vAdmirar', volta);
clique('#vFases', () => { volta(); montaFases(); abre('tFases'); });
$('#tAbertura').addEventListener('pointerdown', () => Som.gesto());
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click']) window.addEventListener(ev, () => Som.gesto(), { capture: true, passive: true });   // o iPhone só libera o áudio ao soltar o dedo
window.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) modo('ponteiro'); }, { passive: true });

let tRz;
window.addEventListener('resize', () => { clearTimeout(tRz); tRz = setTimeout(() => { if (arr) fimArrasto(null, true); leiaute(); }, 120); });
window.addEventListener('orientationchange', () => setTimeout(leiaute, 300));
document.addEventListener('visibilitychange', () => { if (document.hidden) { salva(); Som.pausa(true); } else { Som.pausa(false); sujo = true; } });
window.addEventListener('pagehide', salva);
window.addEventListener('blur', () => { if (arr) fimArrasto(null, true); });

/* ---------- começo ---------- */
poeIcones();
Som.vol('mus', cfg.mus); Som.vol('sfx', cfg.sfx); Som.mudo(cfg.mudo);
pintaOpcoes();
vaiAbertura();
// #clarke abre direto no texto do livro (depois do /lib/voltar.js ter visto o Voltar da abertura)
if (location.hash === '#clarke') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => abre('tLivro')); else abre('tLivro'); }
requestAnimationFrame(quadro);
// para os testes automáticos
window.__pento = { get J() { return J; }, get L() { return L; }, comecaNivel, vaiAbertura, pedeDica, cfg, get cena() { return cena; }, get pilha() { return pilha; } };
})();
