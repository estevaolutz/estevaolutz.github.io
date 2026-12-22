/* Caça ao Tesouro da Matemática — som: efeitos em camadas e trilha generativa, tudo sintetizado (Web Audio), sem arquivos.
   criaMotor(ctx) monta o grafo em qualquer contexto (o OfflineAudioContext de testes/som.js usa o mesmo código).
   Regras: nada toca antes de um gesto; nenhum som sai duas vezes igual; envelopes sem estalo; limitador no fim.
   Trilha: jiga de marinheiro em 6/8, modal (dórico, eólio, mixolídio; frígio no monstro), com viola dedilhada
   (Karplus-Strong), baixo, flauta, sanfona e percussão de mão. Seções de 8 compassos sorteadas, separadas por respiros. */
(function (g) {
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const MODOS = { dorico: [0, 2, 3, 5, 7, 9, 10], eolio: [0, 2, 3, 5, 7, 8, 10], mixo: [0, 2, 4, 5, 7, 9, 10], frigio: [0, 1, 3, 5, 7, 8, 10] };
const PROGS = {   // graus (0 = tônica) de cada compasso, 8 por seção
  dorico: [[0, 0, 6, 0, 0, 3, 6, 0], [0, 3, 6, 0, 0, 3, 4, 0], [0, 2, 6, 3, 0, 2, 6, 0], [0, 6, 0, 3, 0, 6, 3, 0]],
  eolio: [[0, 5, 6, 0, 0, 5, 6, 0], [0, 6, 5, 6, 0, 3, 4, 0], [0, 0, 3, 3, 5, 6, 0, 0], [0, 2, 5, 6, 0, 2, 6, 0]],
  mixo: [[0, 0, 6, 0, 0, 3, 6, 0], [0, 6, 3, 0, 0, 6, 3, 0], [0, 3, 0, 6, 0, 3, 6, 0]],
  frigio: [[0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 0, 6, 0, 1, 6, 0], [0, 3, 1, 0, 0, 6, 1, 0]]
};
// ritmos de um compasso de 6/8 em colcheias (negativo = pausa)
const RIT = {
  calmo: [[3, 3], [6], [4, 2], [2, 1, 3], [3, -3], [3, 2, 1], [-3, 2, 1], [5, 1]],
  jiga: [[3, 3], [2, 1, 3], [3, 2, 1], [2, 1, 2, 1], [1, 1, 1, 3], [3, 1, 1, 1], [4, 2], [2, 1, -3], [-1, 1, 1, 3]],
  corrido: [[2, 1, 2, 1], [1, 1, 1, 3], [1, 1, 1, 1, 1, 1], [2, 1, 1, 1, 1], [3, 1, 1, 1], [2, 1, 3], [3, -1, 1, 1]],
  pesado: [[6], [3, 3], [4, 2], [3, -3], [2, 1, 3], [-3, 3]]
};
// dedilhados: [colcheia, nota do acorde (0 fundamental, 1 terça, 2 quinta, 3 fundamental acima, 4 terça acima, 'ac' = rasgueado), força]
const ARP = {
  A1: [[0, 0, 1], [2, 2, .6], [3, 3, .8], [5, 2, .6]],
  A2: [[0, 0, 1], [1, 2, .5], [2, 3, .6], [3, 4, .8], [4, 3, .5], [5, 2, .6]],
  A3: [[0, 'ac', 1], [3, 'ac', .7], [5, 2, .45]],
  A4: [[0, 0, .9], [3, 2, .65], [4, 3, .5]],
  A5: [[0, 0, 1], [1, 0, .4], [2, 2, .6], [3, 0, .9], [4, 2, .5], [5, 3, .6]],
  A6: [[0, 0, 1], [3, 'ac', .6]]
};
const BAIXO = { B1: [[0, 0, 1], [3, 2, .7]], B2: [[0, 0, 1]], B3: [[0, 0, 1], [3, 0, .7], [5, 'ap', .6]], B4: [[0, 0, 1], [2, 3, .55], [3, 0, .85], [5, 2, .6]] };
const PERC = {
  Pleve: { choc: [.5, 0, .25, .4, 0, .25] },
  P1: { bumbo: [.9, 0, 0, 0, 0, 0], pau: [0, 0, 0, .6, 0, 0], choc: [.5, .2, .3, .45, .2, .3] },
  P2: { bumbo: [.9, 0, 0, .5, 0, 0], pand: [0, 0, .5, 0, 0, .5], choc: [.4, .2, .3, .4, .2, .3] },
  P3: { pau: [.6, 0, .4, 0, .5, 0], choc: [.4, .2, .3, .4, .2, .3] },
  P4: { bumbo: [1, 0, 0, .7, 0, .4], tom: [0, 0, .5, 0, 0, 0], pand: [0, 0, .5, 0, .4, .5], choc: [.6, .3, .4, .6, .3, .4] },
  P5: { bumbo: [1, 0, .5, 0, 0, 0], tom: [0, 0, 0, .7, 0, .6], pau: [0, .4, 0, 0, .5, 0], choc: [.6, .3, .4, .6, .3, .4] },
  P6: { bumbo: [1, 0, 0, 0, 0, 0], tomg: [0, 0, 0, .8, 0, .5] },
  P7: { bumbo: [1, 0, 0, .8, 0, 0], tomg: [0, 0, .6, 0, 0, .6], choc: [.3, 0, .2, .3, 0, .2] }
};
/* cada clima: duração da colcheia, modos possíveis, ritmos da melodia, chance e tamanho do respiro, formações (quem toca) */
const CLIMAS = {
  capa: { e: .3, modos: ['dorico', 'mixo'], rit: 'calmo', resp: [1, 2, 3], nivel: .85, reg: 0,
    forms: [{ mel: 'flauta', arp: 'A4' }, { arp: 'A2', baixo: 'B2' }, { mel: 'corda', baixo: 'B2', perc: 'Pleve' }] },
  mapa: { e: .27, modos: ['dorico', 'mixo', 'eolio'], rit: 'calmo', resp: [.9, 1, 3], nivel: .9, reg: 0,
    forms: [{ mel: 'flauta', arp: 'A4' }, { arp: 'A2', baixo: 'B2' }, { mel: 'corda', baixo: 'B1', perc: 'Pleve' }, { mel: 'sanfona', arp: 'A1', baixo: 'B2' }, { mel: 'flauta', arp: 'A2', baixo: 'B1', perc: 'Pleve' }, { mel: 'sanfona', arp: 'A6', perc: 'P3' }] },
  ilha: { e: .215, modos: ['dorico', 'mixo', 'eolio'], rit: 'jiga', resp: [.55, 1, 1], nivel: .78, reg: 0,
    forms: [{ arp: 'A1', baixo: 'B1', perc: 'P1' }, { mel: 'flauta', arp: 'A1', baixo: 'B1', perc: 'P1' }, { mel: 'corda', arp: 'A3', baixo: 'B3', perc: 'P2' }, { mel: 'sanfona', arp: 'A2', baixo: 'B1', perc: 'P1' }, { arp: 'A2', perc: 'P3' }, { mel: 'flauta', arp: 'A6', baixo: 'B2', perc: 'P3' }] },
  raio: { e: .168, modos: ['dorico', 'eolio'], rit: 'corrido', resp: [0, 0, 0], nivel: .82, reg: 0,
    forms: [{ mel: 'corda', arp: 'A5', baixo: 'B4', perc: 'P4' }, { arp: 'A5', baixo: 'B4', perc: 'P5' }, { mel: 'flauta', arp: 'A3', baixo: 'B4', perc: 'P4' }, { mel: 'sanfona', arp: 'A5', baixo: 'B3', perc: 'P5' }] },
  monstro: { e: .24, modos: ['frigio', 'eolio'], rit: 'pesado', resp: [.4, 1, 1], nivel: .85, reg: -7,
    forms: [{ mel: 'sanfona', baixo: 'B3', perc: 'P6' }, { arp: 'A4', baixo: 'B1', perc: 'P6' }, { mel: 'corda', arp: 'A6', baixo: 'B3', perc: 'P7' }, { mel: 'flauta', baixo: 'B1', perc: 'P7' }] }
};

function criaMotor(ctx, op) {
  op = op || {};
  const R = op.rnd || Math.random;
  const rr = (a, b) => a + R() * (b - a), esc = l => l[Math.floor(R() * l.length)];
  const sr = ctx.sampleRate;

  /* ---------- grafo: barramentos → passa-altas → limitador → ganho → teto suave ---------- */
  const soma = ctx.createGain();
  const passaAlta = ctx.createBiquadFilter(); passaAlta.type = 'highpass'; passaAlta.frequency.value = 30; passaAlta.Q.value = .7;
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -9; limit.knee.value = 5; limit.ratio.value = 14; limit.attack.value = .002; limit.release.value = .18;
  const pos = ctx.createGain(); pos.gain.value = op.posGanho == null ? .62 : op.posGanho;   // desfaz a compensação automática do compressor (medido em testes/som.js)
  const teto = ctx.createWaveShaper();   // rede de segurança: a saída nunca passa de ±0,97
  { const n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a < .72 ? a : .72 + .25 * Math.tanh((a - .72) / .25)); } teto.curve = c; teto.oversample = '2x'; }
  const mestre = ctx.createGain();
  soma.connect(passaAlta); passaAlta.connect(limit); limit.connect(pos); pos.connect(teto); teto.connect(mestre); mestre.connect(op.destino || ctx.destination);
  const busMus = ctx.createGain(), busSfx = ctx.createGain(), duck = ctx.createGain(), volMus = ctx.createGain(), volSfx = ctx.createGain();
  busMus.connect(duck); duck.connect(volMus); volMus.connect(soma); busSfx.connect(volSfx); volSfx.connect(soma);
  busMus.gain.value = 1; busSfx.gain.value = 1;

  function impulso(seg, escuro, cedo) {
    const n = Math.floor(seg * sr), buf = ctx.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let y = 0, y2 = 0; const pre = Math.floor(.008 * sr);
      for (let i = pre; i < n; i++) {
        const t = i / n, a = clamp(.6 * Math.pow(1 - t, escuro) + .04, .03, .9);
        y += a * ((R() * 2 - 1) - y); y2 += .6 * (y - y2);
        d[i] = y2 * Math.pow(10, -3 * t) * (i - pre < .006 * sr ? (i - pre) / (.006 * sr) : 1);
      }
      for (let k = 0; k < cedo; k++) { const i = pre + Math.floor(rr(.003, .05) * sr); if (i < n) d[i] += (R() < .5 ? -1 : 1) * rr(.15, .3) * (1 - k / (cedo + 2)); }
    }
    return buf;
  }
  // um salão de madeira (o convés): cauda de 1,5 s, sem grave embolado
  const rev = ctx.createConvolver(); rev.buffer = impulso(op.leve ? 1.1 : 1.5, 2.6, 7);
  const revMus = ctx.createGain(), revSfx = ctx.createGain(), revCorta = ctx.createBiquadFilter(), revOutM = ctx.createGain(), revOutS = ctx.createGain();
  revCorta.type = 'highpass'; revCorta.frequency.value = 220;
  // duas entradas, uma cauda: a da música passa pelo duck/volume da música, a dos efeitos pelo dos efeitos
  const revM = ctx.createConvolver(); revM.buffer = rev.buffer;
  const cortaM = ctx.createBiquadFilter(); cortaM.type = 'highpass'; cortaM.frequency.value = 220;
  revMus.connect(cortaM); cortaM.connect(revM); revM.connect(revOutM); revOutM.connect(busMus); revOutM.gain.value = .5;
  revSfx.connect(revCorta); revCorta.connect(rev); rev.connect(revOutS); revOutS.connect(busSfx); revOutS.gain.value = .5;

  busSfx._rev = revSfx; busMus._rev = revMus;
  const ruido = ctx.createBuffer(1, 2 * sr, sr); { const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; }

  /* ---------- tijolos ---------- */
  function saida(no, pan, destino, mandaRev) {
    let fim = no;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(pan || 0, -1, 1); no.connect(p); fim = p; }
    fim.connect(destino);
    if (mandaRev) { const s = ctx.createGain(); s.gain.value = mandaRev; fim.connect(s); s.connect(destino._rev || revSfx); }
    return fim;
  }
  // envelope percussivo sem estalo: sobe do zero em `a`, cai exponencialmente 80 dB em `d`
  function perc(gn, t, a, d, pico) {
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(pico, t + a);
    gn.gain.exponentialRampToValueAtTime(Math.max(1e-5, pico * 1e-4), t + a + d); gn.gain.setValueAtTime(0, t + a + d + .002);
    return t + a + d + .01;
  }
  // envelope sustentado: ataque, sustenta, solta
  function sust(gn, t, a, dur, sol, pico) {
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(pico, t + a);
    gn.gain.setTargetAtTime(pico * .82, t + a, .12);
    gn.gain.setTargetAtTime(0, t + Math.max(a, dur), sol / 4);
    return t + Math.max(a, dur) + sol * 2.2;
  }
  function osc(tipo, f, t, fim, det) { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f; if (det) o.detune.value = det; o.start(t); o.stop(fim); return o; }
  function sopro(t, dur) { const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true; s.start(t, R() * 1.9); s.stop(t + dur); return s; }
  function filtro(tipo, f, q) { const b = ctx.createBiquadFilter(); b.type = tipo; b.frequency.value = f; if (q != null) b.Q.value = q; return b; }

  /* corda dedilhada (Karplus-Strong): calculada uma vez por nota e timbre, com 2 variações, e guardada */
  const cordas = new Map();
  function ksBuf(midi, tipo) {
    const chave = midi + tipo + (R() < .5 ? 'a' : 'b'); let c = cordas.get(chave); if (c) return c;
    const f = mtof(midi), grave = tipo === 'baixo';
    const s = grave ? .5 : clamp(.5 - (midi - 60) * .008, .28, .5);          // quanto o filtro do laço mistura a amostra anterior
    const N = Math.max(2, Math.round(sr / f - s)), seg = grave ? 1.7 : clamp(2.2 - (midi - 48) * .03, .9, 2.2);
    const n = Math.floor(seg * sr), out = new Float32Array(n), linha = new Float32Array(N);
    const brilho = grave ? .22 : clamp(.5 + (midi - 60) * .012, .35, .85);
    let y = 0, m = 0; for (let i = 0; i < N; i++) { y += brilho * ((R() * 2 - 1) - y); linha[i] = y; m += y; }
    m /= N; const pal = Math.max(1, Math.floor(N * rr(.13, .22))); const tmp = Float32Array.from(linha, v => v - m);
    let pk = 0; for (let i = 0; i < N; i++) { linha[i] = tmp[i] - tmp[(i + N - pal) % N] * .7; pk = Math.max(pk, Math.abs(linha[i])); }   // onde a palheta toca a corda
    for (let i = 0; i < N; i++) linha[i] /= pk || 1;
    const t60 = grave ? 2.6 : clamp(3 - (midi - 48) * .045, 1, 3), am = Math.pow(10, -3 / (f * t60));
    let idx = 0, ant = 0;
    for (let i = 0; i < n; i++) { const x = linha[idx]; out[i] = x; linha[idx] = am * ((1 - s) * x + s * ant); ant = x; if (++idx >= N) idx = 0; }
    const fi = Math.floor(.0006 * sr), fo = Math.floor(.05 * sr);
    for (let i = 0; i < fi; i++) out[i] *= i / fi; for (let i = 0; i < fo; i++) out[n - 1 - i] *= i / fo;
    const buf = ctx.createBuffer(1, n, sr); buf.getChannelData(0).set(out);
    c = { buf, taxa: f / (sr / (N + s)), seg }; cordas.set(chave, c); return c;
  }
  function corda(t, midi, v, o) {
    o = o || {}; const tipo = o.tipo || 'viola', c = ksBuf(midi, tipo), src = ctx.createBufferSource(); if (op.espia) op.espia(o.papel || tipo, midi, t, o.dur);
    src.buffer = c.buf; src.playbackRate.value = c.taxa * Math.pow(2, rr(-4, 4) / 1200);
    const gn = ctx.createGain(), dur = Math.min(o.dur || c.seg, c.seg / c.taxa - .06), pico = v * (tipo === 'baixo' ? .5 : .36);
    gn.gain.setValueAtTime(pico, t); gn.gain.setTargetAtTime(0, t + dur, .05);
    const lp = filtro('lowpass', tipo === 'baixo' ? 700 + v * 500 : 1500 + v * 3800 + rr(-200, 200), .5);
    const corpo = filtro('peaking', tipo === 'baixo' ? 110 : 230, 1.1); corpo.gain.value = tipo === 'baixo' ? 3 : 4;
    src.connect(lp); lp.connect(corpo); corpo.connect(gn); src.start(t); src.stop(t + dur + .4);
    saida(gn, o.pan, o.destino || busMus, o.rev == null ? (tipo === 'baixo' ? .04 : .2) : o.rev);
  }
  // flauta de bambu: fundamental + dois harmônicos, sopro, vibrato que chega atrasado
  function flauta(t, midi, dur, v, o) {
    o = o || {}; if (op.espia) op.espia(o.papel || 'flauta', midi, t, dur); const f = mtof(midi), gn = ctx.createGain(), fim = sust(gn, t, .045, dur, .12, v * .2);
    const lfo = osc('sine', rr(4.8, 5.6), t, fim), lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + .16); lg.gain.linearRampToValueAtTime(dur > .35 ? 13 : 3, t + .45); lfo.connect(lg);
    [[1, 1], [2, .2], [3, .07]].forEach(([h, a]) => { const ox = osc('sine', f * h, t, fim, rr(-3, 3)), ga = ctx.createGain(); ga.gain.value = a; lg.connect(ox.detune); ox.connect(ga); ga.connect(gn); });
    const s = sopro(t, fim - t), bp = filtro('bandpass', clamp(f * 2.1, 600, 5000), 1.4), gs = ctx.createGain();
    gs.gain.setValueAtTime(0, t); gs.gain.linearRampToValueAtTime(.5, t + .012); gs.gain.setTargetAtTime(.1, t + .02, .04); s.connect(bp); bp.connect(gs); gs.connect(gn);
    saida(gn, o.pan == null ? -.15 : o.pan, o.destino || busMus, o.rev == null ? .38 : o.rev);
  }
  // sanfona de oito baixos: duas palhetas desafinadas e uma oitava abaixo
  function sanfona(t, midi, dur, v, o) {
    o = o || {}; if (op.espia) op.espia(o.papel || 'sanfona', midi, t, dur); const f = mtof(midi), gn = ctx.createGain(), fim = sust(gn, t, .035, dur, .14, v * .085);
    const lp = filtro('lowpass', clamp(1100 + v * 1600 + f, 900, 4200), .6), hp = filtro('highpass', 140, .5);
    [['sawtooth', 1, -7, 1], ['sawtooth', 1, 8, .9], ['square', .5, 0, .35]].forEach(([tp, h, det, a]) => { const ox = osc(tp, f * h, t, fim, det + rr(-2, 2)), ga = ctx.createGain(); ga.gain.value = a; ox.connect(ga); ga.connect(lp); });
    lp.connect(hp); hp.connect(gn);
    saida(gn, o.pan == null ? .2 : o.pan, o.destino || busMus, o.rev == null ? .28 : o.rev);
  }
  // sino (FM): avisos, estrelas, brilho
  function sino(t, f, v, o) {
    o = o || {}; while (f > 7000) f /= 2;
    const dur = (o.dur || clamp(2.2 * Math.pow(330 / f, .5), .5, 3)) * rr(.9, 1.1), gn = ctx.createGain(), fim = perc(gn, t, o.at || .003, dur, v * .26);
    const car = osc('sine', f, t, fim, rr(-3, 3)), mod = osc('sine', f * (o.razao || 2.01), t, fim), mg = ctx.createGain(), idx = f * (o.indice == null ? .6 + v : o.indice);
    mg.gain.setValueAtTime(idx, t); mg.gain.exponentialRampToValueAtTime(Math.max(.01, idx * .06), t + Math.min(dur * .5, .4)); mod.connect(mg); mg.connect(car.frequency); car.connect(gn);
    saida(gn, o.pan == null ? rr(-.3, .3) : o.pan, o.destino || busSfx, o.rev == null ? .35 : o.rev);
  }
  // metal: parciais inarmônicas (moeda, escudo, sino do navio)
  function metal(t, f, v, o) {
    o = o || {}; const mix = ctx.createGain(), ps = o.parciais || [1, 2.76, 5.4, 8.93], dur = o.dur || .5;
    ps.forEach((p, i) => { const fi = f * p * rr(.994, 1.006); if (fi > sr * .45) return; const gn = ctx.createGain(), fim = perc(gn, t, .0012, dur / (1 + i * .7), v * [.3, .2, .13, .08, .05][i] * rr(.8, 1.15)); osc('sine', fi, t, fim).connect(gn); gn.connect(mix); });
    const s = sopro(t, .03), bp = filtro('bandpass', clamp(f * 3, 2500, 9000), 1.2), gs = ctx.createGain(); perc(gs, t, .0008, .012, v * .16); s.connect(bp); bp.connect(gs); gs.connect(mix);
    saida(mix, o.pan == null ? rr(-.25, .25) : o.pan, o.destino || busSfx, o.rev == null ? .25 : o.rev);
  }
  // madeira: lâmina de marimba (teclas, erro leve, relógio)
  function madeira(t, f, v, o) {
    o = o || {}; const mix = ctx.createGain(), dur = o.dur || .12;
    [[1, 1, 1], [3.9, .28, .35], [9.2, .1, .15]].forEach(([p, a, dd]) => { const fi = f * p; if (fi > sr * .45) return; const gn = ctx.createGain(), fim = perc(gn, t, .0015, dur * dd, v * .3 * a); osc('sine', fi, t, fim).connect(gn); gn.connect(mix); });
    const s = sopro(t, .02), bp = filtro('bandpass', clamp(f * 2.5, 900, 5000), .9), gs = ctx.createGain(); perc(gs, t, .0008, .008, v * .12); s.connect(bp); bp.connect(gs); gs.connect(mix);
    saida(mix, o.pan || 0, o.destino || busSfx, o.rev == null ? .12 : o.rev);
  }
  // corpo grave: bumbo, pancada, bloco assentando
  function corpo(t, f0, f1, d, v, o) {
    o = o || {}; const gn = ctx.createGain(), fim = perc(gn, t, .003, d, v * .6), ox = osc('sine', f0, t, fim);
    ox.frequency.setValueAtTime(f0, t); ox.frequency.exponentialRampToValueAtTime(f1, t + d * .45); ox.connect(gn);
    const s = sopro(t, .07), lp = filtro('lowpass', o.pele || rr(500, 800), .6), gs = ctx.createGain(); perc(gs, t, .002, .04, v * .3); s.connect(lp); lp.connect(gs);
    const mix = ctx.createGain(); gn.connect(mix); gs.connect(mix);
    saida(mix, o.pan || 0, o.destino || busSfx, o.rev == null ? .08 : o.rev);
  }
  // ruído filtrado que varre: sopros, ondas, raspados
  function varre(t, d, f0, f1, v, o) {
    o = o || {}; const s = sopro(t, d + .03), bp = filtro(o.tipo || 'bandpass', f0, o.q || 1.4), gn = ctx.createGain();
    bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + d);
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(v, t + d * (o.at || .3)); gn.gain.linearRampToValueAtTime(0, t + d);
    s.connect(bp); bp.connect(gn); saida(gn, o.pan || 0, o.destino || busSfx, o.rev || 0);
  }
  // chocalho e platinela: ruído agudo curtinho
  function chiado(t, v, d, f, q, destino, pan) {
    const s = sopro(t, d + .03), hp = filtro('highpass', f * .7, .7), bp = filtro('bandpass', f, q), gn = ctx.createGain();
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(v, t + .005); gn.gain.exponentialRampToValueAtTime(Math.max(1e-5, v * 1e-3), t + .005 + d); gn.gain.setValueAtTime(0, t + d + .008);
    s.connect(hp); hp.connect(bp); bp.connect(gn); saida(gn, pan, destino, .1);
  }
  // rugido: serra grave com formante e tremor
  function rugido(t, d, v, f0, f1) {
    const gn = ctx.createGain(), fim = t + d + .1; gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(v * .3, t + .06); gn.gain.setTargetAtTime(0, t + d * .55, d * .16);
    const ox = osc('sawtooth', f0, t, fim), o2 = osc('sawtooth', f0 * 1.51, t, fim, 9); ox.frequency.exponentialRampToValueAtTime(f1, t + d); o2.frequency.exponentialRampToValueAtTime(f1 * 1.49, t + d);
    const fm = filtro('bandpass', 420, 2.2), lp = filtro('lowpass', 900, .7), am = ctx.createGain(), lfo = osc('sine', rr(24, 34), t, fim), lg = ctx.createGain();
    fm.frequency.setValueAtTime(rr(480, 620), t); fm.frequency.exponentialRampToValueAtTime(rr(240, 320), t + d);
    am.gain.value = .65; lg.gain.value = .35; lfo.connect(lg); lg.connect(am.gain);
    const g2 = ctx.createGain(); g2.gain.value = .5; ox.connect(fm); o2.connect(g2); g2.connect(fm); fm.connect(lp); lp.connect(am); am.connect(gn);
    saida(gn, rr(-.1, .1), busSfx, .3);
  }

  /* ---------- harmonia compartilhada: os efeitos soam no tom da trilha ---------- */
  let harm = { tom: 2, modo: 'dorico' };
  const grau = (d, oit) => { const m = MODOS[harm.modo], k = ((d % 7) + 7) % 7; return 12 * (oit + 1) + harm.tom + m[k] + 12 * Math.floor(d / 7); };   // midi do grau d da escala
  const maior = (i, oit) => 12 * (oit + 1) + harm.tom + [0, 4, 7, 12, 16, 19, 24][i];                                                                // tríade maior da tônica (vitórias)
  const PENTA = [0, 2, 4, 7, 9];
  const penta = (i, oit) => 12 * (oit + 1) + harm.tom + PENTA[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);

  function abaixa(t, quanto, seg) { duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(quanto, t, .03); duck.gain.setTargetAtTime(1, t + seg, .25); }

  /* ---------- efeitos ---------- */
  const FX = {
    tique(t, o) { const d = o.d == null ? Math.floor(R() * 10) : o.d; madeira(t, mtof(penta(d, 5)) * rr(.995, 1.005), rr(.3, .38), { dur: .09, pan: (d % 3 - 1) * .15, rev: .06 }); },
    apaga(t) { madeira(t, mtof(penta(0, 4)) * rr(.97, 1.03), .32, { dur: .08 }); varre(t, .06, 2400, 900, .035); },
    nav(t) { madeira(t, rr(1500, 1700), .26, { dur: .04, rev: .03 }); },
    abre(t) { varre(t, .14, rr(1500, 2000), rr(700, 900), .06, { q: .9 }); madeira(t + .02, mtof(penta(2, 5)), .2, { dur: .1 }); },
    fecha(t) { varre(t, .1, rr(900, 1100), rr(1500, 1900), .09, { q: .9 }); madeira(t + .03, mtof(penta(0, 5)), .16, { dur: .08 }); },
    certo(t, o) {
      const s = Math.min(o.seq || 0, 7), base = esc([0, 0, 2]) + Math.floor(s / 2), par = esc([[0, 2], [0, 4], [2, 4]]);
      corda(t, grau(base + par[0], 4), .8, { destino: busSfx, pan: -.12, rev: .25 }); corda(t + rr(.085, .105), grau(base + par[1] + (R() < .4 ? 3 : 0), 4), .95, { destino: busSfx, pan: .12, rev: .3 });
      sino(t + .095, mtof(grau(base + par[1], 5)), .4, { dur: .7 }); chiado(t + .1, .05, .06, 7500, 1.5, busSfx, 0);
    },
    errado(t) {
      const d = esc([4, 3, 5]); madeira(t, mtof(grau(d, 3)), .85, { dur: .22, pan: -.08 }); madeira(t + rr(.13, .16), mtof(grau(d - 1, 3)) * (R() < .5 ? 1 : .944), .7, { dur: .3, pan: .08 });
      corpo(t, 130, 80, .12, .3, { pele: 380 });
    },
    moeda(t, o) {
      const f = rr(2050, 2500) * (o.agudo || 1), v = o.v == null ? .5 : o.v, pan = o.pan == null ? rr(-.3, .3) : o.pan;
      metal(t, f, v, { parciais: [1, 1.5, 2.41, 3.89], dur: .32, pan }); metal(t + rr(.055, .075), f * esc([1.335, 1.26, 1.5]), v * .8, { parciais: [1, 1.5, 2.41], dur: .45, pan });
    },
    bloco(t, o) { const h = o.h || 0; corpo(t, 210 + h * 14, 95 + h * 6, .13, .7, { pele: 900 }); madeira(t + .004, 520 + h * 38 + rr(-15, 15), .6, { dur: .1 }); chiado(t, .04, .03, 3000, .8, busSfx, 0); },
    treme(t) { for (let k = 0; k < 4; k++) madeira(t + k * rr(.05, .07), rr(380, 520), .28 - k * .04, { dur: .06, pan: rr(-.3, .3) }); },
    cai(t) {
      varre(t, .32, 1500, 380, .09, { q: 2 }); corpo(t + .36, 170, 60, .2, .8, { pele: 600, rev: .2 });
      for (let k = 0; k < 3; k++) madeira(t + .42 + k * rr(.07, .11), rr(300, 460), .4 - k * .1, { dur: .08, pan: rr(-.4, .4) });
    },
    golpe(t) {
      varre(t, .13, 500, 2800, .12, { q: 1.2, at: .7 }); corpo(t + .11, 150, 42, .34, 1, { pele: 1100, rev: .25 }); chiado(t + .11, .22, .09, 1800, .7, busSfx, 0);
      rugido(t + .2, rr(.5, .7), .75, rr(120, 150), rr(60, 75)); abaixa(t, .5, .5);
    },
    ataque(t) { rugido(t, rr(.55, .75), 1, rr(85, 105), rr(45, 55)); corpo(t + .3, 110, 38, .4, .9, { pele: 500, rev: .3 }); varre(t + .05, .3, 300, 1400, .07, { q: 1 }); abaixa(t, .45, .7); },
    defesa(t) { metal(t, rr(480, 560), .9, { dur: .7, rev: .35 }); metal(t + .004, rr(1180, 1320), .5, { dur: .4, parciais: [1, 2.3, 4.1] }); corpo(t, 200, 110, .08, .35, { pele: 1500 }); sino(t + .09, mtof(grau(4, 6)), .3, { dur: .8 }); },
    vitoria(t) {
      [0, 1, 2, 3].forEach((i, k) => corda(t + k * .09, maior(i, 4), .95, { destino: busSfx, pan: -.3 + k * .2, rev: .35 }));
      [0, 1, 2].forEach(i => sanfona(t + .36, maior(i, 4), .75, .8, { destino: busSfx, pan: -.2 + i * .2 }));
      sino(t + .36, mtof(maior(3, 5)), .7, { dur: 1.8 }); sino(t + .5, mtof(maior(5, 5)), .5, { dur: 1.6 });
      corpo(t + .36, 120, 55, .3, .7, { pele: 700 }); for (let k = 0; k < 7; k++) chiado(t + .36 + k * .055, .1 * (1 - k / 9), .06, 8200, 2.5, busSfx, rr(-.3, .3));
    },
    estrela(t, o) { const k = o.k || 0; sino(t, mtof(maior(k + 2, 5)), .55, { dur: 1.1, pan: (k - 1) * .3 }); metal(t, mtof(maior(k + 2, 6)), .25, { parciais: [1, 2.41], dur: .3, pan: (k - 1) * .3 }); },
    derrota(t) { sanfona(t, grau(4, 3), .32, .7, { destino: busSfx }); sanfona(t + .34, grau(2, 3), .34, .65, { destino: busSfx }); sanfona(t + .7, grau(0, 3), .9, .7, { destino: busSfx }); corpo(t + .7, 90, 45, .4, .5, { pele: 300 }); },
    relogio(t, o) { const r = o.resta || 0, ult = r <= 3; madeira(t, (r % 2 ? 1250 : 1040) * (ult ? 1.26 : 1), ult ? .7 : .45, { dur: .07, pan: r % 2 ? .2 : -.2 }); },
    tempo(t) { sino(t, mtof(grau(0, 3)), .9, { dur: 2.6, razao: 1.41, indice: 2.2, rev: .5 }); corpo(t, 100, 48, .5, .8, { pele: 400, rev: .3 }); abaixa(t, .3, 1); },
    bau(t) {
      // tranca, rangido da tampa, brilho subindo e chuva de moedas
      madeira(t, 310, .8, { dur: .08 }); metal(t + .03, 900, .3, { dur: .15, parciais: [1, 2.9] });
      const gn = ctx.createGain(), fim = t + .75; gn.gain.setValueAtTime(0, t + .1); gn.gain.linearRampToValueAtTime(.09, t + .2); gn.gain.linearRampToValueAtTime(0, t + .7);
      const ox = osc('sawtooth', 62, t + .1, fim), bp = filtro('bandpass', 500, 7); ox.frequency.linearRampToValueAtTime(rr(120, 150), t + .68); bp.frequency.setValueAtTime(500, t + .1); bp.frequency.exponentialRampToValueAtTime(1700, t + .68);
      ox.connect(bp); bp.connect(gn); saida(gn, 0, busSfx, .3);
      for (let k = 0; k < 8; k++) sino(t + .62 + k * .065, mtof(penta(k, 5)), .32 + k * .03, { dur: .9, pan: -.5 + k * .14 });
      for (let k = 0; k < 11; k++) FX.moeda(t + .85 + k * rr(.07, .12) + rr(0, .05), { v: rr(.25, .5), agudo: rr(.85, 1.2) });
      corpo(t + .62, 100, 50, .35, .6, { pele: 500, rev: .3 }); abaixa(t, .25, 2);
    },
    navio(t) {
      // sino de bordo (duas badaladas) e uma onda passando
      const f = rr(1000, 1100); metal(t, f, .55, { parciais: [1, 2.02, 2.76, 4.2], dur: 1.1, rev: .4 }); metal(t + .24, f, .45, { parciais: [1, 2.02, 2.76, 4.2], dur: 1.3, rev: .4 });
      varre(t, 1.4, 350, 900, .07, { tipo: 'lowpass', q: .5, at: .45, pan: rr(-.3, .3), rev: .2 });
    },
    nevoa(t) { varre(t, .9, 900, 4200, .05, { tipo: 'highpass', q: .5, at: .6 }); sino(t + .35, mtof(grau(4, 5)), .4, { dur: 1.2 }); sino(t + .55, mtof(grau(7, 5)), .5, { dur: 1.5 }); },
    medalha(t) { for (let k = 0; k < 5; k++) sino(t + k * .07, mtof(maior([0, 2, 3, 4, 5][k], 5)), .45, { dur: .9, pan: -.3 + k * .15 }); for (let k = 0; k < 5; k++) chiado(t + .1 + k * .05, .07, .07, 8200, 2.5, busSfx, rr(-.3, .3)); },
    compra(t) { for (let k = 0; k < 3; k++) FX.moeda(t + k * .09, { v: .4, agudo: 1.1 - k * .1 }); sino(t + .32, mtof(maior(2, 5)), .5, { dur: 1 }); sino(t + .42, mtof(maior(3, 5)), .5, { dur: 1.2 }); },
    negado(t) { const f = mtof(grau(0, 3)); madeira(t, f, .6, { dur: .12 }); madeira(t + .12, f, .5, { dur: .14 }); },
    zarpar(t) { [0, 2, 4, 7].forEach((d, k) => corda(t + k * .07, grau(d, 4), .85, { destino: busSfx, pan: -.3 + k * .2, rev: .35 })); FX.navio(t + .3, {}); }
  };
  function fx(nome, o, quando) { const f = FX[nome]; if (!f) return false; f(Math.max(quando || 0, ctx.currentTime) + .006, o || {}); return true; }

  /* ---------- trilha ---------- */
  let clima = null, sec = null, prox = 0, pausaAte = 0, trecho = null, nSec = 0, trocaEm = 0, ultForm = -1, ultProg = null, espera = 0;
  const TONS = [2, 4, 7, 9, 0, 5];   // ré, mi, sol, lá, dó, fá
  function novoTrecho(t) {
    if (trecho) for (const v of [trecho, trecho._rev]) { v.gain.cancelScheduledValues(t); v.gain.setTargetAtTime(0, t, .09); }
    trecho = ctx.createGain(); trecho.gain.value = 1; trecho.connect(busMus);
    trecho._rev = ctx.createGain(); trecho._rev.gain.value = 1; trecho._rev.connect(revMus);   // o reverb das notas segue o trecho: some junto quando o clima muda
  }
  function mundoNovo() {
    const C = CLIMAS[clima]; let modo, tom;
    do { modo = esc(C.modos); tom = esc(TONS); } while (modo === harm.modo && tom === harm.tom);
    harm = { tom, modo }; trocaEm = nSec + 3 + Math.floor(R() * 3);
  }
  function acorde(d) { return [d, d + 2, d + 4]; }
  // melodia de 8 compassos: motivo A (2 compassos), A variado, B mais alto, A com cadência
  function fazMelodia(C, prog) {
    const rit = RIT[C.rit], rA = [esc(rit), esc(rit)], rB = [esc(rit), esc(rit)];
    const passos = () => Array.from({ length: 14 }, () => esc([-1, -1, 1, 1, -2, 2, 0, 1, -1]));
    const pA = passos(), pB = passos(), ev = [], centro = 7 + C.reg;
    const perto = (alvo, d) => { let m = null; for (let o = -7; o <= 14; o += 7) for (const n of acorde(d)) { const c = n + o; if (m === null || Math.abs(c - alvo) < Math.abs(m - alvo)) m = c; } return m; };
    for (let fr = 0; fr < 4; fr++) {
      const B = fr === 2, rt = B ? rB : rA, ps = B ? pB : pA; let cur = centro + (B ? esc([2, 3, 4]) : esc([0, 0, 2])), k = 0;
      for (let b = 0; b < 2; b++) {
        const bar = fr * 2 + b, d = prog[bar]; let posi = 0; const tpl = fr === 3 && b === 1 ? esc([[3, 3], [6], [2, 1, 3]]) : (fr === 1 && b === 1 && R() < .5 ? esc(rit) : rt[b]);
        tpl.forEach((du, i) => {
          if (du > 0) {
            if (posi === 0 && b === 0) cur = perto(cur, d); else cur += ps[k++ % ps.length];
            if ((posi === 0 || posi === 3) && du >= 2) cur = perto(cur, d);
            cur = clamp(cur, centro - 3, centro + 8);
            let nota = cur; if (fr === 3 && b === 1 && i === tpl.length - 1) nota = cur = Math.round(cur / 7) * 7;   // a frase fecha na tônica mais próxima
            ev.push({ bar, pos: posi, dur: du, d: nota, v: (posi === 0 ? 1 : posi === 3 ? .88 : .72) });
          }
          posi += Math.abs(du);
        });
      }
    }
    return ev;
  }
  function novaSecao() {
    const C = CLIMAS[clima]; if (nSec >= trocaEm || !C.modos.includes(harm.modo)) mundoNovo();
    let i; do { i = Math.floor(R() * C.forms.length); } while (C.forms.length > 1 && i === ultForm); ultForm = i;
    let prog; do { prog = esc(PROGS[harm.modo]); } while (PROGS[harm.modo].length > 1 && prog === ultProg); ultProg = prog;
    const f = C.forms[i];
    sec = { C, f, prog, bar: 0, mel: f.mel ? fazMelodia(C, prog) : [], oitMel: f.mel === 'sanfona' ? 3 : 4, panArp: rr(-.3, -.1), vira: R() < .6 };
    nSec++;
  }
  const hum = () => rr(-.004, .004);
  function compasso(t0) {
    const S = sec, C = S.C, e = C.e, f = S.f, b = S.bar, d = S.prog[b], ac = acorde(d), nv = C.nivel, ultimo = b === 7;
    if (f.arp) for (const [p, n, v] of ARP[f.arp]) {
      if (ultimo && p > 3) continue;
      const t = t0 + p * e + hum(), desce = (grau(ac[0], 3) > 57 ? -12 : 0) + (clima === 'monstro' ? -12 : 0), nota = k => grau(k < 3 ? ac[k] : ac[k - 3] + 7, 3) + desce;
      if (n === 'ac') [0, 2, 3, 4].forEach((k, j) => corda(t + j * rr(.011, .018), nota(k), v * nv * rr(.6, .75), { destino: trecho, pan: S.panArp + j * .08 }));
      else corda(t, nota(n), v * nv * rr(.8, 1), { destino: trecho, pan: S.panArp + (n % 2) * .12 });
    }
    if (f.baixo) for (const [p, n, v] of BAIXO[f.baixo]) {
      if (ultimo && p > 0) continue;
      let m; if (n === 'ap') { const pd = S.prog[(b + 1) % 8]; m = grau(pd + (R() < .5 ? -1 : 1), 1); } else m = grau(n < 3 ? ac[n] : ac[0] + 7, 1);
      while (m < 36) m += 12; while (m > 55) m -= 12;
      corda(t0 + p * e + hum(), m, v * nv * rr(.85, 1), { tipo: 'baixo', destino: trecho, pan: .05, dur: e * 2.6 });
    }
    if (f.perc) {
      const P = PERC[f.perc];
      for (let p = 0; p < 6; p++) {
        const t = t0 + p * e + hum(), vira = ultimo && S.vira && p >= 3;
        if (P.bumbo && P.bumbo[p] && !vira) corpo(t, rr(92, 100), 46, .26, P.bumbo[p] * nv * .75, { destino: trecho, pele: 600, rev: .05 });
        if (P.tom && P.tom[p] && !vira) corpo(t, 230, 150, .15, P.tom[p] * nv * .5, { destino: trecho, pele: 1200, pan: .25 });
        if (P.tomg && P.tomg[p] && !vira) corpo(t, 150, 82, .3, P.tomg[p] * nv * .7, { destino: trecho, pele: 500, pan: -.2, rev: .2 });
        if (vira && (P.bumbo || P.tom || P.tomg)) corpo(t, 260 - (p - 3) * 45, 170 - (p - 3) * 35, .14, (.45 + (p - 3) * .12) * nv, { destino: trecho, pele: 1200, pan: -.3 + (p - 3) * .3 });
        if (P.pau && P.pau[p]) madeira(t, rr(1180, 1240), P.pau[p] * nv * .7, { destino: trecho, dur: .06, pan: .3 });
        if (P.pand && P.pand[p]) chiado(t, P.pand[p] * nv * .1, .09, 8600, 3, trecho, -.3);
        if (P.choc && P.choc[p]) chiado(t + rr(0, .006), P.choc[p] * nv * rr(.05, .07), .04, 6800, 1.2, trecho, .35);
      }
    }
    for (const n of S.mel) if (n.bar === b) {
      const t = t0 + n.pos * e + hum(), dur = n.dur * e, v = n.v * nv, m = grau(n.d, S.oitMel);
      if (op.espia) op.espia('melodia', m, t, n.dur, ac.map(x => grau(x, 4)));
      if (f.mel === 'flauta') flauta(t, m, dur * .92, v, { destino: trecho });
      else if (f.mel === 'sanfona') sanfona(t, m, dur * .9, v, { destino: trecho });
      else { corda(t, m, v, { destino: trecho, pan: .2, rev: .3 }); if (n.dur >= 3) corda(t + .012, m - 12, v * .5, { destino: trecho, pan: .3 }); }
    }
  }
  // agenda tudo o que começa antes de `ate`
  function agenda(ate) {
    if (!clima) return;
    while (prox < ate) {
      if (prox < pausaAte) { prox = pausaAte; continue; }
      if (!sec) novaSecao();
      if (espera > 0) { // respiro: silêncio de um ou dois compassos; às vezes uma onda passa
        if (R() < .35 && (clima === 'mapa' || clima === 'capa')) varre(prox + .1, sec.C.e * 6 * .9, 300, rr(700, 1000), .03, { tipo: 'lowpass', q: .5, at: .5, pan: rr(-.5, .5), destino: trecho });
        prox += sec.C.e * 6; espera--; continue;
      }
      compasso(prox); prox += sec.C.e * 6;
      if (++sec.bar >= 8) { const r = sec.C.resp; sec = null; if (R() < r[0]) espera = r[1] + Math.floor(R() * (r[2] - r[1] + 1)); }
    }
  }
  function mudaClima(nome, quando) {
    if (!CLIMAS[nome] || nome === clima) return;
    const t = Math.max(quando || 0, ctx.currentTime); const primeiro = clima === null; clima = nome;
    novoTrecho(t); sec = null; espera = 0; prox = Math.max(pausaAte, t + (primeiro ? .25 : .45));
  }
  // cala a música por `seg` segundos (vitória, baú) e volta com seção nova
  function segura(seg, quando) { const t = Math.max(quando || 0, ctx.currentTime); novoTrecho(t); sec = null; espera = 0; pausaAte = t + seg; prox = Math.max(prox, pausaAte); }
  function volumes(mus, sfx, mudo, quando) {
    const t = Math.max(quando || 0, ctx.currentTime);
    volMus.gain.setTargetAtTime(mus, t, .04); volSfx.gain.setTargetAtTime(sfx, t, .04); mestre.gain.setTargetAtTime(mudo ? 0 : 1, t, .03);
  }
  novoTrecho(0);
  return { fx, agenda, clima: mudaClima, segura, volumes, FX: Object.keys(FX), get harm() { return harm; }, get climaAtual() { return clima; }, nos: { soma, limit, pos, busMus, busSfx }, tijolos: { corda, flauta, sanfona, sino, madeira, metal } };
}

