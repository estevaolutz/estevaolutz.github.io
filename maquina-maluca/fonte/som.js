// ---------- som: tudo sintetizado na hora por DSP próprio (nenhum arquivo, nenhuma amostra de terceiros) ----------
// Cada som é calculado uma vez em JavaScript (modos amortecidos, Karplus-Strong, FM, ruído filtrado), guardado num
// AudioBuffer e tocado com 2 a 4 nós: barato em celular fraco e sem estalos (toda amostra começa e termina em zero).
// Saída: efeitos e música em barramentos separados → reverberação curta → limitador → ceifador suave (nunca passa de −1 dBFS).
// A síntese fica numa função fechada em si mesma (só depende da taxa de amostragem): assim o mesmo código roda aqui e,
// pelo texto dela, num Web Worker — os sons são calculados fora da linha principal e o jogo não engasga em celular fraco.
const DSP = function (SR) {
  const TAU = Math.PI * 2;
  const rngF = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;

  // ---- primitivas de DSP ----
  const mk = (dur) => new Float32Array(Math.max(8, Math.round(dur * SR)));
  function ruido(n, r) { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = r() * 2 - 1; return x; }
  // filtro de estado variável (TPT): modo lp | bp | hp; fc em Hz ou função do tempo (s)
  function svf(x, modo, fc, q) {
    const n = x.length, y = new Float32Array(n), k = 1 / (q || 0.707), dyn = typeof fc === 'function';
    let g = 0, a1 = 0, a2 = 0, a3 = 0, ic1 = 0, ic2 = 0;
    const set = (f) => { g = Math.tan(Math.PI * cl(f, 15, SR * 0.45) / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; };
    if (!dyn) set(fc);
    for (let i = 0; i < n; i++) {
      if (dyn && (i & 15) === 0) set(fc(i / SR));
      const v3 = x[i] - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3;
      ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
      y[i] = modo === 'lp' ? v2 : modo === 'bp' ? v1 * k : x[i] - k * v1 - v2;
    }
    return y;
  }
  // soma de senoides amortecidas: [freq, amplitude, decaimento em s]
  function modos(dur, lista, r, mult) {
    const y = mk(dur); mult = mult || 1;
    for (const [f0, a, d] of lista) {
      const f = f0 * mult; if (f > SR * 0.45) continue;
      const w = TAU * f / SR, ph = r ? r() * TAU : 0, kd = Math.exp(-1 / (d * SR)); let e = a;
      for (let i = 0; i < y.length; i++) { y[i] += Math.sin(w * i + ph) * e; e *= kd; if (e < 1e-5) break; }
    }
    return y;
  }
  // senoide com frequência variável f(t) e envelope e(t)
  function varre(dur, f, e, harm) {
    const y = mk(dur); let ph = 0;
    for (let i = 0; i < y.length; i++) { const t = i / SR; ph += TAU * f(t) / SR; let s = Math.sin(ph); if (harm) for (let h = 0; h < harm.length; h++) s += harm[h] * Math.sin(ph * (h + 2)); y[i] = s * e(t); }
    return y;
  }
  // ruído com envelope exponencial (ataque em s, decaimento em s)
  function sopro(dur, r, at, dec) { const y = ruido(Math.round(dur * SR), r); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] *= (at ? Math.min(1, t / at) : 1) * Math.exp(-Math.max(0, t - (at || 0)) / dec); } return y; }
  function soma(dst, src, g, quando) { const o = Math.round((quando || 0) * SR); for (let i = 0; i < src.length && i + o < dst.length; i++) dst[i + o] += src[i] * (g == null ? 1 : g); return dst; }
  function satura(y, drive) { for (let i = 0; i < y.length; i++) y[i] = Math.tanh(y[i] * drive); return y; }
  // acabamento: tira o contínuo, rampa de entrada e de saída (sem estalos) e leva o pico a um valor fixo
  function acab(y, pico, ain, aout) {
    let x1 = 0, y1 = 0, m = 0; const n = y.length, R = 1 - 2 * Math.PI * 12 / SR;
    for (let i = 0; i < n; i++) { const x = y[i]; y1 = x - x1 + R * y1; x1 = x; y[i] = y1; }
    const na = Math.max(2, Math.round((ain == null ? 0.0008 : ain) * SR)), no = Math.min(n >> 1, Math.round((aout == null ? 0.015 : aout) * SR));
    for (let i = 0; i < na && i < n; i++) y[i] *= i / na;
    for (let i = 0; i < no; i++) { const k = i / no; y[n - 1 - i] *= k * k * (3 - 2 * k); }
    for (let i = 0; i < n; i++) { const a = Math.abs(y[i]); if (a > m) m = a; }
    if (m > 0) { const g = (pico || 0.8) / m; for (let i = 0; i < n; i++) y[i] *= g; }
    return y;
  }
  // laço sem emenda: funde o fim com o começo (potência constante)
  function laco(x, xf) { xf = Math.round(xf * SR); const n = x.length - xf, y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = x[i]; for (let i = 0; i < xf; i++) { const k = i / xf; y[i] = x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k); } return y; }
  // corda dedilhada (Karplus-Strong afinado): brilho 0..1, t60 em s, pos = ponto do dedo, dureza = Hz do filtro da excitação
  function corda(f, dur, o, r) {
    const s = 0.5 - 0.45 * (o.brilho == null ? 0.5 : o.brilho), D = SR / f - s, N = Math.floor(D), fr = D - N, n = Math.round(dur * SR), y = new Float32Array(n), L = N + 3, d = new Float32Array(L);
    let ex = svf(ruido(N, r), 'lp', o.dureza || 3000, 0.7); const pk = Math.max(1, Math.round((o.pos || 0.2) * N)), e2 = new Float32Array(N); let mx = 0;
    for (let i = 0; i < N; i++) { e2[i] = ex[i] - ex[(i - pk + N) % N]; mx = Math.max(mx, Math.abs(e2[i])); }
    const perda = Math.pow(10, -3 / ((o.t60 || 1) * f)); let w = 0, r1 = 0;
    for (let i = 0; i < n; i++) {
      const rd = (1 - fr) * d[(w - N + L) % L] + fr * d[(w - N - 1 + L) % L], lp = (1 - s) * rd + s * r1; r1 = rd;
      const v = (i < N ? e2[i] / mx : 0) + perda * lp; d[w] = v; y[i] = v; w = (w + 1) % L;
    }
    return y;
  }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // ---- fábrica de sons: nome → função(variação, semente) → Float32Array ----
  const batida = (lista, dur, ru, pico) => (v, r) => {   // impacto: modos + estalo de ruído; cada variação muda um pouco a afinação
    const m = 1 + (v - 1) * 0.07 + (r() - .5) * 0.03, y = modos(dur, lista, r, m);
    if (ru) soma(y, svf(sopro(Math.min(dur, ru[2] * 6), r, 0, ru[2]), ru[0], ru[1] * m, ru[4] || 1), ru[3]);
    return acab(y, pico || 0.8);
  };
  const F = {
    // --- impactos por material ---
    madeira: batida([[520, 1, .045], [1258, .5, .03], [2130, .25, .018]], .2, ['bp', 2500, .008, .6]),
    oco: batida([[205, 1, .09], [372, .6, .06], [690, .3, .035], [1180, .15, .02]], .32, ['lp', 1300, .012, .7]),
    tijolo: batida([[140, .7, .03], [233, .3, .02]], .16, ['lp', 950, .022, 1.2]),
    metal: batida([[1250, 1, .32], [2900, .6, .24], [4810, .4, .17], [7000, .22, .1], [9870, .12, .06]], .9, ['hp', 4000, .004, .5]),
    ferro: batida([[86, .9, .06], [310, 1, .12], [790, .5, .2], [1730, .35, .25], [2900, .2, .15]], .75, ['lp', 700, .015, .8]),
    boliche: (v, r) => { const y = varre(.42, t => 58 + 40 * Math.exp(-t / .03), t => Math.exp(-t / .1)); soma(y, modos(.3, [[150, .6, .05], [410, .25, .03]], r, 1 + (v - 1) * .06)); soma(y, svf(sopro(.12, r, 0, .02), 'lp', 520, .8), .9); return acab(y, .85); },
    borracha: batida([[96, 1, .05], [283, .7, .09], [566, .25, .04]], .36, ['bp', 1800, .01, .45]),
    futebol: batida([[112, 1, .04], [380, .5, .05], [760, .15, .025]], .26, ['bp', 1250, .009, .5]),
    tenis: batida([[640, 1, .025], [1280, .3, .012]], .13, ['bp', 2200, .006, .5]),
    praia: batida([[320, 1, .05], [905, .4, .03]], .22, ['hp', 3000, .014, .3]),
    gude: batida([[3100, 1, .03], [5200, .5, .02], [7400, .3, .012]], .11),
    vidroToc: batida([[1650, 1, .08], [2890, .6, .06], [4420, .35, .04]], .28),
    gelo: batida([[1100, 1, .06], [2470, .5, .04], [3900, .3, .03]], .22, ['hp', 5000, .004, .25]),
    pino: batida([[820, 1, .05], [1950, .6, .035], [3300, .35, .02]], .2, ['bp', 3000, .005, .5]),
    domino: batida([[1450, 1, .022], [3100, .5, .014], [5300, .25, .008]], .09, ['hp', 3500, .003, .35]),
    macio: (v, r) => acab(svf(sopro(.2, r, .005, .05), 'lp', 420 + v * 90, .7), .7, .003),
    balaoToc: (v, r) => { const y = modos(.16, [[180, 1, .04], [410, .4, .03]], r, 1 + (v - 1) * .08); soma(y, varre(.05, t => 900 + 9000 * t, t => .12 * Math.sin(Math.PI * Math.min(1, t / .045)))); return acab(y, .7, .002); },
    ovoToc: batida([[2100, 1, .012], [3900, .4, .008]], .06),
    plastico: batida([[900, 1, .03], [2300, .4, .02]], .12, ['bp', 2600, .004, .3]),
    // --- peças com som próprio ---
    cama: (v, r) => { const y = varre(.5, t => (92 + 250 * (1 - Math.exp(-t / .07))) * (1 + .03 * Math.sin(TAU * 17 * t) * Math.exp(-t / .2)) * (1 + (v - 1) * .05), t => Math.exp(-t / .16), [.35, .12]); soma(y, svf(sopro(.08, r, 0, .012), 'bp', 900, .8), .5); return acab(y, .8, .002); },
    mola: (v, r) => { const y = varre(.85, t => (235 + v * 12) * (1 + .33 * Math.exp(-t / .22) * Math.sin(TAU * 11.5 * t)), t => Math.exp(-t / .28), [.5, .3, .12]); soma(y, modos(.5, [[1900, .16, .2], [3120, .08, .12]], r)); soma(y, svf(sopro(.03, r, 0, .006), 'hp', 2500, .7), .4); return acab(y, .8, .001); },
    bumper: (v, r) => { const y = varre(.5, t => 62 + 95 * Math.exp(-t / .025), t => .9 * Math.exp(-t / .06)); soma(y, modos(.5, [[1320, .8, .24], [2653, .35, .15], [3980, .18, .09]], r, 1 + (v - 1) * .06)); soma(y, svf(satura(varre(.06, () => 118, t => Math.exp(-t / .02)), 6), 'bp', 2100, 1.2), .35); return acab(y, .85, .0006); },
    pop: (v, r) => { const y = svf(sopro(.3, r, 0, .016), 'lp', t => 1500 + 8500 * Math.exp(-t / .02), .7); soma(y, varre(.2, t => 62 + 85 * Math.exp(-t / .02), t => .8 * Math.exp(-t / .04))); soma(y, svf(sopro(.2, r, .004, .05), 'bp', 780 + v * 70, 1.4), .25); return acab(y, .92, .0003); },
    vidro: (v, r) => {
      const y = svf(sopro(.95, r, 0, .028), 'hp', 2500, .7);
      for (let i = 0; i < 28; i++) { const t0 = Math.pow(r(), 1.7) * .55, f = 2000 + r() * 6500; soma(y, modos(.12, [[f, .25 + r() * .5, .02 + r() * .05], [f * 1.48, .2, .015]], r), (1 - t0) * .8, t0); }
      const ch = svf(ruido(Math.round(.7 * SR), r), 'hp', 5200, .7); for (let i = 0; i < ch.length; i++) { const t = i / SR; ch[i] *= .22 * Math.exp(-t / .22) * (0.4 + 0.6 * Math.abs(Math.sin(t * 61 + Math.sin(t * 17) * 3))); } soma(y, ch, 1, .06);
      soma(y, modos(.2, [[430, .4, .03]], r)); return acab(y, .9, .0004);
    },
    ovo: (v, r) => { const y = mk(.32); for (let i = 0; i < 6; i++) soma(y, svf(sopro(.012, r, 0, .0025), 'bp', 2400 + r() * 1800, 1.5), .5 + r() * .5, r() * .035); soma(y, svf(sopro(.3, r, .012, .07), 'lp', t => 300 + 420 * Math.exp(-t / .05), 1.1), .9, .015); return acab(y, .8); },
    canhao: (v, r) => { const y = varre(1.15, t => 36 + 62 * Math.exp(-t / .08), t => Math.exp(-t / .3)); soma(y, svf(sopro(.8, r, 0, .2), 'lp', t => 150 + 2400 * Math.exp(-t / .07), .7), .9); satura(y, 1.6); soma(y, svf(sopro(1.1, r, .02, .4), 'lp', 300, .7), .18); return acab(y, .95, .0005, .12); },
    boom: (v, r) => {
      const y = varre(1.9, t => 27 + 46 * Math.exp(-t / .14), t => Math.exp(-t / .55)); soma(y, svf(sopro(1.4, r, 0, .42), 'lp', t => 120 + 3900 * Math.exp(-t / .11), .7), 1.2); satura(y, 2.2);
      const d = mk(1.6); for (let i = 0; i < 40; i++) { const t0 = .15 + Math.pow(r(), 1.5) * 1.0; soma(d, svf(sopro(.02, r, 0, .004), 'bp', 900 + r() * 2400, 2), (.25 + r() * .4) * (1.3 - t0), t0); } soma(y, d, .5);
      soma(y, svf(sopro(1.9, r, .05, .7), 'lp', 240, .7), .22); return acab(y, .95, .0005, .2);
    },
    foguete: (v, r) => {
      const n = Math.round(2.8 * SR), e = (t) => Math.min(1, t / .07) * (t < 2.2 ? 1 : Math.max(0, 1 - (t - 2.2) / .6));
      const y = svf(ruido(n, r), 'bp', t => 600 + 2000 * Math.min(1, t / 2.4), .8), g = svf(ruido(n, r), 'lp', 230, .7);
      for (let i = 0; i < n; i++) { const t = i / SR; y[i] = (y[i] * .8 + g[i] * 1.6 * (1 + .35 * Math.sin(TAU * 34 * t))) * e(t); }
      soma(y, varre(2.6, t => 800 + 1500 * Math.min(1, t / 2.3), t => .05 * e(t))); return acab(y, .8, .03, .1);
    },
    portal: (v, r) => { const e = t => Math.min(1, t / .012) * Math.exp(-t / .16); const y = varre(.55, t => 220 + 1180 * Math.exp(-t / .09), e); soma(y, varre(.55, t => 224 + 1190 * Math.exp(-t / .092), e)); soma(y, varre(.4, t => 300 + 1500 * Math.min(1, t / .3), t => .4 * Math.sin(Math.PI * Math.min(1, t / .38)) ** 2), 1, .06); for (let i = 0; i < y.length; i++) y[i] *= 1 + .3 * Math.sin(TAU * 43 * i / SR); return acab(y, .75, .004); },
    sino: (v, r) => { const f = hz(84); const y = modos(1.5, [[f, 1, .85], [f * 2, .45, .65], [f * 2.76, .42, .45], [f * 5.4, .28, .22], [f * 8.93, .13, .1]], r); soma(y, svf(sopro(.02, r, 0, .003), 'hp', 3000, .7), .3); return acab(y, .8, .0006, .1); },
    alvo_dardo: batida([[196, .8, .05], [260, 1, .06], [540, .5, .04], [1120, .2, .02]], .3, ['lp', 2000, .012, .9]),
    alvo_raquete: batida([[420, 1, .12], [843, .4, .08], [1270, .25, .05], [2500, .1, .02]], .4, ['bp', 2200, .006, .5]),
    alvo_lua: batida([[196, 1, 1.1], [395, .4, .8], [523, .25, .55], [880, .12, .3]], 1.8, ['lp', 600, .03, .5], .7),
    clique: (v, r) => { const y = modos(.5, [[380, 1, .03], [1250, .5, .02]], r); soma(y, svf(sopro(.02, r, 0, .004), 'bp', 2600, 1), .5); const z = svf(satura(varre(.36, t => 180 + 560 * (t / .3) ** 2, t => Math.sin(Math.PI * Math.min(1, t / .34)) ** 1.5), 2.5), 'lp', 2600, .8); soma(y, z, .45, .05); return acab(y, .8, .0006); },
    corte: (v, r) => { const y = mk(.16), k = () => { const c = modos(.06, [[3800, 1, .02], [6100, .5, .012]], r, .9 + r() * .2); soma(c, svf(sopro(.03, r, 0, .005), 'hp', 4000, .7), .8); return c; }; soma(y, k(), .7); soma(y, svf(sopro(.04, r, .01, .012), 'bp', 5200, 1.2), .25, .008); soma(y, k(), 1, .04); return acab(y, .75, .0004); },
    tesoura: (v, r) => acab(soma(modos(.08, [[3500, 1, .02], [5800, .5, .012]], r, .9 + v * .08), svf(sopro(.03, r, 0, .004), 'hp', 4000, .7), .6), .6, .0004),
    strike: (v, r) => { const y = mk(.8); for (let i = 0; i < 9; i++) soma(y, modos(.2, [[820, 1, .05], [1950, .6, .035], [3300, .35, .02]], r, .8 + r() * .45), .5 + r() * .5, r() * .36); soma(y, varre(.5, t => 70 + 30 * Math.exp(-t / .1), t => .5 * Math.exp(-t / .16))); soma(y, svf(sopro(.5, r, .01, .15), 'lp', 600, .7), .35); return acab(y, .9, .0006); },
    // --- interface ---
    pega: (v, r) => acab(varre(.09, t => 420 + 2600 * t, t => Math.exp(-t / .03)), .6, .003),
    solta: batida([[300, 1, .03], [820, .3, .02]], .1, ['lp', 1500, .006, .5], .65),
    gira: (v, r) => acab(soma(modos(.03, [[2400 + v * 300, 1, .006]], r), svf(sopro(.02, r, 0, .003), 'hp', 3000, .7), .7), .5, .0003, .005),
    erro: (v, r) => { const y = mk(.22); for (const t0 of [0, .09]) soma(y, svf(satura(varre(.08, () => 155, t => Math.sin(Math.PI * Math.min(1, t / .075))), 3), 'lp', 900, .8), 1, t0); return acab(y, .6, .003); },
    ui: batida([[1200, 1, .012], [2600, .4, .008]], .05, null, .5),
    liga: (v, r) => { const y = modos(.55, [[170, 1, .05], [520, .5, .03]], r); soma(y, svf(sopro(.03, r, 0, .006), 'bp', 1800, 1), .7); soma(y, svf(sopro(.45, r, .25, .08), 'bp', t => 400 + 1500 * Math.min(1, t / .3), 2), .35, .04); soma(y, varre(.4, t => 110 + 130 * Math.min(1, t / .3), t => .3 * Math.sin(Math.PI * Math.min(1, t / .38))), 1, .04); return acab(y, .75, .0006); },
    desliga: (v, r) => { const y = modos(.4, [[150, 1, .05], [430, .5, .03]], r); soma(y, svf(sopro(.03, r, 0, .006), 'bp', 1500, 1), .7); soma(y, varre(.3, t => 240 - 150 * Math.min(1, t / .25), t => .3 * Math.sin(Math.PI * Math.min(1, t / .28))), 1, .03); return acab(y, .7, .0006); },
    devolve: (v, r) => acab(svf(sopro(.16, r, .02, .05), 'bp', t => 1900 - 9000 * Math.min(t, .15), 1.5), .5, .005),
    // --- laços (atrito de rolar, vento, motor) ---
    rolar: (v, r) => { const n = Math.round(2.3 * SR), x = svf(ruido(n, r), 'lp', 1500, .7), m = svf(ruido(n, r), 'lp', 22, .7); let mm = 0; for (let i = 0; i < n; i++) mm = Math.max(mm, Math.abs(m[i])); for (let i = 0; i < n; i++) x[i] *= .45 + .55 * Math.abs(m[i]) / mm; return acab(laco(x, .3), .7, 0, 0); },
    vento: (v, r) => { const n = Math.round(2.3 * SR), x = svf(ruido(n, r), 'bp', 520, .5); for (let i = 0; i < n; i++) x[i] *= 1 + .22 * Math.sin(TAU * 27 * i / SR); return acab(laco(x, .3), .7, 0, 0); },
    motor: (v, r) => { const n = Math.round(1.25 * SR), x = svf(ruido(n, r), 'lp', 320, .7); for (let i = 0; i < n; i++) { const t = i / SR, ph = TAU * 48 * t + .4 * Math.sin(TAU * 12 * t); x[i] = x[i] * 1.5 + Math.sin(ph) * .5 + Math.sin(2 * ph) * .3 + Math.sin(3 * ph) * .16; } return acab(laco(x, .25), .7, 0, 0); },
    // --- instrumentos da trilha (v = nota MIDI de base) ---
    baixo: (m, r) => { const f = hz(m), y = corda(f, 1.5, { brilho: .22, t60: 1.5, pos: .28, dureza: 1400 }, r); soma(y, varre(1.2, t => f * (1 + .012 * Math.exp(-t / .03)), t => .28 * Math.exp(-t / .5))); soma(y, svf(sopro(.04, r, 0, .008), 'lp', 500, .7), .25); return acab(svf(y, 'lp', 1500, .7), .8, .002, .08); },
    tecla: (m, r) => { const f = hz(m), w = TAU * f / SR, tau = cl(1.0 * Math.pow(220 / f, .4), .35, 1.6), bell = 14 * f < SR * .4, y = mk(Math.min(2.4, tau * 3)); for (let i = 0; i < y.length; i++) { const t = i / SR, I = .22 + 1.1 * Math.exp(-t / .22); y[i] = (Math.sin(w * i + I * Math.sin(w * i)) * .8 + (bell ? Math.sin(w * i + .9 * Math.exp(-t / .05) * Math.sin(w * 14 * i)) * .3 : 0)) * Math.exp(-t / tau); } return acab(y, .8, .002, .1); },
    vibra: (m, r) => { const f = hz(m), y = modos(2.2, [[f, 1, cl(.9 * Math.pow(440 / f, .5), .4, 1.5)], [f * 3.98, .22, .22], [f * 9.9, .07, .05]], null); soma(y, svf(sopro(.02, r, 0, .004), 'lp', 2500, .7), .15); return acab(y, .8, .0015, .15); },
    marimba: (m, r) => { const f = hz(m), y = modos(.8, [[f, 1, cl(.3 * Math.pow(330 / f, .5), .12, .5)], [f * 3.93, .3, .07], [f * 9.2, .1, .02]], null); soma(y, svf(sopro(.02, r, 0, .003), 'bp', 1800, 1), .2); return acab(y, .8, .0012, .05); },
    kalimba: (m, r) => { const f = hz(m), y = modos(1.1, [[f, 1, .42], [f * 5.4, .25, .05], [f * 2.01, .08, .2]], null); soma(y, svf(sopro(.015, r, 0, .003), 'bp', 3200, 1.2), .3); return acab(y, .8, .001, .06); },
    pizz: (m, r) => { const f = hz(m), y = corda(f, .8, { brilho: .35, t60: .45, pos: .13, dureza: 2600 }, r), a = svf(y, 'bp', 300, 1.2), b = svf(y, 'bp', 520, 1.4); for (let i = 0; i < y.length; i++) y[i] = y[i] * .6 + a[i] * .7 + b[i] * .5; return acab(y, .8, .0012, .05); },
    clav: (m, r) => { const f = hz(m), y = corda(f, .7, { brilho: .85, t60: .5, pos: .09, dureza: 6000 }, r), a = svf(y, 'bp', 1150, 1.1); for (let i = 0; i < y.length; i++) y[i] = y[i] * .5 + a[i] * .9; return acab(y, .8, .0008, .04); },
    celesta: (m, r) => { const f = hz(m), y = modos(1.6, [[f, 1, .7], [f * 2.76, .35, .3], [f * 5.4, .2, .12], [f * 4, .12, .4]], null); soma(y, svf(sopro(.01, r, 0, .002), 'hp', 4000, .7), .15); return acab(y, .8, .0008, .1); },
    // --- percussão ---
    bumbo: (v, r) => { const y = varre(.34, t => 46 + 62 * Math.exp(-t / .028), t => Math.exp(-t / .11)); soma(y, svf(sopro(.02, r, 0, .004), 'lp', 1400, .7), .35); return acab(y, .85, .001, .04); },
    aro: (v, r) => acab(soma(modos(.09, [[1720, 1, .02], [432, .5, .03], [2890, .3, .012]], r), svf(sopro(.02, r, 0, .003), 'hp', 2500, .7), .5), .7, .0004),
    caixa: (v, r) => { const y = svf(sopro(.22, r, 0, .07), 'bp', 2600, .6); soma(y, modos(.12, [[192, .7, .04], [333, .4, .03]], r)); return acab(y, .75, .0006); },
    vass: (v, r) => acab(svf(sopro(.26, r, .05, .07), 'hp', 2600, .7), .5, .01),
    chimbal: (v, r) => { let y = mk(.09); for (const f of [3127, 4310, 5411, 6529, 8203, 9619]) soma(y, satura(varre(.09, () => f, () => 1), 4), .16); y = svf(y, 'hp', 7000, .8); const e = sopro(.09, r, 0, .022); for (let i = 0; i < y.length; i++) y[i] = (y[i] + e[i] * .6) * Math.exp(-i / SR / .025); return acab(svf(y, 'hp', 6000, .7), .6, .0004); },
    chimbalA: (v, r) => { let y = mk(.42); for (const f of [3127, 4310, 5411, 6529, 8203, 9619]) soma(y, satura(varre(.42, () => f, () => 1), 4), .16); const e = ruido(y.length, r); for (let i = 0; i < y.length; i++) y[i] = (y[i] + e[i] * .7) * Math.exp(-i / SR / .13); return acab(svf(y, 'hp', 6500, .7), .6, .0006, .03); },
    prato: (v, r) => { const y = modos(1.3, [[3270, .5, .5], [4420, .5, .4], [5630, .4, .32], [6990, .3, .25], [8560, .22, .18], [11050, .12, .12], [427, .25, .2], [1130, .2, .3]], r); soma(y, svf(sopro(1.0, r, 0, .28), 'hp', 7000, .7), .25); soma(y, svf(sopro(.02, r, 0, .004), 'bp', 4000, 1), .7); return acab(y, .6, .0005, .1); },
    pratoG: (v, r) => { const y = svf(sopro(2.4, r, .012, .75), 'hp', 3500, .7); soma(y, modos(2.2, [[2980, .22, .9], [4130, .22, .8], [5370, .18, .6], [6710, .14, .5], [9230, .1, .3], [523, .1, .7]], r)); return acab(y, .6, .004, .3); },
    ganza: (v, r) => acab(svf(sopro(.1, r, .012, .03), 'bp', 6200, .9), .45, .004),
    bloco1: batida([[1120, 1, .05], [2910, .35, .02]], .16, ['bp', 2400, .004, .3], .7),
    bloco2: batida([[760, 1, .06], [1980, .35, .025]], .18, ['bp', 1800, .004, .3], .7),
    tique: batida([[2500, 1, .009], [4700, .4, .006]], .04, ['hp', 3000, .002, .4], .5),
    taque: batida([[1650, 1, .012], [3300, .4, .007]], .05, ['hp', 2500, .002, .4], .5),
    lata: batida([[2100, 1, .11], [3340, .6, .08], [4890, .35, .05], [540, .3, .04]], .32, ['hp', 3500, .003, .3], .6),
    tom: (v, r) => acab(soma(varre(.3, t => 98 + 50 * Math.exp(-t / .04), t => Math.exp(-t / .1)), svf(sopro(.03, r, 0, .006), 'lp', 1800, .7), .3), .75, .001),
  };
  const INST = new Set(['baixo', 'tecla', 'vibra', 'marimba', 'kalimba', 'pizz', 'clav', 'celesta']);
  // reverberação curta de sala (resposta ao impulso calculada), canal c
  F.sala = (c, r) => { const n = Math.round(1.3 * SR); let x = ruido(n, r); for (let i = 0; i < n; i++) { const t = i / SR; x[i] *= Math.exp(-t / .26) * Math.min(1, t / .004); } for (const [t0, g] of [[.011, .5], [.019, -.4], [.031, .35], [.043, .3]]) x[Math.round((t0 + c * .003) * SR)] += g * 6; x = svf(svf(x, 'lp', 4200, .7), 'hp', 250, .7); let e = 0; for (let i = 0; i < n; i++) e += x[i] * x[i]; e = Math.sqrt(e); for (let i = 0; i < n; i++) x[i] /= e; return x; };
  return { F, INST, rngF, hz };
};
const SOM = (() => {
  let tFalso = null, AC = null, SR = 44100, mix = null, busSfx = null, busMus = null, duck = null, revIn = null, lim = null, ativos = 0;
  let dsp = DSP(SR), F = dsp.F, INST = dsp.INST; const cache = new Map();
  const rngF = dsp.rngF, hz = dsp.hz, cl = (v, a, b) => v < a ? a : v > b ? b : v;


  // gera (ou pega do cache) o som; instrumentos são gerados de 3 em 3 semitons e afinados pela velocidade de leitura
  const semente = (k) => { let h = 7; for (let i = 0; i < k.length; i++) h = h * 31 + k.charCodeAt(i) | 0; return h; };
  function dados(nome, v) {
    const k = nome + ':' + v; let d = cache.get(k);
    if (!d) { d = F[nome](v, rngF(semente(k))); cache.set(k, d); }
    return d;
  }
  function amostra(nome, v) {
    const d = dados(nome, v); if (d.buf && d.ctx === AC) return d.buf;
    const b = AC.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); d.buf = b; d.ctx = AC; return b;
  }
  // gera sons de antemão sem prender o quadro: num Web Worker (feito do texto da própria DSP); se o navegador não deixar, aos poucos na linha principal
  let fila = [], aquecendo = false, wk = null, wkSR = 0; const pedidos = new Set();
  function operario() {
    if (wk && wkSR !== SR) { try { wk.terminate(); } catch (e) {} wk = null; pedidos.clear(); }
    if (wk !== null) return wk;
    try {
      const src = 'const d=(' + DSP.toString() + ')(' + SR + ');onmessage=function(e){var n=e.data[0],v=e.data[1],y=null;try{y=d.F[n](v,d.rngF(e.data[2]));}catch(x){}postMessage([n,v,y,' + SR + '],y?[y.buffer]:[]);};';
      wk = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); wkSR = SR;
      wk.onmessage = (e) => { const k = e.data[0] + ':' + e.data[1]; pedidos.delete(k); if (e.data[2] && e.data[3] === SR && !cache.has(k)) cache.set(k, e.data[2]); };
      wk.onerror = () => { const resto = [...pedidos].map(k => { const i = k.lastIndexOf(':'); return [k.slice(0, i), +k.slice(i + 1)]; }); pedidos.clear(); wk = false; aquecer(resto); };
    } catch (e) { wk = false; }
    return wk;
  }
  function aquecer(lista, antes) {
    const novos = lista.filter(it => F[it[0]] && !cache.has(it[0] + ':' + it[1]));
    if (tFalso == null && typeof Worker !== 'undefined' && operario()) { for (const it of novos) { const k = it[0] + ':' + it[1]; if (!pedidos.has(k)) { pedidos.add(k); wk.postMessage([it[0], it[1], semente(k)]); } } return; }
    fila = antes ? novos.concat(fila) : fila.concat(novos);
    if (aquecendo || !fila.length) return; aquecendo = true;
    const passo = () => { const t0 = performance.now(); while (fila.length && performance.now() - t0 < 5) { const [n, v] = fila.shift(); try { dados(n, v); } catch (e) {} } if (fila.length) setTimeout(passo, 14); else aquecendo = false; };
    setTimeout(passo, 60);
  }

  // ---- montagem do grafo ----
  function montar(ctx) {
    AC = ctx; if (SR !== ctx.sampleRate) { SR = ctx.sampleRate; dsp = DSP(SR); F = dsp.F; INST = dsp.INST; } cache.clear(); ativos = 0;
    mix = AC.createGain(); busSfx = AC.createGain(); busMus = AC.createGain(); duck = AC.createGain(); revIn = AC.createGain();
    busSfx.connect(mix); busMus.connect(duck).connect(mix);
    // reverberação curta de sala (resposta ao impulso calculada)
    const cv2 = AC.createConvolver(); cv2.normalize = false; const ret = AC.createGain(); ret.gain.value = 0.9; revIn.connect(cv2).connect(ret).connect(mix);
    // a resposta da sala é o "som" sala:0 / sala:1 (um por canal). Ao vivo vem do Web Worker, sem prender o primeiro toque; fora do tempo real, na hora
    const fazIR = () => { if (AC !== ctx) return; const e = dados('sala', 0), d = dados('sala', 1), ir = ctx.createBuffer(2, e.length, SR); ir.getChannelData(0).set(e); ir.getChannelData(1).set(d); cv2.buffer = ir; };
    if (typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext) fazIR();
    else { aquecer([['sala', 0], ['sala', 1]]); let n = 0; const espera = () => { if ((cache.has('sala:0') && cache.has('sala:1')) || ++n > 40) fazIR(); else setTimeout(espera, 100); }; setTimeout(espera, 150); }
    // limitador + ceifador suave: o pico nunca chega a 0 dBFS
    lim = AC.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12;
    const pos = AC.createGain(); pos.gain.value = 0.62;
    const sh = AC.createWaveShaper(), cu = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); cu[i] = Math.sign(x) * (a < .6 ? a : .6 + .29 * Math.tanh((a - .6) / .29)); } sh.curve = cu;
    mix.connect(lim).connect(pos).connect(sh).connect(AC.destination);
    SOM.saida = sh;
  }

  const agora = () => tFalso != null ? tFalso : AC.currentTime;   // nos testes fora do tempo real o relógio é posto à mão
  // ---- tocar ----
  // o: { v variação/nota de base, g ganho, rate, pan, lp (Hz), t (tempo), mus (vai para o barramento da música), rev (0..1), dur (corta com rampa), midi }
  function tocar(nome, o) {
    if (!AC || !F[nome]) return null; o = o || {};
    const inst = INST.has(nome); let v = o.v || 0, rate = o.rate || 1;
    if (inst) { const m = o.midi; v = Math.round(m / 3) * 3; rate *= Math.pow(2, (m - v) / 12); }
    const g = o.g == null ? 1 : o.g; if (g <= 0.0005) return null;
    if (tFalso == null && ativos > 44 && g < 0.25) return null;   // teto de vozes (só em tempo real; na medição fora do tempo tudo é agendado antes)
    const t = Math.max(agora(), o.t || 0), s = AC.createBufferSource(), gn = AC.createGain();
    s.buffer = amostra(nome, v); s.playbackRate.value = rate; gn.gain.value = g;
    let no = s;
    if (o.lp && o.lp < 14000) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.5; no.connect(f); no = f; }
    no.connect(gn); no = gn;
    if (o.pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = cl(o.pan, -1, 1); no.connect(p); no = p; }
    no.connect(o.mus ? busMus : busSfx);
    if (o.rev) { const rs = AC.createGain(); rs.gain.value = o.rev; no.connect(rs).connect(revIn); }
    ativos++; s.onended = () => { ativos--; };
    s.start(t);
    if (o.dur) { const fim = t + o.dur; gn.gain.setValueAtTime(g, fim); gn.gain.setTargetAtTime(0, fim, 0.035); s.stop(fim + 0.3); }   // nota curta: abafa com rampa (sem estalo)
    return { s, gn };
  }
  // laço contínuo controlado (rolar, vento, motor): devolve { set(ganho, lpHz, rate) }
  function criarLaco(nome, fTipo) {
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = amostra(nome, 0); s.loop = true; f.type = fTipo || 'lowpass'; f.frequency.value = 800; f.Q.value = 0.6; g.gain.value = 0;
    s.connect(f).connect(g).connect(busSfx); s.start();
    return { set(ganho, fc, rate) { const t = agora(); g.gain.setTargetAtTime(ganho, t, 0.06); if (fc) f.frequency.setTargetAtTime(fc, t, 0.06); if (rate) s.playbackRate.setTargetAtTime(rate, t, 0.1); }, parar() { try { s.stop(); } catch (e) {} } };
  }
  function abaixarMusica(db, seg) { if (!AC) return; const t = agora(), k = Math.pow(10, -db / 20); duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(k, t, 0.02); duck.gain.setTargetAtTime(1, t + seg, 0.25); }

  return { montar, tocar, agora, relogio(t) { tFalso = t; }, criarLaco, aquecer, dados, abaixarMusica, hz, rngF, get F() { return F; }, get pendentes() { return pedidos.size; }, get AC() { return AC; }, get sfx() { return busSfx; }, get mus() { return busMus; }, get ativos() { return ativos; }, saida: null };
})();

