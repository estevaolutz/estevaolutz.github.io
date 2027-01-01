/* Passos de dança.
   Uma pose são ângulos em graus de cada pedaço do corpo, vistos de frente, no espelho:
   0 = apontando para o chão, 90 = para fora do corpo, 180 = para o alto (acima de 180 cruza por cima da cabeça, negativo cruza na frente).
   Ordem: braço D, antebraço D, braço E, antebraço E, coxa D, canela D, coxa E, canela E, inclinação, quadril x, pulo.
   "D" é o lado direito da TELA, que é o lado direito de quem dança (o boneco é um espelho). */
{
const P = (rb, ra, lb, la, o = {}) => [rb, ra, lb, la, o.rt ?? o.p ?? 9, o.rs ?? o.c ?? 4, o.lt ?? o.p ?? 9, o.ls ?? o.c ?? 4, o.i ?? 0, o.x ?? 0, o.y ?? 0];
const S = (b, a, o) => P(b, a, b, a, o);                       // braços iguais dos dois lados
const DOBRA = { p: 24, c: -6 }, ABRE = { p: 26, c: 24 };
const PARADO = S(12, 20);

// cada passo dura 4 batidas; k = [batida, pose]. n = nível (1 fácil, 2 médio, 3 difícil)
const PASSOS = {
  ola:       { nome: 'Olá, olá!', n: 1, k: [[0, P(140, 140, 205, 205, { i: 9, x: .04 })], [1, P(205, 205, 140, 140, { i: -9, x: -.04 })], [2, P(140, 140, 205, 205, { i: 9, x: .04 })], [3, P(205, 205, 140, 140, { i: -9, x: -.04 })]] },
  palmas:    { nome: 'Palmas no alto', n: 1, k: [[0, S(130, 135, ABRE)], [1, S(160, 205)], [2, S(130, 135, ABRE)], [3, S(160, 205)]] },
  passarinho:{ nome: 'Passarinho', n: 1, k: [[0, S(110, 120)], [1, S(45, 35, DOBRA)], [2, S(110, 120)], [3, S(45, 35, DOBRA)]] },
  estrela:   { nome: 'Estrela', n: 1, k: [[0, S(132, 132, { p: 28, c: 28, y: .05 })], [1, S(10, 5)], [2, S(132, 132, { p: 28, c: 28, y: .05 })], [3, S(10, 5)]] },
  abraco:    { nome: 'Abraço', n: 1, k: [[0, S(92, 92, ABRE)], [2, S(48, -75)], [3, S(48, -75, { i: 6 })]] },
  rebola:    { nome: 'Rebola', n: 1, k: [[0, S(55, -45, { x: .09, i: -7, rt: 20, lt: -2 })], [1, S(55, -45, { x: -.09, i: 7, rt: -2, lt: 20 })], [2, P(150, 160, 55, -45, { x: .09, i: -7, rt: 20, lt: -2 })], [3, P(55, -45, 150, 160, { x: -.09, i: 7, rt: -2, lt: 20 })]] },
  foguete:   { nome: 'Foguete', n: 1, k: [[0, S(30, 15, { p: 42, c: -24 })], [1, S(30, 15, { p: 42, c: -24 })], [2, S(176, 178, { y: .16 })], [3, S(150, 150)]] },
  coracao:   { nome: 'Coração', n: 1, k: [[0, S(140, 232, { i: 8, x: .05 })], [1, S(140, 232, { i: -8, x: -.05 })], [2, S(140, 232, { i: 8, x: .05 })], [3, S(95, 95, ABRE)]] },
  disco:     { nome: 'Aponta pro céu', n: 2, k: [[0, P(140, 140, 50, -45, { rt: 24, rs: 20, x: .05, i: 6 })], [1, P(-18, -32, 50, -45, DOBRA)], [2, P(140, 140, 50, -45, { rt: 24, rs: 20, x: .05, i: 6 })], [3, P(-18, -32, 50, -45, DOBRA)]] },
  robo:      { nome: 'Robô', n: 2, k: [[0, P(90, 180, 90, 0)], [1, P(90, 0, 90, 180)], [2, P(90, 180, 90, 0)], [3, P(90, 0, 90, 180)]] },
  cacto:     { nome: 'Cacto', n: 2, k: [[0, S(90, 180, DOBRA)], [1, S(90, 90)], [2, S(90, 0, DOBRA)], [3, S(90, 90)]] },
  chute:     { nome: 'Chutinho', n: 2, k: [[0, P(100, 100, 100, 100, { rt: 48, rs: 46, lt: 0, ls: 0, i: -8 })], [1, S(40, -20, DOBRA)], [2, P(100, 100, 100, 100, { lt: 48, ls: 46, rt: 0, rs: 0, i: 8 })], [3, S(40, -20, DOBRA)]] },
  surfe:     { nome: 'Surfista', n: 2, k: [[0, P(112, 112, 68, 68, { p: 34, c: 2, i: -12 })], [1, P(68, 68, 112, 112, { p: 34, c: 2, i: 12 })], [2, P(112, 112, 68, 68, { p: 34, c: 2, i: -12 })], [3, P(68, 68, 112, 112, { p: 34, c: 2, i: 12 })]] },
  macaco:    { nome: 'Macaco', n: 2, k: [[0, P(150, 195, 35, 0, DOBRA)], [1, P(35, 0, 150, 195, DOBRA)], [2, P(150, 195, 35, 0, DOBRA)], [3, P(35, 0, 150, 195, DOBRA)]] },
  guitarra:  { nome: 'Guitarra', n: 2, k: [[0, P(45, -70, 92, 105, ABRE)], [1, P(25, -20, 92, 105, ABRE)], [2, P(172, 172, 92, 105, { p: 28, c: 26, i: -8 })], [3, P(25, -20, 92, 105, ABRE)]] },
  roqueiro:  { nome: 'Punho pro alto', n: 1, k: [[0, P(172, 178, 40, -30, { y: .05 })], [1, P(80, 165, 40, -30, DOBRA)], [2, P(172, 178, 40, -30, { y: .05 })], [3, P(80, 165, 40, -30, DOBRA)]] },
  passinho:  { nome: 'Passinho', n: 3, k: [[0, P(75, 160, 40, -40, { rt: 32, rs: -8, lt: 4, ls: 4, x: -.04 })], [1, P(40, -40, 75, 160, { lt: 32, ls: -8, rt: 4, rs: 4, x: .04 })], [2, S(95, 95, ABRE)], [3, S(35, -60, DOBRA)]] },
  vassoura:  { nome: 'Vassourinha', n: 2, k: [[0, P(62, 62, -38, -48, { ...DOBRA, i: 8, x: .06 })], [1, P(-38, -48, 62, 62, { ...DOBRA, i: -8, x: -.06 })], [2, P(62, 62, -38, -48, { ...DOBRA, i: 8, x: .06 })], [3, P(-38, -48, 62, 62, { ...DOBRA, i: -8, x: -.06 })]] },
  janela:    { nome: 'Limpa a janela', n: 1, k: [[0, S(95, 150)], [1, S(120, 205)], [2, S(95, 150, DOBRA)], [3, S(120, 205, DOBRA)]] },
  onda:      { nome: 'Onda', n: 3, k: [[0, P(110, 75, 80, 100, { i: 5 })], [1, P(80, 115, 105, 65, { i: -5 })], [2, P(172, 175, 95, 95, { rt: 22, rs: 20 })], [3, S(20, 10, DOBRA)]] },
  // --- segundo lote (22/12/2026) ---
  aviao:     { nome: 'Aviãozinho', n: 1, k: [[0, P(112, 112, 68, 68, { i: -13, x: -.06 })], [1, S(90, 90)], [2, P(68, 68, 112, 112, { i: 13, x: .06 })], [3, S(90, 90)]] },
  ponteiro:  { nome: 'Ponteiro do relógio', n: 1, k: [[0, P(178, 178, 52, -45)], [1, P(92, 92, 52, -45)], [2, P(8, 5, 52, -45)], [3, P(92, 92, 52, -45)]] },
  sapo:      { nome: 'Pulo do sapo', n: 1, k: [[0, S(38, -12, { p: 56, c: -34 })], [1, S(135, 140, { p: 30, c: 26, y: .13 })], [2, S(38, -12, { p: 56, c: -34 })], [3, S(135, 140, { p: 30, c: 26, y: .13 })]] },
  muque:     { nome: 'Olha o muque', n: 1, k: [[0, S(92, 205, ABRE)], [1, S(62, -30)], [2, S(92, 205, ABRE)], [3, S(20, 20, DOBRA)]] },
  chuva:     { nome: 'Chuva', n: 1, k: [[0, S(174, 176)], [1, S(120, 112, DOBRA)], [2, S(68, 58, { p: 34, c: -16 })], [3, S(16, 10, { p: 44, c: -26 })]] },
  tchau:     { nome: 'Tchau, tchau!', n: 1, k: [[0, P(118, 140, 52, -45, { x: .04 })], [1, P(118, 212, 52, -45, { x: .04 })], [2, P(118, 140, 52, -45, { x: .04 })], [3, P(118, 212, 52, -45, { x: .04 })]] },
  corrida:   { nome: 'Corrida', n: 2, k: [[0, P(55, 160, 48, -50, { rt: 52, rs: -30, lt: 0, ls: 0 })], [1, P(48, -50, 55, 160, { lt: 52, ls: -30, rt: 0, rs: 0 })], [2, P(55, 160, 48, -50, { rt: 52, rs: -30, lt: 0, ls: 0 })], [3, P(48, -50, 55, 160, { lt: 52, ls: -30, rt: 0, rs: 0 })]] },
  joelho:    { nome: 'Joelho no cotovelo', n: 2, k: [[0, P(48, -70, 150, 165, { rt: 74, rs: -24, lt: 0, ls: 0, i: 12 })], [1, S(142, 148)], [2, P(150, 165, 48, -70, { lt: 74, ls: -24, rt: 0, rs: 0, i: -12 })], [3, S(142, 148)]] },
  laco:      { nome: 'Laço de vaqueiro', n: 2, k: [[0, P(152, 215, 42, -38, { ...DOBRA, x: .03 })], [1, P(152, 130, 42, -38, ABRE)], [2, P(152, 215, 42, -38, { ...DOBRA, x: .03 })], [3, P(98, 98, 42, -38, { p: 28, c: 26, i: 8 })]] },
  flecha:    { nome: 'Arco e flecha', n: 2, k: [[0, P(90, 90, 80, -88, { rt: 30, rs: 28, lt: 20, ls: -4 })], [1, P(90, 90, 80, -88, { rt: 30, rs: 28, lt: 20, ls: -4 })], [2, P(90, 90, 112, 135, { rt: 22, rs: -4, lt: 32, ls: 30, i: -8 })], [3, S(12, 10)]] },
  moldura:   { nome: 'Moldura', n: 2, k: [[0, P(138, 250, 58, -82, { i: 6, x: .04 })], [1, P(58, -82, 138, 250, { i: -6, x: -.04 })], [2, S(90, 178)], [3, S(90, 90)]] },
  frevo:     { nome: 'Frevo', n: 2, k: [[0, P(168, 176, 82, 95, { rt: 48, rs: 44, lt: 12, ls: -14 })], [1, P(168, 176, 45, 10, { ...DOBRA })], [2, P(168, 176, 82, 95, { lt: 48, ls: 44, rt: 12, rs: -14 })], [3, P(168, 176, 45, 10, { ...DOBRA })]] },
  ginga:     { nome: 'Ginga', n: 3, k: [[0, P(62, -98, 58, 72, { lt: 42, ls: 38, rt: 24, rs: -8, i: 10, x: .06 })], [1, S(48, 60, { p: 34, c: -6 })], [2, P(58, 72, 62, -98, { rt: 42, rs: 38, lt: 24, ls: -8, i: -10, x: -.06 })], [3, S(48, 60, { p: 34, c: -6 })]] },
  moinho:    { nome: 'Moinho', n: 3, k: [[0, P(138, 138, 42, 42, { ...ABRE, i: 5 })], [1, S(90, 90, ABRE)], [2, P(42, 42, 138, 138, { ...ABRE, i: -5 })], [3, P(174, 176, 6, 4, ABRE)]] },
  carate:    { nome: 'Golpe de karatê', n: 2, k: [[0, P(90, 90, 52, -62, { p: 34, c: 4 })], [1, P(52, -62, 90, 90, { p: 34, c: 4 })], [2, P(112, 222, 52, -62, { p: 34, c: 4 })], [3, S(20, -28)]] },
  raio:      { nome: 'Raio', n: 3, k: [[0, P(142, 142, 28, -34, { rt: 34, rs: 30, lt: 16, ls: -8, i: 8 })], [1, P(28, -34, 95, 175, DOBRA)], [2, S(94, 94, { p: 28, c: 26 })], [3, P(95, 5, 160, 170, { x: -.05, i: -6 })]] },
};
for (const id in PASSOS) PASSOS[id].id = id;

const espelho = p => [p[2], p[3], p[0], p[1], p[6], p[7], p[4], p[5], -p[8], -p[9], p[10]];
const mistura = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);