/* ---------- fachada usada pelo jogo ---------- */
const Som = {
  ctx: null, motor: null, cfg: { mus: .6, sfx: .8, mudo: false }, climaQuero: 'capa', relogio: null,
  // chamado no primeiro gesto (toque, clique ou tecla): só aí o navegador deixa o som sair
  liga() {
    if (this.cfg.mudo && !this.ctx) return;
    try {
      if (!this.ctx) {
        const AC = g.AudioContext || g.webkitAudioContext; if (!AC) return;
        this.ctx = new AC({ latencyHint: 'interactive' }); this.motor = criaMotor(this.ctx);
        this.aplica(); this.motor.clima(this.climaQuero);
        this.relogio = setInterval(() => { if (this.ctx.state === 'running') this.motor.agenda(this.ctx.currentTime + .4); }, 90);
        document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) this.ctx.suspend(); else if (!this.cfg.mudo) this.ctx.resume(); });
      }
      if (this.ctx.state === 'suspended' && !this.cfg.mudo && !document.hidden) this.ctx.resume();
    } catch (e) { }
  },
  ganhos(c) { return [c.mus * c.mus * 1.6, c.sfx * c.sfx * 1.3]; },   // botão de volume com curva quadrática (mais fino embaixo)
  aplica() { if (this.motor) { const [m, s] = this.ganhos(this.cfg); this.motor.volumes(m, s, this.cfg.mudo); } },
  ajusta(c) { Object.assign(this.cfg, c); this.aplica(); if (this.ctx) { if (this.cfg.mudo) setTimeout(() => { if (this.cfg.mudo && this.ctx) this.ctx.suspend(); }, 200); else this.liga(); } },
  fx(nome, o, atraso) { if (this.motor && !this.cfg.mudo && this.ctx.state === 'running') this.motor.fx(nome, o, this.ctx.currentTime + (atraso || 0)); },
  clima(c) { this.climaQuero = c; if (this.motor) this.motor.clima(c); },
  segura(s) { if (this.motor) this.motor.segura(s); }
};

const api = { criaMotor, Som, CLIMAS };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else { g.SomTesouro = api; g.Som = Som; }
})(typeof window !== 'undefined' ? window : globalThis);
