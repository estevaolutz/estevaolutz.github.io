/* Porta Certa — instrumentos e ruídos, todos sintetizados e PRÉ-RENDERIZADOS.
 *
 * Cada nota/efeito é montado com osciladores num OfflineAudioContext (que roda
 * fora da linha principal) e vira um AudioBuffer. Durante o jogo só se tocam
 * buffers prontos: nada de síntese ao vivo, nada de engasgo em celular fraco.
 * Timbres por zonas de 5 semitons; a altura exata sai na velocidade de leitura.
 */
(function () {
  'use strict';
  const PC = (window.PC = window.PC || {});
  const RATE = 32000, ZONE = 5;
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const OAC = () => window.OfflineAudioContext || window.webkitOfflineAudioContext;

  /* ---------- tijolos ---------- */
  function kit(c, out) {
    const nyq = RATE * 0.46;
    const env = (g, t, a, peak, tau) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, tau); };
    let nb = null;
    const nbuf = () => { if (!nb) { nb = c.createBuffer(1, RATE, RATE); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return nb; };
    const K = {
      c, out, hz,
      osc(type, f, t, gain, tau, a, dest, f2, ft) {
        if (f >= nyq) return null;
        const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
        if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + (ft || 0.03));
        env(g, t, a || 0.002, gain, tau); o.connect(g); g.connect(dest || out); o.start(t); o.stop(t + (a || 0) + tau * 9); return o;
      },
      fm(f, ratio, idx, t, gain, tau, idxTau, dest, a) {
        const o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = c.createGain();
        o.frequency.value = f; m.frequency.value = Math.min(f * ratio, nyq);
        mg.gain.setValueAtTime(f * idx, t); mg.gain.setTargetAtTime(f * idx * 0.05, t, idxTau);
        m.connect(mg); mg.connect(o.frequency); env(g, t, a || 0.002, gain, tau); o.connect(g); g.connect(dest || out);
        o.start(t); m.start(t); o.stop(t + tau * 9); m.stop(t + tau * 9);
      },
      noise(t, gain, tau, type, f, q, a, f2, ft, dest) {
        const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
        s.buffer = nbuf(); s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q || 0.8;
        if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + (ft || tau * 3));
        env(g, t, a || 0.001, gain, tau); s.connect(fl); fl.connect(g); g.connect(dest || out);
        s.start(t, Math.random() * 0.5); s.stop(t + (a || 0) + tau * 9);
      },
      lp(f, q, dest) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q || 0.7; b.connect(dest || out); return b; },
      gain(v, dest) { const g = c.createGain(); g.gain.value = v; g.connect(dest || out); return g; },
      // corda dedilhada (Karplus-Strong com afinação fracionária)
      string(f, dur, damp, soft, dest) {
        const n = Math.floor(RATE * dur), b = c.createBuffer(1, n, RATE), d = b.getChannelData(0);
        const P = RATE / f - 0.5, N = Math.floor(P), fr = P - N, ring = new Float32Array(N + 1); let l = 0;
        for (let i = 0; i <= N; i++) { l += (1 - soft) * ((Math.random() * 2 - 1) - l); ring[i] = l; }
        const pk = Math.max(2, Math.floor(N * 0.18)), src = ring.slice(); for (let i = 0; i <= N; i++) ring[i] = src[i] - 0.8 * src[(i + pk) % (N + 1)]; // ponto de ataque
        let p = 0, prev = 0; const M = N + 1;
        for (let i = 0; i < n; i++) { const a = ring[p], bb = ring[(p + 1) % M], v = a * (1 - (1 - fr)) + bb * (1 - fr); const y = damp * 0.5 * (v + prev); prev = v; d[i] = a; ring[p] = y; p = (p + 1) % M; }
        const s = c.createBufferSource(); s.buffer = b; s.connect(dest || out); s.start(0);
      },
    };
    return K;
  }

  /* ---------- instrumentos: [mais grave, mais aguda, duração, nível, desenho(K, f)] ---------- */
  const INST = {
    marimba: [36, 91, 1.1, 1, (K, f) => { const t = 0.002, s = Math.min(1.4, 260 / f); K.osc('sine', f, t, 0.8, 0.13 + 0.12 * s); K.osc('sine', f * 3.98, t, 0.2, 0.035); K.osc('sine', f * 9.6, t, 0.05, 0.012); K.noise(t, 0.12, 0.006, 'bandpass', 1900, 1.2); }],
    kalimba: [48, 96, 1.5, 0.9, (K, f) => { const t = 0.002; K.osc('sine', f, t, 0.7, 0.32); K.osc('sine', f * 2.0, t, 0.1, 0.16); K.osc('sine', f * 5.42, t, 0.12, 0.035); K.noise(t, 0.16, 0.004, 'bandpass', 3200, 2); K.osc('triangle', f / 2, t, 0.07, 0.05); }],
    vidro: [54, 100, 2.4, 0.8, (K, f) => { const t = 0.002; K.osc('sine', f, t, 0.5, 0.55, 0.012); K.osc('sine', f * 2.003, t, 0.13, 0.3, 0.01); K.osc('sine', f * 2.76, t, 0.09, 0.1); K.osc('sine', f * 5.18, t, 0.03, 0.04); K.osc('sine', f * 0.998, t, 0.3, 0.6, 0.03); }],
    eletrico: [40, 91, 1.8, 0.95, (K, f) => { const t = 0.002; K.fm(f, 1, 1.5, t, 0.62, 0.36, 0.16); K.fm(f * 1.002, 14, 0.18, t, 0.07, 0.03, 0.02); K.osc('sine', f * 2, t, 0.06, 0.2); }],
    nylon: [40, 91, 1.6, 1, (K, f) => { const o = K.lp(Math.min(4200, 900 + f * 5), 0.5); K.string(f, 1.6, 0.9945 - Math.min(0.006, f / 200000), 0.55, K.gain(1.1, o)); K.osc('sine', f, 0.002, 0.16, 0.16); }],
    log: [40, 91, 0.9, 1, (K, f) => { const t = 0.002; K.osc('sine', f * 1.5, t, 0.8, 0.1, 0.002, null, f, 0.022); K.osc('sine', f * 2.7, t, 0.12, 0.03); K.noise(t, 0.2, 0.008, 'bandpass', 1500, 1.5); }],
    sino: [48, 96, 2.6, 0.75, (K, f) => { const t = 0.002; K.fm(f, 3.51, 1.5, t, 0.36, 0.55, 0.22); K.osc('sine', f, t, 0.25, 0.6, 0.004); K.osc('sine', f * 2.01, t, 0.06, 0.35); }],
    vibe: [43, 96, 2.2, 0.9, (K, f) => {
      const c = K.c, tr = c.createGain(), l = c.createOscillator(), lg = c.createGain(); tr.gain.value = 0.82; l.frequency.value = 4.6; lg.gain.value = 0.18; l.connect(lg); lg.connect(tr.gain); tr.connect(K.out); l.start(0);
      const t = 0.002; K.osc('sine', f, t, 0.66, 0.5, 0.003, tr); K.osc('sine', f * 3.99, t, 0.1, 0.1, 0.002, tr); K.osc('sine', f * 10, t, 0.02, 0.02, 0.001, tr); K.noise(t, 0.05, 0.005, 'bandpass', 2400, 1.4);
    }],
    // piano de feltro: parciais com leve inarmonia, martelo macio
    feltro: [38, 93, 2.4, 1, (K, f) => {
      const t = 0.003, B = 0.00035, o = K.lp(Math.min(5200, 700 + f * 4.5), 0.4);
      for (let n = 1; n <= 8; n++) { const fn = f * n * Math.sqrt(1 + B * n * n); K.osc('sine', fn, t, 0.62 / Math.pow(n, 1.55), (0.62 / Math.pow(n, 0.75)) * Math.min(1.25, Math.pow(262 / f, 0.35)), 0.004 + 0.002 * n / 8, o); }
      K.osc('sine', f * 1.0035, t, 0.22, 0.5, 0.006, o); K.noise(t, 0.09, 0.014, 'lowpass', 900, 0.6);
    }],
    // madeira/sopro: triângulo com ar, vibrato que entra depois
    sopro: [45, 88, 2.4, 0.8, (K, f) => {
      const c = K.c, g = c.createGain(), o = K.lp(Math.min(3600, f * 4.2), 0.6), a = c.createOscillator(), b = c.createOscillator(), v = c.createOscillator(), vg = c.createGain();
      a.type = 'triangle'; b.type = 'sine'; a.frequency.value = f; b.frequency.value = f * 2; const bg = K.gain(0.12, g);
      v.frequency.value = 4.8; vg.gain.setValueAtTime(0, 0); vg.gain.linearRampToValueAtTime(f * 0.0055, 1.1); v.connect(vg); vg.connect(a.frequency); vg.connect(b.frequency);
      g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(0.6, 0.07); g.gain.linearRampToValueAtTime(0.42, 0.6); g.gain.setTargetAtTime(0, 0.9, 0.34); a.connect(g); b.connect(bg); g.connect(o);
      a.start(0); b.start(0); v.start(0); K.noise(0.002, 0.05, 0.16, 'bandpass', f * 2, 2.5, 0.04);
    }],
    // baixo acústico dedilhado: corda grave + corpo, com 2º harmônico para o alto-falante pequeno
    baixo: [28, 50, 1.7, 1.1, (K, f) => { const o = K.lp(1100, 0.5); K.string(f, 1.7, 0.9965, 0.72, K.gain(0.8, o)); K.osc('sine', f, 0.002, 0.6, 0.34, 0.006); K.osc('sine', f * 2, 0.002, 0.24, 0.18, 0.004); K.noise(0.002, 0.08, 0.012, 'bandpass', 700, 1); }],
    sub: [28, 50, 1.8, 1, (K, f) => { const o = K.lp(700, 0.6); K.osc('sine', f, 0.002, 0.8, 0.4, 0.02); K.osc('triangle', f * 2, 0.002, 0.26, 0.24, 0.012, o); K.osc('sine', f * 3, 0.002, 0.07, 0.12, 0.01); }],
    // pulso eletrônico suave (Cosmos)
    pulso: [43, 91, 1.1, 0.85, (K, f) => { const c = K.c, l = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 3; l.frequency.setValueAtTime(Math.min(7000, f * 9), 0); l.frequency.setTargetAtTime(f * 1.6, 0.004, 0.09); l.connect(K.out); [-6, 6].forEach((d) => { const o = K.osc('sawtooth', f, 0.002, 0.28, 0.17, 0.003, l); if (o) o.detune.value = d; }); K.osc('sine', f, 0.002, 0.22, 0.24); }],
    // "ar": acorde que cresce e some (nunca um drone)
    ar: [40, 76, 5.2, 0.55, (K, f) => {
      const c = K.c, g = c.createGain(), l = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 0.5; l.frequency.setValueAtTime(500, 0); l.frequency.linearRampToValueAtTime(1700, 2.1); l.frequency.linearRampToValueAtTime(600, 5);
      g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(0.3, 1.9); g.gain.linearRampToValueAtTime(0, 5.1); l.connect(g); g.connect(K.out);
      [-9, 0, 8].forEach((d, i) => { const o = c.createOscillator(); o.type = i === 1 ? 'triangle' : 'sawtooth'; o.frequency.value = f; o.detune.value = d; const q = K.gain(i === 1 ? 0.7 : 0.3, l); o.connect(q); o.start(0); });
      K.noise(0.05, 0.02, 0.9, 'bandpass', f * 3, 1.5, 1.6);
    }],
  };
  // cor do bloco → timbre (o mesmo de sempre, com o som mais adulto)
  const COLOR_INST = ['marimba', 'kalimba', 'vidro', 'eletrico', 'nylon', 'log', 'sino', 'vibe'];

  /* ---------- ruídos do jogo: nome → [variações, duração, nível, desenho(K, i)] ---------- */
  const vary = (i, a, n) => a * (1 + (i - (n - 1) / 2) * 0.055);
  const FX = {
    // percussão da trilha e corpo da batida, por material
    'toy.lo': [3, 0.4, 0.9, (K, i) => { K.osc('sine', vary(i, 118, 3) * 1.7, 0.002, 0.8, 0.055, 0.002, null, vary(i, 118, 3), 0.03); K.noise(0.002, 0.1, 0.01, 'bandpass', 600, 1); }],
    'toy.mid': [3, 0.25, 0.7, (K, i) => { K.osc('sine', vary(i, 540, 3), 0.002, 0.5, 0.022); K.osc('sine', vary(i, 1130, 3), 0.002, 0.2, 0.012); K.noise(0.002, 0.25, 0.006, 'bandpass', 2300, 1.4); }],
    'toy.hi': [4, 0.12, 0.5, (K, i) => { K.noise(0.004, 0.5, 0.014, 'bandpass', vary(i, 6200, 4), 1.2, 0.004); }],
    'wood.lo': [3, 0.45, 0.9, (K, i) => { K.osc('sine', vary(i, 98, 3) * 1.5, 0.002, 0.8, 0.075, 0.002, null, vary(i, 98, 3), 0.025); K.osc('sine', vary(i, 233, 3), 0.002, 0.2, 0.03); K.noise(0.002, 0.16, 0.012, 'lowpass', 900, 0.7); }],
    'wood.mid': [3, 0.25, 0.7, (K, i) => { K.osc('sine', vary(i, 720, 3), 0.002, 0.55, 0.018); K.osc('sine', vary(i, 1710, 3), 0.002, 0.25, 0.009); K.noise(0.002, 0.2, 0.004, 'bandpass', 1800, 2); }],
    'wood.hi': [4, 0.14, 0.5, (K, i) => { K.noise(0.004, 0.5, 0.02, 'bandpass', vary(i, 4600, 4), 0.9, 0.008); }],
    'crystal.lo': [3, 0.6, 0.8, (K, i) => { K.osc('sine', vary(i, 130, 3) * 1.25, 0.002, 0.7, 0.1, 0.003, null, vary(i, 130, 3), 0.04); K.osc('sine', vary(i, 393, 3), 0.002, 0.12, 0.09); }],
    'crystal.mid': [3, 0.5, 0.55, (K, i) => { K.osc('sine', vary(i, 1240, 3), 0.002, 0.3, 0.06); K.osc('sine', vary(i, 3270, 3), 0.002, 0.14, 0.035); K.osc('sine', vary(i, 5480, 3), 0.002, 0.05, 0.015); K.noise(0.002, 0.08, 0.003, 'highpass', 4000, 0.7); }],
    'crystal.hi': [4, 0.2, 0.4, (K, i) => { K.osc('sine', vary(i, 6400, 4), 0.002, 0.25, 0.018); K.noise(0.002, 0.25, 0.006, 'highpass', 7000, 0.7); }],
    'neon.lo': [3, 0.4, 0.9, (K, i) => { K.osc('sine', vary(i, 92, 3) * 2.6, 0.002, 0.8, 0.06, 0.002, null, vary(i, 92, 3), 0.045); K.osc('triangle', vary(i, 184, 3), 0.002, 0.12, 0.03); }],
    'neon.mid': [3, 0.25, 0.6, (K, i) => { K.noise(0.002, 0.5, 0.024, 'bandpass', vary(i, 1700, 3), 1.1); K.osc('triangle', vary(i, 330, 3) * 1.6, 0.002, 0.2, 0.018, 0.001, null, vary(i, 330, 3), 0.02); }],
    'neon.hi': [4, 0.1, 0.45, (K, i) => { K.noise(0.002, 0.5, 0.01, 'highpass', vary(i, 7600, 4), 0.8); }],
    // toque do material na batida (camada de cima do impacto)
    'toy.hit': [4, 0.2, 0.7, (K, i) => { K.noise(0.001, 0.5, 0.005, 'bandpass', vary(i, 2100, 4), 1.3); K.osc('sine', vary(i, 880, 4), 0.001, 0.22, 0.014); K.osc('sine', vary(i, 1490, 4), 0.001, 0.12, 0.009); }],
    'wood.hit': [4, 0.22, 0.75, (K, i) => { K.noise(0.001, 0.4, 0.007, 'bandpass', vary(i, 1150, 4), 1.4); K.osc('sine', vary(i, 610, 4), 0.001, 0.32, 0.022); K.osc('sine', vary(i, 1420, 4), 0.001, 0.16, 0.01); }],
    'crystal.hit': [4, 0.5, 0.55, (K, i) => { K.osc('sine', vary(i, 2090, 4), 0.001, 0.26, 0.07); K.osc('sine', vary(i, 3480, 4), 0.001, 0.14, 0.045); K.osc('sine', vary(i, 5240, 4), 0.001, 0.07, 0.025); K.noise(0.001, 0.16, 0.003, 'highpass', 3500, 0.7); }],
    'neon.hit': [4, 0.22, 0.6, (K, i) => { K.osc('triangle', vary(i, 740, 4) * 1.9, 0.001, 0.32, 0.02, 0.001, null, vary(i, 740, 4), 0.02); K.noise(0.001, 0.2, 0.004, 'highpass', 5000, 0.7); }],
    // pegar o bloco
    grab: [4, 0.12, 0.5, (K, i) => { K.osc('sine', vary(i, 420, 4), 0.001, 0.3, 0.012, 0.001, null, vary(i, 560, 4), 0.02); K.noise(0.001, 0.2, 0.004, 'bandpass', 2600, 1.2); }],
    tap: [3, 0.14, 0.5, (K, i) => { K.osc('sine', vary(i, 620, 3), 0.001, 0.4, 0.018); K.noise(0.001, 0.14, 0.003, 'bandpass', 3000, 1); }],
    slide: [3, 0.7, 0.5, (K, i) => { K.noise(0.002, 0.5, 0.11, 'bandpass', vary(i, 420, 3), 0.8, 0.04, vary(i, 1500, 3), 0.28); }],
    whoosh: [3, 1, 0.5, (K, i) => { K.noise(0.002, 0.5, 0.12, 'bandpass', vary(i, 260, 3), 0.9, 0.12, vary(i, 2400, 3), 0.36); }],
    // porta: trinco, ar e peso
    latch: [3, 0.35, 0.8, (K, i) => { K.noise(0.001, 0.4, 0.004, 'bandpass', vary(i, 2700, 3), 2); K.osc('sine', vary(i, 330, 3), 0.001, 0.3, 0.02); K.noise(0.052, 0.55, 0.006, 'bandpass', vary(i, 1700, 3), 1.8); K.osc('sine', vary(i, 175, 3) * 1.4, 0.052, 0.6, 0.04, 0.002, null, vary(i, 175, 3), 0.02); }],
    air: [3, 0.9, 0.4, (K, i) => { K.noise(0.002, 0.4, 0.13, 'bandpass', vary(i, 1200, 3), 0.7, 0.05, vary(i, 5200, 3), 0.3); }],
    dull: [4, 0.25, 0.8, (K, i) => { K.osc('sine', vary(i, 150, 4), 0.002, 0.7, 0.028, 0.003, null, vary(i, 92, 4), 0.06); K.noise(0.002, 0.3, 0.012, 'lowpass', 520, 0.7); }],
    ice: [4, 0.5, 0.5, (K, i) => { K.osc('sine', vary(i, 2490, 4), 0.001, 0.2, 0.05); K.osc('sine', vary(i, 3960, 4), 0.006, 0.12, 0.04); K.noise(0.001, 0.3, 0.008, 'highpass', 5200, 0.8); }],
    crack: [4, 0.6, 0.6, (K, i) => { for (let k = 0; k < 6; k++) K.noise(0.001 + k * 0.019 + Math.random() * 0.012, 0.45 / (1 + k * 0.3), 0.006, 'bandpass', 2400 + Math.random() * 3800, 1.6); K.osc('sine', vary(i, 1760, 4), 0.002, 0.08, 0.06); }],
    melt: [2, 1.1, 0.45, (K, i) => { K.noise(0.002, 0.3, 0.14, 'bandpass', 5200, 2, 0.02, 1100, 0.5); for (let k = 0; k < 5; k++) K.osc('sine', vary(i, 1300, 2) + Math.random() * 1500, 0.05 + k * 0.07, 0.06, 0.03); }],
    rattle: [4, 0.4, 0.55, (K, i) => { for (let k = 0; k < 3; k++) { const t = 0.001 + k * (0.045 + 0.006 * i); K.fm(vary(i, 760, 4) + k * 60, 2.41, 1.4, t, 0.3, 0.022, 0.01); K.noise(t, 0.2, 0.004, 'bandpass', 3100, 2); } }],
    unlock: [2, 0.6, 0.6, (K, i) => { K.fm(vary(i, 1240, 2), 2.41, 1.6, 0.001, 0.3, 0.03, 0.01); K.noise(0.001, 0.3, 0.004, 'bandpass', 2600, 2); K.fm(vary(i, 820, 2), 2.41, 1.5, 0.085, 0.34, 0.05, 0.015); K.osc('sine', 190, 0.085, 0.4, 0.03); }],
    gate: [2, 1, 0.6, (K, i) => { K.noise(0.002, 0.3, 0.13, 'bandpass', vary(i, 210, 2), 1.4, 0.08, 900, 0.35); K.osc('sine', vary(i, 120, 2) * 1.4, 0.3, 0.7, 0.05, 0.003, null, vary(i, 120, 2), 0.03); K.noise(0.3, 0.25, 0.008, 'bandpass', 1300, 1.2); }],
    tick: [4, 0.1, 0.4, (K, i) => { K.osc('sine', vary(i, 1480, 4), 0.001, 0.3, 0.009); K.noise(0.001, 0.2, 0.003, 'bandpass', 4200, 1.5); }],
    pop: [4, 0.16, 0.45, (K, i) => { K.osc('sine', vary(i, 190, 4), 0.001, 0.5, 0.02, 0.003, null, vary(i, 330, 4), 0.03); K.noise(0.001, 0.12, 0.004, 'bandpass', 1500, 1); }],
    coin: [4, 0.5, 0.45, (K, i) => { K.fm(vary(i, 1640, 4), 1.51, 0.5, 0.001, 0.26, 0.05, 0.02); K.fm(vary(i, 2310, 4), 1.48, 0.4, 0.045, 0.2, 0.08, 0.03); K.noise(0.001, 0.1, 0.003, 'highpass', 5000, 0.7); }],
  };
  const PEAK = 0.9;

  const cache = new Map(); // chave → { buf } ou lista
  function render(dur, draw) {
    const O = OAC(), c = new O(1, Math.ceil(dur * RATE), RATE);
    draw(kit(c, c.destination));
    const p = c.startRendering();
    return p && p.then ? p : new Promise((ok) => { c.oncomplete = (e) => ok(e.renderedBuffer); });
  }
  // nivela pelo trecho mais forte de 180 ms, segura o pico e apaga o fim (sem estalo)
  function level(buf, gain) {
    const d = buf.getChannelData(0), n = d.length, w = Math.min(n, Math.floor(RATE * 0.18)); let e = 0, pk = 1e-6;
    for (let o = 0; o + w <= n; o += w) { let q = 0; for (let i = o; i < o + w; i++) q += d[i] * d[i]; if (q > e) e = q; }
    for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > pk) pk = a; }
    const k = Math.min(gain * 0.2 / Math.sqrt(e / w + 1e-9), PEAK / pk), f = Math.min(n, Math.floor(RATE * 0.04));
    for (let i = 0; i < n; i++) d[i] *= k;
    for (let i = 0; i < f; i++) d[n - 1 - i] *= i / f;
    for (let i = 0; i < 24; i++) d[i] *= i / 24;
    return buf;
  }
  // fila de renderização, uma por vez; o que o jogo precisa agora passa na frente
  const hiQ = [], loQ = []; let busy = false, urgent = false;
  function pump() { if (busy) return; const j = hiQ.shift() || loQ.shift(); if (!j) return; busy = true; const go = () => { busy = false; pump(); }; j().then(go, go); }
  const job = (fn) => new Promise((ok, no) => { (urgent ? hiQ : loQ).push(() => fn().then(ok, no)); pump(); });

  const Synth = {
    urgent(fn) { urgent = true; try { return fn(); } finally { urgent = false; } },
    RATE, COLOR_INST, INST, FX, hz,
    /** Renderiza as zonas de um instrumento (uma por vez, em fila). */
    loadInst(name) {
      const key = 'i.' + name; if (cache.has(key)) return cache.get(key).ready;
      const [lo, hi, dur, gain, draw] = INST[name], ent = { zones: new Map() }; cache.set(key, ent);
      const ms = []; for (let m = lo + 2; m <= hi + 2; m += ZONE) ms.push(m);
      return (ent.ready = Promise.all(ms.map((m) => job(() => render(name === 'ar' ? dur : dur * Math.min(1.1, Math.max(0.6, Math.pow(262 / hz(m), 0.2))), (K) => draw(K, hz(m))).then((b) => { ent.zones.set(m, level(b, gain)); })))));
    },
    loadFx(names) {
      return Promise.all((names || Object.keys(FX)).map((name) => {
        const key = 'f.' + name; if (cache.has(key)) return cache.get(key).ready;
        const [n, dur, gain, draw] = FX[name], ent = { list: [], last: -1 }; cache.set(key, ent);
        return (ent.ready = Promise.all(Array.from({ length: n }, (_, i) => job(() => render(dur, (K) => draw(K, i)).then((b) => { ent.list[i] = level(b, gain); })))));
      }));
    },
    // ruído contínuo do arrasto, por material (laço sem emenda)
    loadRub(kitName) {
      const key = 'r.' + kitName; if (cache.has(key)) return cache.get(key).ready;
      const P = { toy: [900, 0.7, 0], wood: [560, 0.9, 1], crystal: [2300, 1.4, 0], neon: [1300, 2.4, 0] }[kitName] || [900, 0.7, 0], ent = {}; cache.set(key, ent);
      return (ent.ready = job(() => render(2.3, (K) => { K.noise(0, 0.5, 90, 'bandpass', P[0], P[1], 0.001); if (P[2]) K.noise(0, 0.35, 90, 'lowpass', 240, 0.8, 0.001); }).then((b) => {
        const s = b.getChannelData(0), n = RATE * 2, x = Math.floor(RATE * 0.25), O = new (OAC())(1, n, RATE).createBuffer(1, n, RATE), d = O.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = s[i]; for (let i = 0; i < x; i++) { const q = i / x; d[i] = s[i] * Math.sqrt(q) + s[n + i] * Math.sqrt(1 - q); }
        let e = 0; for (let i = 0; i < n; i++) e += d[i] * d[i]; const k = 0.12 / Math.sqrt(e / n + 1e-9); for (let i = 0; i < n; i++) d[i] *= k * (P[2] ? 0.8 + 0.2 * Math.sin(i / RATE * Math.PI * 2 * 9) : 1);
        ent.buf = O;
      })));
    },
    /** { buf, rate } da nota pedida (ou null se ainda não ficou pronta). */
    note(name, midi) {
      const ent = cache.get('i.' + name); if (!ent || !ent.zones.size) return null;
      let best = null, bd = 1e9; for (const m of ent.zones.keys()) { const d = Math.abs(m - midi); if (d < bd) { bd = d; best = m; } }
      return { buf: ent.zones.get(best), rate: Math.pow(2, (midi - best) / 12) };
    },
    /** Sorteia uma variação sem repetir a anterior. */
    fx(name) {
      const ent = cache.get('f.' + name); if (!ent) return null; const L = ent.list.length; if (!L) return null;
      let i = Math.floor(Math.random() * L); if (L > 1 && i === ent.last) i = (i + 1 + Math.floor(Math.random() * (L - 1))) % L;
      ent.last = i; return ent.list[i] || null;
    },
    rub: (k) => (cache.get('r.' + k) || {}).buf || null,
    has: (name) => { const e = cache.get('i.' + name); return !!(e && e.zones.size); },
    // solta da memória os instrumentos que não são de cor nem do estilo atual
    trim(keep) { for (const k of Array.from(cache.keys())) if (k.startsWith('i.') && !keep.includes(k.slice(2))) cache.delete(k); },
    bytes() { let b = 0; for (const e of cache.values()) { if (e.zones) for (const z of e.zones.values()) b += z.length * 4; if (e.list) for (const z of e.list) if (z) b += z.length * 4; if (e.buf) b += e.buf.length * 4; } return b; },
  };
  PC.Synth = Synth;
})();
