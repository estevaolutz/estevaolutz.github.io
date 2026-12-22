// ---------- desenho: estilo tira de quadrinho (nanquim, retícula, papel) ----------
const DYN = new Set(['boliche', 'basquete', 'tenis', 'praia', 'gude', 'ferro', 'barril', 'balao', 'caixa', 'domino', 'canhao_bala', 'ovo', 'pena', 'tabua', 'balde', 'dinamite', 'foguete', 'bigorna', 'elevador', 'futebol', 'pino']);
const ANIM = new Set(['ventilador', 'esteira', 'sino', 'alvo', 'estrela', 'lampada', 'botao', 'portal', 'ima', 'aspirador', 'mola', 'bumper', 'tesoura', 'canhao', 'gangorra_base', 'alavanca_base', 'gancho']);
const INK = '#1e1b18';
const COL = { red: '#e23b2e', yel: '#f6c330', blue: '#2d6cdf', green: '#38a35a', orange: '#f08325', wood: '#d6995a', woodD: '#9c6230', steel: '#bfc8d2', steelD: '#7d8894', cream: '#fff4d6', pink: '#ff8fa3', sky: '#9fd3f2' };
let SC = 1;
// padrões: retícula e papel
const mkPat = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return c; };
const HTC = mkPat(6, 6, g => { g.fillStyle = 'rgba(30,27,24,.32)'; g.beginPath(); g.arc(1.5, 1.5, 1.1, 0, 7); g.arc(4.5, 4.5, 1.1, 0, 7); g.fill(); });
const HTL = mkPat(6, 6, g => { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(1.5, 1.5, 1, 0, 7); g.arc(4.5, 4.5, 1, 0, 7); g.fill(); });
const PAPER = mkPat(160, 160, g => { for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(80,60,30,${Math.random() * .06})`; g.fillRect(Math.random() * 160, Math.random() * 160, 1 + Math.random() * 2, 1); } });
let HT = null, HTW = null, PAP = null;
function pats(g) { if (!HT) { HT = g.createPattern(HTC, 'repeat'); HTW = g.createPattern(HTL, 'repeat'); PAP = g.createPattern(PAPER, 'repeat'); } }

function poseOf(b, m) {
  if (DYN.has(m.kind)) return [b.position.x, b.position.y, b.angle];
  if (m.kind === 'gangorra' || m.kind === 'alavanca' || m.kind === 'roda') return [m.px, m.py, b.angle];
  return [m.x, m.y, m.a || 0];
}
function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function ink(g, w) { g.lineWidth = w || 2.4; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
function fill(g, c) { g.fillStyle = c; g.fill(); }
// sombra em retícula: preenche a forma de pontos e cobre com a cor deslocada para cima/esquerda
function shadeC(g, r, c) { g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); g.fillStyle = HT; g.fillRect(-r, -r, 2 * r, 2 * r); g.beginPath(); g.arc(-r * .2, -r * .22, r * .92, 0, 7); g.fillStyle = c; g.fill(); g.restore(); }
function shadeR(g, x, y, w, h, c, k) { k = k || .38; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = HT; g.fillRect(x, y + h * (1 - k), w, h * k + 1); g.restore(); }
function shine(g, x, y, r) { g.strokeStyle = '#fff'; g.lineWidth = Math.max(1.6, r * .16); g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, Math.PI * 1.05, Math.PI * 1.45); g.stroke(); }
function ball(g, r, c) { g.beginPath(); g.arc(0, 0, r, 0, 7); fill(g, c); shadeC(g, r, c); g.beginPath(); g.arc(0, 0, r, 0, 7); ink(g, r < 10 ? 1.8 : 2.4); }
function beam(g, L, h, c) {
  rr(g, -L / 2, -h / 2, L, h, 3); fill(g, c); shadeR(g, -L / 2, -h / 2, L, h, c, .4);
  g.fillStyle = 'rgba(30,27,24,.55)'; for (let x = -L / 2 + 12; x < L / 2 - 6; x += 22) { g.beginPath(); g.arc(x, 0, 2.1, 0, 7); g.fill(); }
  rr(g, -L / 2, -h / 2, L, h, 3); ink(g);
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-L / 2 + 4, -h / 2 + 2.2); g.lineTo(L / 2 - 4, -h / 2 + 2.2); g.stroke();
}
function star(g, r1, r2, n) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = -Math.PI / 2 + i * Math.PI / n; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }
const PORT = [['#2d8cff', '#ff8a1e'], ['#38c172', '#ff5fa2']];

function drawBody(g, b, t, icon, S) {
  const m = (b.plugin && b.plugin.tim) || {};
  if (!m.kind || m.kind === 'gatilho') return;
  const [x, y, a] = poseOf(b, m);
  g.save(); g.translate(x, y);
  const k = m.kind;
  if (k === 'balao') { g.beginPath(); g.moveTo(0, 25); g.bezierCurveTo(7, 34, -7, 44, 3, 56); ink(g, 1.3); }
  if (k.endsWith('_base')) { /* sem rotação */ } else g.rotate(a);
  switch (k) {
    case 'boliche': ball(g, 18, '#3550c8'); g.fillStyle = INK; for (const [hx, hy] of [[-5, -7], [3, -9], [-1, -1]]) { g.beginPath(); g.arc(hx, hy, 2.6, 0, 7); g.fill(); } shine(g, 0, 0, 13); break;
    case 'basquete': ball(g, 16, COL.orange); g.beginPath(); g.moveTo(-16, 0); g.lineTo(16, 0); g.moveTo(0, -16); g.lineTo(0, 16); g.moveTo(-11, -11.5); g.quadraticCurveTo(-4, 0, -11, 11.5); g.moveTo(11, -11.5); g.quadraticCurveTo(4, 0, 11, 11.5); ink(g, 1.4); shine(g, 0, 0, 11); break;
    case 'tenis': ball(g, 9, '#d8ec3a'); g.beginPath(); g.arc(-10, 0, 7.5, -.95, .95); g.moveTo(10 + 7.5 * Math.cos(Math.PI - .95), 7.5 * Math.sin(Math.PI - .95)); g.arc(10, 0, 7.5, Math.PI - .95, Math.PI + .95); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke(); break;
    case 'praia': {
      g.save(); g.beginPath(); g.arc(0, 0, 26, 0, 7); g.clip();
      const cs = [COL.red, '#fff', COL.blue, '#fff', COL.yel, '#fff'];
      for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 27, i * Math.PI / 3, (i + 1) * Math.PI / 3); g.closePath(); fill(g, cs[i]); }
      g.fillStyle = HT; g.beginPath(); g.arc(8, 8, 24, 0, 7); g.fill(); g.restore();
      g.beginPath(); g.arc(0, 0, 6, 0, 7); fill(g, '#fff'); ink(g, 1.6); g.beginPath(); g.arc(0, 0, 26, 0, 7); ink(g); shine(g, 0, 0, 19); break;
    }
    case 'futebol': { ball(g, 17, '#fff'); const pent = (cx, cy, r, rot) => { g.beginPath(); for (let i = 0; i < 5; i++) { const an = rot + i * Math.PI * 2 / 5; g.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); } g.closePath(); fill(g, INK); };
      g.save(); g.beginPath(); g.arc(0, 0, 17, 0, 7); g.clip(); pent(0, 0, 6, -Math.PI / 2); for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + i * Math.PI * 2 / 5; pent(Math.cos(an) * 15, Math.sin(an) * 15, 5.5, an + Math.PI); }
      g.beginPath(); for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + i * Math.PI * 2 / 5; g.moveTo(Math.cos(an) * 6, Math.sin(an) * 6); g.lineTo(Math.cos(an) * 11, Math.sin(an) * 11); } ink(g, 1.2); g.restore(); g.beginPath(); g.arc(0, 0, 17, 0, 7); ink(g); shine(g, 0, 0, 12); break; }
    case 'pino': { const pp = () => { g.beginPath(); g.moveTo(0, -20); g.bezierCurveTo(6, -20, 6, -10, 3.2, -6); g.bezierCurveTo(2.6, -3, 8, 2, 7.5, 9); g.bezierCurveTo(7.2, 15, 5, 18, 4.5, 20); g.lineTo(-4.5, 20); g.bezierCurveTo(-5, 18, -7.2, 15, -7.5, 9); g.bezierCurveTo(-8, 2, -2.6, -3, -3.2, -6); g.bezierCurveTo(-6, -10, -6, -20, 0, -20); g.closePath(); };
      pp(); fill(g, '#fffdf6'); g.save(); pp(); g.clip(); g.fillStyle = COL.red; g.fillRect(-8, -7.5, 16, 2.4); g.fillRect(-8, -4, 16, 2.4); g.fillStyle = HT; g.fillRect(2, -22, 8, 44); g.restore(); pp(); ink(g, 1.8); break; }
    case 'gude': ball(g, 7, '#7fd3e6'); g.beginPath(); g.moveTo(-4, 3); g.quadraticCurveTo(0, -5, 4, 2); g.strokeStyle = COL.blue; g.lineWidth = 1.5; g.stroke(); shine(g, 0, 0, 4.5); break;
    case 'ferro': case 'canhao_bala': ball(g, m.r || 15, '#5d646e'); shine(g, 0, 0, (m.r || 15) * .7); break;
    case 'barril': ball(g, 22, COL.wood); g.beginPath(); g.arc(0, 0, 16, 0, 7); ink(g, 1.4); g.beginPath(); g.arc(0, 0, 9, 0, 7); g.strokeStyle = COL.woodD; g.lineWidth = 1.3; g.stroke(); g.beginPath(); g.arc(0, 0, 22, 0, 7); g.lineWidth = 4; g.strokeStyle = '#6d747d'; g.stroke(); g.beginPath(); g.arc(0, 0, 22, 0, 7); ink(g); g.beginPath(); g.moveTo(-3, -3); g.lineTo(3, 3); ink(g, 1.4); break;
    case 'balao': g.beginPath(); g.ellipse(0, 0, 20, 23, 0, 0, 7); fill(g, COL.red); g.save(); g.beginPath(); g.ellipse(0, 0, 20, 23, 0, 0, 7); g.clip(); g.fillStyle = HT; g.fillRect(-22, -25, 44, 50); g.beginPath(); g.ellipse(-4, -5, 18, 21, 0, 0, 7); fill(g, COL.red); g.restore(); g.beginPath(); g.ellipse(0, 0, 20, 23, 0, 0, 7); ink(g); g.beginPath(); g.moveTo(-4, 26.5); g.lineTo(4, 26.5); g.lineTo(0, 22); g.closePath(); fill(g, COL.red); ink(g, 1.5); g.beginPath(); g.ellipse(-8, -9, 3.5, 7, -.45, 0, 7); fill(g, '#fff'); break;
    case 'ovo': g.beginPath(); g.ellipse(0, 0, 12, 15.6, 0, 0, 7); fill(g, '#fffaf0'); g.save(); g.clip(); g.fillStyle = HT; g.beginPath(); g.ellipse(4, 5, 11, 14, 0, 0, 7); g.fill(); g.restore(); g.beginPath(); g.ellipse(0, 0, 12, 15.6, 0, 0, 7); ink(g, 2); shine(g, 0, -2, 8); break;
    case 'pena': g.beginPath(); g.moveTo(-18, 0); g.quadraticCurveTo(-4, -9, 18, -1); g.quadraticCurveTo(-4, 7, -18, 0); fill(g, '#fff'); g.save(); g.clip(); g.fillStyle = COL.red; g.fillRect(8, -8, 12, 16); g.restore(); g.beginPath(); g.moveTo(-18, 0); g.quadraticCurveTo(-4, -9, 18, -1); g.quadraticCurveTo(-4, 7, -18, 0); ink(g, 1.6); g.beginPath(); g.moveTo(-22, .5); g.lineTo(16, -.5); ink(g, 1.2); for (let i = -12; i < 12; i += 5) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 4, -4); g.moveTo(i, 0); g.lineTo(i + 4, 4); ink(g, .8); } break;
    case 'caixa': rr(g, -20, -20, 40, 40, 3); fill(g, COL.wood); shadeR(g, -20, -20, 40, 40, COL.wood, .3); g.beginPath(); g.moveTo(-20, -7); g.lineTo(20, -7); g.moveTo(-20, 7); g.lineTo(20, 7); ink(g, 1.2); g.beginPath(); g.moveTo(-16, 16); g.lineTo(16, -16); g.lineWidth = 5; g.strokeStyle = COL.woodD; g.stroke(); rr(g, -20, -20, 40, 40, 3); ink(g); break;
    case 'domino': rr(g, -5, -24, 10, 48, 2.5); fill(g, '#fffdf6'); shadeR(g, -5, -24, 10, 48, '#fff', .2); g.fillStyle = INK; g.fillRect(-3.5, -.7, 7, 1.4); for (const dy of [-16, -8, 8, 16]) { g.beginPath(); g.arc(0, dy, 1.6, 0, 7); g.fill(); } rr(g, -5, -24, 10, 48, 2.5); ink(g, 1.9); break;
    case 'tabua': rr(g, -85, -5, 170, 10, 2); fill(g, COL.wood); g.beginPath(); for (let i = -70; i < 80; i += 34) { g.moveTo(i, -1); g.quadraticCurveTo(i + 10, -4, i + 22, -1); } g.strokeStyle = COL.woodD; g.lineWidth = 1; g.stroke(); rr(g, -85, -5, 170, 10, 2); ink(g, 2); break;
    case 'balde': g.beginPath(); g.moveTo(-32, -23); g.lineTo(32, -23); g.lineTo(27, 23); g.lineTo(-27, 23); g.closePath(); fill(g, COL.steel); g.save(); g.clip(); g.fillStyle = HT; g.fillRect(8, -23, 26, 46); g.restore(); g.beginPath(); g.moveTo(-32, -23); g.lineTo(32, -23); g.lineTo(27, 23); g.lineTo(-27, 23); g.closePath(); ink(g); g.beginPath(); g.moveTo(-30, -13); g.lineTo(30, -13); ink(g, 1.2); g.beginPath(); g.ellipse(0, -23, 32, 6, 0, Math.PI, 0); ink(g, 1.6); g.beginPath(); g.arc(0, -24, 26, Math.PI * 1.1, Math.PI * 1.9); ink(g, 1.6); break;
    case 'dinamite': rr(g, -7, -18, 14, 36, 3); fill(g, COL.red); shadeR(g, -7, -18, 14, 36, COL.red, .35); g.fillStyle = COL.cream; g.fillRect(-7, -5, 14, 10); rr(g, -7, -18, 14, 36, 3); ink(g, 2); g.beginPath(); g.moveTo(-7, -5); g.lineTo(7, -5); g.moveTo(-7, 5); g.lineTo(7, 5); ink(g, 1.2);
      g.beginPath(); g.moveTo(0, -18); g.bezierCurveTo(6, -24, -4, -28, 3, -33); ink(g, 1.5);
      if (t && !icon) { g.save(); g.translate(3, -34); g.rotate(t * .3); star(g, 5, 2, 4); fill(g, COL.yel); g.restore(); }
      break;
    case 'foguete': {
      const on = m.ignAt != null && t - m.ignAt < 150;
      if (on && !icon) { g.beginPath(); const fl = 14 + Math.sin(t * 1.3) * 5; g.moveTo(-6, 22); g.quadraticCurveTo(0, 22 + fl * 2, 6, 22); fill(g, COL.yel); g.beginPath(); g.moveTo(-3, 22); g.quadraticCurveTo(0, 22 + fl, 3, 22); fill(g, COL.orange); }
      g.beginPath(); g.moveTo(-8, 16); g.lineTo(-14, 24); g.lineTo(-8, 22); g.moveTo(8, 16); g.lineTo(14, 24); g.lineTo(8, 22); fill(g, COL.red); ink(g, 1.6);
      g.beginPath(); g.moveTo(-8, 22); g.lineTo(-8, -10); g.quadraticCurveTo(0, -30, 8, -10); g.lineTo(8, 22); g.closePath(); fill(g, '#f3f3f0'); g.save(); g.clip(); g.fillStyle = HT; g.fillRect(2, -25, 8, 48); g.fillStyle = COL.red; g.fillRect(-9, -26, 18, 12); g.restore();
      g.beginPath(); g.moveTo(-8, 22); g.lineTo(-8, -10); g.quadraticCurveTo(0, -30, 8, -10); g.lineTo(8, 22); g.closePath(); ink(g, 2); g.beginPath(); g.arc(0, 0, 3.6, 0, 7); fill(g, COL.sky); ink(g, 1.4); break;
    }
    case 'bigorna': { const P = [[-34, -14], [-22, -16], [28, -16], [28, -6], [18, -2], [16, 10], [22, 16], [-22, 16], [-16, 10], [-18, -2], [-24, -8]];
      g.beginPath(); P.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); fill(g, '#5a616b'); g.save(); g.clip(); g.fillStyle = HT; g.fillRect(-36, 0, 70, 20); g.restore();
      g.beginPath(); P.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); ink(g); g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-18, -13); g.lineTo(24, -13); g.stroke(); break; }
    case 'rampa': case 'rampa_longa': beam(g, m.w, 12, COL.orange); break;
    case 'tijolos': { const L = m.w; g.save(); rr(g, -L / 2, -12, L, 24, 2); g.clip(); g.fillStyle = '#d7d0c0'; g.fillRect(-L / 2, -12, L, 24);
      for (let r = 0; r < 2; r++) for (let i = -L / 2 - (r ? 11 : 0); i < L / 2; i += 22) { const v = ((i * 7 + r * 13) % 3 + 3) % 3; g.fillStyle = ['#cf5a3c', '#c44f34', '#d86545'][v]; g.fillRect(i + 1.2, -12 + r * 12 + 1.2, 19.6, 9.6); }
      g.fillStyle = HT; g.fillRect(-L / 2, 3, L, 9); g.beginPath(); for (let r = 0; r < 2; r++) for (let i = -L / 2 - (r ? 11 : 0); i < L / 2; i += 22) { g.rect(i + 1.2, -12 + r * 12 + 1.2, 19.6, 9.6); } g.strokeStyle = 'rgba(30,27,24,.55)'; g.lineWidth = 1; g.stroke(); g.restore(); rr(g, -L / 2, -12, L, 24, 2); ink(g); break; }
    case 'gelo': rr(g, -80, -7, 160, 14, 4); g.fillStyle = 'rgba(190,235,255,.9)'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); for (let i = -70; i < 80; i += 28) { g.moveTo(i, 4); g.lineTo(i + 10, -4); } g.stroke(); rr(g, -80, -7, 160, 14, 4); ink(g, 2.2); break;
    case 'vidro': g.beginPath(); g.rect(-5, -55, 10, 110); g.fillStyle = 'rgba(170,225,245,.55)'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-2, -30); g.lineTo(3, -40); g.moveTo(-2, 10); g.lineTo(3, -4); g.stroke(); g.beginPath(); g.rect(-5, -55, 10, 110); ink(g, 2); break;
    case 'almofada': { const pth = () => { g.beginPath(); g.moveTo(-45, -6); g.quadraticCurveTo(-48, -12, -38, -11); g.quadraticCurveTo(0, -17, 38, -11); g.quadraticCurveTo(48, -12, 45, -6); g.quadraticCurveTo(48, 0, 45, 6); g.quadraticCurveTo(48, 12, 38, 11); g.quadraticCurveTo(0, 17, -38, 11); g.quadraticCurveTo(-48, 12, -45, 6); g.quadraticCurveTo(-48, 0, -45, -6); g.closePath(); };
      pth(); fill(g, COL.pink); g.save(); pth(); g.clip(); g.fillStyle = HT; g.fillRect(-48, 2, 96, 16); g.restore(); pth(); ink(g); g.fillStyle = INK; for (const bx of [-22, 0, 22]) { g.beginPath(); g.arc(bx, 0, 1.8, 0, 7); g.fill(); } break; }
    case 'cama': g.beginPath(); g.moveTo(-34, 4); g.lineTo(-38, 19); g.moveTo(34, 4); g.lineTo(38, 19); ink(g, 3.4); rr(g, -42, -6, 84, 12, 5); fill(g, '#2b3550'); rr(g, -36, -4, 72, 6, 3); fill(g, COL.blue); rr(g, -42, -6, 84, 12, 5); ink(g); g.beginPath(); for (let i = -36; i <= 36; i += 8) { g.moveTo(i, -6); g.lineTo(i + 3, -2); } g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); break;
    case 'mola': { const c = m.hitAt != null && t - m.hitAt < 8 ? 6 : 0;
      rr(g, -28, 10, 56, 8, 2); fill(g, COL.steelD); ink(g, 2);
      g.beginPath(); for (let i = 0; i <= 8; i++) { const yy = 10 - i * (20 - c) / 8; g.lineTo(i % 2 ? 14 : -14, yy - c * 0); } ink(g, 2.6);
      rr(g, -28, -19 + c, 56, 10, 3); fill(g, COL.red); shadeR(g, -28, -19 + c, 56, 10, COL.red, .4); rr(g, -28, -19 + c, 56, 10, 3); ink(g); break; }
    case 'bumper': { const hit = m.hitAt != null && t - m.hitAt < 10; g.beginPath(); g.arc(0, 0, 18, 0, 7); fill(g, hit ? '#fff3a0' : COL.yel); shadeC(g, 18, hit ? '#fff3a0' : COL.yel); g.beginPath(); g.arc(0, 0, 18, 0, 7); ink(g); g.beginPath(); g.arc(0, 0, 11, 0, 7); fill(g, COL.red); ink(g, 1.8); star(g, 6, 2.5, 5); fill(g, '#fff'); break; }
    case 'cano': for (const s of [-1, 1]) { rr(g, -90, s * 26 - 5, 180, 10, 4); fill(g, COL.green); shadeR(g, -90, s * 26 - 5, 180, 10, COL.green, .4); rr(g, -90, s * 26 - 5, 180, 10, 4); ink(g, 2); }
      g.fillStyle = 'rgba(56,163,90,.15)'; g.fillRect(-90, -21, 180, 42); for (const ex of [-90, 90]) { rr(g, ex - 5, -33, 10, 66, 3); fill(g, '#2f8a4b'); ink(g, 2); } break;
    case 'curva': { const R = 100, d = m.dir; g.save(); g.translate(R / 2 * d, -R / 2); g.beginPath(); if (d > 0) g.arc(0, 0, R, Math.PI / 2, Math.PI); else g.arc(0, 0, R, Math.PI / 2, 0, true);
      g.lineWidth = 13; g.strokeStyle = INK; g.lineCap = 'butt'; g.stroke(); g.lineWidth = 8.5; g.strokeStyle = COL.orange; g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.55)'; g.beginPath(); if (d > 0) g.arc(0, 0, R - 2.5, Math.PI / 2 + .05, Math.PI - .05); else g.arc(0, 0, R - 2.5, Math.PI / 2 - .05, .05, true); g.stroke(); g.restore(); break; }
    case 'funil': for (const s of [-1, 1]) { g.save(); g.translate(46 * s, 0); g.rotate(-45 * s * Math.PI / 180); beam(g, 72, 9, COL.orange); g.restore(); } break;
    case 'sino': { const sw = m.ring != null && t ? Math.sin((t - m.ring) * 0.45) * 0.45 * Math.exp(-(t - m.ring) / 50) : 0;
      rr(g, -15, -25, 30, 6, 2); fill(g, COL.steelD); ink(g, 2); g.translate(0, -20); g.rotate(sw);
      const bp = () => { g.beginPath(); g.moveTo(-5, 2); g.quadraticCurveTo(-8, 4, -9, 18); g.quadraticCurveTo(-11, 30, -17, 33); g.quadraticCurveTo(-18, 35, -15, 35); g.lineTo(15, 35); g.quadraticCurveTo(18, 35, 17, 33); g.quadraticCurveTo(11, 30, 9, 18); g.quadraticCurveTo(8, 4, 5, 2); g.closePath(); };
      bp(); fill(g, COL.yel); g.save(); bp(); g.clip(); g.fillStyle = HT; g.fillRect(2, 0, 20, 40); g.restore(); bp(); ink(g); g.beginPath(); g.arc(0, 38, 4, 0, 7); fill(g, '#8e5f08'); ink(g, 1.6); g.beginPath(); g.moveTo(-5, 10); g.lineTo(-6, 26); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); break; }
    case 'alvo': { const p = m.ring != null && t && t - m.ring < 12 ? 1 + (12 - (t - m.ring)) * .015 : 1; g.scale(p, p);
      if (m.bola === 'tenis') { // raquete de tênis
        g.save(); g.rotate(-0.5); rr(g, -4, 22, 8, 30, 3); fill(g, COL.red); ink(g, 2); g.beginPath(); g.moveTo(-4, 24); g.lineTo(0, 16); g.lineTo(4, 24); ink(g, 2.2);
        g.beginPath(); g.ellipse(0, -4, 20, 25, 0, 0, 7); fill(g, '#fff8e8'); g.save(); g.clip(); g.strokeStyle = 'rgba(30,27,24,.55)'; g.lineWidth = 1; g.beginPath(); for (let i = -20; i <= 20; i += 5) { g.moveTo(i, -30); g.lineTo(i, 22); } for (let i = -28; i <= 22; i += 5) { g.moveTo(-22, i); g.lineTo(22, i); } g.stroke(); g.fillStyle = HT; g.fillRect(6, -30, 20, 56); g.restore();
        g.beginPath(); g.ellipse(0, -4, 20, 25, 0, 0, 7); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3.4; g.strokeStyle = COL.blue; g.stroke(); g.restore(); break; }
      if (m.bola === 'foguete') { // a Lua
        g.beginPath(); g.arc(0, 0, 26, 0, 7); fill(g, '#efe6c8'); shadeC(g, 26, '#efe6c8'); for (const [cx2, cy2, r] of [[-8, -9, 6], [9, 4, 7.5], [-6, 12, 4], [12, -12, 3.5], [-15, 3, 3]]) { g.beginPath(); g.arc(cx2, cy2, r, 0, 7); fill(g, '#d3c69b'); ink(g, 1.2); }
        g.beginPath(); g.arc(0, 0, 26, 0, 7); ink(g, 2.6); break; }
      for (const [r, c] of [[26, COL.red], [19, '#fff'], [12, COL.red], [5, '#fff']]) { g.beginPath(); g.arc(0, 0, r, 0, 7); fill(g, c); ink(g, r === 26 ? 2.6 : 1.4); } g.save(); g.beginPath(); g.arc(0, 0, 26, 0, 7); g.clip(); g.fillStyle = HT; g.beginPath(); g.arc(12, 12, 24, 0, 7); g.fill(); g.restore(); break; }
    case 'estrela': { if (t) g.rotate(Math.sin(t * .05) * .25); const bob = icon ? 0 : Math.sin((t || performance.now() / 16) * .08) * 2; g.translate(0, bob); star(g, 17, 7.5, 5); fill(g, COL.yel); g.save(); star(g, 17, 7.5, 5); g.clip(); g.fillStyle = HT; g.fillRect(0, 0, 20, 20); g.restore(); star(g, 17, 7.5, 5); ink(g, 2.2); g.beginPath(); g.arc(-4, -4, 2, 0, 7); fill(g, '#fff'); break; }
    case 'lampada': { const on = S && S.st.power;
      if (on && !icon) { g.save(); g.strokeStyle = 'rgba(246,195,48,.9)'; g.lineWidth = 3; for (let i = 0; i < 10; i++) { const an = i * Math.PI / 5 + (t || 0) * .02; g.beginPath(); g.moveTo(Math.cos(an) * 24, -6 + Math.sin(an) * 24); g.lineTo(Math.cos(an) * 34, -6 + Math.sin(an) * 34); g.stroke(); } g.restore(); }
      g.beginPath(); g.arc(0, -6, 16, 0, 7); fill(g, on ? '#fff27a' : '#eef2f5'); if (!on) { g.save(); g.clip(); g.fillStyle = HT; g.beginPath(); g.arc(6, 0, 15, 0, 7); g.fill(); g.restore(); } g.beginPath(); g.arc(0, -6, 16, 0, 7); ink(g);
      g.beginPath(); g.moveTo(-5, 4); g.lineTo(-3, -6); g.lineTo(0, -2); g.lineTo(3, -6); g.lineTo(5, 4); ink(g, 1.3); rr(g, -8, 9, 16, 14, 2); fill(g, COL.steel); ink(g, 2); g.beginPath(); g.moveTo(-8, 14); g.lineTo(8, 14); g.moveTo(-8, 18); g.lineTo(8, 18); ink(g, 1.2); break; }
    case 'botao': { const pr = S && S.st.power; rr(g, -25, -1, 50, 10, 2); fill(g, COL.steelD); ink(g, 2); g.beginPath(); g.ellipse(0, pr ? 0 : -3, 15, pr ? 3 : 7, 0, Math.PI, 0); g.closePath(); fill(g, COL.red); ink(g, 2); break; }
    case 'portal': { const [c1, c2] = PORT[(m.cor || 0) % 2], c = m.lado ? c2 : c1, d = m.dir;
      g.beginPath(); g.arc(0, 0, 22, 0, 7); fill(g, '#141826'); g.save(); g.beginPath(); g.arc(0, 0, 21, 0, 7); g.clip(); g.strokeStyle = c; g.lineWidth = 2.4; const sp = (t || performance.now() / 16) * .08;
      g.beginPath(); for (let i = 0; i < 60; i++) { const r = 20 - i * .32, an = i * .35 + sp; g.lineTo(Math.cos(an) * r, Math.sin(an) * r); } g.stroke(); g.restore();
      g.beginPath(); g.arc(0, 0, 22, 0, 7); g.lineWidth = 6; g.strokeStyle = c; g.stroke(); g.beginPath(); g.arc(0, 0, 25, 0, 7); ink(g, 2.2);
      g.save(); g.scale(d, 1); g.beginPath(); g.moveTo(28, -7); g.lineTo(38, 0); g.lineTo(28, 7); g.closePath(); fill(g, c); ink(g, 1.6); g.restore(); break; }
    case 'ima': { const on = !S || S.active(m);
      g.beginPath(); g.moveTo(-18, 16); g.lineTo(-18, -2); g.arc(0, -2, 18, Math.PI, 0); g.lineTo(18, 16); g.lineTo(8, 16); g.lineTo(8, -2); g.arc(0, -2, 8, 0, Math.PI, true); g.lineTo(-8, 16); g.closePath(); fill(g, COL.red); g.save(); g.clip(); g.fillStyle = HT; g.fillRect(4, -22, 20, 40); g.restore(); ink(g);
      g.fillStyle = COL.steel; g.fillRect(-18, 9, 10, 7); g.fillRect(8, 9, 10, 7); g.beginPath(); g.rect(-18, 9, 10, 7); g.rect(8, 9, 10, 7); ink(g, 1.6);
      if (on && t && !icon) { g.strokeStyle = 'rgba(45,108,223,.5)'; g.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const r = 26 + ((t * .8 + i * 14) % 42); g.beginPath(); g.arc(0, 8, r, .2, Math.PI - .2); g.stroke(); } } break; }
    case 'aspirador': { const on = !S || S.active(m); g.scale(m.dir, 1);
      rr(g, -22, -16, 28, 32, 6); fill(g, COL.green); shadeR(g, -22, -16, 28, 32, COL.green, .35); rr(g, -22, -16, 28, 32, 6); ink(g);
      g.beginPath(); g.moveTo(6, -6); g.lineTo(22, -12); g.lineTo(22, 12); g.lineTo(6, 6); g.closePath(); fill(g, COL.steel); ink(g, 2);
      if (on && t && !icon) { g.strokeStyle = 'rgba(30,27,24,.35)'; g.lineWidth = 1.6; for (let i = 0; i < 5; i++) { const ph = 120 - ((t * 4 + i * 29) % 120), yy = -24 + i * 12; g.beginPath(); g.moveTo(30 + ph, yy * (ph / 120 + .3)); g.lineTo(42 + ph, yy * (ph / 120 + .3)); g.stroke(); } } break; }
    case 'ventilador': { const on = !S || S.active(m); g.scale(m.dir, 1);
      rr(g, -14, 18, 26, 7, 3); fill(g, COL.steelD); ink(g, 2); g.fillStyle = INK; g.fillRect(-3, 8, 6, 12);
      g.beginPath(); g.arc(0, -2, 21, 0, 7); fill(g, '#cfe8f2'); g.save(); g.translate(0, -2); g.rotate(on ? (t || 0) * .55 : 0);
      for (let i = 0; i < 3; i++) { g.rotate(Math.PI * 2 / 3); g.beginPath(); g.ellipse(0, -9, 5.5, 9, .3, 0, 7); fill(g, on && t ? 'rgba(45,108,223,.55)' : COL.blue); ink(g, 1.3); } g.restore();
      g.beginPath(); g.arc(0, -2, 21, 0, 7); ink(g, 2.6); for (const r2 of [11, 16]) { g.beginPath(); g.arc(0, -2, r2, 0, 7); ink(g, .9); } g.beginPath(); g.arc(0, -2, 3.5, 0, 7); fill(g, COL.red); ink(g, 1.2);
      if (on && t && !icon) { g.strokeStyle = 'rgba(30,27,24,.35)'; g.lineWidth = 1.6; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const ph = ((t * 5 + i * 67) % 380), yy = -30 + ((i * 37) % 56); g.beginPath(); g.moveTo(28 + ph, yy); g.quadraticCurveTo(40 + ph, yy - 3, 52 + ph, yy); g.stroke(); } } break; }
    case 'esteira': { const L = m.w, on = !S || S.active(m);
      rr(g, -L / 2, -9, L, 18, 9); fill(g, '#3a3f4a'); rr(g, -L / 2, -9, L, 18, 9); ink(g);
      g.save(); rr(g, -L / 2 + 6, -9, L - 12, 18, 8); g.clip(); const off = on && t ? (((t * 3.6) % 14) + 14) % 14 * m.dir : 0;
      g.strokeStyle = COL.yel; g.lineWidth = 2.4; for (let i = -L / 2 - 14; i < L / 2 + 14; i += 14) { g.beginPath(); g.moveTo(i + off, -9); g.lineTo(i + off + 4 * m.dir, -5); g.stroke(); } g.restore();
      for (const s of [-1, 1]) { g.save(); g.translate(s * (L / 2 - 9), 0); g.rotate(on ? (t || 0) * .4 * m.dir : 0); g.beginPath(); g.arc(0, 0, 6, 0, 7); fill(g, COL.steel); ink(g, 1.6); g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.moveTo(0, -5); g.lineTo(0, 5); ink(g, 1.1); g.restore(); } break; }
    case 'canhao': g.scale(m.dir, 1); rr(g, -39, -13, 10, 26, 3); fill(g, COL.red); ink(g, 1.8);
      rr(g, -27, -12, 61, 24, 10); fill(g, '#3c414b'); shadeR(g, -27, -12, 61, 24, '#3c414b', .45); rr(g, -27, -12, 61, 24, 10); ink(g); rr(g, 27, -14, 8, 28, 3); fill(g, '#2a2e36'); ink(g, 2);
      g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-18, -7); g.lineTo(22, -7); g.stroke();
      g.beginPath(); g.arc(-6, 10, 11, 0, 7); fill(g, COL.wood); ink(g, 2); g.beginPath(); for (let i = 0; i < 3; i++) { const an = i * Math.PI / 3; g.moveTo(-6 - 9 * Math.cos(an), 10 - 9 * Math.sin(an)); g.lineTo(-6 + 9 * Math.cos(an), 10 + 9 * Math.sin(an)); } ink(g, 1.3); break;
    case 'tesoura': { const cl = m.snapAt != null && t && t - m.snapAt < 14; g.scale(m.dir, 1);
      for (const s of [-1, 1]) { g.save(); g.rotate(cl ? 0 : s * .22); g.beginPath(); g.moveTo(-4, 0); g.lineTo(46, s * -1.5); g.lineTo(44, s * 3); g.lineTo(-4, s * 5); g.closePath(); fill(g, COL.steel); ink(g, 1.8); g.restore(); }
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(-22, s * 9, 9, 7, 0, 0, 7); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3; g.strokeStyle = COL.red; g.stroke(); }
      g.beginPath(); g.arc(-2, 0, 2.5, 0, 7); fill(g, INK); break; }
    case 'alfinete': g.beginPath(); g.moveTo(-2.6, -14); g.lineTo(2.6, -14); g.lineTo(0, 25.5); g.closePath(); fill(g, COL.steel); ink(g, 1.6); g.beginPath(); g.arc(0, -17.5, 7.5, 0, 7); fill(g, COL.red); g.beginPath(); g.arc(0, -17.5, 7.5, 0, 7); ink(g, 2); g.beginPath(); g.arc(-2.5, -20, 2, 0, 7); fill(g, '#fff'); break;
    case 'gangorra': case 'alavanca': { const off = k === 'alavanca' ? 50 * m.dir : 0; g.translate(off, 0);
      rr(g, -100, -5, 200, 10, 3); fill(g, COL.wood); shadeR(g, -100, -5, 200, 10, COL.wood, .4); rr(g, -100, -5, 200, 10, 3); ink(g, 2.2);
      for (const xx of [-100, 94]) { rr(g, xx, -16, 6, 13, 2); fill(g, COL.woodD); ink(g, 1.6); }
      g.translate(-off, 0); g.beginPath(); g.arc(0, 0, 3.5, 0, 7); fill(g, COL.steel); ink(g, 1.4); break; }
    case 'gangorra_base': case 'alavanca_base': g.beginPath(); g.moveTo(0, -1); g.lineTo(25, 40); g.lineTo(-25, 40); g.closePath(); fill(g, COL.red); g.save(); g.clip(); g.fillStyle = HT; g.fillRect(4, 0, 24, 42); g.restore(); g.beginPath(); g.moveTo(0, -1); g.lineTo(25, 40); g.lineTo(-25, 40); g.closePath(); ink(g); break;
    case 'gancho': g.beginPath(); g.arc(0, 0, 6, 0, 7); fill(g, COL.steelD); ink(g, 1.8); g.beginPath(); g.moveTo(-14, -6); g.lineTo(14, -6); ink(g, 3); break;
    case 'ancora': rr(g, -11, -6, 22, 12, 2); fill(g, COL.steelD); ink(g, 2); g.beginPath(); g.arc(0, -8, 3, 0, 7); ink(g, 1.4); break;
    case 'roda': for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); rr(g, 5, -5, 56, 10, 2); fill(g, COL.wood); shadeR(g, 5, -5, 56, 10, COL.wood, .4); rr(g, 5, -5, 56, 10, 2); ink(g, 2); rr(g, 46, -8, 14, 16, 2); fill(g, COL.woodD); ink(g, 1.6); g.restore(); }
      g.beginPath(); g.arc(0, 0, 10, 0, 7); fill(g, COL.steel); ink(g, 2); g.beginPath(); g.arc(0, 0, 3, 0, 7); fill(g, INK); break;
    case 'elevador': rr(g, -55, -7, 110, 14, 2); fill(g, COL.yel); g.save(); rr(g, -55, -7, 110, 14, 2); g.clip(); g.fillStyle = INK; for (let i = -70; i < 60; i += 16) { g.beginPath(); g.moveTo(i, 7); g.lineTo(i + 8, 7); g.lineTo(i + 16, -7); g.lineTo(i + 8, -7); g.fill(); } g.restore(); rr(g, -55, -7, 110, 14, 2); ink(g, 2.2); break;
    case 'cesta': drawCesta(g, m.bola, t); break;
    case 'gol': { const d = m.dir; g.scale(d, 1); g.save(); g.beginPath(); g.rect(-42, -40, 82, 85); g.clip(); g.strokeStyle = 'rgba(30,27,24,.35)'; g.lineWidth = 1; g.beginPath(); for (let i = -40; i < 45; i += 8) { g.moveTo(-42, i); g.lineTo(40, i); } for (let i = -42; i < 42; i += 8) { g.moveTo(i, -40); g.lineTo(i, 45); } g.stroke(); g.restore();
      rr(g, -42, -45, 87, 7, 3); fill(g, '#fff'); ink(g, 2.2); rr(g, 38, -45, 7, 90, 3); fill(g, '#fff'); ink(g, 2.2); g.beginPath(); g.moveTo(-40, -42); g.lineTo(-40, 45); ink(g, 1.4); break; }
  }
  g.restore();
}
// a cesta muda de cara conforme a bola: aro de basquete, cesto de bolinhas, ninho, caçamba, piscina
function drawCesta(g, bola, t) {
  const U = () => { g.beginPath(); g.moveTo(-40, -30); g.lineTo(-32, -30); g.lineTo(-32, 22); g.lineTo(32, 22); g.lineTo(32, -30); g.lineTo(40, -30); g.lineTo(40, 30); g.lineTo(-40, 30); g.closePath(); };
  if (bola === 'basquete') { // aro com tabela e rede
    rr(g, 40, -78, 8, 108, 2); fill(g, COL.steelD); ink(g, 2); rr(g, 30, -88, 14, 52, 2); fill(g, '#fff'); ink(g, 2.2); rr(g, 33, -72, 8, 16, 1); ink(g, 1.4);
    g.save(); g.beginPath(); g.moveTo(-38, -28); g.lineTo(38, -28); g.lineTo(30, 28); g.lineTo(-30, 28); g.closePath(); g.clip();
    g.strokeStyle = 'rgba(30,27,24,.75)'; g.lineWidth = 1.3; g.beginPath(); for (let i = -60; i < 60; i += 10) { g.moveTo(i, -30); g.lineTo(i + 34, 30); g.moveTo(i, -30); g.lineTo(i - 34, 30); } g.stroke(); g.restore();
    g.beginPath(); g.moveTo(-36, -26); g.lineTo(-30, 28); g.lineTo(30, 28); g.lineTo(36, -26); g.strokeStyle = 'rgba(30,27,24,.6)'; g.lineWidth = 1.4; g.stroke();
    g.beginPath(); g.ellipse(0, -29, 40, 6, 0, 0, 7); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4; g.strokeStyle = COL.orange; g.stroke(); return; }
  if (bola === 'ovo') { // ninho de gravetos
    const N = () => { g.beginPath(); g.moveTo(-46, -8); g.quadraticCurveTo(-48, 34, 0, 34); g.quadraticCurveTo(48, 34, 46, -8); g.quadraticCurveTo(0, 4, -46, -8); g.closePath(); };
    g.beginPath(); g.ellipse(0, -8, 44, 10, 0, 0, 7); fill(g, '#5a3410');
    N(); fill(g, '#c08544'); g.save(); N(); g.clip(); g.strokeStyle = '#7a4a1a'; g.lineWidth = 1.7; g.beginPath(); for (let i = 0; i < 26; i++) { const y0 = -8 + (i * 37 % 44), x0 = -52 + (i * 53 % 96); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + 14, y0 + 6 - (i % 3) * 4, x0 + 30, y0 - 3); } g.stroke(); g.fillStyle = HT; g.fillRect(16, -10, 34, 46); g.restore(); N(); ink(g);
    g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-50, -12); g.lineTo(-34, -4); g.moveTo(50, -13); g.lineTo(33, -3); g.moveTo(-42, 0); g.lineTo(-26, -9); g.moveTo(42, 0); g.lineTo(26, -10); g.moveTo(-10, -2); g.lineTo(8, -5); g.stroke(); return; }
  if (bola === 'ferro') { // caçamba de mina
    U(); fill(g, '#8b939c'); g.save(); U(); g.clip(); g.fillStyle = HT; g.fillRect(18, -32, 24, 64); g.restore(); U(); ink(g);
    g.fillStyle = INK; for (const [rx, ry] of [[-36, -22], [-36, 0], [36, -22], [36, 0], [-24, 26], [0, 26], [24, 26]]) { g.beginPath(); g.arc(rx, ry, 1.8, 0, 7); g.fill(); }
    rr(g, -44, -34, 12, 6, 2); fill(g, COL.steelD); ink(g, 1.8); rr(g, 32, -34, 12, 6, 2); fill(g, COL.steelD); ink(g, 1.8);
    for (const wx of [-22, 22]) { g.beginPath(); g.arc(wx, 25, 5.5, 0, 7); fill(g, '#3d4249'); ink(g, 1.8); g.beginPath(); g.arc(wx, 25, 2, 0, 7); fill(g, COL.steel); } return; }
  if (bola === 'praia') { // piscina inflável
    g.fillStyle = 'rgba(80,170,240,.55)'; g.fillRect(-32, -6, 64, 28); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); for (let i = -28; i < 28; i += 14) { g.moveTo(i, -2); g.quadraticCurveTo(i + 3.5, -5, i + 7, -2); } g.stroke();
    for (const s of [-1, 1]) { rr(g, s * 36 - 6, -30, 12, 60, 6); fill(g, s < 0 ? COL.blue : COL.blue); shadeR(g, s * 36 - 6, -30, 12, 60, COL.blue, .4); rr(g, s * 36 - 6, -30, 12, 60, 6); ink(g, 2); g.fillStyle = '#fff'; g.fillRect(s * 36 - 5, -12, 10, 5); g.fillRect(s * 36 - 5, 6, 10, 5); }
    rr(g, -40, 22, 80, 10, 5); fill(g, COL.yel); ink(g, 2); return; }
  if (bola === 'tenis') { // cesto de bolinhas de arame
    g.save(); U(); g.clip(); g.strokeStyle = 'rgba(30,27,24,.7)'; g.lineWidth = 1.2; g.beginPath(); for (let i = -40; i <= 40; i += 8) { g.moveTo(i, -32); g.lineTo(i, 32); } for (let i = -30; i <= 30; i += 8) { g.moveTo(-42, i); g.lineTo(42, i); } g.stroke(); g.restore();
    g.beginPath(); g.moveTo(-36, -30); g.lineTo(-36, 26); g.lineTo(36, 26); g.lineTo(36, -30); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3.6; g.strokeStyle = COL.green; g.stroke();
    for (const [bx, by] of [[-22, 15], [-8, 16], [10, 15], [-15, 4]]) { g.beginPath(); g.arc(bx, by, 6, 0, 7); fill(g, '#d8ec3a'); ink(g, 1.4); }
    g.beginPath(); g.moveTo(-36, -30); g.quadraticCurveTo(0, -60, 36, -30); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.lineWidth = 2; g.strokeStyle = COL.steel; g.stroke(); return; }
  // cesta de vime (padrão)
  U(); fill(g, '#c78a43'); g.save(); g.clip(); g.strokeStyle = '#8a5a22'; g.lineWidth = 1.2; g.beginPath(); for (let yy = -30; yy < 32; yy += 6) { g.moveTo(-42, yy); g.lineTo(42, yy + 4); } g.stroke(); g.fillStyle = HT; g.fillRect(20, -32, 22, 64); g.restore(); U(); ink(g);
}
function shadowOf(g, b) {
  const parts = b.parts.length > 1 ? b.parts.slice(1) : [b];
  g.beginPath();
  for (const p of parts) { if (p.isSensor) continue; const v = p.vertices; g.moveTo(v[0].x + 5, v[0].y + 6); for (let i = 1; i < v.length; i++) g.lineTo(v[i].x + 5, v[i].y + 6); g.closePath(); }
  g.fill();
}
const bbCache = new Map();
function bbDe(p) { const k = p.type + '|' + p.x + '|' + p.y + '|' + (p.angle || 0) + '|' + (p.flip ? 1 : 0); let b = bbCache.get(k); if (!b) { if (bbCache.size > 400) bbCache.clear(); b = boundsOf(partBodies(p)); bbCache.set(k, b); } return b; }
function boundsOf(bodies) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const b of bodies) { x0 = Math.min(x0, b.bounds.min.x); y0 = Math.min(y0, b.bounds.min.y); x1 = Math.max(x1, b.bounds.max.x); y1 = Math.max(y1, b.bounds.max.y); }
  return { x0, y0, x1, y1 };
}

// ---------- cenários ----------
function sceneOf() { const n = NIVEIS.find(v => v.id === level.nivel); return n ? n.cenario : 'oficina'; }
function drawScene(g, cen) {
  const line = (w, c) => { g.lineWidth = w; g.strokeStyle = c || 'rgba(30,27,24,.45)'; g.lineJoin = 'round'; g.stroke(); };
  if (cen === 'quarto') {
    g.fillStyle = '#f6ecd4'; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 48) { g.fillStyle = 'rgba(120,180,210,.22)'; g.fillRect(x, 0, 22, H); }
    g.fillStyle = 'rgba(214,90,70,.12)'; for (let x = 24; x < W; x += 48) for (let y = 30; y < H; y += 60) { g.beginPath(); g.arc(x + 12 + (y % 120 ? 0 : 0), y, 3, 0, 7); g.fill(); }
    rr(g, 600, 60, 230, 170, 6); g.fillStyle = '#bfe3f6'; g.fill(); g.fillStyle = '#fff'; for (const [cx, cy, r] of [[660, 140, 22], [690, 128, 28], [722, 142, 20]]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }
    g.beginPath(); g.arc(790, 100, 16, 0, 7); g.fillStyle = '#ffe17a'; g.fill(); rr(g, 600, 60, 230, 170, 6); line(5, 'rgba(30,27,24,.55)'); g.beginPath(); g.moveTo(715, 60); g.lineTo(715, 230); g.moveTo(600, 145); g.lineTo(830, 145); line(4, 'rgba(30,27,24,.55)');
    g.fillStyle = 'rgba(226,59,46,.28)'; g.beginPath(); g.moveTo(585, 50); g.quadraticCurveTo(600, 150, 590, 250); g.lineTo(620, 250); g.quadraticCurveTo(612, 150, 625, 50); g.closePath(); g.fill(); g.beginPath(); g.moveTo(845, 50); g.quadraticCurveTo(830, 150, 840, 250); g.lineTo(810, 250); g.quadraticCurveTo(818, 150, 805, 50); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(40, 190); g.lineTo(250, 190); line(6, 'rgba(156,98,48,.6)'); g.fillStyle = 'rgba(214,153,90,.45)'; g.fillRect(44, 150, 30, 40); g.beginPath(); g.arc(110, 172, 18, 0, 7); g.fill(); g.beginPath(); g.moveTo(150, 190); g.lineTo(170, 145); g.lineTo(190, 190); g.fill(); g.fillRect(210, 160, 26, 30);
    g.fillStyle = 'rgba(156,98,48,.25)'; g.fillRect(0, H - 60, W, 60);
  } else if (cen === 'oficina') {
    g.fillStyle = '#e8cfa2'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(110,70,30,.28)'; for (let x = 20; x < W; x += 24) for (let y = 20; y < H - 40; y += 24) { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
    g.save(); g.strokeStyle = 'rgba(30,27,24,.35)'; g.fillStyle = 'rgba(30,27,24,.12)'; g.lineWidth = 3;
    g.translate(150, 150); g.rotate(-.3); g.fillRect(-6, -40, 12, 70); g.fillRect(-24, -52, 48, 16); g.strokeRect(-24, -52, 48, 16); g.strokeRect(-6, -40, 12, 70); g.restore();
    g.save(); g.strokeStyle = 'rgba(30,27,24,.35)'; g.lineWidth = 3; g.translate(300, 140); g.rotate(.4); g.beginPath(); g.moveTo(0, -50); g.lineTo(0, 40); g.stroke(); g.beginPath(); g.arc(0, -56, 12, Math.PI * .3, Math.PI * 1.7); g.stroke(); g.restore();
    g.save(); g.strokeStyle = 'rgba(30,27,24,.35)'; g.lineWidth = 3; g.translate(860, 160); g.beginPath(); for (let i = 0; i < 12; i++) g.lineTo(-60 + i * 10, (i % 2) * 8); g.lineTo(60, 30); g.lineTo(-60, 30); g.closePath(); g.stroke(); g.restore();
    g.beginPath(); g.moveTo(480, 0); g.lineTo(480, 50); line(2); g.beginPath(); g.moveTo(450, 70); g.lineTo(510, 70); g.lineTo(495, 50); g.lineTo(465, 50); g.closePath(); g.fillStyle = 'rgba(56,163,90,.5)'; g.fill(); line(2.5);
    g.fillStyle = 'rgba(255,240,170,.28)'; g.beginPath(); g.moveTo(455, 70); g.lineTo(505, 70); g.lineTo(640, 420); g.lineTo(320, 420); g.closePath(); g.fill();
  } else if (cen === 'laboratorio') {
    g.fillStyle = '#dcebe3'; g.fillRect(0, 0, W, H);
    g.beginPath(); for (let x = 0; x < W; x += 40) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y < H; y += 40) { g.moveTo(0, y); g.lineTo(W, y); } line(1, 'rgba(60,110,90,.22)');
    rr(g, 560, 50, 330, 170, 4); g.fillStyle = '#2f4a3c'; g.fill(); line(8, 'rgba(156,98,48,.75)');
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '30px "Patrick Hand", "Comic Neue", cursive'; g.fillText('E = mc²', 590, 100); g.fillText('F = m·a', 720, 140); g.font = '20px "Patrick Hand", cursive'; g.fillText('v² = 2gh', 600, 180); g.fillText('Δx →', 790, 190);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(820, 90, 22, 0, 5); g.stroke();
    g.beginPath(); g.moveTo(40, 250); g.lineTo(300, 250); line(6, 'rgba(156,98,48,.6)');
    const flask = (fx, c) => { g.beginPath(); g.moveTo(fx - 5, 200); g.lineTo(fx - 5, 215); g.lineTo(fx - 18, 247); g.lineTo(fx + 18, 247); g.lineTo(fx + 5, 215); g.lineTo(fx + 5, 200); g.closePath(); g.fillStyle = c; g.fill(); line(2.5); };
    flask(80, 'rgba(56,163,90,.35)'); flask(140, 'rgba(226,59,46,.3)'); flask(200, 'rgba(45,108,223,.3)'); g.beginPath(); g.arc(260, 232, 15, 0, 7); g.fillStyle = 'rgba(246,195,48,.4)'; g.fill(); line(2.5);
  } else {
    g.fillStyle = '#1c2a4a'; g.fillRect(0, 0, W, H);
    g.save(); g.beginPath(); g.arc(480, 360, 420, Math.PI, 0); g.closePath(); g.fillStyle = '#2b3f6b'; g.fill(); g.clip();
    for (let i = 0; i < 90; i++) { const sx = (i * 137) % W, sy = (i * 71) % 360 + 10; g.fillStyle = `rgba(255,245,210,${.35 + (i % 5) * .12})`; g.beginPath(); g.arc(sx, sy, i % 7 === 0 ? 2.2 : 1.1, 0, 7); g.fill(); }
    g.beginPath(); g.arc(760, 140, 40, 0, 7); g.fillStyle = '#f7ecc8'; g.fill(); g.beginPath(); g.arc(776, 130, 36, 0, 7); g.fillStyle = '#2b3f6b'; g.fill(); g.restore();
    g.beginPath(); g.arc(480, 360, 420, Math.PI, 0); line(6, 'rgba(10,12,24,.7)'); g.beginPath(); for (let a = Math.PI; a < Math.PI * 2; a += Math.PI / 8) { g.moveTo(480, 360); g.lineTo(480 + Math.cos(a) * 420, 360 + Math.sin(a) * 420); } line(2, 'rgba(10,12,24,.45)');
    g.beginPath(); g.moveTo(150, 480); g.lineTo(110, 570); g.moveTo(150, 480); g.lineTo(190, 570); g.moveTo(150, 480); g.lineTo(150, 572); line(4, 'rgba(200,210,230,.35)');
    g.save(); g.translate(150, 470); g.rotate(-.55); rr(g, -60, -14, 120, 28, 6); g.fillStyle = 'rgba(200,210,230,.28)'; g.fill(); line(3, 'rgba(10,12,24,.6)'); rr(g, 56, -18, 14, 36, 3); g.fillStyle = 'rgba(200,210,230,.4)'; g.fill(); line(3, 'rgba(10,12,24,.6)'); g.restore();
    g.fillStyle = 'rgba(10,12,24,.35)'; g.fillRect(0, H - 70, W, 70);
  }
  g.fillStyle = PAP; g.fillRect(0, 0, W, H);
}

// ---------- objetivos, efeitos e onomatopeias ----------
function goalMarks(g, s, t) {
  const bob = Math.sin(t * 0.12) * 5;
  const mark = (x, y, r) => {
    g.save(); g.setLineDash([5, 6]); g.beginPath(); g.arc(x, y, r + 6, 0, 7); g.lineWidth = 2.4; g.strokeStyle = 'rgba(226,59,46,.75)'; g.stroke(); g.setLineDash([]);
    g.translate(x, y - r - 22 + bob); g.beginPath(); g.moveTo(0, 14); g.lineTo(-12, -2); g.lineTo(-5, -2); g.lineTo(-5, -16); g.lineTo(5, -16); g.lineTo(5, -2); g.lineTo(12, -2); g.closePath(); fill(g, COL.yel); ink(g, 2.4); g.restore();
  };
  const bodies = s.bodies();
  (level.goals || []).forEach((gl, i) => {
    if (s.st.goals[i]) return;
    if (gl.type === 'cesta' || gl.type === 'gol') { const p = s.all.find(q => q.id === gl.id); mark(p.x, p.y, 42); }
    if (gl.type === 'pinos') { const p = s.all.find(q => q.id === gl.id); mark(p.x, p.y, 54); }
    if (gl.type === 'sino' || gl.type === 'alvo') { const p = s.all.find(q => q.id === gl.id); mark(p.x, p.y, 30); }
    if (gl.type === 'estourar') bodies.filter(b => s.metaOf(b).kind === 'balao' && s.metaOf(b).fixed && (!gl.ids || gl.ids.includes(s.metaOf(b).id))).forEach(b => mark(b.position.x, b.position.y, 26));
    if (gl.type === 'derrubar') { const d = bodies.filter(b => s.metaOf(b).kind === 'domino' && s.metaOf(b).fixed); if (d.length) mark(d[0].position.x, d[0].position.y, 28); }
    if (gl.type === 'acender') bodies.filter(b => s.metaOf(b).kind === 'lampada').forEach(b => mark(b.position.x, b.position.y, 26));
    if (gl.type === 'quebrar') bodies.filter(b => s.metaOf(b).kind === 'vidro' && s.metaOf(b).fixed).forEach(b => mark(b.position.x, b.position.y - 30, 18));
  });
}
let fxList = [];
const CONF = [COL.yel, COL.red, COL.blue, COL.green, '#fff', COL.orange];
const ONO = { pop: 'PLOFT!', boom: 'KABUM!', vidro: 'CRASH!', sino: 'DING!', alvo: 'TOC!', canhao: 'BUM!', ovo: 'CREC!', clique: 'CLIC!', corte: 'TCHAC!', foguete: 'FSSSH!', estrela: 'PLIM!', portal: 'ZUUM!', mola: 'BOING!', bumper: 'PÓIN!', strike: 'STRIKE!' };
let lastOno = 0;
function spawn(type, x, y, v) {
  if (ONO[type] && (type !== 'mola' && type !== 'bumper' || performance.now() - lastOno > 400)) { fxList.push({ k: 'ono', txt: ONO[type], x, y: y - 30, life: 46, age: 0, rot: (Math.random() - .5) * .4, c: type === 'boom' || type === 'canhao' ? COL.red : type === 'estrela' || type === 'sino' || type === 'strike' ? COL.yel : '#fff' }); lastOno = performance.now(); }
  if (type === 'toc') { const n = Math.round(2 + v * 3); for (let i = 0; i < n; i++) fxList.push({ k: 'po', x, y, vx: (Math.random() - .5) * 3, vy: -Math.random() * 2, life: 22 + Math.random() * 10, age: 0, r: 3 + Math.random() * 3 }); }
  if (type === 'pop' || type === 'vidro' || type === 'ovo') for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; fxList.push({ k: 'caco', x, y, vx: Math.cos(an) * (3 + Math.random() * 3), vy: Math.sin(an) * (3 + Math.random() * 3) - 1, rot: Math.random() * 6, life: 30, age: 0, c: type === 'pop' ? COL.red : type === 'ovo' ? '#fff' : '#bfe8f6' }); }
  if (type === 'boom' || type === 'canhao') for (let i = 0; i < 12; i++) fxList.push({ k: 'fumaca', x, y, vx: (Math.random() - .5) * 3, vy: -Math.random() * 1.6, life: 50 + Math.random() * 20, age: 0, r: 8 + Math.random() * 8 });
  if (type === 'confete') for (let i = 0; i < 140; i++) fxList.push({ k: 'caco', x: Math.random() * W, y: -20 - Math.random() * 200, vx: (Math.random() - .5) * 2, vy: 1 + Math.random() * 3, rot: Math.random() * 6, life: 220, age: 0, c: CONF[i % CONF.length], conf: true });
}
function drawFx(g) {
  fxList = fxList.filter(f => f.age < f.life);
  fxList.sort((a, b) => (a.k === 'ono') - (b.k === 'ono'));
  for (const f of fxList) {
    f.age++; const k = f.age / f.life;
    if (f.vx != null) { f.x += f.vx; f.y += f.vy; }
    if (f.k === 'po') { f.vy += .06; g.beginPath(); g.arc(f.x, f.y, f.r * (1 + k), 0, 7); g.globalAlpha = 1 - k; fill(g, '#fff'); ink(g, 1.2); g.globalAlpha = 1; }
    else if (f.k === 'caco') {
      f.vy += f.conf ? .03 : .15; if (f.conf) f.vx += Math.sin(f.age * .1 + f.rot) * .03; f.rot += .15;
      g.save(); g.translate(f.x, f.y); g.rotate(f.rot); g.globalAlpha = f.conf ? Math.min(1, (f.life - f.age) / 40) : 1 - k;
      g.beginPath(); g.rect(-4, -2.5, 8, f.conf ? 5 * Math.abs(Math.cos(f.rot)) + 1 : 5); fill(g, f.c); ink(g, 1); g.restore(); g.globalAlpha = 1;
    } else if (f.k === 'fumaca') { f.vx *= .97; g.globalAlpha = .85 * (1 - k); g.beginPath(); g.arc(f.x, f.y, f.r * (1 + k * 2), 0, 7); fill(g, '#f3f1ea'); ink(g, 1.4); g.globalAlpha = 1; }
    else if (f.k === 'ono') {
      const sc = f.age < 8 ? .4 + f.age / 8 * .7 : 1.1 - Math.max(0, k - .6) * .5;
      g.save(); g.translate(Math.min(Math.max(f.x, 70), W - 70), Math.max(f.y, 40)); g.rotate(f.rot); g.scale(sc, sc); g.globalAlpha = k > .8 ? (1 - k) * 5 : 1;
      star(g, 46, 30, 11); fill(g, f.c === '#fff' ? COL.yel : '#fff'); ink(g, 2.6);
      g.font = '28px Bangers, "Comic Neue", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.strokeStyle = INK; g.strokeText(f.txt, 0, 2); g.fillStyle = f.c === '#fff' ? COL.red : f.c; g.fillText(f.txt, 0, 2);
      g.restore(); g.globalAlpha = 1;
    }
  }
}
// linhas de movimento atrás das coisas rápidas
function drawSpeed(g, bodies) {
  g.strokeStyle = 'rgba(30,27,24,.5)'; g.lineCap = 'round';
  for (const b of bodies) {
    if (b.isStatic || b.speed < 6) continue;
    const m = b.plugin.tim || {}, r = m.r || 14, v = b.velocity, sp = b.speed, ux = -v.x / sp, uy = -v.y / sp;
    for (const o of [-.6, 0, .6]) {
      const px = b.position.x + ux * (r + 4) - uy * o * r, py = b.position.y + uy * (r + 4) + ux * o * r;
      g.lineWidth = o ? 1.4 : 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + ux * Math.min(36, sp * 3) * (o ? .7 : 1), py + uy * Math.min(36, sp * 3) * (o ? .7 : 1)); g.stroke();
    }
  }
}
function drawRopes(g, s) {
  for (const c of s.constraints()) {
    if (!c.plugin || !c.plugin.corda || !c.bodyB || c.bodyB.removed) continue;
    const pA = c.pointA, pB = { x: c.bodyB.position.x + c.pointB.x, y: c.bodyB.position.y + c.pointB.y };
    g.beginPath(); g.moveTo(pA.x, pA.y); const mx = (pA.x + pB.x) / 2 + 3, my = (pA.y + pB.y) / 2; g.quadraticCurveTo(mx, my, pB.x, pB.y);
    g.lineWidth = 3.4; g.strokeStyle = INK; g.stroke(); g.lineWidth = 1.8; g.strokeStyle = '#c9a06a'; g.stroke();
  }
}
function drawRails(g, s) {
  for (const b of s.bodies()) { const m = s.metaOf(b); if (m.kind !== 'elevador') continue;
    g.save(); g.setLineDash([6, 5]); g.lineWidth = 2; g.strokeStyle = 'rgba(30,27,24,.45)'; for (const sx of [-58, 58]) { g.beginPath(); g.moveTo(m.x + sx, m.y1 - 10); g.lineTo(m.x + sx, m.y0 + 8); g.stroke(); } g.restore(); }
  for (const b of s.bodies()) { const m = s.metaOf(b); if (m.kind !== 'roda') continue;
    g.beginPath(); g.moveTo(m.px, m.py); g.lineTo(m.px - 16, m.py + 70); g.moveTo(m.px, m.py); g.lineTo(m.px + 16, m.py + 70); ink(g, 4); }
}
// camada estática em cache (cenário + peças paradas)
const layer = document.createElement('canvas'), lctx = layer.getContext('2d');
let layerKey = null;
function buildLayer(s, wpx, hpx) {
  if (layer.width !== wpx || layer.height !== hpx) { layer.width = wpx; layer.height = hpx; }
  pats(lctx); lctx.setTransform(wpx / W, 0, 0, hpx / H, 0, 0);
  drawScene(lctx, sceneOf());
  lctx.fillStyle = 'rgba(30,27,24,.16)';
  for (const b of s.bodies()) if (b.isStatic && !ANIM.has(s.metaOf(b).kind) && !b.isSensor) shadowOf(lctx, b);
  for (const b of s.bodies()) if (b.isStatic && !ANIM.has(s.metaOf(b).kind)) drawBody(lctx, b, 0, false, s);
  layerKey = { s, wpx, hpx };
}

function render() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const r = cv.getBoundingClientRect();
  const wpx = Math.round(r.width * dpr), hpx = Math.round(r.height * dpr);
  if (!wpx || !hpx) return;
  if (cv.width !== wpx || cv.height !== hpx) { cv.width = wpx; cv.height = hpx; }
  SC = wpx / W; pats(ctx);
  const s = running ? sim : editSim; if (!s) return;
  if (!layerKey || layerKey.s !== s || layerKey.wpx !== wpx || layerKey.hpx !== hpx) buildLayer(s, wpx, hpx);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(layer, 0, 0);
  ctx.setTransform(wpx / W, 0, 0, hpx / H, 0, 0);
  const t = s.st.t || 0, clock = performance.now() / 16.67;
  const bodies = s.bodies();
  drawRails(ctx, s);
  ctx.fillStyle = 'rgba(30,27,24,.16)';
  for (const b of bodies) if ((!b.isStatic && !b.isSensor) || (b.isStatic && ANIM.has(s.metaOf(b).kind) && !b.isSensor)) shadowOf(ctx, b);
  for (const b of bodies) if (b.isStatic && ANIM.has(s.metaOf(b).kind)) drawBody(ctx, b, t || (s.metaOf(b).kind === 'estrela' || s.metaOf(b).kind === 'portal' ? 0 : 0), false, s);
  drawRopes(ctx, s);
  if (running) drawSpeed(ctx, bodies);
  for (const b of bodies) if (!b.isStatic) drawBody(ctx, b, t, false, s);
  if (!level.livre && !(running && s.st.won)) goalMarks(ctx, s, clock);
  if (!running) {
    if (showSol && level.sol) { ctx.globalAlpha = .45; for (const p of level.sol) for (const b of partBodies(p)) drawBody(ctx, b, 0, true); ctx.globalAlpha = 1;
      ctx.setLineDash([4, 5]); for (const p of level.sol) { const bb = boundsOf(partBodies(p)); rr(ctx, bb.x0 - 6, bb.y0 - 6, bb.x1 - bb.x0 + 12, bb.y1 - bb.y0 + 12, 6); ctx.lineWidth = 2; ctx.strokeStyle = COL.green; ctx.stroke(); } ctx.setLineDash([]); }
    placed.forEach((p, k) => {
      if (drag && drag.idx === k) return;
      const bb = bbDe(p);
      rr(ctx, bb.x0 - 6, bb.y0 - 6, bb.x1 - bb.x0 + 12, bb.y1 - bb.y0 + 12, 6);
      if (k === sel) { ctx.fillStyle = 'rgba(246,195,48,.14)'; ctx.fill(); }
      ctx.setLineDash(k === sel ? [] : [6, 5]); ctx.strokeStyle = k === sel ? INK : 'rgba(30,27,24,.45)'; ctx.lineWidth = k === sel ? 2.4 : 1.6; ctx.stroke(); ctx.setLineDash([]);
      if (PARTS[p.type].pw && p.botao) { const bx = bb.x1 + 2, by = bb.y0 - 2; ctx.beginPath(); ctx.arc(bx, by, 9, 0, 7); fill(ctx, COL.yel); ink(ctx, 1.8); ctx.beginPath(); ctx.moveTo(bx + 2, by - 6); ctx.lineTo(bx - 3, by + 1); ctx.lineTo(bx + 1, by + 1); ctx.lineTo(bx - 2, by + 6); ink(ctx, 1.6); }
    });
    const hp = drag && drag.rot ? drag.p : (!drag && sel >= 0 ? placed[sel] : null);
    const h = hp && handleOf(hp);
    if (h) {
      const u = UIK();
      ctx.beginPath(); ctx.arc(hp.x, hp.y, h.r, 0, 7); ctx.setLineDash([3 * u, 6 * u]); ctx.lineWidth = 1.5 * u; ctx.strokeStyle = 'rgba(30,27,24,.35)'; ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(hp.x, hp.y); ctx.lineTo(h.x, h.y); ink(ctx, 2 * u);
      ctx.save(); ctx.translate(h.x, h.y); ctx.scale(u, u);
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); fill(ctx, COL.yel); ink(ctx, 2.6);
      ctx.beginPath(); ctx.arc(0, 0, 6, -2.4, 1.2); ink(ctx, 2);
      const ex = Math.cos(1.2) * 6, ey = Math.sin(1.2) * 6;
      ctx.beginPath(); ctx.moveTo(ex - 3.5, ey - 1); ctx.lineTo(ex + 1, ey + 3.5); ctx.lineTo(ex + 2.5, ey - 2.5); ctx.closePath(); fill(ctx, INK);
      if (drag && drag.rot) {
        const lbl = `${drag.p.angle}°`; ctx.font = '22px Bangers, Impact, sans-serif'; const w = ctx.measureText(lbl).width + 18, ly = h.y < 70 * u ? 46 : -46;
        rr(ctx, -w / 2, ly - 14, w, 28, 6); fill(ctx, '#fff'); ink(ctx, 2.2);
        ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lbl, 0, ly + 1);
      }
      ctx.restore();
    }
    if (drag && drag.inside) {
      const bs = partBodies(drag.p);
      ctx.globalAlpha = 0.92; for (const b of bs) drawBody(ctx, b, 0, true); ctx.globalAlpha = 1;
      const bb = boundsOf(bs); rr(ctx, bb.x0 - 6, bb.y0 - 6, bb.x1 - bb.x0 + 12, bb.y1 - bb.y0 + 12, 6);
      ctx.fillStyle = drag.ok ? 'rgba(56,163,90,.14)' : 'rgba(226,59,46,.28)'; ctx.fill();
      ctx.strokeStyle = drag.ok ? COL.green : COL.red; ctx.lineWidth = 2.4; ctx.stroke();
    }
  }
  drawFx(ctx);
  if (running && s.st.won) {
    ctx.save(); ctx.translate(W / 2, 80); ctx.rotate(-.04); star(ctx, 190, 120, 16); ctx.scale(1, .42); ctx.restore();
    ctx.save(); ctx.translate(W / 2, 78); ctx.rotate(-.04); ctx.font = '64px Bangers, Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.strokeText('CONSEGUIU!', 0, 0); ctx.fillStyle = COL.yel; ctx.fillText('CONSEGUIU!', 0, 0); ctx.restore();
  }
  if (running && s.st.lost) {
    ctx.save(); ctx.translate(W / 2, 80); ctx.font = '54px Bangers, Impact, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.strokeText('O OVO QUEBROU!', 0, 0); ctx.fillStyle = COL.red; ctx.fillText('O OVO QUEBROU!', 0, 0); ctx.restore();
  }
}
