/* Super Trunfo das Mitologias — som: efeitos em camadas e trilha generativa, tudo sintetizado (Web Audio), sem arquivos.
   criaMotorTrunfo(ctx, {cor}) monta o grafo em qualquer contexto (o OfflineAudioContext dos testes usa o mesmo código).
   Cada mitologia tem a sua "cor": tônica, escala, cordas, sopro e percussão próprios (CORES).
   Regras: nada toca antes de um gesto; nenhum som sai duas vezes igual; envelopes sem estalo; limitador no fim;
   a trilha é feita de seções curtas separadas por silêncio (não há nota pedal constante). */
(function () {
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

/* harm = amplitudes dos harmônicos (1º, 2º, 3º…) do timbre */
const H = {
  lira:   [1, .55, .32, .22, .12, .09, .05, .04, .02],
  harpa:  [1, .38, .2, .09, .06, .03, .02],
  citara: [1, .7, .45, .3, .22, .14, .1, .07, .05, .03],
  viola:  [1, .85, .6, .34, .3, .16, .14, .08, .06, .04, .03],
  sitar:  [1, .8, .7, .62, .5, .42, .36, .3, .24, .2, .16, .12, .1, .08, .06, .05],
  flauta: [1, .16, .05, .02],
  ocarina:[1, .05, .015],
  palheta:[1, .12, .52, .1, .3, .07, .16, .04, .08],
  trompa: [1, .62, .42, .3, .2, .14, .1, .07, .05, .03],
  arco:   [1, .5, .34, .25, .2, .16, .13, .1, .08, .06, .05, .04],
  bansuri:[1, .28, .1, .04, .02],
  pad:    [1, .22, .1, .03],
};
const CORES = {
  /* Grega: lira e aulo; modo dórico grego (o frígio de hoje), em mi */
  grega: { raiz: 52, escala: [0, 1, 3, 5, 7, 8, 10], bpm: 66,
    corda: { harm: H.lira, brilho: 7, corpo: 1.8, dec: 1.5 },
    sopro: { harm: H.palheta, ar: .05, ataque: .05, vib: 9, scoop: 18, brilho: 5 },
    grave: { f: 82, dur: .5, pele: .5 }, agudo: 'quadro', chocalho: { f: 5200, dur: .05, metal: 0 },
    pulsos: ['g..a..a.', 'g..a.ga.', 'g.a.g.a.a'], pesos: { frase: 4, resposta: 2, dueto: 2, pulso: 1.5, acorde: 2 } },
  /* Egípcia: harpa de arco, flauta de bambu e sistro; pentatônica suspensa, em ré */
  egipcia: { raiz: 50, escala: [0, 2, 5, 7, 10], bpm: 60,
    corda: { harm: H.harpa, brilho: 5, corpo: 1.5, dec: 2.2 },
    sopro: { harm: H.flauta, ar: .16, ataque: .09, vib: 7, scoop: 25, brilho: 6, oitava: 1 },
    grave: { f: 74, dur: .6, pele: .35 }, agudo: 'quadro', chocalho: { f: 6400, dur: .09, metal: 1 },
    pulsos: ['g..c..c.', 'g.c...c.', 'g..c.g.c'], pesos: { frase: 4, resposta: 3, dueto: 2, pulso: 1.2, acorde: 2.5 } },
  /* Romana: cítara, corno de bronze e tímpano; mixolídio, em sol */
  romana: { raiz: 55, escala: [0, 2, 4, 5, 7, 9, 10], bpm: 72,
    corda: { harm: H.citara, brilho: 7, corpo: 2, dec: 1.3 },
    sopro: { harm: H.trompa, ar: .025, ataque: .08, vib: 4, scoop: 10, brilho: 4.5, metal: 1 },
    grave: { f: 70, dur: .7, pele: .3 }, agudo: 'quadro', chocalho: { f: 4800, dur: .05, metal: 1 },
    pulsos: ['g...g.a.', 'g..ag...', 'g.a.g.aa'], pesos: { frase: 3, resposta: 3, dueto: 2.5, pulso: 1.8, acorde: 2 } },
  /* Brasileira e indígena: viola de dez cordas, pífano e maracá; escala nordestina (lídio com sétima menor), em ré */
  brasileira: { raiz: 50, escala: [0, 2, 4, 6, 7, 9, 10], bpm: 76,
    corda: { harm: H.viola, brilho: 8, corpo: 2.2, dec: 1.2, dupla: 7, oitava: .3 },
    sopro: { harm: H.flauta, ar: .2, ataque: .04, vib: 10, scoop: 30, brilho: 7, oitava: 1 },
    grave: { f: 92, dur: .4, pele: .6 }, agudo: 'madeira', chocalho: { f: 7200, dur: .07, metal: 0 },
    pulsos: ['g.cc.cgc', 'g.c.c.cc', 'gc.cg.c.'], pesos: { frase: 4, resposta: 2, dueto: 2.5, pulso: 2, acorde: 1.5 } },
  /* Asteca e maia: flauta de barro, huehuetl, teponaztli e ayoyotes; pentatônica menor, em lá */
  'asteca-maia': { raiz: 57, escala: [0, 3, 5, 7, 10], bpm: 63,
    corda: { harm: H.harpa, brilho: 3.5, corpo: 1.3, dec: .7 },          // aqui a "corda" é madeira afinada (marimba de troncos)
    sopro: { harm: H.ocarina, ar: .22, ataque: .05, vib: 5, scoop: 45, brilho: 5, oitava: 1 },
    grave: { f: 62, dur: .8, pele: .25 }, agudo: 'madeira', chocalho: { f: 5600, dur: .12, metal: 0 },
    pulsos: ['g..a.a..', 'g.a..ga.', 'g...a.ac'], pesos: { frase: 2.5, resposta: 4, dueto: 2, pulso: 2.2, acorde: 2 }, solista: 'sopro' },
  /* Nórdica: lira de arco (tagelharpa), trompa de chifre e tambor de moldura; eólio, em ré */
  nordica: { raiz: 50, escala: [0, 2, 3, 5, 7, 8, 10], bpm: 58,
    corda: { harm: H.lira, brilho: 5, corpo: 1.5, dec: 1.9 },
    sopro: { harm: H.arco, ar: .035, ataque: .16, vib: 6, scoop: 8, brilho: 3.2, solta: .3 },
    grave: { f: 58, dur: .9, pele: .45 }, agudo: 'quadro', chocalho: null,
    pulsos: ['g.....a.', 'g...g...', 'g..a..g.'], pesos: { frase: 3, resposta: 3.5, dueto: 2, pulso: 1.5, acorde: 3 } },
  /* Hindu: sitar, bansuri e tabla; raga Yaman (o lídio), em dó sustenido */
  hindu: { raiz: 49, escala: [0, 2, 4, 6, 7, 9, 11], bpm: 69,
    corda: { harm: H.sitar, brilho: 10, corpo: 3, dec: 1.7, bend: 60, simpatica: .5 },
    sopro: { harm: H.bansuri, ar: .14, ataque: .07, vib: 12, scoop: 55, brilho: 6, oitava: 1 },
    grave: { f: 78, dur: .45, pele: .1, sobe: 1 }, agudo: 'tabla', chocalho: { f: 7800, dur: .3, metal: 2 },
    pulsos: ['g.aa.ag.a.a.', 'g..a.a.ga.aa', 'ga.a..g.aa.a'], pesos: { frase: 4, resposta: 2.5, dueto: 3, pulso: 2, acorde: 1.5 } },
};

function criaMotor(ctx, op) {
  op = op || {};
  const COR = CORES[op.cor] || CORES.grega;
  const R = op.rnd || Math.random;
  const rr = (a, b) => a + R() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1)), esc = l => l[Math.floor(R() * l.length)];
  const sr = ctx.sampleRate;

  /* ---------- grafo ---------- */
  const soma = ctx.createGain();
  const passaAlta = ctx.createBiquadFilter(); passaAlta.type = 'highpass'; passaAlta.frequency.value = 30; passaAlta.Q.value = 0.7;
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -8; limit.knee.value = 4; limit.ratio.value = 14; limit.attack.value = 0.002; limit.release.value = 0.2;
  const pos = ctx.createGain(); pos.gain.value = op.posGanho || 0.65;      // desfaz o ganho de compensação do compressor (medido nos testes)
  const teto = ctx.createWaveShaper();                                   // rede de segurança: nunca passa de ±0,98
  { const n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.75 ? a : 0.75 + 0.23 * Math.tanh((a - 0.75) / 0.23)); } teto.curve = c; teto.oversample = '2x'; }
  soma.connect(passaAlta); passaAlta.connect(limit); limit.connect(pos); pos.connect(teto); teto.connect(op.destino || ctx.destination);
  const busMus = ctx.createGain(), busSfx = ctx.createGain(), duck = ctx.createGain();
  busMus.connect(duck); duck.connect(soma); busSfx.connect(soma);
  const NIVEL_MUS = 1.6, NIVEL_SFX = 1.25;
  let volMus = op.volMus == null ? 0.6 : op.volMus, volSfx = op.volSfx == null ? 0.8 : op.volSfx, mudo = false;
  const curva = v => Math.pow(v, 1.5);   // o controle deslizante anda mais perto de como se ouve
  busMus.gain.value = NIVEL_MUS * curva(volMus); busSfx.gain.value = NIVEL_SFX * curva(volSfx);

  // sala grande (templo, salão) e sala pequena (a mesa de jogo)
  function impulso(seg, escuro, cedo) {
    const n = Math.floor(seg * sr), buf = ctx.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let y = 0, y2 = 0;
      const pre = Math.floor(0.014 * sr);
      for (let i = pre; i < n; i++) {
        const t = i / n, a = clamp(0.5 * Math.pow(1 - t, escuro) + 0.03, 0.02, 0.9);
        y += a * ((R() * 2 - 1) - y); y2 += 0.6 * (y - y2);
        d[i] = y2 * Math.pow(10, -3 * t) * (i - pre < 0.01 * sr ? (i - pre) / (0.01 * sr) : 1);
      }
      for (let k = 0; k < cedo; k++) { const i = pre + Math.floor(rr(0.004, 0.07) * sr); if (i < n) d[i] += (R() < 0.5 ? -1 : 1) * rr(0.15, 0.3) * (1 - k / (cedo + 2)); }
    }
    return buf;
  }
  const rev = ctx.createConvolver(); rev.buffer = impulso(2.6, 2.4, 6);
  const revIn = ctx.createGain(), revOut = ctx.createGain(); revOut.gain.value = 0.5;
  const revCorta = ctx.createBiquadFilter(); revCorta.type = 'highpass'; revCorta.frequency.value = 200;
  revIn.connect(revCorta); revCorta.connect(rev); rev.connect(revOut);
  // o retorno da sala volta para o barramento de quem mandou (assim o volume de cada um vale também para a sua cauda)
  const revMus = ctx.createGain(), revSfx = ctx.createGain(); revMus.connect(revIn); revSfx.connect(revIn);
  revOut.connect(soma);
  revMus.gain.value = curva(volMus) * NIVEL_MUS; revSfx.gain.value = curva(volSfx) * NIVEL_SFX;
  const sala = ctx.createConvolver(); sala.buffer = impulso(0.34, 3.6, 9);
  const salaIn = ctx.createGain(), salaOut = ctx.createGain(); salaOut.gain.value = 0.5;
  salaIn.connect(sala); sala.connect(salaOut); salaOut.connect(busSfx);

  const ruido = ctx.createBuffer(1, 2 * sr, sr); { const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; }
  const ondas = {};
  function onda(harm) {
    const k = harm.join(','); if (ondas[k]) return ondas[k];
    const n = harm.length + 1, re = new Float32Array(n), im = new Float32Array(n);
    harm.forEach((a, i) => { im[i + 1] = a; });
    return (ondas[k] = ctx.createPeriodicWave(re, im));
  }

  /* ---------- tijolos ---------- */
  // mus = true manda para o barramento da música; sala grande (rv) e pequena (sl) são mandadas
  function saida(no, pan, mus, rv, sl) {
    let fim = no;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(pan || 0, -1, 1); no.connect(p); fim = p; }
    fim.connect(mus ? busMus : busSfx);
    if (rv) { const g = ctx.createGain(); g.gain.value = rv; fim.connect(g); g.connect(mus ? revMus : revSfx); }
    if (sl) { const g = ctx.createGain(); g.gain.value = sl; fim.connect(g); g.connect(salaIn); }
    return fim;
  }
  // envelope percussivo: sobe em `a`, cai exponencialmente até -80 dB em `d`
  function perc(g, t, a, d, pico) {
    g.gain.value = 0;   // antes do primeiro evento vale o valor do nó: sem isto, um oscilador que começa antes do envelope vaza a toda
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pico, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(1e-5, pico * 1e-4), t + a + d); g.gain.linearRampToValueAtTime(0, t + a + d + 0.004);
    return t + a + d + 0.012;
  }
  function osc(tipo, f, t, fim, det) { const o = ctx.createOscillator(); if (typeof tipo === 'string') o.type = tipo; else o.setPeriodicWave(tipo); o.frequency.value = f; if (det) o.detune.value = det; o.start(t); o.stop(fim); return o; }
  function sopra(t, dur) { const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true; s.start(t, R() * 1.9); s.stop(t + dur); return s; }
  function filtro(tipo, f, q) { const b = ctx.createBiquadFilter(); b.type = tipo; b.frequency.value = clamp(f, 20, sr * 0.45); b.Q.value = q == null ? 0.7 : q; return b; }

  /* corda dedilhada: onda própria do instrumento, filtro que fecha depressa (o brilho do ataque), ruído de unha */
  function corda(t, f, o) {
    o = o || {};
    const c = o.timbre || COR.corda, v = o.v == null ? 1 : o.v;
    const dec = (c.dec || 1.2) * (o.dur || 1) * clamp(Math.pow(220 / f, 0.4), 0.45, 1.7) * rr(0.9, 1.12);
    const g = ctx.createGain(), fim = perc(g, t, 0.0025, dec, v * 0.42);
    const lp = filtro('lowpass', f * c.brilho * (0.6 + 0.5 * v), 0.9);
    lp.frequency.setValueAtTime(lp.frequency.value, t);
    lp.frequency.exponentialRampToValueAtTime(clamp(f * c.corpo, 60, sr * 0.45), t + Math.min(0.5, dec * 0.3));
    const w = onda(c.harm);
    const voz = (freq, det, ganho) => {
      if (freq > sr * 0.2) return;
      const o1 = osc(w, freq, t, fim, det);
      if (c.bend) { o1.detune.setValueAtTime(det - c.bend * rr(0.3, 1), t); o1.detune.linearRampToValueAtTime(det, t + rr(0.06, 0.13)); }
      const gg = ctx.createGain(); gg.gain.value = ganho; o1.connect(gg); gg.connect(lp);
    };
    voz(f, rr(-3, 3), 1);
    if (c.dupla) voz(f, c.dupla * rr(0.7, 1.2), 0.75);
    if (c.oitava) voz(f * 2, rr(-4, 4), c.oitava);
    const s = sopra(t, 0.03), bp = filtro('bandpass', clamp(f * 5, 900, 6000), 1.2), gs = ctx.createGain();
    perc(gs, t, 0.001, rr(0.008, 0.016), v * 0.16); s.connect(bp); bp.connect(gs); gs.connect(g);
    lp.connect(g);
    if (c.simpatica && f > 150) {   // cordas simpáticas do sitar: um fio de quinta e oitava que fica no ar
      const g2 = ctx.createGain(), fim2 = perc(g2, t + 0.03, 0.05, dec * 1.6, v * 0.035 * c.simpatica);
      [1.5, 2, 3].forEach(m => { if (f * m < 5000) osc('sine', f * m, t, fim2, rr(-5, 5)).connect(g2); });
      saida(g2, -(o.pan || 0) * 0.6, o.mus, 0.5, 0);
    }
    saida(g, o.pan, o.mus, o.rev == null ? 0.22 : o.rev, o.sala || 0);
  }

  /* sopro e arco: nota sustentada com ataque, vibrato que chega depois, ar e chegada de baixo para cima */
  function vento(t, f, dur, o) {
    o = o || {};
    const c = o.timbre || COR.sopro, v = o.v == null ? 1 : o.v;
    if (c.oitava) f *= Math.pow(2, c.oitava);
    const a = c.ataque * rr(0.85, 1.25), r = c.solta || 0.16, tS = t + Math.max(a + 0.02, dur), fim = tS + r * 4 + 0.02;
    const pico = v * 0.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pico, t + a);
    g.gain.linearRampToValueAtTime(pico * 0.8, tS);
    g.gain.exponentialRampToValueAtTime(pico * 0.001, tS + r * 4); g.gain.linearRampToValueAtTime(0, tS + r * 4 + 0.01);
    const lp = filtro('lowpass', f * c.brilho, 0.6);
    if (c.metal) {   // metal: o som abre quando a nota cresce
      lp.frequency.setValueAtTime(clamp(f * 1.4, 80, 9000), t);
      lp.frequency.linearRampToValueAtTime(clamp(f * c.brilho * (0.7 + 0.5 * v), 80, 12000), t + a * 1.6);
      lp.frequency.setTargetAtTime(clamp(f * 2.2, 80, 9000), t + a * 1.6, dur * 0.5);
    }
    const o1 = osc(onda(c.harm), f, t, fim, 0);
    o1.detune.setValueAtTime(-c.scoop * rr(0.4, 1), t); o1.detune.linearRampToValueAtTime(0, t + rr(0.05, 0.11));
    if (c.vib && dur > 0.5) {
      const lfo = osc('sine', rr(4.6, 5.6), t, fim), gl = ctx.createGain(); gl.gain.value = 0;
      gl.gain.setValueAtTime(0, t + 0.22); gl.gain.linearRampToValueAtTime(c.vib * rr(0.7, 1.2), t + Math.min(dur, 0.75));
      lfo.connect(gl); gl.connect(o1.detune);
    }
    o1.connect(lp); lp.connect(g);
    if (c.ar) {
      const s = sopra(t, fim - t), bp = filtro('bandpass', clamp(f * 2.1, 500, 7000), 1.6), ga = ctx.createGain();
      ga.gain.setValueAtTime(0, t); ga.gain.linearRampToValueAtTime(c.ar * 2.4, t + a * 0.5); ga.gain.linearRampToValueAtTime(c.ar, t + a * 2.2);
      s.connect(bp); bp.connect(ga); ga.connect(g);
    }
    saida(g, o.pan, o.mus, o.rev == null ? 0.38 : o.rev, 0);
  }

  /* acorde que nasce e morre (nunca fica parado): janela em sino */
  const JANELA = (() => { const n = 96, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1); c[i] = Math.pow(Math.sin(Math.PI * Math.pow(x, 0.8)), 2); } c[0] = c[n - 1] = 0; return c; })();
  function halo(t, freqs, dur, v, mus) {
    const g = ctx.createGain(); g.gain.value = 0; g.gain.setValueCurveAtTime(JANELA.map(x => x * v * 0.11), t, dur);
    const lp = filtro('lowpass', 900, 0.5);
    lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(rr(1100, 1700), t + dur * 0.5); lp.frequency.linearRampToValueAtTime(450, t + dur);
    const w = onda(H.pad);
    freqs.forEach((f, i) => { [-1, 1].forEach(s => { const o1 = osc(w, f, t, t + dur + 0.05, s * rr(3, 8)); const gg = ctx.createGain(); gg.gain.value = 0.5 / Math.sqrt(freqs.length) * (i ? 0.8 : 1); o1.connect(gg); gg.connect(lp); }); });
    lp.connect(g); saida(g, rr(-0.2, 0.2), mus, 0.6, 0);
  }

  /* percussão */
  function tambor(t, f, v, o) {
    o = o || {};
    const dur = (o.dur || 0.5) * rr(0.9, 1.1), g = ctx.createGain(), fim = perc(g, t, 0.003, dur, v * 0.6);
    const o1 = osc('sine', f, t, fim);
    if (o.sobe) { o1.frequency.setValueAtTime(f * 0.8, t); o1.frequency.linearRampToValueAtTime(f * 1.25, t + 0.09); o1.frequency.linearRampToValueAtTime(f, t + 0.3); }
    else { o1.frequency.setValueAtTime(f * rr(1.7, 2.1), t); o1.frequency.exponentialRampToValueAtTime(f, t + 0.045); }
    o1.connect(g);
    const pele = o.pele == null ? 0.4 : o.pele;
    if (pele) { const s = sopra(t, 0.09), bp = filtro('bandpass', rr(600, 1100), 0.8), gs = ctx.createGain(); perc(gs, t, 0.001, rr(0.03, 0.06), v * 0.34 * pele); s.connect(bp); bp.connect(gs); gs.connect(g); }
    saida(g, o.pan, o.mus, o.rev == null ? 0.2 : o.rev, o.sala || 0);
  }
  function quadro(t, v, o) { tambor(t, rr(165, 190), v * 0.6, Object.assign({ dur: 0.16, pele: 1.1 }, o)); }
  function madeira(t, f, v, o) {
    o = o || {};
    const g = ctx.createGain(), fim = perc(g, t, 0.001, rr(0.09, 0.14), v * 0.42);
    osc('sine', f, t, fim).connect(g);
    const g2 = ctx.createGain(); perc(g2, t, 0.001, 0.04, v * 0.16); osc('sine', f * 2.76, t, fim).connect(g2);
    const s = sopra(t, 0.02), hp = filtro('bandpass', 2600, 0.9), gs = ctx.createGain(); perc(gs, t, 0.0008, 0.008, v * 0.16); s.connect(hp); hp.connect(gs);
    const mix = ctx.createGain(); g.connect(mix); g2.connect(mix); gs.connect(mix);
    saida(mix, o.pan, o.mus, o.rev == null ? 0.18 : o.rev, o.sala || 0);
  }
  function tablaNa(t, f, v, o) {
    o = o || {};
    const mix = ctx.createGain();
    [[1, 0.4, 0.22], [2.02, 0.22, 0.14], [3.01, 0.1, 0.07]].forEach(([m, a, d]) => { const g = ctx.createGain(), fim = perc(g, t, 0.001, d * rr(0.9, 1.2), v * a); osc('sine', f * m, t, fim).connect(g); g.connect(mix); });
    const s = sopra(t, 0.02), hp = filtro('highpass', 2500), gs = ctx.createGain(); perc(gs, t, 0.0008, 0.007, v * 0.2); s.connect(hp); hp.connect(gs); gs.connect(mix);
    saida(mix, o.pan, o.mus, o.rev == null ? 0.15 : o.rev, 0);
  }
  function chocalho(t, v, o) {
    o = o || {};
    const c = o.timbre || COR.chocalho || { f: 6000, dur: 0.06, metal: 0 };
    const mix = ctx.createGain();
    if (c.metal < 2) {
      const dur = c.dur * rr(0.8, 1.3), s = sopra(t, dur + 0.05), bp = filtro('bandpass', c.f * rr(0.9, 1.1), 1.4), hp = filtro('highpass', 2200), g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.15, t + rr(0.004, 0.012)); g.gain.exponentialRampToValueAtTime(1e-4, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.004);
      s.connect(bp); bp.connect(hp); hp.connect(g); g.connect(mix);
    }
    if (c.metal) {   // platinelas do sistro, címbalos de dedo
      const base = c.metal === 2 ? rr(2300, 2500) : rr(3000, 3600);
      [1, 1.48, 2.09, 2.71].forEach((m, i) => { const g = ctx.createGain(), fim = perc(g, t + i * 0.002, 0.001, (c.metal === 2 ? 0.7 : 0.16) / (1 + i * 0.5), v * (c.metal === 2 ? 0.07 : 0.05) / (1 + i * 0.4)); osc('sine', base * m, t, fim, rr(-20, 20)).connect(g); g.connect(mix); });
    }
    saida(mix, o.pan, o.mus, o.rev == null ? 0.2 : o.rev, o.sala || 0);
  }
  function sino(t, f, v, o) {
    o = o || {};
    const dur = o.dur || 1.6, mix = ctx.createGain();
    [1, 2.0, 2.76, 4.07, 5.43].forEach((m, i) => { if (f * m > sr * 0.4) return; const g = ctx.createGain(), fim = perc(g, t, 0.002, dur / (1 + i * 0.8), v * [0.3, 0.16, 0.12, 0.07, 0.04][i] * rr(0.8, 1.15)); osc('sine', f * m * (1 + (R() - 0.5) * 0.004), t, fim).connect(g); g.connect(mix); });
    saida(mix, o.pan, o.mus, o.rev == null ? 0.5 : o.rev, 0);
  }
  // papel e ar: ruído em faixa que varre f0 → f1 → f2
  function varre(t, f0, f1, f2, dur, v, o) {
    o = o || {};
    const s = sopra(t, dur + 0.03), bp = filtro('bandpass', f0, o.q || 1.1), g = ctx.createGain();
    bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.45); bp.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.34, t + dur * (o.sobe || 0.3)); g.gain.exponentialRampToValueAtTime(1e-4, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.005);
    s.connect(bp); bp.connect(g); saida(g, o.pan, o.mus, o.rev || 0, o.sala == null ? 0.35 : o.sala);
  }
  function estalo(t, v, o) {
    o = o || {};
    const s = sopra(t, 0.04), hp = filtro('highpass', o.f || 2800), lp = filtro('lowpass', o.teto || 9000), g = ctx.createGain();
    perc(g, t, 0.0008, o.dur || rr(0.01, 0.018), v * 0.3); s.connect(hp); hp.connect(lp); lp.connect(g); saida(g, o.pan, false, 0, o.sala == null ? 0.4 : o.sala);
  }
  function baque(t, f0, f1, dur, v, o) {
    o = o || {};
    const g = ctx.createGain(), fim = perc(g, t, 0.004, dur, v * 0.55), o1 = osc('sine', f0, t, fim);
    o1.frequency.setValueAtTime(f0, t); o1.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.6);
    o1.connect(g); saida(g, o.pan, false, o.rev || 0, o.sala == null ? 0.3 : o.sala);
  }

  /* ---------- escala do "mundo" em que a trilha está (os efeitos tocam afinados com ela) ---------- */
  const M = { raiz: COR.raiz, motivo: null, motivoB: null, secoes: 0, ultima: '', tProx: 0, ligada: false, jogo: false, pausaAte: 0 };
  function grau(d, oit) {   // grau da escala (0 = tônica; pode passar de uma oitava) → frequência
    const n = COR.escala.length, o8 = Math.floor(d / n), i = ((d % n) + n) % n;
    return mtof(M.raiz + COR.escala[i] + 12 * (o8 + (oit || 0)));
  }
  const QUINTA = (() => { let k = 0, m = 99; COR.escala.forEach((s, i) => { if (Math.abs(s - 7) < m) { m = Math.abs(s - 7); k = i; } }); return k; })();
  const N = COR.escala.length;
  // notas que podem colorir um acorde parado sem bater de semitom com a tônica nem com a quinta
  const CORES_ACORDE = (() => { const l = []; COR.escala.forEach((s, i) => { if ([2, 3, 4, 5, 9, 10].includes(s)) l.push(i); }); return l.length ? l : [0]; })();

  /* ---------- efeitos ---------- */
  const agora = () => ctx.currentTime + 0.012;
  function abaixa(t, quanto, dur) {   // a música abre espaço para um efeito grande
    duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(quanto, t, 0.06); duck.gain.setTargetAtTime(1, t + dur, 0.5);
  }
  const SFX = {
    // toque de interface
    foco(t) { t = t || agora(); madeira(t, grau(esc([N, N + QUINTA])), 0.3, { rev: 0.03, sala: 0.2 }); },
    botao(t) { t = t || agora(); madeira(t, grau(N + esc([0, 2])), 0.7, { rev: 0.05, sala: 0.3 }); estalo(t, 0.5, { f: 3500 }); },
    volta(t) { t = t || agora(); madeira(t, grau(QUINTA), 0.6, { rev: 0.05, sala: 0.3 }); },
    // uma carta deslizando na mesa
    carta(t, pan) {
      t = t || agora(); pan = pan || 0;
      const d = rr(0.09, 0.14), f = rr(0.85, 1.2);
      varre(t, 3200 * f, 1700 * f, 800 * f, d, rr(1.2, 1.6), { pan, sobe: 0.25 });
      baque(t + d * 0.75, rr(150, 180), rr(75, 90), 0.07, 0.7, { pan });
      estalo(t + d * 0.78, rr(0.6, 0.9), { pan, f: rr(2400, 3600) });
    },
    // embaralhar: duas cascatas de cartas e o acerto do maço
    embaralhar(t) {
      t = t || agora();
      for (let k = 0; k < 2; k++) {
        const t0 = t + k * 0.42, n = ri(11, 15); let tt = t0;
        for (let i = 0; i < n; i++) { tt += 0.03 * (1 - i / n * 0.55) * rr(0.8, 1.25); estalo(tt, rr(0.45, 0.8) * (0.6 + 0.4 * i / n), { pan: rr(-0.4, 0.4), f: rr(1800, 3800), teto: rr(5000, 9000), dur: rr(0.006, 0.014) }); }
        varre(t0, 1200, 2600, 1500, tt - t0 + 0.04, 0.6, { pan: 0, sobe: 0.5, sala: 0.3 });
      }
      baque(t + 0.95, 170, 80, 0.09, 0.9, {}); estalo(t + 0.955, 0.9, { f: 2200 });
      baque(t + 1.07, 150, 75, 0.08, 0.6, {}); estalo(t + 1.075, 0.6, { f: 2600 });
    },
    // escolher um atributo: dedo na carta + uma nota do instrumento da mitologia
    escolha(t) {
      t = t || agora();
      estalo(t, 0.8, { f: 2000, teto: 6000 }); baque(t, 190, 110, 0.05, 0.6, {});
      corda(t + 0.01, grau(esc([N, N + 1, N + 2])), { v: 0.8, dur: 0.5, rev: 0.25, sala: 0.2 });
    },
    // a carta do adversário vira: o papel no ar e a batida na mesa
    virada(t, pan) {
      t = t || agora(); pan = pan == null ? 0.3 : pan;
      const d = rr(0.2, 0.26);
      varre(t, rr(500, 700), rr(2800, 3600), rr(1100, 1500), d, 1.3, { pan, sobe: 0.55, q: 0.9 });
      varre(t + 0.02, 5000, 7500, 4000, d * 0.8, 0.35, { pan, sobe: 0.5, q: 2 });
      baque(t + d, rr(140, 165), 70, 0.09, 1.0, { pan }); estalo(t + d + 0.002, 0.9, { pan, f: rr(2200, 3200) });
    },
    // comparação: os dois números batem, um de cada lado
    comparar(t) {
      t = t || agora();
      const g0 = esc([0, 2, QUINTA]);
      madeira(t, grau(N + g0), 1.0, { pan: -0.45, rev: 0.12, sala: 0.3 });
      madeira(t + rr(0.11, 0.14), grau(N + g0 + 1), 1.0, { pan: 0.45, rev: 0.12, sala: 0.3 });
    },
    // rodada ganha: arpejo que sobe no instrumento da mitologia, um brilho de sino e o peso das cartas chegando
    ganhou(t) {
      t = t || agora();
      const formas = [[0, 2, QUINTA, N], [0, QUINTA, N, N + 2], [2, QUINTA, N, N + QUINTA], [0, 2, N, N + 2]], f = esc(formas), passo = rr(0.075, 0.1);
      f.forEach((d, i) => corda(t + i * passo + rr(0, 0.008), grau(N + d), { v: 0.62 + i * 0.1, dur: 0.8, pan: -0.25 + i * 0.12, rev: 0.3 }));
      sino(t + f.length * passo, grau(2 * N + esc([0, QUINTA]) , 0), 0.3, { dur: 1.1, pan: 0.2 });
      if (COR.chocalho) chocalho(t + f.length * passo, 0.5, { pan: -0.3 });
      baque(t, 120, 60, 0.12, 0.4, {});
    },
    // rodada perdida: duas notas que descem, abafadas, e um baque
    perdeu(t) {
      t = t || agora();
      const d0 = esc([QUINTA, 2, N]);
      const tb = Object.assign({}, COR.corda, { brilho: 2.4, corpo: 1.1 });
      corda(t, grau(d0), { v: 0.75, dur: 0.9, pan: 0.15, timbre: tb, rev: 0.3 });
      corda(t + rr(0.2, 0.26), grau(d0 - esc([1, 2])), { v: 0.65, dur: 1.2, pan: 0.2, timbre: tb, rev: 0.35 });
      tambor(t + 0.02, COR.grave.f * 0.9, 0.55, { dur: 0.35, pele: 0.2, rev: 0.25 });
    },
    // empate: a mesma nota dos dois lados, sem resolver
    empate(t) {
      t = t || agora();
      const d = esc([1, 3, QUINTA - 1 < 0 ? 1 : QUINTA - 1]);
      corda(t, grau(N + d), { v: 0.6, pan: -0.4, dur: 0.8 }); corda(t + 0.16, grau(N + d), { v: 0.6, pan: 0.4, dur: 0.8 });
      varre(t + 0.3, 1800, 900, 600, 0.22, 0.3, { sobe: 0.2 });   // as cartas vão para o monte
    },
    // o monte muda de dono: n cartas chegando, na direção de quem ganhou
    monte(t, n, pan) {
      t = t || agora(); n = clamp(n || 2, 2, 7);
      for (let i = 0; i < n; i++) SFX.carta(t + i * rr(0.055, 0.075), (pan || 0) * (0.4 + 0.6 * i / n));
    },
    // desafiante contra o Super Trunfo: tensão antes de comparar
    desafio(t) {
      t = t || agora();
      for (let i = 0; i < 6; i++) tambor(t + i * 0.085, COR.grave.f * 1.5, 0.22 + i * 0.07, { dur: 0.12, pele: 0.7, rev: 0.15 });
      corda(t, grau(1), { v: 0.7, dur: 1 }); corda(t + 0.02, grau(QUINTA + 1 >= N ? 1 + N : QUINTA + 1), { v: 0.55, dur: 1 });
    },
    // Super Trunfo: trovão (estrondo grave + rolo de ruído), acorde aberto que brilha, sino no alto
    trunfo(t, meu) {
      t = t || agora(); meu = meu !== false;
      abaixa(t, 0.25, 2.2);
      baque(t, 95, 34, 1.3, 1.0, { rev: 0.3, sala: 0 });
      { const s = sopra(t, 2.2), lp = filtro('lowpass', 900, 0.6), g = ctx.createGain();
        lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(160, t + 1.8);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.012); g.gain.exponentialRampToValueAtTime(0.12, t + 0.3);
        for (let k = 0; k < 4; k++) { const tk = t + rr(0.3, 1.2); g.gain.setTargetAtTime(rr(0.1, 0.22), tk, 0.02); g.gain.setTargetAtTime(0.05, tk + 0.07, 0.1); }
        g.gain.setTargetAtTime(0, t + 1.4, 0.2); g.gain.linearRampToValueAtTime(0, t + 2.2);
        s.connect(lp); lp.connect(g); saida(g, rr(-0.2, 0.2), false, 0.35, 0); }
      estalo(t, 0.9, { f: 1500, teto: 8000, dur: 0.03, sala: 0.6 });
      const ac = meu ? [0, QUINTA, N, N + 2, N + QUINTA] : [0, QUINTA, N, N + 1];
      ac.forEach((d, i) => corda(t + 0.06 + i * rr(0.045, 0.06), grau(d), { v: meu ? 0.75 : 0.6, dur: 1.6, pan: -0.35 + i * 0.17, rev: 0.5, timbre: meu ? null : Object.assign({}, COR.corda, { brilho: 3 }) }));
      if (meu) {
        vento(t + 0.1, grau(N), 1.1, { v: 0.6, rev: 0.6 }); vento(t + 0.1, grau(N + QUINTA), 1.1, { v: 0.45, rev: 0.6, pan: 0.3 });
        sino(t + 0.36, grau(2 * N), 0.45, { dur: 2.4, pan: -0.2 }); sino(t + 0.5, grau(2 * N + QUINTA), 0.32, { dur: 2, pan: 0.3 });
      } else {
        vento(t + 0.1, grau(0), 1.3, { v: 0.5, rev: 0.6 });
        tambor(t + 0.5, COR.grave.f, 0.6, { dur: 0.8, rev: 0.4 });
      }
    },
    // fim de jogo
    fim(t, res) {
      t = t || agora();
      abaixa(t, 0.08, 5.5); M.pausaAte = t + 7;
      const b = 60 / 96;
      if (res === 'ganhou') {
        const frase = esc([[0, 2, QUINTA, N, QUINTA, N, N + 2], [0, QUINTA, 2, QUINTA, N, N + 2, N + QUINTA], [QUINTA, N, QUINTA, N, N + 2, N + QUINTA, 2 * N]]);
        const ritmo = [0, 0.5, 1, 1.5, 2.25, 2.5, 3];
        frase.forEach((d, i) => {
          const tt = t + ritmo[i] * b, ult = i === frase.length - 1;
          corda(tt, grau(N + d), { v: 0.8, dur: ult ? 2.2 : 0.9, pan: -0.2 + i * 0.07, rev: 0.4 });
          vento(tt, grau(d), ult ? 1.6 : (ritmo[i + 1] - ritmo[i]) * b * 0.9, { v: 0.62, rev: 0.5, pan: 0.15 });
        });
        [0, 1, 2, 2.25, 3].forEach((p, i) => tambor(t + p * b, COR.grave.f, i === 4 ? 0.95 : 0.65, { dur: i === 4 ? 1 : 0.4, rev: 0.3, pele: COR.grave.pele }));
        const tf = t + 3 * b;
        [0, QUINTA, N, N + 2].forEach((d, i) => vento(tf, grau(d), 1.7, { v: 0.38, pan: -0.4 + i * 0.27, rev: 0.6 }));
        sino(tf, grau(2 * N), 0.5, { dur: 3 }); sino(tf + 0.14, grau(2 * N + QUINTA), 0.35, { dur: 2.6, pan: 0.35 }); sino(tf + 0.3, grau(3 * N), 0.22, { dur: 2.4, pan: -0.35 });
        if (COR.chocalho) for (let i = 0; i < 7; i++) chocalho(tf + i * 0.09, 0.5 * (1 - i / 8), { pan: rr(-0.5, 0.5) });
      } else if (res === 'perdeu') {
        const tb = Object.assign({}, COR.corda, { brilho: 3, corpo: 1.2 });
        const frase = esc([[N, QUINTA, 2, 1, 0], [N + 2, N, QUINTA, 2, 0], [QUINTA, 3 % N, 2, 1, 0]]);
        frase.forEach((d, i) => { const tt = t + i * b * 1.15, ult = i === frase.length - 1; corda(tt, grau(d), { v: 0.7, dur: ult ? 2.6 : 1.2, timbre: tb, rev: 0.45, pan: 0.2 - i * 0.08 }); });
        vento(t + b * 2.3, grau(0), 2.8, { v: 0.4, rev: 0.6 });
        tambor(t, COR.grave.f * 0.85, 0.7, { dur: 0.9, rev: 0.35 }); tambor(t + b * 4.6, COR.grave.f * 0.8, 0.8, { dur: 1.3, rev: 0.4 });
      } else {
        [0, QUINTA, 1, QUINTA].forEach((d, i) => corda(t + i * b * 0.9, grau(N + d), { v: 0.65, dur: 1.4, rev: 0.4, pan: i % 2 ? 0.3 : -0.3 }));
        halo(t + b * 2, [grau(0), grau(QUINTA), grau(N + esc(CORES_ACORDE))], 3.2, 0.7, false);
      }
    },
  };

  /* ---------- trilha ---------- */
  const B = 60 / COR.bpm;
  const jit = () => rr(-0.008, 0.008);
  function novoMotivo() {
    const ritmos = [[1, 1, 2], [0.5, 0.5, 1, 2], [1.5, 0.5, 2], [1, 0.5, 0.5, 2], [0.5, 0.5, 0.5, 0.5, 2], [2, 1, 1], [1, 1, 1, 1, 2], [0.75, 0.75, 0.5, 2]];
    const rit = esc(ritmos); let d = esc([0, 2, QUINTA, N]);
    return rit.map((dur, i) => { if (i) { const p = esc([-2, -1, -1, 1, 1, 2, R() < 0.25 ? QUINTA - 1 : 1]); d = clamp(d + p, -2, N + 4); } return { d, dur }; });
  }
  function variar(m) {
    const k = esc([0, 0, 1, 2, -1, -2, QUINTA - N]);
    let v = m.map(n => ({ d: n.d + k, dur: n.dur }));
    const r = R();
    if (r < 0.2) v = v.slice().reverse().map((n, i) => ({ d: n.d, dur: m[i].dur }));
    else if (r < 0.4) v = v.map((n, i) => ({ d: i ? v[0].d - (n.d - v[0].d) : n.d, dur: n.dur }));
    else if (r < 0.55 && v.length > 2) v.splice(ri(1, v.length - 2), 1);
    else if (r < 0.7) v.splice(ri(1, v.length - 1), 0, { d: v[ri(0, v.length - 1)].d + esc([-1, 1]), dur: 0.5 });
    return v;
  }
  const solo = (t, d, dur, v, pan) => {
    if (COR.solista === 'sopro') vento(t, grau(N + d) / Math.pow(2, COR.sopro.oitava || 0), dur * B * 0.92, { v: v * 0.8, mus: true, pan });
    else corda(t, grau(N + d), { v, mus: true, pan, dur: clamp(dur, 0.7, 1.6) });
  };
  // frase: o instrumento solista conta o motivo e o varia; a última resolve na tônica ou na quinta
  function secFrase(t) {
    const n = ri(2, 3); let tt = t; const pan = rr(-0.25, 0.25);
    for (let k = 0; k < n; k++) {
      let m = k === 0 && R() < 0.6 ? M.motivo : variar(R() < 0.7 ? M.motivo : M.motivoB);
      if (k === n - 1) { m = m.slice(); m[m.length - 1] = { d: esc([0, 0, QUINTA, N]), dur: 2.5 }; }
      if (R() < 0.45) corda(tt + jit(), grau(esc([0, QUINTA - N]), 0), { v: 0.5, mus: true, pan: -pan, dur: 1.4 });
      m.forEach((nota, i) => { solo(tt + jit(), nota.d, nota.dur, rr(0.55, 0.8) * (i === 0 ? 1.1 : 1), pan + rr(-0.08, 0.08)); tt += nota.dur * B; });
      tt += esc([1, 1.5, 2]) * B;
    }
    return tt - t;
  }
  // resposta: notas longas no sopro (ou no arco), por graus conjuntos
  function secResposta(t) {
    const n = ri(3, 6); let tt = t, d = esc([QUINTA, N, 2, N + 2]); const pan = rr(-0.3, 0.3);
    const comBase = R() < 0.5;
    for (let i = 0; i < n; i++) {
      const dur = esc([2, 2, 3, 4]) * (i === n - 1 ? 1.3 : 1);
      if (i === n - 1) d = esc([0, QUINTA, N]);
      if (R() < 0.22 && i) vento(tt - 0.11, grau(d + 1), 0.09, { v: 0.4, mus: true, pan });   // apojatura
      vento(tt + jit(), grau(d), dur * B * 0.95, { v: rr(0.6, 0.85), mus: true, pan });
      if (comBase && i % 2 === 0) corda(tt + jit(), grau(esc([0, QUINTA - N])), { v: 0.45, mus: true, pan: -pan, dur: 1.5 });
      tt += dur * B; d = clamp(d + esc([-2, -1, -1, 1, 1, 2]), -1, N + 3);
    }
    return tt - t + B;
  }
  // dueto: pergunta na corda, resposta no sopro
  function secDueto(t) {
    let tt = t; const n = ri(2, 3);
    for (let k = 0; k < n; k++) {
      const m = k ? variar(M.motivo) : M.motivo;
      if (COR.grave && R() < 0.7) tambor(tt, COR.grave.f, 0.4, { mus: true, dur: COR.grave.dur, pele: COR.grave.pele, sobe: COR.grave.sobe, rev: 0.3 });
      m.forEach(nota => { corda(tt + jit(), grau(N + nota.d), { v: rr(0.55, 0.75), mus: true, pan: -0.3 }); tt += nota.dur * B; });
      const ult = m[m.length - 1].d, alvo = k === n - 1 ? esc([0, QUINTA]) : clamp(ult + esc([-1, 1, 2]), 0, N + 2);
      vento(tt - B * 0.5 + jit(), grau(ult), B * 1.4, { v: 0.6, mus: true, pan: 0.3 });
      vento(tt + B + jit(), grau(alvo), B * 2.6, { v: 0.7, mus: true, pan: 0.3 });
      tt += B * 4.5;
    }
    return tt - t;
  }
  // pulso: percussão esparsa com um ostinato de duas ou três notas; entra e sai aos poucos
  function secPulso(t) {
    const pad = esc(COR.pulsos), comp = ri(3, 5), passos = pad.length, dp = B / 2;
    const cel = [0, esc([QUINTA, 2]), esc([N, QUINTA, 1])], ost = Array.from({ length: passos }, (_, i) => (i % 3 === 0 || R() < 0.18) && R() < 0.8 ? cel[(i / 3 | 0) % 3] : null);
    const semOst = R() < 0.25;
    for (let c = 0; c < comp; c++) {
      const forca = c === 0 ? 0.5 : c === comp - 1 ? 0.6 : 1;
      for (let i = 0; i < passos; i++) {
        const tt = t + (c * passos + i) * dp + jit(), s = pad[i];
        const some = R() < (c === 0 ? 0.35 : 0.1);
        if (s === 'g' && !(some && i)) tambor(tt, COR.grave.f, rr(0.5, 0.7) * forca, { mus: true, dur: COR.grave.dur, pele: COR.grave.pele, sobe: COR.grave.sobe, pan: -0.1, rev: 0.25 });
        else if (s === 'a' && !some) {
          const v = rr(0.3, 0.55) * forca;
          if (COR.agudo === 'madeira') madeira(tt, grau(esc([0, QUINTA])), v, { mus: true, pan: 0.3 });
          else if (COR.agudo === 'tabla') tablaNa(tt, grau(N), v, { mus: true, pan: 0.25 });
          else quadro(tt, v, { mus: true, pan: 0.3 });
        } else if (s === 'c' && !some) chocalho(tt, rr(0.3, 0.55) * forca, { mus: true, pan: rr(-0.5, 0.5) });
        if (!semOst && ost[i] != null && c > 0 && c < comp - 1 && R() < 0.85) corda(tt, grau(ost[i]), { v: rr(0.4, 0.55), mus: true, pan: 0.15, dur: 0.6 });
      }
      if (c === comp - 2 && R() < 0.6) { const m = variar(M.motivo); let tt = t + c * passos * dp; m.forEach(n => { solo(tt + jit(), n.d, n.dur, 0.6, -0.2); tt += n.dur * B; }); }
    }
    return comp * passos * dp + B;
  }
  // acorde aberto que nasce e morre, com duas ou três notas soltas por cima
  function secAcorde(t) {
    const dur = rr(6.5, 9.5), cor = esc(CORES_ACORDE);
    halo(t, [grau(0), grau(QUINTA), grau(N), grau(N + cor)], dur, rr(0.7, 1), true);
    const n = ri(2, 3); for (let i = 0; i < n; i++) corda(t + dur * rr(0.25, 0.75), grau(N + esc([0, 2, QUINTA, N, N + 1])), { v: rr(0.35, 0.5), mus: true, pan: rr(-0.5, 0.5), dur: 1.5, rev: 0.5 });
    return dur;
  }
  const SECOES = { frase: secFrase, resposta: secResposta, dueto: secDueto, pulso: secPulso, acorde: secAcorde };
  function proximaSecao() {
    const pesos = Object.assign({}, COR.pesos);
    if (!M.jogo) { pesos.pulso *= 0.3; pesos.dueto *= 0.7; pesos.acorde *= 1.4; }
    delete pesos[M.ultima];
    let tot = 0; for (const k in pesos) tot += pesos[k];
    let x = R() * tot; for (const k in pesos) { x -= pesos[k]; if (x <= 0) return k; }
    return 'frase';
  }
  function novoMundo(primeiro) {
    if (!primeiro) M.raiz = COR.raiz + esc([-3, -2, 0, 2, 3, 5, -5].filter(x => COR.raiz + x !== M.raiz));
    M.motivoB = M.motivo || novoMotivo(); M.motivo = novoMotivo(); M.mudaEm = M.secoes + ri(5, 8);
  }
  novoMundo(true);
  // agenda as seções que começam antes de `ate` (o tempo real chama a cada meio segundo; o teste chama uma vez com a duração inteira)
  function agendar(ate) {
    let n = 0;
    while (M.ligada && M.tProx < ate && n++ < 50) {
      if (M.tProx < M.pausaAte) { M.tProx = M.pausaAte; continue; }
      if (M.tProx < ctx.currentTime + 0.05) { M.tProx = ctx.currentTime + 0.4; continue; }   // o relógio atrasou (aba em segundo plano): não despeja o atraso de uma vez
      if (M.secoes >= M.mudaEm) novoMundo(false);
      const tipo = proximaSecao(), dur = SECOES[tipo](M.tProx);
      M.ultima = tipo; M.secoes++;
      if (op.diario) op.diario.push({ t: M.tProx, tipo, dur, raiz: M.raiz });
      const respiro = R() < 0.12 ? rr(7, 11) : rr(2.2, 5.2);   // silêncio entre as seções; às vezes, longo
      M.tProx += dur + respiro;
    }
  }
  let relogio = null;
  function ligaMusica(on) {
    if (on && !M.ligada) {
      M.ligada = true; M.tProx = Math.max(M.tProx, ctx.currentTime + rr(1.2, 2.5));
      if (ctx.constructor.name !== 'OfflineAudioContext' && typeof setInterval === 'function') relogio = setInterval(() => { if (ctx.state === 'running') agendar(ctx.currentTime + 1.5); }, 500);
    } else if (!on && M.ligada) { M.ligada = false; if (relogio) clearInterval(relogio); relogio = null; }
  }
  function volumes(v) {
    if (v.mus != null) volMus = clamp(+v.mus, 0, 1); if (v.sfx != null) volSfx = clamp(+v.sfx, 0, 1); if (v.mudo != null) mudo = !!v.mudo;
    const t = ctx.currentTime, gm = mudo ? 0 : curva(volMus) * NIVEL_MUS, gs = mudo ? 0 : curva(volSfx) * NIVEL_SFX;
    busMus.gain.setTargetAtTime(gm, t, 0.03); busSfx.gain.setTargetAtTime(gs, t, 0.03);
    revMus.gain.setTargetAtTime(gm, t, 0.03); revSfx.gain.setTargetAtTime(gs, t, 0.03);
  }
  return { ctx, SFX, agendar, ligaMusica, volumes, estado: M, emJogo(b) { M.jogo = !!b; }, grau, nos: { soma, busSfx, busMus, saida: teto },
    tijolos: { corda, vento, halo, tambor, quadro, madeira, tablaNa, chocalho, sino } };
}