// ---------- efeitos ligados à física ----------
// material de cada peça (o que soa quando algo bate nela)
const MAT = {
  boliche: 'boliche', basquete: 'borracha', tenis: 'tenis', praia: 'praia', futebol: 'futebol', gude: 'gude', ferro: 'ferro', canhao_bala: 'ferro', bigorna: 'ferro',
  balao: 'balaoToc', caixa: 'oco', barril: 'oco', ovo: 'ovoToc', domino: 'domino', tabua: 'madeira', balde: 'metal', dinamite: 'macio', foguete: 'plastico', pino: 'pino',
  rampa: 'madeira', rampa_longa: 'madeira', curva: 'madeira', funil: 'madeira', cano: 'metal', tijolos: 'tijolo', gelo: 'gelo', vidro: 'vidroToc', almofada: 'macio',
  gangorra: 'oco', alavanca: 'oco', gangorra_base: 'madeira', alavanca_base: 'madeira', roda: 'madeira', elevador: 'metal', gol: 'metal', lampada: 'vidroToc', botao: 'plastico',
  ventilador: 'metal', aspirador: 'plastico', ima: 'metal', esteira: 'macio', tesoura: 'metal', alfinete: 'metal', canhao: 'ferro', ancora: 'metal', cesta: 'oco',
};
const CESTA_MAT = { basquete: 'metal', ferro: 'metal', ovo: 'macio', praia: 'praia', tenis: 'metal' };
const PROPRIO = new Set(['cama', 'mola', 'bumper', 'sino', 'alvo', 'estrela', 'portal']);   // têm som próprio: não tocam a camada da superfície
const ROLA = new Set(['boliche', 'basquete', 'tenis', 'praia', 'futebol', 'gude', 'ferro', 'canhao_bala', 'barril']);
const FX = (() => {
  const W0 = 960; let ult = {}, janela = [], lacos = null, estrelaN = 0, rolS = 0, ventoS = 0, motorS = 0;
  const pan = (x) => Math.max(-0.7, Math.min(0.7, (x / W0 - 0.5) * 1.3)), rnd = (a, b) => a + Math.random() * (b - a);
  const vol = () => save.som ? (save.vSom == null ? 0.8 : save.vSom) : 0;
  const massa = (m) => Math.max(0.45, Math.min(1.1, 0.62 + 0.18 * Math.log(Math.max(0.05, m))));
  function um(nome, o) { const AC = SOM.AC; if (!AC || !vol()) return; o = o || {}; const t = SOM.agora(), min = o.min == null ? 0.03 : o.min; if (ult[nome] && t - ult[nome] < min) return; ult[nome] = t; SOM.tocar(nome, Object.assign({ v: Math.floor(Math.random() * 3), rate: rnd(0.95, 1.05), rev: 0.12 }, o)); }
  function bate(ev) {
    const AC = SOM.AC; if (!AC || !vol()) return; const e = ev.ex, t = SOM.agora();
    janela = janela.filter(q => t - q < 0.05); if (janela.length >= 5) return;
    const vn = ev.v, k = Math.min(1, Math.pow(vn / 11, 1.25)); if (k < 0.012) return;
    const lp = vn > 8 ? 0 : 700 + 1300 * vn, p = pan(ev.x); let tocou = false;
    const lado = (kind, m, outro, bola) => {
      let mat = kind === 'cesta' ? (CESTA_MAT[bola] || 'oco') : MAT[kind]; if (!mat) return;
      const din = m > 0, g = k * (din ? massa(m) : 0.6 * massa(outro || 1)) * (PROPRIO.has(e.a) || PROPRIO.has(e.b) ? 0.6 : 1);
      if (g < 0.02 || (ult[mat] && t - ult[mat] < 0.035)) return; ult[mat] = t; tocou = true;
      SOM.tocar(mat, { v: Math.floor(Math.random() * 3), g: g * 0.9, rate: rnd(0.94, 1.06) * (din ? 1 : 1 - 0.1 * (massa(outro || 1) - 0.7)), lp, pan: p, rev: 0.1 + 0.1 * k });
    };
    lado(e.a, e.ma, e.mb, e.ba); if (e.b !== e.a || !e.ma) lado(e.b, e.mb, e.ma, e.bb);
    if (tocou) janela.push(t);
  }
  // notas da estrela: sobem pela escala do acorde que a trilha está tocando
  function estrela(x) { const ns = MUS.notasAgora(); const m = ns[Math.min(estrelaN, ns.length - 1)]; estrelaN++; SOM.tocar('celesta', { midi: m, g: 0.5, pan: pan(x), rev: 0.3 }); SOM.tocar('celesta', { midi: m + 7, g: 0.28, pan: pan(x), rev: 0.3, t: SOM.agora() + 0.08 }); }
  function evento(ev) {
    const AC = SOM.AC; if (!AC || !vol()) return; const p = pan(ev.x), T = ev.type;
    if (T === 'bate') return bate(ev);
    if (T === 'toc') return;                                  // quem faz o som do impacto é o 'bate' (tem material e força)
    if (T === 'cama') return um('cama', { g: 0.25 + 0.45 * ev.v, pan: p, min: 0.06 });
    if (T === 'mola') return um('mola', { g: 0.6, pan: p, min: 0.08 });
    if (T === 'bumper') return um('bumper', { g: 0.6, pan: p, min: 0.05 });
    if (T === 'pop') return um('pop', { g: 0.8, pan: p, min: 0.02 });
    if (T === 'vidro') return um('vidro', { g: 0.75, pan: p, rev: 0.25 });
    if (T === 'ovo') return um('ovo', { g: 0.8, pan: p });
    if (T === 'canhao') { SOM.abaixarMusica(4, 0.35); return um('canhao', { g: 0.85, pan: p, rev: 0.3 }); }
    if (T === 'boom') { SOM.abaixarMusica(6, 0.7); return um('boom', { g: 0.95, pan: p, rev: 0.35, min: 0.08 }); }
    if (T === 'foguete') return um('foguete', { g: 0.5, pan: p, v: 0 });
    if (T === 'portal') return um('portal', { g: 0.45, pan: p, rev: 0.3 });
    if (T === 'estrela') return estrela(ev.x);
    if (T === 'sino') return um('sino', { g: 0.5, pan: p, rev: 0.3, rate: 0.75 });
    if (T === 'alvo') return um(ev.ex === 'tenis' ? 'alvo_raquete' : ev.ex === 'foguete' ? 'alvo_lua' : 'alvo_dardo', { g: 0.7, pan: p, rev: 0.25, min: 0.12 });
    if (T === 'clique') return um('clique', { g: 0.7, pan: p });
    if (T === 'corte') return um('corte', { g: 0.6, pan: p });
    if (T === 'tesoura') return um('tesoura', { g: 0.4, pan: p });
    if (T === 'strike') return um('strike', { g: 0.75, pan: p, rev: 0.3 });
  }
  const ui = (nome, g) => { if (SOM.AC && vol()) um(nome, { g: (g || 0.5), rev: 0.05, min: 0.02 }); };
  // laços contínuos: seguem a simulação quadro a quadro (sem a máquina ligada ficam mudos)
  function continuo(sim) {
    const AC = SOM.AC; if (!AC) return;
    if (!lacos) { if (!vol() || !sim) return; lacos = { rolar: SOM.criarLaco('rolar'), vento: SOM.criarLaco('vento', 'bandpass'), motor: SOM.criarLaco('motor') }; }
    let rol = 0, rolK = null, vento = 0, motor = 0;
    if (sim && vol()) {
      rol = sim.st.roll || 0; rolK = sim.st.rollK;
      for (const b of sim.bodies()) { const m = sim.metaOf(b), k = m.kind; if ((k === 'ventilador' || k === 'aspirador') && sim.active(m)) vento = Math.max(vento, k === 'aspirador' ? 1.2 : 1); else if ((k === 'esteira' || k === 'roda' || k === 'elevador') && sim.active(m)) motor = 1; }
    }
    const kr = Math.max(0, Math.min(1, (rol - 1.2) / 9)), pes = rolK === 'boliche' || rolK === 'ferro' || rolK === 'barril', leve = rolK === 'gude' || rolK === 'tenis';
    rolS += (kr - rolS) * 0.3; ventoS += (vento - ventoS) * 0.1; motorS += (motor - motorS) * 0.1;
    lacos.rolar.set(rolS * (pes ? 0.3 : leve ? 0.12 : 0.18), (pes ? 240 : leve ? 1500 : 600) + rol * (pes ? 45 : 170), pes ? 0.8 : 1.1);
    lacos.vento.set(ventoS * 0.07, 480 + 200 * ventoS, 1); lacos.motor.set(motorS * 0.05, 700, 1);
  }
  // gera de antemão (aos poucos, no tempo livre) os sons que a fase pode pedir: sem isso o primeiro choque de cada material travava um quadro em celular fraco
  const ESPECIAIS = { cama: ['cama'], mola: ['mola'], bumper: ['bumper'], balao: ['pop'], balao_preso: ['pop', 'corte'], vidro: ['vidro'], ovo: ['ovo'], canhao: ['canhao', 'ferro'], dinamite: ['boom'], foguete: ['foguete'], portal: ['portal'], sino: ['sino'], botao: ['clique'], pendulo: ['corte', 'ferro'], tesoura: ['tesoura', 'corte'], pinos: ['strike', 'pino'], estrela: ['celesta'], alfinete: ['pop'], cesta: ['oco', 'metal', 'macio'] };
  function preparar(L) {
    if (!SOM.AC || !L) return; const nomes = new Set(['madeira', 'tijolo', 'rolar', 'vento', 'motor']);
    const tipos = (L.fixed || []).map(p => p.type).concat(Object.keys(L.bin || PARTS));
    for (const t of tipos) { if (MAT[t]) nomes.add(MAT[t]); for (const n of ESPECIAIS[t] || []) nomes.add(n); if (t === 'ventilador' || t === 'aspirador') nomes.add('vento'); if (t === 'esteira' || t === 'roda' || t === 'elevador') nomes.add('motor'); }
    for (const g of L.goals || []) if (g.type === 'alvo') nomes.add(g.kind === 'tenis' ? 'alvo_raquete' : g.kind === 'foguete' ? 'alvo_lua' : 'alvo_dardo');
    const l = []; for (const n of nomes) { if (n === 'celesta') { for (let m = 60; m <= 96; m += 3) l.push([n, m]); } else for (let v = 0; v < (n === 'rolar' || n === 'vento' || n === 'motor' ? 1 : 3); v++) l.push([n, v]); }
    SOM.aquecer(l);
  }
  return { evento, ui, continuo, preparar, zerar() { estrelaN = 0; ult = {}; janela = []; }, soltar() { if (lacos) { for (const k in lacos) lacos[k].parar(); lacos = null; } } };
})();
