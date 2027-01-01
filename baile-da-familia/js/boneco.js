/* Desenho dos bonecos da família em canvas 2D. Unidade = altura do adulto; a pose vem de passos.js */
{
const PESSOAS = {
  martina: { nome: 'Martina', ap: 'Tinuca', s: .88, cab: 1.12, cor: '#0fb5c9', pele: '#f2c3a0', cabelo: '#6f4526', esc: '#4d2e18', blusa: '#ffd23f', manga: 'regata', calca: '#3f6fb5', tenis: '#ffffff', estilo: 'longo', oculosCabeca: true, cilios: true, luva: '#ff4f9a' },
  sofia:   { nome: 'Sofia', ap: 'Zozó', s: .72, cab: 1.34, cor: '#ff4f9a', pele: '#f7d1b5', cabelo: '#d8a868', esc: '#b07e44', blusa: 'arco', manga: 'curta', calca: '#ff8fc4', saia: '#ff5a9a', tenis: '#ffe14d', estilo: 'longoLiso', laco: '#ff2f7e', cilios: true, luva: '#ffd23f' },
  mamae:   { nome: 'Mamãe', ap: 'Moms', s: 1, cab: 1, cor: '#1f9d62', pele: '#eab08c', cabelo: '#4a2d1a', esc: '#2e1b0f', blusa: '#d8f0c8', manga: 'curta', calca: '#2d4a73', tenis: '#d24a42', estilo: 'tranca', brinco: '#ffd23f', cilios: true, luva: '#ff7a1a' },
  papai:   { nome: 'Papai', ap: 'Paps', s: 1.05, cab: 1, cor: '#ff7a1a', pele: '#e8a982', cabelo: '#8d8780', esc: '#6f6a64', blusa: '#ffffff', manga: 'curta', calca: '#2c3c60', tenis: '#22262e', estilo: 'curto', barba: '#77706a', oculos: true, luva: '#19c3ff' },
  guaxe:   { nome: 'Visita', ap: 'Guaxe', s: .86, cab: 1.2, cor: '#8a94a0', pele: '#8a94a0', cabelo: '#8a94a0', esc: '#4c555f', blusa: '#b9f227', manga: 'regata', calca: '#3a424c', tenis: '#ffffff', estilo: 'guaxinim', luva: '#b9f227' },
};
const R = Math.PI / 180, TINTA = '#1d1420';
const O = { ombro: .118, quadril: .062, braco: .158, ante: .15, coxa: .195, canela: .19, tronco: .3, cab: .135 };

function esqueleto(pose) {       // pontos em relação ao chão; pé mais baixo encosta no chão
  const [rb, ra, lb, la, rt, rs, lt, ls, inc, qx, pulo] = pose, v = (p, a, l, s) => [p[0] + Math.sin(a * R) * l * s, p[1] + Math.cos(a * R) * l];
  const desce = Math.max(Math.cos(rt * R) * O.coxa + Math.cos(rs * R) * O.canela, Math.cos(lt * R) * O.coxa + Math.cos(ls * R) * O.canela);
  const q = [qx, -desce - .03 - pulo], up = [Math.sin(inc * R), -Math.cos(inc * R)], pe = [-up[1], up[0]];
  const peito = [q[0] + up[0] * O.tronco, q[1] + up[1] * O.tronco];
  const qd = [q[0] + pe[0] * O.quadril, q[1] + pe[1] * O.quadril], qe = [q[0] - pe[0] * O.quadril, q[1] - pe[1] * O.quadril];
  const od = [peito[0] + pe[0] * O.ombro - up[0] * .03, peito[1] + pe[1] * O.ombro - up[1] * .03], oe = [peito[0] - pe[0] * O.ombro - up[0] * .03, peito[1] - pe[1] * O.ombro - up[1] * .03];
  const cd = v(od, rb, O.braco, 1), ce = v(oe, lb, O.braco, -1), jd = v(qd, rt, O.coxa, 1), je = v(qe, lt, O.coxa, -1);
  return { q, up, pe, peito, qd, qe, od, oe, cd, ce, md: v(cd, ra, O.ante, 1), me: v(ce, la, O.ante, -1), jd, je, pd: v(jd, rs, O.canela, 1), pes: v(je, ls, O.canela, -1) };
}
function linha(g, pts, w, cor, contorno) {
  const p = new Path2D(); p.moveTo(...pts[0]); pts.length > 2 ? p.quadraticCurveTo(pts[1][0] * 2 - (pts[0][0] + pts[2][0]) / 2, pts[1][1] * 2 - (pts[0][1] + pts[2][1]) / 2, ...pts[2]) : p.lineTo(...pts[1]);
  g.lineCap = g.lineJoin = 'round'; if (contorno) { g.strokeStyle = TINTA; g.lineWidth = w + .02; g.stroke(p); } else { g.strokeStyle = cor; g.lineWidth = w; g.stroke(p); }
}
const dobra = (a, j, b) => { const f = .86; return [a, [j[0] * f + (a[0] + b[0]) / 2 * (1 - f), j[1] * f + (a[1] + b[1]) / 2 * (1 - f)], b]; };
function membro(g, a, j, b, w, cor, corB = cor, corte = 1) {
  // dois trechos retos com junta redonda: contorno primeiro, cor depois
  for (const c of [1, 0]) { linha(g, [a, j], w, cor, c); linha(g, [j, b], w * .92, corB, c); }
  if (corte < 1) linha(g, [a, [a[0] + (j[0] - a[0]) * corte, a[1] + (j[1] - a[1]) * corte]], w, cor);
}
const bola = (g, x, y, rx, ry, cor, rot = 0, borda = .011) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fillStyle = cor; g.fill(); if (borda) { g.strokeStyle = TINTA; g.lineWidth = borda; g.stroke(); } };

