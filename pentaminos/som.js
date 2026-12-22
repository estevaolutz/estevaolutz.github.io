/* Pentaminós de Titanita — som: efeitos em camadas e trilha generativa, tudo sintetizado (Web Audio), sem arquivos.
   criaMotor(ctx) monta o grafo em qualquer contexto (o OfflineAudioContext dos testes usa o mesmo código).
   Regras: nada toca antes de um gesto; nenhum som sai duas vezes igual; envelopes sem estalo; limitador no fim. */
(function () {
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const MODOS = { dorico: [0, 2, 3, 5, 7, 9, 10], lidio: [0, 2, 4, 6, 7, 9, 11], eolio: [0, 2, 3, 5, 7, 8, 10], mixo: [0, 2, 4, 5, 7, 9, 10] };
const PENTA = { dorico: [0, 3, 5, 7, 10], eolio: [0, 3, 5, 7, 10], lidio: [0, 2, 4, 7, 9], mixo: [0, 2, 4, 7, 9] };
const PROGS = {
  dorico: [[0, 3, 0, 6], [0, 6, 3, 0], [0, 2, 3, 0], [0, 4, 3, 0]],
  lidio: [[0, 1, 0, 4], [0, 4, 1, 0], [0, 5, 1, 0]],
  eolio: [[0, 5, 2, 6], [0, 5, 3, 0], [0, 3, 5, 4]],
  mixo: [[0, 6, 3, 0], [0, 4, 6, 0], [0, 3, 6, 0]]
};
const PECAS = 'FILNPTUVWXYZ';

function criaMotor(ctx, op) {
  op = op || {};
  const R = op.rnd || Math.random;
  const rr = (a, b) => a + R() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1)), esc = l => l[Math.floor(R() * l.length)];
  const sr = ctx.sampleRate;

  /* ---------- grafo ---------- */
  const soma = ctx.createGain();
  const passaAlta = ctx.createBiquadFilter(); passaAlta.type = 'highpass'; passaAlta.frequency.value = 28; passaAlta.Q.value = 0.7;
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -8; limit.knee.value = 4; limit.ratio.value = 14; limit.attack.value = 0.002; limit.release.value = 0.2;
  const pos = ctx.createGain(); pos.gain.value = op.posGanho || 0.65;      // desfaz o ganho de compensação do compressor (medido: ver testes/som.js)
  const teto = ctx.createWaveShaper();                                   // rede de segurança: nunca passa de ±0,98
  { const n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.75 ? a : 0.75 + 0.23 * Math.tanh((a - 0.75) / 0.23)); } teto.curve = c; teto.oversample = '2x'; }
  soma.connect(passaAlta); passaAlta.connect(limit); limit.connect(pos); pos.connect(teto); teto.connect(op.destino || ctx.destination);
  const busMus = ctx.createGain(), busSfx = ctx.createGain(), duck = ctx.createGain();
  busMus.connect(duck); duck.connect(soma); busSfx.connect(soma);
  const NIVEL_MUS = 1.25, NIVEL_SFX = 1.0;
  busMus.gain.value = NIVEL_MUS; busSfx.gain.value = NIVEL_SFX;

  // reverberação longa (espaço de Titã) e curta (a caixa, a mesa)
  function impulso(seg, escuro, cedo) {
    const n = Math.floor(seg * sr), buf = ctx.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let y = 0, y2 = 0;
      const pre = Math.floor(0.012 * sr);
      for (let i = pre; i < n; i++) {
        const t = i / n, a = clamp(0.55 * Math.pow(1 - t, escuro) + 0.03, 0.02, 0.9);
        y += a * ((R() * 2 - 1) - y); y2 += 0.6 * (y - y2);
        d[i] = y2 * Math.pow(10, -3 * t) * (i - pre < 0.01 * sr ? (i - pre) / (0.01 * sr) : 1);
      }
      for (let k = 0; k < cedo; k++) { const i = pre + Math.floor(rr(0.004, 0.06) * sr); if (i < n) d[i] += (R() < 0.5 ? -1 : 1) * rr(0.15, 0.35) * (1 - k / (cedo + 2)); }
    }
    return buf;
  }
  const rev = ctx.createConvolver(); rev.buffer = impulso(op.leve ? 2.4 : 3.6, 2.2, 6);
  const revIn = ctx.createGain(), revOut = ctx.createGain(); revOut.gain.value = 0.55;
  const revCorta = ctx.createBiquadFilter(); revCorta.type = 'highpass'; revCorta.frequency.value = 180;
  const duckRev = ctx.createGain();   // a música some do espaço na vitória; os efeitos não
  revIn.connect(duckRev); duckRev.connect(revCorta); revCorta.connect(rev); rev.connect(revOut); revOut.connect(soma);
  const sala = ctx.createConvolver(); sala.buffer = impulso(0.42, 3.5, 9);
  const salaIn = ctx.createGain(), salaOut = ctx.createGain(); salaOut.gain.value = 0.5;
  salaIn.connect(sala); sala.connect(salaOut); salaOut.connect(busSfx);
  const revSfx = ctx.createGain(); revSfx.gain.value = 0.5; revSfx.connect(revCorta);   // efeitos também podem ir ao espaço grande (sem passar pelo duck)
  // eco em tempo de música (só os pontilhados)
  const eco = ctx.createDelay(2), ecoFb = ctx.createGain(), ecoLp = ctx.createBiquadFilter(), ecoOut = ctx.createGain(), ecoIn = ctx.createGain();
  eco.delayTime.value = 0.75; ecoFb.gain.value = 0.36; ecoLp.type = 'lowpass'; ecoLp.frequency.value = 2100; ecoOut.gain.value = 0.55;
  ecoIn.connect(eco); eco.connect(ecoLp); ecoLp.connect(ecoFb); ecoFb.connect(eco); ecoLp.connect(ecoOut); ecoOut.connect(busMus); ecoOut.connect(revIn);

  // ruído branco (2 s) para sopros, raspados e estalos de contato
  const ruido = ctx.createBuffer(1, 2 * sr, sr); { const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; }

  /* ---------- tijolos ---------- */
  function saida(no, t, pan, destino, mandaRev, mandaSala, mandaEco) {
    let fim = no;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(pan || 0, -1, 1); no.connect(p); fim = p; }
    fim.connect(destino);
    if (mandaRev) { const g = ctx.createGain(); g.gain.value = mandaRev; fim.connect(g); g.connect(destino === busSfx ? revSfx : revIn); }
    if (mandaSala) { const g = ctx.createGain(); g.gain.value = mandaSala; fim.connect(g); g.connect(salaIn); }
    if (mandaEco) { const g = ctx.createGain(); g.gain.value = mandaEco; fim.connect(g); g.connect(ecoIn); }
    return fim;
  }
  // envelope percussivo: sobe em `a`, cai exponencialmente até -80 dB em `d`
  function perc(g, t, a, d, pico) {
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pico, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(1e-5, pico * 1e-4), t + a + d); g.gain.setValueAtTime(0, t + a + d + 0.002);
    return t + a + d + 0.01;
  }
  function osc(tipo, f, t, fim, det) { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f; if (det) o.detune.value = det; o.start(t); o.stop(fim); return o; }
  function sopro(t, dur, off) { const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true; s.start(t, off == null ? R() * 1.9 : off); s.stop(t + dur); return s; }

  // parcial de cristal: senoide com queda própria
  function parcial(t, f, a, d, pico, destino) { if (f > sr * 0.45 || f < 20) return; const g = ctx.createGain(), fim = perc(g, t, a, d, pico); const o = osc('sine', f, t, fim); o.connect(g); g.connect(destino); }
  // batida de cristal: modos inarmônicos de um bloco pequeno + estalo de contato
  const MODO_CRISTAL = [1, 2.32, 3.86, 5.19, 7.4];
  function cristal(t, f, o) {
    o = o || {};
    while (f > 4200) f /= 2;
    const v = o.v == null ? 1 : o.v, dur = (o.dur || 0.22) * rr(0.85, 1.2), brilho = o.brilho == null ? 1 : o.brilho;
    const mix = ctx.createGain(); mix.gain.value = 1;
    const n = o.parciais || 4;
    for (let i = 0; i < n; i++) {
      const fi = f * MODO_CRISTAL[i] * (1 + (R() - 0.5) * 0.024);
      parcial(t + (i ? rr(0, 0.0015) : 0), fi, 0.0012, dur / (1 + i * 0.75), v * [0.5, 0.26, 0.17, 0.11, 0.07][i] * rr(0.75, 1.2) * (i ? brilho : 1), mix);
    }
    // estalo: ruído curtíssimo em banda alta
    const s = sopro(t, 0.03), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    bp.type = 'bandpass'; bp.frequency.value = clamp(f * rr(2.6, 3.6), 1800, 7500); bp.Q.value = 1.1;
    perc(g, t, 0.0008, rr(0.008, 0.016), v * 0.3 * brilho); s.connect(bp); bp.connect(g); g.connect(mix);
    saida(mix, t, o.pan, o.destino || busSfx, o.rev == null ? 0.05 : o.rev, o.sala == null ? 0.32 : o.sala);
  }
  // corpo grave: o peso da peça assentando na caixa
  function corpo(t, f0, f1, d, v, pan) {
    const g = ctx.createGain(), fim = perc(g, t, 0.003, d, v), o = osc('sine', f0, t, fim);
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d * 0.6);
    o.connect(g);
    const s = sopro(t, 0.08), lp = ctx.createBiquadFilter(), gn = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = rr(320, 520); lp.Q.value = 0.6;
    perc(gn, t, 0.002, 0.05, v * 0.5); s.connect(lp); lp.connect(gn);
    const mix = ctx.createGain(); g.connect(mix); gn.connect(mix);
    saida(mix, t, (pan || 0) * 0.5, busSfx, 0, 0.2);
  }
  // raspado/sopro curto: ruído com filtro que varre
  function varre(t, d, f0, f1, v, o) {
    o = o || {};
    const s = sopro(t, d + 0.02), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    bp.type = o.tipo || 'bandpass'; bp.Q.value = o.q || 1.6;
    bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * (o.at || 0.3)); g.gain.linearRampToValueAtTime(0, t + d);
    s.connect(bp); bp.connect(g); saida(g, t, o.pan, o.destino || busSfx, o.rev || 0, o.sala == null ? 0.25 : o.sala);
  }
  // sino de vidro (FM): a voz da melodia e dos avisos
  function sino(t, f, v, o) {
    o = o || {};
    if (f > 9000) f /= 2;
    const dur = (o.dur || clamp(3.4 * Math.pow(262 / f, 0.5), 0.8, 5.5)) * rr(0.92, 1.1);
    const g = ctx.createGain(), fim = perc(g, t, o.at || 0.004, dur, v * (o.amp || 0.3));
    const car = osc('sine', f, t, fim, rr(-3, 3)), mod = osc('sine', f * (o.razao || 2) * (1 + (R() - 0.5) * 0.002), t, fim), mg = ctx.createGain();
    const idx = f * (o.indice == null ? 0.5 + v * 1.1 : o.indice);
    mg.gain.setValueAtTime(idx, t); mg.gain.exponentialRampToValueAtTime(Math.max(0.01, idx * 0.07), t + Math.min(dur * 0.5, 0.5 + 0.4 * R()));
    mod.connect(mg); mg.connect(car.frequency); car.connect(g);
    // lampejo agudo no ataque
    const j = ctx.createGain(); g.connect(j);
    const fa = f * (o.agudo || 4.07); if (fa < 11000) { const g2 = ctx.createGain(), f2 = perc(g2, t, 0.002, dur * 0.22, v * (o.amp || 0.3) * 0.16); osc('sine', fa, t, f2).connect(g2); g2.connect(j); }
    saida(j, t, o.pan == null ? rr(-0.35, 0.35) : o.pan, o.destino || busMus, o.rev == null ? 0.4 : o.rev, 0, o.eco || 0);
  }

  /* ---------- efeitos ---------- */
  let harm = { centro: 2, modo: 'dorico' };
  const notaPeca = (id, oit) => { const i = Math.max(0, PECAS.indexOf(id)), p = PENTA[harm.modo]; return mtof(60 + (oit || 0) * 12 + harm.centro + p[i % 5] + 12 * Math.floor(i / 5)); };
  const notaEscala = (g, oit) => { const m = MODOS[harm.modo], k = ((g % 7) + 7) % 7; return mtof(12 * (oit + 1) + harm.centro + m[k] + 12 * Math.floor(g / 7)); };
  let ultIma = 0, recentes = [];
  const FX = {
    pegar(t, o) { varre(t, 0.07, rr(1500, 2100), rr(3000, 4200), 0.09, { pan: o.pan, q: 1.2 }); cristal(t + 0.012, notaPeca(o.id, 1) * 2, { v: 0.28, dur: 0.16, pan: o.pan, parciais: 3, sala: 0.2 }); },
    ima(t, o) { if (t - ultIma < 0.05) return; ultIma = t; cristal(t, notaPeca(o.id, 1) * 2, { v: 0.06, dur: 0.05, pan: o.pan, parciais: 2, sala: 0.1, rev: 0 }); },
    encaixar(t, o) {
      const f = notaPeca(o.id, 1), n = o.n || 0, v = o.leve ? 0.5 : 1;
      cristal(t, f, { v: 0.5 * v, dur: rr(0.22, 0.34), pan: o.pan, brilho: 0.8 + n * 0.5, rev: 0.1 + n * 0.08 });
      corpo(t + rr(0.001, 0.004), rr(150, 185), rr(78, 96), rr(0.09, 0.13), 0.5 * v, o.pan);
      if (R() < 0.6) cristal(t + rr(0.045, 0.085), f * esc([1, 1.5, 2]), { v: 0.1 * v, dur: 0.09, pan: o.pan, parciais: 2 });   // a peça assenta
    },
    voltar(t, o) { varre(t, rr(0.14, 0.2), rr(2200, 3000), rr(500, 760), 0.03, { pan: o.pan, tipo: 'lowpass', q: 0.8 }); corpo(t + 0.11, rr(120, 140), 80, 0.07, 0.2, o.pan); cristal(t + 0.115, rr(1500, 2100), { v: 0.1, dur: 0.06, pan: o.pan, parciais: 2 }); },
    girar(t, o) { varre(t, rr(0.08, 0.11), rr(800, 1100), rr(2400, 3200), 0.17, { pan: o.pan, q: 2 }); cristal(t + rr(0.075, 0.095), notaPeca(o.id, 2), { v: 0.22, dur: 0.07, pan: o.pan, parciais: 2 }); },
    espelhar(t, o) { varre(t, 0.06, rr(2600, 3200), rr(1100, 1400), 0.15, { pan: o.pan, q: 2 }); varre(t + 0.065, 0.07, rr(1100, 1400), rr(3000, 3600), 0.17, { pan: o.pan, q: 2 });
      const f = notaPeca(o.id, 2); cristal(t + 0.05, f, { v: 0.16, dur: 0.06, pan: o.pan, parciais: 2 }); cristal(t + rr(0.125, 0.14), f * 1.5, { v: 0.22, dur: 0.08, pan: o.pan, parciais: 2 }); },
    erro(t, o) { corpo(t, rr(118, 128), 84, 0.08, 0.36, o.pan); corpo(t + rr(0.085, 0.105), rr(100, 108), 72, 0.09, 0.3, o.pan); varre(t, 0.05, 700, 300, 0.05, { pan: o.pan, tipo: 'lowpass' }); },
    foco(t, o) { cristal(t, (o.id ? notaPeca(o.id, 1) : notaEscala(esc([0, 2, 4]), 5)) * 2, { v: 0.11, dur: 0.07, pan: o.pan, parciais: 2, sala: 0.15 }); },
    passo(t, o) { cristal(t, notaPeca(o.id, 1) * rr(1.98, 2.02), { v: 0.06, dur: 0.045, pan: o.pan, parciais: 2, sala: 0.1, rev: 0 }); },
    abrir(t) { varre(t, 0.2, rr(500, 650), rr(1900, 2400), 0.08, { q: 0.9, rev: 0.2 }); sino(t + 0.05, notaEscala(4, 5), 0.3, { destino: busSfx, amp: 0.36, dur: 0.7, rev: 0.3 }); },
    fechar(t) { varre(t, 0.18, rr(1900, 2400), rr(500, 650), 0.07, { q: 0.9, rev: 0.2 }); sino(t + 0.03, notaEscala(0, 5), 0.25, { destino: busSfx, amp: 0.36, dur: 0.6, rev: 0.3 }); },
    confirma(t) { const g = esc([0, 2, 4]); sino(t, notaEscala(g, 5), 0.4, { destino: busSfx, amp: 0.32, dur: 0.6, rev: 0.3 }); sino(t + rr(0.07, 0.09), notaEscala(g + 4, 5), 0.45, { destino: busSfx, amp: 0.32, dur: 0.9, rev: 0.35 }); },
    desfazer(t) { const g = ri(3, 5); sino(t, notaEscala(g + 2, 5), 0.3, { destino: busSfx, amp: 0.4, dur: 0.3, rev: 0.2 }); sino(t + 0.07, notaEscala(g, 5), 0.3, { destino: busSfx, amp: 0.4, dur: 0.45, rev: 0.2 }); varre(t, 0.12, 2400, 900, 0.07, { q: 1.4 }); },
    refazer(t) { const g = ri(3, 5); sino(t, notaEscala(g, 5), 0.3, { destino: busSfx, amp: 0.4, dur: 0.3, rev: 0.2 }); sino(t + 0.07, notaEscala(g + 2, 5), 0.3, { destino: busSfx, amp: 0.4, dur: 0.45, rev: 0.2 }); varre(t, 0.12, 900, 2400, 0.07, { q: 1.4 }); },
    dica(t, o) { const b = esc([0, 2, 4]); [0, 2, 4].forEach((g, i) => sino(t + i * rr(0.085, 0.11), notaEscala(b + g, 5), 0.4 + i * 0.08, { destino: busSfx, amp: 0.22, dur: 1.1, rev: 0.45, pan: (o.pan || 0) + (i - 1) * 0.2, razao: 3.01, indice: 0.7 }));
      cristal(t + 0.3, notaPeca(o.id || 'F', 1), { v: 0.3, dur: 0.28, pan: o.pan, rev: 0.15 }); corpo(t + 0.302, 160, 88, 0.1, 0.28, o.pan); },
    semSaida(t) { sino(t, notaEscala(1, 4), 0.42, { destino: busSfx, amp: 0.34, dur: 1.2, rev: 0.4, razao: 1.41, indice: 1.2 }); sino(t + rr(0.2, 0.26), notaEscala(0, 4) * 0.5, 0.42, { destino: busSfx, amp: 0.36, dur: 1.6, rev: 0.4, razao: 1.41, indice: 1 }); },
    recolher(t) { varre(t, 0.3, 2600, 600, 0.06, { tipo: 'lowpass', q: 0.7 }); const n = ri(4, 6); for (let i = 0; i < n; i++) cristal(t + 0.03 + i * rr(0.03, 0.06), rr(1400, 3200), { v: rr(0.06, 0.12), dur: 0.07, pan: rr(-0.6, 0.6), parciais: 2 }); corpo(t + 0.26, 130, 80, 0.08, 0.14, 0); },
    inicio(t, o) { const n = Math.min(12, o.total || 12); for (let i = 0; i < n; i++) cristal(t + 0.06 + i * 0.035 + rr(0, 0.012), notaPeca(PECAS[(i * 5) % 12], 1) * 2, { v: rr(0.08, 0.13), dur: 0.08, pan: rr(-0.6, 0.6), parciais: 2 }); },
    vitoria(t, o) {
      // cada cristal acende com a sua nota (subindo pela escala), depois o acorde abre e fica no ar
      const ids = o.ids || PECAS.split(''), n = ids.length, p = PENTA[harm.modo];
      for (let i = 0; i < n; i++) {
        const m = 60 + harm.centro + p[i % 5] + 12 * Math.floor(i / 5) + (n <= 5 ? 12 : 0), ti = t + 0.09 + i * 0.095 + rr(-0.006, 0.006);
        sino(ti, mtof(m), 0.5 + 0.3 * i / n, { destino: busSfx, amp: 0.2, dur: 1.6, rev: 0.5, pan: -0.6 + 1.2 * i / Math.max(1, n - 1), razao: 3.01, indice: 0.8 });
        cristal(ti, mtof(m + 12), { v: 0.1, dur: 0.1, pan: -0.6 + 1.2 * i / Math.max(1, n - 1), parciais: 2 });
      }
      const tc = t + 0.09 + n * 0.095 + 0.12, maior = harm.modo === 'lidio' || harm.modo === 'mixo';
      const acorde = maior ? [-12, 0, 7, 14, 16, 21] : [-12, 0, 7, 14, 15, 22];
      acorde.forEach((s, i) => sino(tc + i * 0.028, mtof(60 + harm.centro + s), 0.6, { destino: busSfx, amp: i ? 0.17 : 0.24, dur: 5.5 - i * 0.3, rev: 0.65, pan: (i - 2.5) * 0.22, razao: i ? 2 : 1, indice: 0.9, at: 0.012 }));
      corpo(tc, mtof(36 + harm.centro) * 1.5, mtof(36 + harm.centro), 0.5, 0.3, 0);
      varre(tc - 0.25, 0.3, 600, 5200, 0.05, { q: 0.7, rev: 0.4 });
      for (let i = 0; i < 9; i++) sino(tc + 0.25 + i * rr(0.14, 0.26), mtof(84 + harm.centro + esc(p) + esc([0, 12])), rr(0.2, 0.4), { destino: busSfx, amp: 0.085, dur: 1.4, rev: 0.8, razao: 3.5, indice: 0.5 });
    }
  };
  const LEVES = { ima: 1, passo: 1, foco: 1 };
  function fx(nome, o) {
    const f = FX[nome]; if (!f) return;
    const t = (o && o.em != null ? o.em : ctx.currentTime) + 0.004;
    recentes = recentes.filter(x => x > t - 0.3);
    if (LEVES[nome] && recentes.length > 12) return;      // som de pouca importância não entra quando já há muita coisa
    recentes.push(t);
    f(t, o || {});
  }

  /* ---------- trilha ----------
     Peça generativa em compasso de 5: seções curtas (frase, constelação, halo, fundo, solo) separadas por silêncio.
     Um motivo de cinco notas por "mundo" (tom + modo); a cada 5–7 seções a música muda de mundo. */
  const mus = { cena: 'menu', prog: 0, cursor: 0, fila: [], nSec: 0, ult: '', mundo: null, ativa: true, pausaAte: 0 };
  function novoMundo(primeiro) {
    const ant = mus.mundo;
    const modo = primeiro ? 'dorico' : esc(Object.keys(MODOS).filter(m => !ant || m !== ant.modo));
    const centro = primeiro ? 2 : (ant.centro + esc([3, 4, 5, 7, 8, 9])) % 12;
    const bpm = rr(54, 66);
    mus.mundo = { modo, centro, bpm, motivo: novoMotivo(), restam: ri(5, 7), reg: esc([4, 4, 5]) };
    harm = { centro, modo };
    eco.delayTime.setValueAtTime(clamp(60 / bpm * 0.75, 0.2, 1.9), Math.max(ctx.currentTime, mus.cursor));
  }
  // motivo: cinco notas, passos pequenos e um salto, ritmo somando um compasso (10 colcheias)
  function novoMotivo() {
    const ritmo = esc([[3, 2, 2, 1, 2], [2, 1, 2, 3, 2], [1, 2, 2, 2, 3], [2, 2, 1, 1, 4], [3, 1, 1, 2, 3], [1, 1, 3, 2, 3]]).slice();
    const g = [esc([0, 2, 4])]; let salto = false;
    for (let i = 1; i < 5; i++) { let d = esc([-2, -1, -1, 1, 1, 2]); if (!salto && R() < 0.3) { d = esc([-4, 3, 4]); salto = true; } else if (salto && i > 1 && Math.abs(g[i - 1] - g[i - 2]) > 2) d = g[i - 1] > g[i - 2] ? -1 : 1; g.push(clamp(g[i - 1] + d, -3, 9)); }
    g[4] = [0, 2, 4, 7][[0, 2, 4, 7].map(x => Math.abs(x - g[4])).reduce((b, x, i, a) => x < a[b] ? i : b, 0)];   // termina numa nota do acorde
    return g.map((x, i) => ({ g: x, d: ritmo[i] }));
  }
  function varia(m, tipo) {
    switch (tipo) {
      case 'sobe': return m.map(n => ({ g: n.g + 2, d: n.d }));
      case 'desce': return m.map(n => ({ g: n.g - 1, d: n.d }));
      case 'inverte': return m.map(n => ({ g: 2 * m[0].g - n.g, d: n.d }));
      case 'retro': return m.slice().reverse().map((n, i) => ({ g: n.g, d: m[i].d }));
      case 'cauda': return m.slice(2).map((n, i) => ({ g: n.g, d: i === 2 ? 5 : n.d }));
      case 'largo': return m.slice(0, 3).map(n => ({ g: n.g, d: n.d * 2 }));
      default: return m;
    }
  }
  const grau = (g, oit) => { const W = mus.mundo, m = MODOS[W.modo], k = ((g % 7) + 7) % 7; return 12 * (oit + 1) + W.centro + m[k] + 12 * Math.floor(g / 7); };
  const acorde = r => [r, r + 4, r + 2 + 7, r + 6 + 7, r + 1 + 14];    // fundamental, 5ª, 3ª, 7ª e 9ª abertas

  // --- vozes da música ---
  function pad(t, graus, dur, v) {
    const at = rr(1.8, 3.2), rel = rr(3, 4.5), n = graus.length;
    graus.forEach((gr, i) => {
      const f = mtof(grau(gr, 3)), g = ctx.createGain(), lp = ctx.createBiquadFilter(), fim = t + dur + rel + 0.05, pico = v * 0.05 * (i === 0 ? 1.2 : 1) * rr(0.8, 1.1);
      lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.setValueAtTime(rr(380, 520), t); lp.frequency.linearRampToValueAtTime(rr(1100, 1900), t + at + dur * 0.5); lp.frequency.linearRampToValueAtTime(420, fim);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pico, t + at); g.gain.setValueAtTime(pico, t + Math.max(at, dur)); g.gain.exponentialRampToValueAtTime(pico * 1e-4, fim - 0.03); g.gain.setValueAtTime(0, fim - 0.02);
      osc('triangle', f, t, fim, rr(-7, -3)).connect(lp); osc('sine', f, t, fim, rr(3, 7)).connect(lp);
      const o3 = osc('sine', f * 2, t, fim, rr(-4, 4)), g3 = ctx.createGain(); g3.gain.value = 0.22; o3.connect(g3); g3.connect(lp);
      // respiração lenta, diferente em cada nota (o acorde nunca fica parado)
      const lfo = osc('sine', rr(0.11, 0.31), t, fim), gl = ctx.createGain(), trem = ctx.createGain(); gl.gain.value = rr(0.12, 0.25); lfo.connect(gl); gl.connect(trem.gain);
      lp.connect(trem); trem.connect(g); saida(g, t, n > 1 ? -0.5 + i / (n - 1) : 0, busMus, 0.5);
    });
  }
  function baixo(t, gr, v, dur) {
    let f = mtof(grau(gr, 2)); while (f > 112) f /= 2;
    const g = ctx.createGain(), d = dur || rr(3, 4.2), fim = t + d + 0.1;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.26, t + 0.035); g.gain.exponentialRampToValueAtTime(v * 0.26 * 1e-4, t + d); g.gain.setValueAtTime(0, t + d + 0.01);
    osc('sine', f, t, fim).connect(g);
    const lp = ctx.createBiquadFilter(), g2 = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 420; g2.gain.value = 0.5; osc('triangle', f, t, fim, 3).connect(lp); lp.connect(g2); g2.connect(g);
    saida(g, t, 0, busMus, 0.12);
  }
  function pluck(t, midi, v, pan) {
    const f = mtof(midi), g = ctx.createGain(), lp = ctx.createBiquadFilter(), fim = perc(g, t, 0.004, rr(0.45, 0.7), v * 0.11);
    lp.type = 'lowpass'; lp.Q.value = 1.2; lp.frequency.setValueAtTime(Math.min(9000, f * rr(5, 7)), t); lp.frequency.exponentialRampToValueAtTime(f * 1.3, t + rr(0.1, 0.16));
    osc('triangle', f, t, fim, rr(-4, 4)).connect(lp); const os = osc('sawtooth', f, t, fim, rr(-4, 4)), gs = ctx.createGain(); gs.gain.value = 0.3; os.connect(gs); gs.connect(lp);
    lp.connect(g); saida(g, t, pan, busMus, 0.22, 0, 0.3);
  }
  function pulso(t, v) { const g = ctx.createGain(), fim = perc(g, t, 0.006, 0.22, v * 0.17), o = osc('sine', 82, t, fim); o.frequency.setValueAtTime(rr(80, 88), t); o.frequency.exponentialRampToValueAtTime(48, t + 0.14); o.connect(g); saida(g, t, 0, busMus, 0.08); }
  function cintila(t, v) { const p = PENTA[mus.mundo.modo]; sino(t, mtof(84 + mus.mundo.centro + esc(p) + esc([0, 0, 12])), v, { amp: 0.07, dur: rr(1, 1.8), rev: 0.8, razao: 3.5, indice: 0.45, pan: rr(-0.8, 0.8) }); }
  function vento(t, dur, v) {
    const s = sopro(t, dur + 0.05), bp = ctx.createBiquadFilter(), g = ctx.createGain(), f0 = rr(260, 420);
    bp.type = 'bandpass'; bp.Q.value = rr(0.8, 1.6); bp.frequency.setValueAtTime(f0, t); bp.frequency.linearRampToValueAtTime(f0 * rr(1.8, 2.8), t + dur * rr(0.4, 0.6)); bp.frequency.linearRampToValueAtTime(f0 * 1.1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.05, t + dur * 0.45); g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(bp); bp.connect(g);
    const fim = saida(g, t, rr(-0.5, 0.5), busMus, 0.3);
    if (fim.pan) fim.pan.linearRampToValueAtTime(rr(-0.6, 0.6), t + dur);
  }
  // toca um motivo; devolve quantas colcheias gastou
  function frase(t, mot, base, oit, v, c8, o) {
    let x = 0; o = o || {};
    if (oit >= 4) { const top = Math.max(...mot.map(n => grau(base + n.g, oit))); if (top > 88) oit--; else if (top < 62) oit++; }
    mot.forEach((n, i) => {
      const tn = t + x * c8 + rr(-0.012, 0.018) * (i ? 1 : 0), ult = i === mot.length - 1;
      sino(tn, mtof(grau(base + n.g, oit)), v * (ult ? 0.85 : rr(0.8, 1.05)) * (i === 0 ? 1.08 : 1), { razao: o.razao, indice: o.indice, eco: o.eco, amp: o.amp, dur: ult ? undefined : Math.max(1.2, n.d * c8 * 2.2) });
      x += n.d;
    });
    return x;
  }

  // --- planejamento: cada seção devolve uma lista de compassos (funções que agendam a partir de t) ---
  function secao(tipo) {
    const W = mus.mundo, c8 = 60 / W.bpm / 2, comp = c8 * 10, pr = esc(PROGS[W.modo]), M = W.motivo, P = mus.prog, menu = mus.cena === 'menu';
    const V = menu ? 0.8 : 0.9 + P * 0.15, cs = [];
    const timbre = esc([{ razao: 2, indice: undefined }, { razao: 1, indice: 1.1 }, { razao: 3.01, indice: 0.55 }]);
    if (tipo === 'frase') {
      const n = esc([6, 8]), vars = ['', 'pausa', esc(['sobe', 'inverte']), 'pausa', 'sobe', esc(['retro', 'cauda']), 'largo', 'pausa'];
      for (let i = 0; i < n; i++) cs.push(t => {
        const r = pr[(i >> 1) % 4];
        if (i % 2 === 0) { if (R() < 0.75) pad(t, acorde(r).slice(0, R() < 0.5 ? 3 : 4), comp * rr(1.1, 1.6), V * 0.9); if (R() < 0.65) baixo(t + rr(0, 0.03), r, V * 0.8); }
        const vr = vars[i];
        if (vr === 'pausa') { if (R() < 0.45) sino(t + c8 * ri(2, 5), mtof(grau(r + esc([0, 2, 4]), W.reg)), V * 0.45, timbre); }
        else frase(t + (i ? c8 * esc([0, 0, 1]) : 0), varia(M, vr), r, W.reg, V * (i === 4 ? 0.72 : 0.6), c8, timbre);
        if (R() < 0.3) cintila(t + rr(0.2, comp * 0.9), 0.3);
      });
    } else if (tipo === 'constelacao') {
      const n = esc([8, 10]), mask = esc([[1, 0, 1, 1, 0, 1, 0, 1, 1, 0], [1, 1, 0, 1, 0, 1, 1, 0, 1, 0], [1, 0, 0, 1, 1, 0, 1, 0, 1, 1]]), temPulso = R() < 0.5 && !menu, oit = esc([4, 4, 5]);
      let padrao = [0, 2, 4, 6, 8].map(k => [0, 4, 2 + 7, 1 + 7, 4 + 7][k / 2]), k = ri(0, 4);
      for (let i = 0; i < n; i++) cs.push(t => {
        const r = pr[(i >> 1) % 4], env = Math.min(1, (i + 0.5) / 2.5, (n - i - 0.2) / 2.2);
        if (i % 2 === 0) { if (i && R() < 0.6) padrao[ri(0, 4)] = esc([0, 2, 4, 6, 8, 9, 11]); if (R() < 0.8) baixo(t, r, V * 0.75 * env); if (R() < 0.35) pad(t, acorde(r).slice(1, 4), comp * 1.2, V * 0.55); }
        for (let e = 0; e < 10; e++) { if (!mask[e]) { k += R() < 0.15 ? 1 : 0; continue; } const ac = e === 0 || e === 6 ? 1 : 0.72;
          pluck(t + e * c8 + rr(-0.006, 0.008), grau(r + padrao[k % 5], oit), V * env * ac * rr(0.85, 1.05), ((k % 5) - 2) * 0.22); k++; }
        if (temPulso && i > 0 && i < n - 1) { pulso(t, V * env); pulso(t + 6 * c8, V * env * 0.7); }
        if (i >= 3 && i % 2 === 1 && i < n - 1) frase(t + c8 * 2, varia(M, esc(['cauda', 'largo'])), r, W.reg + 1, V * 0.4, c8, { razao: 3.01, indice: 0.5 });
      });
    } else if (tipo === 'halo') {
      const n = esc([4, 6]);
      for (let i = 0; i < n; i++) cs.push(t => {
        const r = pr[(i >> 1) % 4];
        if (i % 2 === 0) { pad(t + rr(0, 0.6), acorde(r).slice(0, 4), comp * rr(1.0, 1.4), V); if (R() < 0.3) baixo(t + rr(0.5, 2), r, V * 0.6); if (i === 0 && R() < 0.5) vento(t, comp * rr(1.4, 2), V); }
        const nc = ri(1, 4); for (let j = 0; j < nc; j++) cintila(t + rr(0.4, comp), rr(0.25, 0.45));
        if (i === n - 1 && R() < 0.6) frase(t + c8, varia(M, 'cauda'), r, W.reg, V * 0.42, c8, timbre);
      });
    } else if (tipo === 'fundo') {
      const n = esc([4, 6]);
      for (let i = 0; i < n; i++) cs.push(t => {
        const r = pr[(i >> 1) % 4];
        if (i % 2 === 0) { frase(t, varia(M, 'largo'), r, 2, V * 0.55, c8, { razao: 1, indice: 0.8, amp: 0.27 }); if (i === 0 && R() < 0.5) vento(t + 1, comp * 1.6, V * 0.8); }
        else if (R() < 0.7) baixo(t + c8 * esc([0, 2, 5]), r, V * 0.7);
        if (R() < 0.6) { const tt = t + c8 * ri(3, 8), g0 = r + esc([2, 4, 6]); sino(tt, mtof(grau(g0, 5)), V * 0.32, { razao: 3.01, indice: 0.5 }); sino(tt + rr(0.02, 0.05), mtof(grau(g0 + 3, 5)), V * 0.28, { razao: 3.01, indice: 0.5 }); }
      });
    } else if (tipo === 'solo') {
      const n = esc([3, 4, 5]), vs = ['', 'pausa', esc(['inverte', 'desce', 'sobe']), 'pausa', 'cauda'];
      for (let i = 0; i < n; i++) cs.push(t => {
        if (vs[i] === 'pausa') { if (R() < 0.85) sino(t + c8 * ri(1, 4), mtof(grau(pr[0] + esc([0, 4, 7]), W.reg - 1)), V * 0.4, timbre); if (R() < 0.4) cintila(t + rr(1.5, comp - 1), 0.3); return; }
        frase(t + rr(0, c8), varia(M, vs[i]), pr[0], W.reg, V * 0.62, c8 * rr(1.05, 1.25), Object.assign({ eco: 0.25 }, timbre));
      });
    } else { // silêncio: só a cauda do que veio antes
      cs.push(t => { if (R() < 0.5) cintila(t + rr(1, comp), 0.25); });
    }
    return cs.map(f => ({ f, dur: comp }));
  }
  function proximaSecao() {
    if (!mus.mundo || mus.mundo.restam-- <= 0) novoMundo(!mus.mundo);
    const P = mus.prog, menu = mus.cena === 'menu';
    const pesos = menu ? { halo: 3, solo: 3, frase: 2, fundo: 1, constelacao: 0.3 } : { frase: 3, constelacao: 1 + 3 * P, halo: 2, fundo: 1.5, solo: 1.5 };
    if (mus.nSec === 0) { pesos.constelacao = 0; pesos.fundo = 0; }
    delete pesos[mus.ult];
    let tot = 0; for (const k in pesos) tot += pesos[k]; let x = R() * tot, tipo = 'halo';
    for (const k in pesos) { x -= pesos[k]; if (x <= 0) { tipo = k; break; } }
    mus.ult = tipo; mus.nSec++;
    const c8 = 60 / mus.mundo.bpm / 2;
    // respiro entre seções: de meio compasso a quase dois, em silêncio
    const resp = { f: () => {}, dur: c8 * 10 * (tipo === 'constelacao' ? rr(0.25, 0.6) : rr(0.15, 0.7)) };
    mus.fila.push(...secao(tipo), resp);
  }
  function avanca(ate) {
    if (!mus.ativa) return;
    if (mus.cursor < ctx.currentTime) mus.cursor = ctx.currentTime + 0.25;
    while (mus.cursor < ate) {
      if (mus.cursor < mus.pausaAte) { mus.cursor = mus.pausaAte; continue; }
      if (!mus.fila.length) proximaSecao();
      const c = mus.fila.shift(); c.f(mus.cursor); mus.cursor += c.dur;
    }
  }
  const musica = {
    avanca,
    cena(c) {
      const t = ctx.currentTime;
      if (c === 'vitoria') {    // a música se cala para a vitória soar e volta com um halo
        for (const d of [duck, duckRev]) { d.gain.cancelScheduledValues(t); d.gain.setValueAtTime(d.gain.value, t); d.gain.linearRampToValueAtTime(0, t + 0.5);
          d.gain.setValueAtTime(0, t + 6.5); d.gain.linearRampToValueAtTime(1, t + 8); }
        mus.fila = []; mus.pausaAte = t + 7; mus.cursor = Math.max(mus.cursor, t); mus.ult = 'frase'; mus.fila.push(...secaoSegura('halo'));
        return;
      }
      if (c !== mus.cena) { mus.cena = c; if (mus.fila.length > 3) mus.fila.length = 3; }
    },
    progresso(p) { mus.prog = clamp(p, 0, 1); },
    estado: () => ({ modo: harm.modo, centro: harm.centro, bpm: mus.mundo && mus.mundo.bpm, cursor: mus.cursor, sec: mus.ult })
  };
  function secaoSegura(tipo) { if (!mus.mundo) novoMundo(true); return secao(tipo); }

  return {
    ctx, fx, musica, FX,
    vol(q, v) { const g = q === 'mus' ? busMus : busSfx, alvo = (q === 'mus' ? NIVEL_MUS : NIVEL_SFX) * v * v * 1.6; g.gain.setTargetAtTime(alvo, ctx.currentTime, 0.05); },
    nos: { limit, busMus, busSfx, soma, pos }
  };
}