/* Coreografia = lista de blocos {b: batida inicial, n: batidas, p: passo, esp: espelhado} */
function poseEm(coreo, beat) {
  if (!coreo.chaves.length) return PARADO;
  const c = coreo.chaves; let lo = 0, hi = c.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (c[m].b <= beat) lo = m + 1; else hi = m; }
  const A = c[lo - 1], B = c[lo];
  if (!A) { const f = Math.max(0, 1 - (B.b - beat)); return mistura(PARADO, B.pose, f * f * (3 - 2 * f)); }
  if (!B) { const f = Math.min(1, (beat - A.b) / 2); return mistura(A.pose, PARADO, f * f * (3 - 2 * f)); }
  // segura a pose um instante e chega exatamente na batida da próxima
  const d = Math.min(B.b - A.b, 1), f = Math.max(0, Math.min(1, (beat - (B.b - d * .78)) / (d * .78)));
  return mistura(A.pose, B.pose, f * f * (3 - 2 * f));
}
function amplitude(passo) {          // quanto cada pedaço se mexe no passo: é o que mais conta na nota
  if (passo.amp) return passo.amp;
  const a = []; for (let i = 0; i < 9; i++) { const v = passo.k.map(k => k[1][i]); a.push(Math.max(...v) - Math.min(...v)); }
  return passo.amp = a;
}
function montar(blocos) {
  const chaves = [];
  for (const bl of blocos) {
    for (let r = 0; r * 4 < bl.n; r++) {
      const esp = !!bl.esp !== (r % 2 === 1);
      const amp0 = amplitude(bl.p), amp = esp ? [amp0[2], amp0[3], amp0[0], amp0[1], amp0[6], amp0[7], amp0[4], amp0[5], amp0[8]] : amp0;
      for (const [t, pose] of bl.p.k) chaves.push({ b: bl.b + r * 4 + t, pose: esp ? espelho(pose) : pose, bl, amp, ouro: !!bl.ouro });
    }
  }
  chaves.sort((a, b) => a.b - b.b);
  return { blocos, chaves };
}
// coreografia automática para músicas da família
function sortear(semente, barras, nivel, extras) {
  let s = 7; for (const ch of String(semente)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const lista = Object.values(PASSOS).filter(p => p.n <= nivel), blocos = [];
  const refrao = []; while (refrao.length < 3) { const p = lista[Math.floor(rnd() * lista.length)]; if (!refrao.includes(p)) refrao.push(p); }
  if (extras.length) refrao[0] = extras[Math.floor(rnd() * extras.length)];
  // baralho: nenhum passo volta antes de os outros aparecerem; os do nível escolhido tendem a vir primeiro
  let baralho = [], ant = null; const tirar = () => { if (!baralho.length) { baralho = lista.map(p => [rnd() * (p.n === nivel ? .7 : 1), p]).sort((a, b) => b[0] - a[0]).map(x => x[1]); } let p = baralho.pop(); if (p === ant || refrao.includes(p) && baralho.length) p = baralho.pop() || p; return p; };
  for (let b = 2, i = 0; b + 2 <= barras - 1; i++) {
    let p; const q = i % 8;
    if (q >= 4) p = refrao[(q - 4) % 3]; else p = tirar();
    blocos.push({ b: b * 4, n: 8, p, ouro: q === 7 }); ant = p; b += 2;
  }
  return blocos;
}
window.Passos = { PASSOS, PARADO, espelho, mistura, poseEm, montar, sortear, amplitude, P, S };
}