/* ---------- fachada do jogo: cria o contexto no primeiro gesto e guarda os volumes ---------- */
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const Som = {
  motor: null, cor: 'grega',
  vol: { mus: clamp(parseFloat(LS.get('st-vol-mus', '0.6')) || 0, 0, 1), sfx: clamp(parseFloat(LS.get('st-vol-sfx', '0.8')) || 0, 0, 1), mudo: LS.get('st-som', '1') !== '1' },
  jogo: false,
  // chamado por qualquer gesto (toque, tecla, clique): só então o áudio existe
  acordar() {
    if (!this.motor) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try {
        const ctx = new AC({ latencyHint: 'interactive' });
        this.motor = criaMotor(ctx, { cor: this.cor, volMus: this.vol.mus, volSfx: this.vol.sfx });
        this.motor.volumes(this.vol); this.motor.emJogo(this.jogo); this.motor.ligaMusica(true);
      } catch (e) { this.motor = null; return; }
    }
    const c = this.motor.ctx; if (c.state === 'suspended' && !document.hidden) c.resume().catch(() => {});
  },
  tocar(nome, a, b) { const m = this.motor; if (!m || m.ctx.state !== 'running' || this.vol.mudo) return; try { m.SFX[nome](0, a, b); } catch (e) {} },
  volumes(v) {
    Object.assign(this.vol, v);
    LS.set('st-vol-mus', String(this.vol.mus)); LS.set('st-vol-sfx', String(this.vol.sfx)); LS.set('st-som', this.vol.mudo ? '0' : '1');
    if (this.motor) this.motor.volumes(this.vol);
  },
  emJogo(b) { this.jogo = !!b; if (this.motor) this.motor.emJogo(b); },
};
if (typeof document !== 'undefined') {
  ['pointerdown', 'keydown', 'touchend', 'click'].forEach(ev => window.addEventListener(ev, () => Som.acordar(), { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { const m = Som.motor; if (!m) return; if (document.hidden) m.ctx.suspend().catch(() => {}); else m.ctx.resume().catch(() => {}); });
}
window.criaMotorTrunfo = criaMotor; window.CORES_TRUNFO = CORES; window.SomTrunfo = Som;
})();