function desenhar(g, id, pose, x, chao, alt, o = {}) {
  const c = PESSOAS[id], e = esqueleto(pose), E = alt * c.s, t = o.t || 0;
  g.save(); g.translate(x, chao);
  // sombra
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(e.q[0] * E, 0, E * (.23 - Math.min(.12, pose[10] * .6)), E * .035, 0, 0, 7); g.fill();
  g.scale(E, E);
  const H = O.cab * c.cab, inc = pose[8] * .7 * R, cb = [e.peito[0] + e.up[0] * (H * .92 + .012), e.peito[1] + e.up[1] * (H * .92 + .012)];
  const naCabeca = f => { g.save(); g.translate(cb[0], cb[1]); g.rotate(inc + (o.nod || 0)); g.scale(H, H); f(); g.restore(); };
  const bl = 1 / H * .011, balanco = Math.sin(t * 3) * .06 - pose[9] * 1.4 - pose[8] * .012;
  if (c.estilo === 'guaxinim') { // rabo listrado
    g.save(); g.translate(e.q[0], e.q[1]); g.rotate(-.9 + balanco); for (let i = 0; i < 6; i++) bola(g, -.05 - i * .045, 0, .05 - i * .003, .05 - i * .004, i % 2 ? '#3b434d' : '#a9b2bc', 0, .009); g.restore();
  }
  // cabelo de trás
  naCabeca(() => {
    g.lineWidth = bl; g.strokeStyle = TINTA; g.fillStyle = c.esc;
    if (c.estilo === 'longo' || c.estilo === 'longoLiso') { const L = c.estilo === 'longo' ? 2.15 : 1.75; g.beginPath(); g.moveTo(-1.06, -.2); g.bezierCurveTo(-1.35, .8, -1.25 + balanco * 3, L * .8, -.85 + balanco * 5, L); g.quadraticCurveTo(balanco * 3, L * .82, .85 + balanco * 5, L); g.bezierCurveTo(1.25 + balanco * 3, L * .8, 1.35, .8, 1.06, -.2); g.closePath(); g.fill(); g.stroke(); }
    else if (c.estilo === 'tranca') { g.beginPath(); g.ellipse(0, .1, 1.1, 1.08, 0, 0, 7); g.fill(); g.stroke(); }
  });
  // pernas
  const wp = .082;
  for (const [a, j, b, s] of [[e.qe, e.je, e.pes, -1], [e.qd, e.jd, e.pd, 1]]) {
    membro(g, a, j, b, wp, c.saia ? c.pele : c.calca);
    if (c.saia) for (const k of [0]) linha(g, [[j[0] + (b[0] - j[0]) * .55, j[1] + (b[1] - j[1]) * .55], b], wp * .9, '#ffffff');
    bola(g, b[0] + s * .022, b[1] + .012, .062, .036, c.tenis, s * .12);
  }
  // tronco
  const { up, pe } = e, pt = (l, a) => [e.q[0] + pe[0] * l + up[0] * a, e.q[1] + pe[1] * l + up[1] * a];
  const om = O.ombro + .012, T = O.tronco; g.beginPath();
  g.moveTo(...pt(-O.quadril - .042, -.03)); g.quadraticCurveTo(...pt(-om * .72, T * .5), ...pt(-om - .012, T - .035)); g.quadraticCurveTo(...pt(-om, T + .012), ...pt(-.045, T + .014)); g.lineTo(...pt(.045, T + .014)); g.quadraticCurveTo(...pt(om, T + .012), ...pt(om + .012, T - .035)); g.quadraticCurveTo(...pt(om * .72, T * .5), ...pt(O.quadril + .042, -.03)); g.closePath();
  if (c.blusa === 'arco') { const gr = g.createLinearGradient(...pt(0, T), ...pt(0, -.03)), cs = ['#ff5a5a', '#ffb43c', '#ffe45a', '#6fd86a', '#4ab6ff', '#b07aff']; cs.forEach((k, i) => { gr.addColorStop(i / 6, k); gr.addColorStop((i + .999) / 6, k); }); g.fillStyle = gr; } else g.fillStyle = c.blusa;
  g.fill(); g.strokeStyle = TINTA; g.lineWidth = .013; g.stroke();
  if (id === 'martina') { g.fillStyle = c.cor; g.beginPath(); const s = pt(0, T * .55); for (let i = 0; i < 10; i++) { const r = i % 2 ? .018 : .042, a = i * Math.PI / 5 - Math.PI / 2 + inc; g.lineTo(s[0] + Math.cos(a) * r, s[1] + Math.sin(a) * r); } g.fill(); }
  if (id === 'papai') { linha(g, [pt(-.06, T * .52), pt(-.03, T * .62)], .012, c.cor); linha(g, [pt(-.03, T * .62), pt(0, T * .4)], .012, c.cor); linha(g, [pt(0, T * .4), pt(.03, T * .66)], .012, c.cor); linha(g, [pt(.03, T * .66), pt(.06, T * .5)], .012, c.cor); }
  if (id === 'mamae') { g.fillStyle = c.cor; const s = pt(0, T * .5); g.beginPath(); g.moveTo(s[0], s[1] + .04); g.bezierCurveTo(s[0] - .08, s[1] - .02, s[0] - .03, s[1] - .06, s[0], s[1] - .02); g.bezierCurveTo(s[0] + .03, s[1] - .06, s[0] + .08, s[1] - .02, s[0], s[1] + .04); g.fill(); }
  // cintura: saia ou cós
  g.beginPath(); g.strokeStyle = TINTA; g.lineWidth = .013; g.fillStyle = c.saia || c.calca; if (c.saia) { g.moveTo(...pt(-O.quadril - .036, .045)); g.lineTo(...pt(O.quadril + .036, .045)); g.lineTo(...pt(O.quadril + .1 - balanco * .4, -.1)); g.quadraticCurveTo(...pt(0, -.13), ...pt(-O.quadril - .1 - balanco * .4, -.1)); } else { g.moveTo(...pt(-O.quadril - .04, .03)); g.lineTo(...pt(O.quadril + .04, .03)); g.lineTo(...pt(O.quadril + .042, -.045)); g.quadraticCurveTo(...pt(0, -.075), ...pt(-O.quadril - .042, -.045)); }
  g.closePath(); g.fill(); g.stroke();
  // pescoço
  linha(g, [e.peito, cb], .06, c.pele, 1); linha(g, [e.peito, cb], .06, c.pele);
  // cabeça
  naCabeca(() => cabeca(g, c, id, bl, o, balanco));
  // braços por cima
  const wb = .062;
  for (const [a, j, b, s] of [[e.oe, e.ce, e.me, -1], [e.od, e.cd, e.md, 1]]) {
    membro(g, a, j, b, wb, c.pele);
    if (c.manga === 'curta') { const m = [a[0] + (j[0] - a[0]) * .55, a[1] + (j[1] - a[1]) * .55], cm = c.blusa === 'arco' ? '#ffb43c' : c.blusa; linha(g, [a, m], wb + .014, cm, 1); linha(g, [a, m], wb + .014, cm); }
    const dx = b[0] - j[0], dy = b[1] - j[1], l = Math.hypot(dx, dy) || 1, mao = [b[0] + dx / l * .022, b[1] + dy / l * .022];
    bola(g, mao[0], mao[1], .043, .04, s > 0 ? c.luva : c.pele, 0, .012);          // a mão direita da tela tem luva colorida, para seguir de longe
    if (s > 0) linha(g, [[b[0] - dx / l * .022 - dy / l * .03, b[1] - dy / l * .022 + dx / l * .03], [b[0] - dx / l * .022 + dy / l * .03, b[1] - dy / l * .022 - dx / l * .03]], .018, c.luva);
  }
  g.restore();
}
function cabeca(g, c, id, bl, o, bal) {
  const traço = (w = bl) => { g.lineWidth = w; g.strokeStyle = TINTA; g.lineCap = g.lineJoin = 'round'; };
  const el = (x, y, rx, ry, cor, b = 1, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fillStyle = cor; g.fill(); if (b) { traço(); g.stroke(); } };
  const alegre = o.feliz ?? .5, pisca = ((o.t || 0) + id.length * .7) % 3.4 < .12;
  if (c.estilo === 'guaxinim') {
    for (const s of [-1, 1]) { el(s * .72, -.78, .34, .38, '#6d7782', 1, s * .4); el(s * .7, -.72, .17, .2, '#e9edf0', 0, s * .4); }
    el(0, 0, 1.08, .95, '#9aa4ae'); g.beginPath(); g.ellipse(0, .38, .62, .5, 0, 0, 7); g.fillStyle = '#eef1f3'; g.fill();
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * .46, .02, .44, .27, s * .35, 0, 7); g.fillStyle = '#2f363e'; g.fill(); g.beginPath(); g.ellipse(s * .5, -.42, .3, .1, s * .3, 0, 7); g.fillStyle = '#eef1f3'; g.fill(); }
  } else {
    for (const s of [-1, 1]) { el(s * .97, .1, .17, .22, c.pele); if (c.brinco) el(s * 1.0, .42, .09, .09, c.brinco); }
    el(0, .02, .98, 1, c.pele);
    if (c.barba) { g.beginPath(); g.moveTo(-.97, .05); g.bezierCurveTo(-1, .8, -.5, 1.08, 0, 1.08); g.bezierCurveTo(.5, 1.08, 1, .8, .97, .05); g.bezierCurveTo(.75, .3, .5, .34, .3, .3); g.quadraticCurveTo(0, .2, -.3, .3); g.bezierCurveTo(-.5, .34, -.75, .3, -.97, .05); g.fillStyle = c.barba; g.fill(); traço(); g.stroke(); }
  }
  for (const s of [-1, 1]) { g.fillStyle = 'rgba(255,90,90,.28)'; if (c.estilo !== 'guaxinim') { g.beginPath(); g.ellipse(s * .6, .36, .18, .12, 0, 0, 7); g.fill(); } }
  // olhos
  for (const s of [-1, 1]) {
    const ex = s * .37, ey = .06;
    if (pisca || alegre > .92) { g.beginPath(); g.arc(ex, ey + .06, .16, Math.PI * 1.1, Math.PI * 1.9); traço(.09); if (c.estilo === 'guaxinim') g.strokeStyle = '#fff'; g.stroke(); }
    else { el(ex, ey, .19, .23, '#fff', 0); el(ex, ey + .02, .125, .16, TINTA, 0); el(ex + .05, ey - .05, .05, .06, '#fff', 0); if (c.cilios) { g.beginPath(); g.arc(ex, ey, .22, s > 0 ? -1.9 : -2.9, s > 0 ? -.2 : -1.25); traço(.07); g.stroke(); } }
    if (c.estilo !== 'guaxinim') { g.beginPath(); g.moveTo(ex - .17, ey - .36 - alegre * .06); g.quadraticCurveTo(ex, ey - .46 - alegre * .08, ex + .17, ey - .36 - alegre * .06); traço(.075); g.strokeStyle = c.esc; g.stroke(); }
  }
  // nariz e boca
  if (c.estilo === 'guaxinim') el(0, .3, .15, .11, '#1d1420', 0); else { g.beginPath(); g.arc(0, .26, .09, .3, 2.8); traço(.05); g.strokeStyle = 'rgba(120,50,30,.55)'; g.stroke(); }
  const by = .52, ab = .1 + alegre * .24; g.beginPath(); g.moveTo(-.3, by - .03); g.quadraticCurveTo(0, by + .04, .3, by - .03); g.quadraticCurveTo(.24, by + ab, 0, by + ab + .02); g.quadraticCurveTo(-.24, by + ab, -.3, by - .03); g.fillStyle = '#7a1f2b'; g.fill(); g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(-.3, by - .06, .6, .12); g.fillStyle = '#ff7d86'; g.beginPath(); g.ellipse(0, by + ab + .02, .17, .1, 0, 0, 7); g.fill(); g.restore(); traço(.045); g.stroke();
  // cabelo da frente
  g.fillStyle = c.cabelo; traço();
  if (c.estilo === 'longo') { g.beginPath(); g.moveTo(-1.07, .25); g.bezierCurveTo(-1.25, -1.35, 1.25, -1.35, 1.07, .25); g.bezierCurveTo(.98, -.3, .7, -.55, .1, -.62); g.bezierCurveTo(-.5, -.52, -.95, -.25, -1.07, .25); g.fill(); g.stroke(); }
  if (c.estilo === 'longoLiso') { g.beginPath(); g.moveTo(-1.08, .3); g.bezierCurveTo(-1.28, -1.35, 1.28, -1.35, 1.08, .3); g.quadraticCurveTo(1, -.1, .84, -.3); g.quadraticCurveTo(.4, -.22, 0, -.3); g.quadraticCurveTo(-.4, -.22, -.84, -.3); g.quadraticCurveTo(-1, -.1, -1.08, .3); g.fill(); g.stroke(); }
  if (c.estilo === 'tranca') { g.beginPath(); g.moveTo(-1.06, .22); g.bezierCurveTo(-1.25, -1.35, 1.25, -1.35, 1.06, .22); g.bezierCurveTo(.95, -.35, .5, -.6, -.35, -.68); g.bezierCurveTo(-.75, -.45, -.98, -.2, -1.06, .22); g.fill(); g.stroke(); for (let i = 0; i < 5; i++) { const k = i / 5; g.fillStyle = i % 2 ? c.esc : c.cabelo; g.beginPath(); g.ellipse(.98 + bal * i * .8, .55 + i * .29, .24 - k * .07, .19, .5 * (i % 2 ? 1 : -1), 0, 7); g.fill(); traço(); g.stroke(); } el(.98 + bal * 4.2, 1.92, .13, .1, c.cor); }
  if (c.estilo === 'curto') { g.beginPath(); g.moveTo(-1.02, .05); g.bezierCurveTo(-1.2, -.7, -.9, -1.12, -.35, -1.14); g.quadraticCurveTo(0, -1.36, .4, -1.14); g.bezierCurveTo(.95, -1.1, 1.18, -.65, 1.02, .05); g.quadraticCurveTo(.92, -.32, .78, -.46); g.quadraticCurveTo(.3, -.68, -.1, -.56); g.quadraticCurveTo(-.5, -.5, -.78, -.42); g.quadraticCurveTo(-.92, -.3, -1.02, .05); g.fill(); g.stroke(); }
  if (c.laco) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(.5, -.9); g.lineTo(.5 + s * .42, -1.2); g.lineTo(.5 + s * .42, -.62); g.closePath(); g.fillStyle = c.laco; g.fill(); traço(); g.stroke(); } el(.5, -.9, .13, .15, c.laco); }
  if (c.oculos) { traço(.075); for (const s of [-1, 1]) { g.beginPath(); g.roundRect(s * .38 - .27, -.17, .54, .47, .16); g.fillStyle = 'rgba(200,235,255,.22)'; g.fill(); g.stroke(); } g.beginPath(); g.moveTo(-.11, .02); g.lineTo(.11, .02); g.stroke(); }
  if (c.oculosCabeca) { traço(.07); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * .36, -.84, .31, .22, s * .1, 0, 7); g.fillStyle = '#2a2140'; g.fill(); g.stroke(); g.beginPath(); g.ellipse(s * .36 - .08, -.9, .1, .05, -.4, 0, 7); g.fillStyle = 'rgba(255,255,255,.6)'; g.fill(); } }
}
// figura chapada, para os cartões dos próximos passos
function icone(g, pose, x, chao, alt, cor, luva) {
  const e = esqueleto(pose); g.save(); g.translate(x, chao); g.scale(alt, alt); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = cor;
  const l = (w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); };
  l(.085, e.qe, e.je, e.pes); l(.085, e.qd, e.jd, e.pd); l(.16, [e.q[0], e.q[1] - .03], [e.peito[0] - e.up[0] * .06, e.peito[1] - e.up[1] * .06]); l(.07, e.oe, e.od); l(.07, e.oe, e.ce, e.me);
  g.beginPath(); g.arc(e.peito[0] + e.up[0] * .13, e.peito[1] + e.up[1] * .13, .1, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = luva; l(.07, e.od, e.cd, e.md); g.beginPath(); g.arc(...e.md, .05, 0, 7); g.fill(); g.restore();
}
window.Boneco = { PESSOAS, desenhar, icone, esqueleto };
}
