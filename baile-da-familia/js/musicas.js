/* As músicas são originais, escritas aqui em notas e padrões, e montadas pelo próprio navegador (Web Audio) antes de tocar.
   Melodias: um símbolo por colcheia; número = grau da escala, "." = sustenta, "-" = pausa. Acordes: tríade em cima do grau. */
{
const MAIOR = [0, 2, 4, 5, 7, 9, 11], MENOR = [0, 2, 3, 5, 7, 8, 10];
const MUSICAS = [
  { id: 'zozo', nome: 'Carnaval da Zozó', dona: 'sofia', nivel: 1, estilo: 'samba-reggae', bpm: 104, tom: 55, esc: MAIOR, palco: 'carnaval', cor: '#ff4f9a', cor2: '#ffd23f', tinta: '#3a0a24',
    A: { ac: [1, 4, 1, 5], mel: '3 - 3 5 . 3 - . 4 - 4 6 . 4 - . 3 - 3 5 . 8 - . 7 . 5 . 2 . - .' }, B: { ac: [1, 5, 6, 4], mel: '5 . 5 . 5 6 5 3 5 . 5 . 5 6 5 2 6 . 6 . 6 8 6 3 6 . 5 . 4 . 3 2' },
    bat: { k: 'x..x..x.x..x..x.', surdo: 'x.......X.......', s: '...x..x....x..x.', tamb: 'x.xx.x.xx.x.x.xx', h: 'xxxxxxxxxxxxxxxx' }, baixo: 'x..x..x.x..x..x.', som: 'metais',
    dan: { A: ['ola', 'aviao', 'palmas', 'rebola'], A2: ['tchau', 'passarinho', 'chuva', 'muque'], B: ['estrela', 'coracao', 'sapo', 'foguete'] } },
  { id: 'tinuca', nome: 'Tinuca no Topo', dona: 'martina', nivel: 2, estilo: 'eletropop', bpm: 114, tom: 48, esc: MAIOR, palco: 'lagoa', cor: '#0fb5c9', cor2: '#ffe14d', tinta: '#06303a',
    A: { ac: [6, 4, 1, 5], mel: '3 . - 3 . 5 . 3 4 . - 4 . 6 . 4 3 . - 3 . 5 . 8 7 . . 5 . . - .' }, B: { ac: [4, 5, 6, 1], mel: '6 . 6 8 6 . 4 . 5 . 7 9 7 . 5 . 8 . 8 10 8 . 6 . 5 . 8 . 10 . 9 8' },
    bat: { k: 'x...x...x...x...', c: '....x.......x...', h: '..x...x...x...x.', sh: 'x.xxx.xxx.xxx.xx' }, baixo: 'x..x..x...x.x.x.', som: 'pluck',
    dan: { A: ['disco', 'ponteiro', 'robo', 'chute'], A2: ['corrida', 'moldura', 'passarinho', 'joelho'], B: ['cacto', 'flecha', 'disco', 'estrela'] } },
  { id: 'moms', nome: 'Discoteca da Moms', dona: 'mamae', nivel: 2, estilo: 'disco', bpm: 118, tom: 45, esc: MENOR, palco: 'disco', cor: '#0c6b52', cor2: '#ff9ecb', tinta: '#032a20',
    A: { ac: [1, 4, 7, 3], mel: '5 . - 5 4 . 3 . 4 . - 4 6 . 4 . 4 . - 4 7 . 4 . 5 . . . 3 . - .' }, B: { ac: [1, 6, 7, 5], mel: '5 . . 3 5 . 8 . 8 . . 6 8 . 10 . 9 . . 7 9 . 11 . 9 . 7 . 5 . 7 .' },
    bat: { k: 'x...x...x...x...', c: '....x.......x...', o: '..x...x...x...x.', h: 'x.x.x.x.x.x.x.x.' }, baixo: 'x.o.x.o.x.o.x.o.', som: 'cordas', guit: '..x..x.x..x..xx.',
    dan: { A: ['rebola', 'ponteiro', 'vassoura', 'cacto'], A2: ['moldura', 'aviao', 'flecha', 'macaco'], B: ['disco', 'moldura', 'coracao', 'palmas'] } },
  { id: 'paps', nome: 'Rock do Paps', dona: 'papai', nivel: 2, estilo: 'rock', bpm: 126, tom: 40, esc: MENOR, palco: 'rock', cor: '#2246c8', cor2: '#ff7a1a', tinta: '#07123c',
    A: { ac: [1, 1, 6, 7], mel: '- . . . 5 . 4 3 - . . . 5 . 7 8 - . . . 6 . 5 3 - . . . 4 . 3 2' }, B: { ac: [1, 6, 3, 7], mel: '8 . . 8 10 . 9 8 8 . . 8 10 . 8 . 7 . . 7 10 . 9 7 9 . . 9 11 . 9 .' },
    bat: { k: 'x.....x.x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' }, baixo: 'x.x.x.x.x.x.x.x.', som: 'solo', distorcida: 'x.xxx.x.x.xxx.x.',
    dan: { A: ['roqueiro', 'chute', 'laco', 'surfe'], A2: ['carate', 'corrida', 'muque', 'joelho'], B: ['guitarra', 'macaco', 'roqueiro', 'foguete'] } },
  { id: 'guaxe', nome: 'Baile do Guaxe', dona: 'guaxe', nivel: 3, estilo: 'funk', bpm: 130, tom: 50, esc: MENOR, palco: 'paredao', cor: '#1b1f24', cor2: '#b9f227', tinta: '#0b0d10',
    A: { ac: [1, 1, 1, 7], mel: '1 . 3 1 . 5 . 4 - . 3 1 . 4 . 3 1 . 3 1 . 5 . 8 - . 7 5 . 4 . 2' }, B: { ac: [1, 1, 6, 7], mel: '8 8 . 8 . 7 . 5 8 8 . 8 . 10 . 8 8 8 . 8 . 6 . 8 9 9 . 9 . 7 . 5' },
    bat: { k: 'x.......x.x.....', s: '...x..x.....x...', surdo: 'x.......x.......', cow: '..x...x...x...x.', h: 'x.x.x.x.x.x.x.x.' }, baixo: 'x.......x.x.....', som: 'flauta',
    dan: { A: ['passinho', 'ginga', 'surfe', 'robo'], A2: ['raio', 'macaco', 'moinho', 'frevo'], B: ['passinho', 'rebola', 'onda', 'raio'] } },
];
// intro 2, A 8, B 8, A 8, B 8, fim 2 (em compassos)
const FORMA = [['I', 2], ['A', 8], ['B', 8], ['A', 8], ['B', 8], ['F', 2]];
const BARRAS = FORMA.reduce((s, f) => s + f[1], 0);
function coreografia(m, extras) {
  const { PASSOS } = Passos, bl = []; let bar = 0, vez = 0;
  for (const [s, n] of FORMA) {
    if (s === 'A' || s === 'B') { (s === 'A' && vez > 1 ? m.dan.A2 : m.dan[s]).forEach((id, i) => { const len = Math.min(8, (n - i * 2) * 4); let p = PASSOS[id]; if (s === 'B' && extras.length && i === 1) p = extras[vez % extras.length]; bl.push({ b: (bar + i * 2) * 4, n: len, p, ouro: s === 'B' && i === 3, esp: vez > 1 && i % 2 === 1 }); }); vez++; }
    bar += n;
  }
  return bl;
}

const hz = n => 440 * 2 ** ((n - 69) / 12);
async function tocar(m, barrasSo) {              // devolve um AudioBuffer com a música inteira
  const SR = 44100, seg = 60 / m.bpm, st = seg / 4, barras = barrasSo || BARRAS;
  const c = new OfflineAudioContext(2, Math.ceil((barras * 4 * seg + 1.2) * SR), SR);
  const mestre = c.createDynamicsCompressor(); mestre.threshold.value = -14; mestre.ratio.value = 3.5; mestre.attack.value = .006; mestre.release.value = .16;
  const sai = c.createGain(); sai.gain.value = .8; mestre.connect(sai).connect(c.destination);
  const seco = c.createGain(); seco.connect(mestre);
  const harm = c.createGain(); harm.connect(mestre);                // barramento que "respira" com o bumbo
  const rev = c.createConvolver(), ir = c.createBuffer(2, SR * 1.3, SR);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
  rev.buffer = ir; const revG = c.createGain(); revG.gain.value = .22; rev.connect(revG).connect(mestre);
  const nb = c.createBuffer(1, SR, SR); { const d = nb.getChannelData(0); for (let i = 0; i < SR; i++) d[i] = Math.random() * 2 - 1; }
  const dist = c.createWaveShaper(); { const cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(x * 7); } dist.curve = cv; dist.oversample = '2x'; }
  const cab = c.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 3600; const cabH = c.createBiquadFilter(); cabH.type = 'highpass'; cabH.frequency.value = 110; const dg = c.createGain(); dg.gain.value = .26;
  dist.connect(cab).connect(cabH).connect(dg).connect(harm);

  const env = (t, a, pico, d, dest) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pico, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + a + d); g.connect(dest); return g; };
  const ruido = (t, d, g, tipo, f, q = .7, dest = seco) => { const s = c.createBufferSource(); s.buffer = nb; const fl = c.createBiquadFilter(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; s.connect(fl).connect(env(t, .001, g, d, dest)); s.start(t, Math.random() * .4, d + .05); };
  const tom = (t, f0, f1, d, g, tipo = 'sine', dest = seco) => { const o = c.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + Math.min(.09, d)); o.connect(env(t, .002, g, d, dest)); o.start(t); o.stop(t + d + .05); };
  const B = {
    k: (t, v) => { tom(t, 165, 50, .24, .62 * v); ruido(t, .012, .25 * v, 'highpass', 2500); },
    surdo: (t, v) => tom(t, 125, 72, .42, .5 * v),
    s: (t, v) => { tom(t, 260, 180, .1, .35 * v, 'triangle'); ruido(t, .16, .5 * v, 'highpass', 1500); ruido(t, .2, .12 * v, 'bandpass', 3000, .7, rev); },
    c: (t, v) => { for (const d of [0, .011, .023]) ruido(t + d, d > .02 ? .16 : .02, .5 * v, 'bandpass', 1500, 1.1); ruido(t, .15, .25 * v, 'bandpass', 1700, 1, rev); },
    h: (t, v) => ruido(t, .035, .2 * v, 'highpass', 7500), o: (t, v) => ruido(t, .17, .2 * v, 'highpass', 7200), sh: (t, v) => ruido(t, .05, .13 * v, 'bandpass', 6200, .9),
    tamb: (t, v) => { tom(t, 900, 760, .05, .2 * v, 'triangle'); ruido(t, .025, .16 * v, 'bandpass', 3400, 1.5); },
    cow: (t, v) => { tom(t, 545, 540, .1, .07 * v, 'square'); tom(t, 815, 810, .1, .06 * v, 'square'); },
  };
  // nota de sintetizador: lista de ondas somadas -> filtro com envelope -> volume
  const nota = (t, dur, n, o) => {
    const g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = o.q ?? 1; f.frequency.setValueAtTime(o.f1 ?? o.f0, t); f.frequency.exponentialRampToValueAtTime(o.f0, t + (o.fd ?? .15));
    const a = o.a ?? .005, r = o.r ?? .08; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.g, t + a); g.gain.setTargetAtTime(o.g * (o.s ?? .6), t + a, o.d ?? .12); g.gain.setTargetAtTime(0, t + Math.max(dur, a), r / 3);
    for (const [w, det, vol] of o.w) { const os = c.createOscillator(); os.type = w; os.frequency.value = hz(n); os.detune.value = det; if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.6; lg.gain.value = 14; l.connect(lg).connect(os.detune); l.start(t + .12); l.stop(t + dur + r); } const og = c.createGain(); og.gain.value = vol; os.connect(og).connect(f); os.start(t); os.stop(t + dur + r * 2 + .05); }
    f.connect(g); if (o.pan) { const p = c.createStereoPanner(); p.pan.value = o.pan; g.connect(p); p.connect(o.dest || harm); if (o.rev) { const rg = c.createGain(); rg.gain.value = o.rev; p.connect(rg).connect(rev); } } else { g.connect(o.dest || harm); if (o.rev) { const rg = c.createGain(); rg.gain.value = o.rev; g.connect(rg).connect(rev); } }
  };
  const grau = (d, oit = 0) => m.tom + 12 * oit + 12 * Math.floor((d - 1) / 7) + m.esc[(d - 1) % 7];
  const LEAD = {
    metais: { w: [['sawtooth', -7, .5], ['sawtooth', 7, .5], ['square', 0, .2]], f1: 900, f0: 4200, fd: .05, g: .27, s: .8, a: .015, rev: .5 },
    pluck: { w: [['square', -5, .5], ['sawtooth', 6, .5]], f1: 5200, f0: 1300, fd: .14, g: .4, s: .4, d: .1, rev: .7 },
    cordas: { w: [['sawtooth', -11, .4], ['sawtooth', 0, .4], ['sawtooth', 11, .4]], f0: 3800, g: .2, s: .9, a: .05, r: .2, rev: .8 },
    solo: { w: [['sawtooth', 0, .5], ['square', 4, .4]], f0: 3400, g: .26, s: .85, a: .008, rev: .6, vib: 1 },
    flauta: { w: [['triangle', 0, .9], ['square', 3, .16]], f0: 3200, g: .42, s: .6, a: .01, rev: .5 },
  }[m.som];
  const OIT = { zozo: 1, tinuca: 2, moms: 2, paps: 3, guaxe: 1 }[m.id] ?? 1;

  // cada compasso é escrito pouco antes de tocar: assim a montagem fica leve
  const plano = FORMA.flatMap(([s, n]) => Array.from({ length: n }, (_, i) => [s, n, i])).slice(0, barras);
  const compasso = bar => { const [s, n, i] = plano[bar]; for (const _ of [0]) {
      const t0 = bar * 4 * seg, sec = s === 'B' ? m.B : m.A, ultimo = i === n - 1;
      if (s === 'F') { if (i === 0) { B.k(t0, 1); ruido(t0, 1.4, .3, 'highpass', 5000); for (const k of [0, 2, 4]) nota(t0, seg * 3, grau(1 + k, 1), { ...LEAD, g: .2 }); nota(t0, seg * 3, grau(1), { w: [['sawtooth', 0, .5], ['sine', -1200, .8]], f0: 700, g: .3, r: .5 }); } continue; }
      if (i === 0 && s === 'B') ruido(t0, 1.1, .26, 'highpass', 5000);
      for (const [ins, pad] of Object.entries(m.bat)) {
        if (s === 'I' && i === 0 && !['h', 'sh', 'tamb', 'cow'].includes(ins)) continue;
        if (s === 'A' && bar < 6 && (ins === 'o' || ins === 'cow')) continue;
        for (let x = 0; x < 16; x++) if (pad[x] !== '.') B[ins](t0 + x * st, (pad[x] === 'X' ? 1.25 : 1) * (x % 4 ? .82 : 1) * (s === 'B' ? 1 : .92));
      }
      if (ultimo && s !== 'I') for (let x = 12; x < 16; x++) B.s(t0 + x * st, .35 + (x - 12) * .17);      // virada
      if (m.bat.k) for (let x = 0; x < 16; x++) if (m.bat.k[x] !== '.') { const t = t0 + x * st; harm.gain.setTargetAtTime(.55, t, .006); harm.gain.setTargetAtTime(1, t + .06, .06); }
      if (s === 'I') { if (i === 1) for (let q = 0; q < 4; q++) B.c(t0 + q * seg, .8); }
      const ac = sec.ac[i % 4], tri = [ac, ac + 2, ac + 4];
      // baixo
      if (!(s === 'I' && i === 0)) for (let x = 0; x < 16; x++) { const q = m.baixo[x]; if (q === '.') continue; let L = 1; while (x + L < 16 && m.baixo[x + L] === '.' && L < 3) L++;
        nota(t0 + x * st, L * st * .85, grau(ac, ac > 4 ? -1 : 0) + (q === 'o' ? 12 : 0) - (m.tom >= 48 ? 12 : 0), { w: [['sawtooth', 0, .45], ['sine', 0, .8]], f1: 1500, f0: m.id === 'guaxe' ? 260 : 480, fd: .1, g: .19, s: .7, q: 3, dest: harm }); }
      // cama de acordes / guitarra
      if (m.distorcida) { for (let x = 0; x < 16; x++) if (m.distorcida[x] === 'x' && (s !== 'I' || i)) { const f = s === 'B'; if (f && x % 8) continue; for (const k of [0, 7, 12]) nota(t0 + x * st, f ? st * 7.6 : st * .8, grau(ac, ac > 4 ? -1 : 0) + k + 12, { w: [['sawtooth', k, .5]], f0: f ? 4000 : 1200, g: f ? .16 : .13, s: f ? .9 : .4, d: .06, dest: dist }); } }
      else if (m.guit) for (let x = 0; x < 16; x++) { if (m.guit[x] === 'x') for (const d of tri) nota(t0 + x * st, .05, grau(d, 1), { w: [['square', 0, .4], ['sawtooth', 5, .4]], f0: 3000, g: .1, s: .3, d: .04, pan: .35, rev: .3 }); }
      if (s !== 'I' && !m.distorcida) for (const [j, d] of tri.entries()) nota(t0, seg * 3.9, grau(d, m.tom < 50 ? 1 : 0) + (m.tom >= 50 ? 12 : 0), { w: [['sawtooth', -9, .5], ['sawtooth', 9, .5]], f0: s === 'B' ? 1900 : 1000, g: s === 'B' ? .1 : .075, s: 1, a: .06, r: .25, pan: (j - 1) * .5, rev: .5 });
      if (m.id === 'tinuca' && s === 'B') for (let x = 0; x < 16; x += 2) nota(t0 + x * st, st, grau(tri[(x / 2) % 3], 2), { w: [['triangle', 0, .8]], f0: 5000, g: .06, s: .2, pan: x % 4 ? .5 : -.5, rev: .6 });
      // melodia
      if (s === 'A' || s === 'B') { const mel = sec.mel.split(' ').slice((i % 4) * 8, (i % 4) * 8 + 8); for (let e = 0; e < 8; e++) { const d = +mel[e]; if (!d) continue; let L = 1; while (e + L < 8 && mel[e + L] === '.') L++;
        nota(t0 + e * seg / 2, L * seg / 2 * .88, grau(d, OIT), { ...LEAD, g: LEAD.g * (s === 'B' ? 1 : .72) }); if (s === 'B' && i >= 4 && m.som !== 'solo') nota(t0 + e * seg / 2, L * seg / 2 * .88, grau(d + 2, OIT), { ...LEAD, g: LEAD.g * .5, pan: .3 }); } }
  } };
  compasso(0); for (let b = 1; b < plano.length; b++) c.suspend(b * 4 * seg - .1).then(() => { compasso(b); c.resume(); });
  const buf = await c.startRendering(); let pico = 0;
  for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i += 3) { const a = Math.abs(d[i]); if (a > pico) pico = a; } }
  const k = .92 / (pico || 1); for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= k; }
  return buf;
}