/* ---------- fachada usada pelo jogo ---------- */
let ctx = null, motor = null, relogio = null, pausado = false;
const est = { mus: 0.7, sfx: 0.8, mudo: false, cena: 'menu', prog: 0 };
function aplica() { if (!motor) return; motor.vol('mus', est.mudo ? 0 : est.mus); motor.vol('sfx', est.mudo ? 0 : est.sfx); }
const Som = {
  gesto() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return; } }
      motor = criaMotor(ctx, { leve: document.body.classList.contains('leve') });
      aplica(); motor.musica.cena(est.cena); motor.musica.progresso(est.prog);
      relogio = setInterval(() => { if (ctx.state === 'running' && !pausado) motor.musica.avanca(ctx.currentTime + 1.5); }, 250);
    }
    if (ctx.state === 'suspended' && !pausado) ctx.resume().catch(() => {});
  },
  fx(nome, o) { if (!motor || est.mudo || est.sfx <= 0 || ctx.state !== 'running') return; try { motor.fx(nome, o || {}); } catch (e) {} },
  vol(q, v) { est[q] = v; aplica(); },
  mudo(b) { est.mudo = !!b; aplica(); },
  pausa(b) { pausado = !!b; if (!ctx) return; if (b) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); },
  musica: {
    cena(c) { if (c !== 'vitoria') est.cena = c; if (motor) motor.musica.cena(c); },
    progresso(p) { est.prog = p; if (motor) motor.musica.progresso(p); }
  },
  get motor() { return motor; }
};
window.SomPento = Som;
window.SomPentoMotor = criaMotor;
})();