/* Acha a batida de uma música qualquer: energia dos ataques -> autocorrelação -> ajuste fino de BPM e fase */
async function analisar(buf) {
  const d0 = buf.getChannelData(0), d1 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : d0, SR = buf.sampleRate, H = Math.round(SR / 100), fps = SR / H, N = Math.floor(d0.length / H);
  const on = new Float32Array(N), grave = new Float32Array(N); let lp = 0, eg0 = 0, ea0 = 0; const k = 1 - Math.exp(-2 * Math.PI * 150 / SR);
  for (let i = 0; i < N; i++) { let g = 0, a = 0, ant = 0; for (let j = i * H; j < (i + 1) * H; j++) { const x = (d0[j] + d1[j]) / 2; lp += k * (x - lp); g += lp * lp; const h = x - ant; ant = x; a += h * h; } g = Math.log(1 + 800 * g / H); a = Math.log(1 + 800 * a / H); grave[i] = Math.max(0, g - eg0); on[i] = grave[i] * 1.4 + Math.max(0, a - ea0); eg0 = g; ea0 = a; if (i % 4000 === 0) await 0; }
  return achar(on, grave, fps);
}
/* on/grave = energia dos ataques, fps quadros por segundo. perto = BPM já conhecido (procura só em volta dele). */
function achar(on, grave, fps, perto) {
  const N = on.length; let md = 0; for (const v of on) md += v; md /= N; const x = Float32Array.from(on, v => v - md), pe = N > 3000 ? on : on.map((v, i) => v + 1.6 * grave[i]);
  let melhor = [0, perto || 120]; if (!perto) for (let bpm = 70; bpm <= 180; bpm += .5) { const L = 60 / bpm * fps; let s = 0; for (const mult of [1, 2, 4]) { const l = L * mult, li = Math.floor(l), fr = l - li; let q = 0; if (li + 1 >= N) continue; for (let i = 0; i + li + 1 < N; i++) q += x[i] * (x[i + li] * (1 - fr) + x[i + li + 1] * fr); s += q / (N - li); } s *= Math.exp(-.5 * (Math.log2(bpm / 118) / .55) ** 2); if (s > melhor[0]) melhor = [s, bpm]; }
  const fase = (bpm, arr) => { const L = 60 / bpm * fps; let b = [-1, 0]; for (let f = 0; f < L; f++) { let s = 0, n = 0; for (let p = f; p < N - 1; p += L) { s += arr[Math.round(p)]; n++; } s /= n; if (s > b[0]) b = [s, f]; } return b; };
  const passo = N > 3000 ? .02 : .1; let fino = [-1, melhor[1], 0]; for (let b = melhor[1] - 1; b <= melhor[1] + 1; b += passo) { const [s, f] = fase(b, pe); if (s > fino[0]) fino = [s, b, f]; }
  let bpm = fino[1], f0 = fino[2]; if (N > 3000 && Math.abs(bpm - Math.round(bpm)) < .07) { bpm = Math.round(bpm); f0 = fase(bpm, on)[1]; }
  const L = 60 / bpm * fps; let bq = [-1, 0]; for (let q = 0; q < 4; q++) { let s = 0, n = 0; for (let p = f0 + q * L; p < N - 1; p += 4 * L) { s += grave[Math.round(p)]; n++; } s /= n || 1; if (s > bq[0]) bq = [s, q]; }
  // o quanto o som se repete a cada batida: ~0 em conversa e chiado, alto em música
  const xs = x.map((v, i) => .25 * (x[i - 1] || 0) + .5 * v + .25 * (x[i + 1] || 0)); let e0 = 0, per = 0, np = 0; for (const v of xs) e0 += v * v; e0 /= N; for (const k of [1, 2, 3, 4]) { const l = Math.round(L * k); if (l > N * .6) continue; let m = -1; for (const d of [-1, 0, 1]) { let q = 0; for (let i = 0; i + l + d < N; i++) q += xs[i] * xs[i + l + d]; m = Math.max(m, q / (N - l - d) / e0); } per += m; np++; } per /= np || 1;
  return { per, bpm: Math.round(bpm * 100) / 100, inicio: (f0 + bq[1] * L) / fps, f0: f0 / fps, forca: fino[0] / (md || 1) };
}
window.Musicas = { MUSICAS, BARRAS, tocar, coreografia, analisar, achar };
}
