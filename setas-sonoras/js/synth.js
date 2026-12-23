/* Setas Sonoras (EN: Arrowtone) — Lutz Lab
 * synth.js: síntese das amostras (matemática pura, sem Web Audio e sem página).
 *
 * Por que existe: antes cada nota criava de 6 a 20 nós de áudio ao vivo (osciladores, filtros, envelopes) e tudo
 * passava por uma reverberação por convolução; num Android médio isso estourava o tempo da thread de áudio e o som
 * engasgava. Agora cada nota é calculada UMA vez, já com a sala junto, num Web Worker (fora da thread do jogo), e o
 * jogo só toca a amostra pronta.
 *
 * A fábrica não usa nada de fora: roda igual no Worker (via toString), na página e no Node (testes).
 */
(function (SS) {
  'use strict';
  SS.SynthFactory = function () {
    'use strict';
    const TAU = Math.PI * 2, mtof = m => 440 * Math.pow(2, (m - 69) / 12);
    // ruído com semente: a mesma amostra em todo aparelho (e testes repetíveis)
    function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    const buf = (S, s) => new Float32Array(Math.ceil(s * S.sr));

    // ---------- blocos ----------
    /** Senoide com ataque curto e queda exponencial (T60 em s). vib: [Hz, profundidade relativa]. */
    function parcial(S, o, f, amp, t60, at, t0, fase) {
      if (f > S.sr * 0.45) return;
      const sr = S.sr, i0 = Math.floor((t0 || 0) * sr), n = Math.min(o.length, i0 + Math.ceil(t60 * 1.25 * sr)), a = Math.max(1, (at || 0.002) * sr);
      const w = TAU * f / sr, c = Math.cos(w), s = Math.sin(w), d = Math.pow(0.001, 1 / (t60 * sr));
      let x = Math.cos(fase || 0), y = Math.sin(fase || 0), e = amp;
      for (let i = i0; i < n; i++) { const k = i - i0; o[i] += y * e * (k < a ? 0.5 - 0.5 * Math.cos(Math.PI * k / a) : 1); const nx = x * c - y * s; y = x * s + y * c; x = nx; e *= d; }
    }
    /** FM de dois operadores com índice que decai. */
    function fm(S, o, f, amp, razao, ind, tInd, t60, at) {
      const sr = S.sr, d = Math.pow(0.001, 1 / (t60 * sr)), di = Math.pow(0.05, 1 / (tInd * sr)), a = Math.max(1, at * sr); let p = 0, q = 0, e = amp, I = ind;
      const fI = Math.min(ind, Math.max(0, (sr * 0.42 / f - 1) / razao)); I = fI;   // sem serrilhado nos agudos
      for (let i = 0; i < o.length; i++) { o[i] += Math.sin(p + I * Math.sin(q)) * e * (i < a ? i / a : 1); p += TAU * f / sr; q += TAU * f * razao / sr; e *= d; I *= di; if (p > TAU) p -= TAU; if (q > TAU) q -= TAU; }
    }
    /** Ruído filtrado (SVF) com ataque e queda. tipo: 0 grave, 1 banda, 2 agudo. f pode deslizar até f2. */
    function ruido(S, o, tipo, f, q, amp, at, t60, t0, f2) {
      const sr = S.sr, i0 = Math.floor((t0 || 0) * sr), n = Math.min(o.length, i0 + Math.ceil((at + t60) * sr)), a = Math.max(1, at * sr), d = Math.pow(0.001, 1 / (t60 * sr)); let ic1 = 0, ic2 = 0, e = amp, g = 0, a1 = 0, a2 = 0, a3 = 0; const k = 1 / q;
      for (let i = i0; i < n; i++) {
        const j = i - i0;
        if (j % 32 === 0) { const ff = f2 ? f * Math.pow(f2 / f, j / (n - i0)) : f; g = Math.tan(Math.PI * Math.min(0.45, ff / sr)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
        const v0 = S.r() * 2 - 1, v3 = v0 - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3; ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
        o[i] += (tipo === 0 ? v2 : tipo === 1 ? v1 : v0 - k * v1 - v2) * e * (j < a ? j / a : 1); if (j >= a) e *= d;
      }
    }
    /** Filtro SVF num trecho pronto. fc: número ou função(segundos). */
    function filtro(S, o, tipo, fc, q) {
      let ic1 = 0, ic2 = 0, g = 0, a1 = 0, a2 = 0, a3 = 0; const k = 1 / q, fn = typeof fc === 'function';
      for (let i = 0; i < o.length; i++) {
        if (i === 0 || (fn && i % 32 === 0)) { g = Math.tan(Math.PI * Math.min(0.45, (fn ? fc(i / S.sr) : fc) / S.sr)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
        const v0 = o[i], v3 = v0 - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3; ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
        o[i] = tipo === 0 ? v2 : tipo === 1 ? v1 : tipo === 2 ? v0 - k * v1 - v2 : v0 + (q > 1 ? 1 : 0.6) * v1;   // 3 = ressalto (corpo)
      }
    }
    /** Corda dedilhada (Karplus-Strong estendido): brilho da excitação, posição do toque, T60 e afinação fracionária. */
    function corda(S, o, f, amp, brilho, pos, t60, t0) {
      const sr = S.sr, perda = 0.5, per = sr / f - perda, N = Math.floor(per - 0.2), fr = per - N, ap = (1 - fr) / (1 + fr);
      const ex = new Float32Array(N); let lp = 0, m = 0;
      for (let i = 0; i < N; i++) { lp += (S.r() * 2 - 1 - lp) * brilho; ex[i] = lp; }
      const c = Math.max(1, Math.round(N * pos)), l = new Float32Array(N);
      for (let i = 0; i < N; i++) { l[i] = ex[i] - ex[(i + N - c) % N]; m += l[i]; }
      m /= N; let pk = 1e-6; for (let i = 0; i < N; i++) { l[i] -= m; pk = Math.max(pk, Math.abs(l[i])); }
      const g = Math.pow(0.001, 1 / (f * t60)), am = amp / pk; let idx = 0, ant = 0, ax = 0, ay = 0; const i0 = Math.floor((t0 || 0) * sr);
      for (let i = i0; i < o.length; i++) {
        const v = l[idx], md = (v + ant) * 0.5 * g; ant = v;
        const y = ap * md + ax - ap * ay; ax = md; ay = y; l[idx] = y; idx = idx + 1 === N ? 0 : idx + 1; o[i] += v * am;
      }
    }
    /** Dente de serra / quadrada sem serrilhado (polyBLEP). det em cents, vib [Hz, cents, atraso]. */
    function onda(S, o, f, amp, forma, det, vib) {
      const sr = S.sr, f0 = f * Math.pow(2, (det || 0) / 1200); let p = S.r(), sub = 0;
      const blep = (t, dt) => t < dt ? (t /= dt, t + t - t * t - 1) : t > 1 - dt ? (t = (t - 1) / dt, t * t + t + t + 1) : 0;
      for (let i = 0; i < o.length; i++) {
        if (i % 32 === 0) sub = vib ? Math.pow(2, Math.sin(TAU * vib[0] * i / sr) * vib[1] * Math.min(1, i / sr / (vib[2] || 0.01)) / 1200) : 1;
        const dt = f0 * sub / sr; let v = 2 * p - 1 - blep(p, dt);
        if (forma === 'q') { const h = (p + 0.5) % 1; v = (v - (2 * h - 1 - blep(h, dt))); }
        o[i] += v * amp; p += dt; if (p >= 1) p -= 1;
      }
    }
    /** Envelope de volume por pontos [t, v] (cosseno entre eles). */
    function env(S, o, pts) {
      let k = 0; for (let i = 0; i < o.length; i++) {
        const t = i / S.sr; while (k < pts.length - 2 && t >= pts[k + 1][0]) k++;
        const A = pts[k], B = pts[k + 1], u = Math.max(0, Math.min(1, (t - A[0]) / (B[0] - A[0]))); o[i] *= A[1] + (B[1] - A[1]) * (0.5 - 0.5 * Math.cos(Math.PI * u));
      }
    }
    function satura(o, k) { const n = Math.tanh(k); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k) / n; }
    /** Sala: 6 pentes por lado com amortecimento + 2 passa-tudo. Já vai dentro da amostra (não custa nada no jogo). */
    function sala(S, m, mix, t60, escuro, larg) {
      const sr = S.sr, n = m.length, L = new Float32Array(n), R = new Float32Array(n), esc = sr / 48000;
      const P = [1557, 1617, 1491, 1422, 1277, 1356], AP = [225, 556];
      [L, R].forEach((o, lado) => {
        P.forEach((p, k) => {
          const N = Math.floor((p + (lado ? 37 : 0)) * esc * 1.15), b = new Float32Array(N), g = Math.pow(0.001, N / (sr * t60)); let i = 0, lp = 0, sg = k % 2 ? -1 : 1;
          for (let j = 0; j < n; j++) { const y = b[i]; lp += (y - lp) * escuro; b[i] = m[j] + lp * g; o[j] += y * sg; i = i + 1 === N ? 0 : i + 1; }
        });
        AP.forEach(p => { const N = Math.floor((p + (lado ? 23 : 0)) * esc), b = new Float32Array(N); let i = 0; for (let j = 0; j < n; j++) { const y = b[i], x = o[j], v = x + y * 0.5; b[i] = v; o[j] = y - v * 0.5; i = i + 1 === N ? 0 : i + 1; } });
        let lo = 0; for (let j = 0; j < n; j++) { lo += (o[j] - lo) * (TAU * 220 / sr); o[j] = m[j] + (o[j] - lo) * mix * 0.3; }   // sem graves na sala
      });
      if (larg) for (let j = 0; j < n; j++) { const a = (L[j] + R[j]) / 2, d = (L[j] - R[j]) / 2 * larg; L[j] = a + d; R[j] = a - d; }
      return [L, R];
    }

    // ---------- instrumentos e efeitos ----------
    // Cada um: s = duração (s), sr = taxa (sons escuros usam taxa menor: menos memória), sala [mix, T60, abertura], f(S, o, f0, m, v)
    // rms: nível de referência (dB) usado para igualar as notas entre si; seco = sem sala.
    const B = {};
    const K = (s, sr, sl, f, x) => Object.assign({ s, sr, sala: sl, f }, x || {});
    const alt = (m, a, b) => Math.max(0, Math.min(1, (m - a) / (b - a)));   // 0 no grave a, 1 no agudo b

    // ---- as vozes das setas (escolhidas pelo jogador) ----
    B.cristal = K(2.4, 48000, [0.55, 1.5, 0.45], (S, o, f, m) => {   // sino de vidro: FM inarmônica + parciais de taça, com batimento lento
      const k = 1 - 0.45 * alt(m, 64, 92);
      fm(S, o, f, 0.5, 3.5, 1.5 * k, 0.5, 2.1, 0.002); parcial(S, o, f * 1.0016, 0.3, 2.3, 0.003); parcial(S, o, f * 2.005, 0.16, 1.1, 0.002); parcial(S, o, f * 4.18, 0.07 * k, 0.45, 0.001); parcial(S, o, f * 6.71, 0.03 * k, 0.18, 0.001);
      ruido(S, o, 2, 5200, 0.8, 0.05, 0.001, 0.03);
    });
    B.kalimba = K(1.8, 48000, [0.42, 1.0, 0.4], (S, o, f, m) => {    // lâmina + unha + caixa de madeira
      parcial(S, o, f, 0.6, 1.5 - 0.5 * alt(m, 60, 90), 0.003); parcial(S, o, f * 2.01, 0.07, 0.5, 0.002); parcial(S, o, f * 5.92, 0.17, 0.2, 0.001); parcial(S, o, f * 8.9, 0.04, 0.08, 0.001);
      parcial(S, o, 196, 0.13, 0.12, 0.002); ruido(S, o, 1, 2600, 2, 0.35, 0.001, 0.028);
    });
    B.marimba = K(1.5, 48000, [0.45, 1.1, 0.35], (S, o, f, m) => {   // barra de rosewood + tubo + baqueta de lã
      const d = 1.2 - 0.7 * alt(m, 55, 90);
      parcial(S, o, f, 0.7, d, 0.004); parcial(S, o, f * 1.003, 0.15, d * 1.3, 0.012); parcial(S, o, f * 3.94, 0.19, d * 0.28, 0.002); parcial(S, o, f * 9.3, 0.05, 0.07, 0.001); ruido(S, o, 0, 900, 0.8, 0.5, 0.002, 0.03);
    });
    B.violao = K(2.2, 48000, [0.4, 1.1, 0.4], (S, o, f, m) => {
      corda(S, o, f, 0.6, 0.42, 0.17, 2.4 - 0.9 * alt(m, 55, 88)); const a = o.slice(); filtro(S, a, 1, 205, 3); const b = o.slice(); filtro(S, b, 1, 410, 4);
      for (let i = 0; i < o.length; i++) o[i] = o[i] * 0.8 + a[i] * 0.35 + b[i] * 0.2; filtro(S, o, 0, 4600, 0.7); ruido(S, o, 1, 1400, 1.2, 0.12, 0.002, 0.018);
    });
    B.sanfona = K(1.1, 48000, [0.35, 1.0, 0.4], (S, o, f) => {       // três palhetas (musette leve), fole que respira
      onda(S, o, f, 0.3, 's', -8, [5.4, 5, 0.25]); onda(S, o, f, 0.3, 's', 7, [5.4, 5, 0.25]); onda(S, o, f / 2, 0.16, 'q', 0); filtro(S, o, 0, t => 1500 + 1700 * Math.min(1, t / 0.07), 0.8); const c = o.slice(); filtro(S, c, 1, 950, 2); for (let i = 0; i < o.length; i++) o[i] = o[i] * 0.75 + c[i] * 0.4;
      env(S, o, [[0, 0], [0.028, 1], [0.12, 0.8], [0.32, 0.72], [0.6, 0], [1.1, 0]]);
    });
    B.neon = K(1.5, 48000, [0.4, 1.2, 0.5], (S, o, f, m) => {
      onda(S, o, f, 0.26, 's', -9); onda(S, o, f, 0.26, 's', 9); onda(S, o, f / 2, 0.2, 'q', 0); const top = 5200 - 1400 * alt(m, 60, 90);
      filtro(S, o, 0, t => 700 + top * Math.exp(-t / 0.09), 2.2); satura(o, 1.2); env(S, o, [[0, 0], [0.005, 1], [0.22, 0.55], [0.42, 0.4], [0.95, 0], [1.5, 0]]);
    });
    B.pulsar = K(1.2, 48000, [0.45, 1.3, 0.5], (S, o, f) => {
      onda(S, o, f, 0.32, 'q', 0); onda(S, o, f * 2.003, 0.1, 'q', 0); filtro(S, o, 0, t => 500 + 5200 * Math.exp(-t / 0.075), 1.6); env(S, o, [[0, 0], [0.003, 1], [0.08, 0.5], [0.6, 0], [1.2, 0]]); parcial(S, o, f / 2, 0.22, 0.5, 0.004);
    });
    B.rhodes = K(2.4, 48000, [0.38, 1.2, 0.35], (S, o, f, m) => {
      const k = 1 - 0.5 * alt(m, 60, 92); fm(S, o, f, 0.5, 1, 1.5 * k, 0.8, 2.6, 0.004); fm(S, o, f * 1.001, 0.13, 14, 0.5 * k, 0.05, 0.35, 0.001); parcial(S, o, f * 2, 0.06, 0.8, 0.003); satura(o, 1.4); ruido(S, o, 0, 500, 0.8, 0.25, 0.001, 0.02);
    }, { trem: [4.6, 0.12] });
    B.vibra = K(2.4, 48000, [0.45, 1.4, 0.4], (S, o, f, m) => {
      const d = 2.6 - 0.8 * alt(m, 60, 92); parcial(S, o, f, 0.6, d, 0.004); parcial(S, o, f * 4.0, 0.16, 0.6, 0.002); parcial(S, o, f * 9.9, 0.035, 0.12, 0.001); ruido(S, o, 1, 1800, 1, 0.12, 0.001, 0.02);
    }, { trem: [5.2, 0.22] });

    // ---- a banda de cada mundo (acompanhamento, sempre abaixo das notas das setas) ----
    B.feltro = K(2.2, 32000, [0.6, 1.5, 0.3], (S, o, f, m) => {      // piano com feltro: harmônicos esticados, martelo macio
      for (let h = 1; h <= 9; h++) { const inh = h * Math.sqrt(1 + 0.0004 * h * h); parcial(S, o, f * inh * (1 + 0.0004 * (h % 2)), 0.55 * Math.pow(h, -1.75), 2.4 / (1 + 0.45 * (h - 1)), 0.006, 0, h); }
      ruido(S, o, 0, 420, 0.8, 0.5, 0.002, 0.045); void m;
    });
    B.harpa = K(2.2, 32000, [0.6, 1.6, 0.35], (S, o, f) => { corda(S, o, f, 0.5, 0.22, 0.34, 2.0); parcial(S, o, f, 0.18, 1.6, 0.004); filtro(S, o, 0, 3000, 0.7); });
    B.koto = K(2.0, 48000, [0.5, 1.4, 0.35], (S, o, f) => { corda(S, o, f, 0.55, 0.7, 0.08, 1.5); filtro(S, o, 3, 780, 2); filtro(S, o, 0, 5200, 0.7); ruido(S, o, 1, 2300, 1.5, 0.2, 0.001, 0.02); });
    B.wurli = K(1.0, 32000, [0.35, 1.0, 0.35], (S, o, f) => { fm(S, o, f, 0.5, 2, 0.9, 0.18, 1.1, 0.003); parcial(S, o, f * 3, 0.07, 0.3, 0.002); satura(o, 1.8); env(S, o, [[0, 1], [0.14, 0.8], [0.42, 0], [1, 0]]); });
    B.viola = K(1.8, 48000, [0.35, 1.0, 0.45], (S, o, f) => {        // viola caipira: par de cordas, a segunda oitava acima, um fio atrasada
      corda(S, o, f, 0.45, 0.65, 0.12, 1.5); corda(S, o, f * 2.004, 0.24, 0.7, 0.12, 1.0, 0.009); filtro(S, o, 3, 330, 1.5); filtro(S, o, 0, 5200, 0.7);
    });
    B.vidro = K(2.4, 32000, [0.7, 1.9, 0.4], (S, o, f) => { parcial(S, o, f, 0.5, 2.6, 0.012); parcial(S, o, f * 1.003, 0.2, 2.2, 0.02); parcial(S, o, f * 2.32, 0.14, 1.2, 0.006); parcial(S, o, f * 4.25, 0.07, 0.6, 0.004); parcial(S, o, f * 6.63, 0.03, 0.3, 0.003); });
    B.pizz = K(0.9, 32000, [0.6, 1.4, 0.35], (S, o, f) => { corda(S, o, f, 0.55, 0.3, 0.2, 0.42); corda(S, o, f * 1.004, 0.3, 0.3, 0.2, 0.38, 0.006); filtro(S, o, 3, 300, 2); filtro(S, o, 0, 2600, 0.7); ruido(S, o, 1, 700, 1, 0.2, 0.002, 0.03); });
    B.celesta = K(1.6, 48000, [0.6, 1.6, 0.35], (S, o, f) => { parcial(S, o, f, 0.5, 1.4, 0.004); parcial(S, o, f * 4.0, 0.1, 0.35, 0.002); parcial(S, o, f * 6.7, 0.03, 0.12, 0.002); ruido(S, o, 0, 1200, 0.8, 0.12, 0.002, 0.02); });
    B.madeira = K(0.7, 32000, [0.5, 1.2, 0.3], (S, o, f) => { parcial(S, o, f, 0.6, 0.45, 0.003); parcial(S, o, f * 3.93, 0.14, 0.1, 0.002); ruido(S, o, 0, 700, 0.8, 0.35, 0.002, 0.02); });
    B.mute = K(0.6, 32000, [0.4, 1.0, 0.35], (S, o, f) => { corda(S, o, f, 0.6, 0.45, 0.1, 0.24); filtro(S, o, 3, 600, 1.5); filtro(S, o, 0, 2400, 0.8); });
    B.pifano = K(0.8, 48000, [0.4, 1.2, 0.4], (S, o, f) => {
      const n = buf(S, 0.8); ruido(S, n, 1, f * 1.01, 14, 0.55, 0.03, 1.5); for (let h = 1; h <= 3; h++) parcial(S, o, f * h, [0.5, 0.16, 0.06][h - 1], 9, 0.035); for (let i = 0; i < o.length; i++) o[i] += n[i] * 0.5; env(S, o, [[0, 0], [0.03, 1], [0.13, 0.7], [0.34, 0], [0.8, 0]]);
    });
    B.trompa = K(1.6, 32000, [0.7, 1.7, 0.3], (S, o, f) => { onda(S, o, f, 0.3, 's', -4, [4.8, 4, 0.5]); onda(S, o, f, 0.3, 's', 5, [4.6, 4, 0.5]); filtro(S, o, 0, t => 300 + 900 * Math.min(1, t / 0.12) - 350 * Math.min(1, t / 0.7), 0.8); env(S, o, [[0, 0], [0.07, 1], [0.3, 0.7], [0.75, 0], [1.6, 0]]); });
    B.rin = K(2.4, 32000, [0.6, 2.0, 0.3], (S, o, f) => { parcial(S, o, f, 0.5, 3.2, 0.006); parcial(S, o, f * 1.004, 0.3, 2.8, 0.01); parcial(S, o, f * 2.76, 0.16, 1.2, 0.003); parcial(S, o, f * 5.4, 0.05, 0.4, 0.002); });
    // almofadas que respiram: entram e saem sozinhas dentro de um compasso e pouco (nada de som parado)
    const respira = [[0, 0], [1.1, 1], [1.7, 0.85], [3.4, 0], [3.8, 0]];
    B.sopro = K(3.8, 32000, [0.7, 1.8, 0.3], (S, o, f) => { const n = buf(S, 3.8); ruido(S, n, 1, f * 2, 9, 0.5, 0.2, 40); for (let i = 0; i < o.length; i++) o[i] = n[i] * 0.55; parcial(S, o, f, 0.4, 40, 0.05); parcial(S, o, f * 1.0025, 0.24, 40, 0.05); parcial(S, o, f * 2, 0.09, 40, 0.05); parcial(S, o, f * 3, 0.03, 40, 0.05); env(S, o, respira); });
    B.cordas = K(3.8, 32000, [0.7, 1.8, 0.3], (S, o, f) => { [-9, -2, 6, 11].forEach((d, i) => onda(S, o, f, 0.16, 's', d, [4.6 + i * 0.5, 5, 0.8])); filtro(S, o, 0, t => 500 + 1100 * Math.sin(Math.PI * Math.min(1, t / 2.9)), 0.7); env(S, o, respira); });
    B.taca = K(3.8, 32000, [0.8, 2.0, 0.4], (S, o, f) => { parcial(S, o, f, 0.4, 40, 0.1); parcial(S, o, f * 1.0032, 0.3, 40, 0.1); parcial(S, o, f * 2.31, 0.05, 40, 0.1); ruido(S, o, 1, f * 3, 12, 0.08, 0.5, 20); env(S, o, respira); });
    B.shaku = K(3.0, 32000, [0.8, 2.0, 0.3], (S, o, f) => {         // sopro de bambu com ataque de ar
      const n = buf(S, 3.0); ruido(S, n, 1, f * 1.02, 7, 0.8, 0.02, 14); ruido(S, n, 1, f * 3, 3, 0.3, 0.01, 0.16); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / S.sr, v = Math.min(1, t / 0.9) * 0.012 * Math.sin(TAU * 4.7 * t) - 0.03 * Math.exp(-t / 0.07); p += TAU * f * (1 + v) / S.sr; o[i] = Math.sin(p) * 0.42 + Math.sin(2 * p) * 0.1 + Math.sin(3 * p) * 0.04 + n[i] * 0.4; }
      env(S, o, [[0, 0], [0.09, 0.9], [0.8, 0.7], [1.3, 0.85], [2.5, 0], [3, 0]]);
    });
    B.orgao = K(3.0, 32000, [0.5, 1.3, 0.35], (S, o, f) => { [[0.5, 0.2], [1, 0.4], [1.5, 0.12], [2, 0.14], [4, 0.04]].forEach(([r, a]) => parcial(S, o, f * r, a, 40, 0.02)); satura(o, 1.3); env(S, o, [[0, 0], [0.35, 1], [1.4, 0.7], [2.6, 0], [3, 0]]); }, { trem: [6.1, 0.16] });
    B.rabeca = K(3.0, 32000, [0.5, 1.3, 0.35], (S, o, f) => { onda(S, o, f, 0.3, 's', 0, [5.2, 11, 0.6]); onda(S, o, f * 1.5, 0.1, 's', 4, [5, 8, 0.7]); filtro(S, o, 3, 620, 3); filtro(S, o, 0, 2300, 0.8); ruido(S, o, 1, 2200, 1, 0.04, 0.1, 8); env(S, o, [[0, 0], [0.3, 0.8], [0.9, 1], [2.4, 0], [3, 0]]); });
    // graves: com 2º e 3º harmônicos para aparecer no alto-falante do celular
    B.baixo = K(1.5, 24000, null, (S, o, f) => { parcial(S, o, f, 0.7, 1.5, 0.008); parcial(S, o, f * 2, 0.3, 0.8, 0.006); parcial(S, o, f * 3, 0.12, 0.4, 0.004); satura(o, 1.6); env(S, o, [[0, 1], [0.6, 0.8], [1.4, 0], [1.5, 0]]); });
    B.contrabaixo = K(1.4, 24000, null, (S, o, f) => { corda(S, o, f, 0.5, 0.16, 0.25, 1.5); parcial(S, o, f, 0.4, 1.1, 0.008); parcial(S, o, f * 2, 0.14, 0.5, 0.006); filtro(S, o, 0, 1700, 0.8); ruido(S, o, 1, 900, 1, 0.12, 0.002, 0.025); env(S, o, [[0, 1], [0.5, 0.8], [1.3, 0], [1.4, 0]]); });
    B.arco = K(2.2, 24000, null, (S, o, f) => { onda(S, o, f, 0.3, 's', -4, [4.2, 5, 0.6]); onda(S, o, f, 0.3, 's', 5); filtro(S, o, 0, t => 260 + 380 * Math.min(1, t / 0.4), 0.8); env(S, o, [[0, 0], [0.12, 0.9], [0.8, 0.8], [1.8, 0], [2.2, 0]]); });

    // ---- percussão (cada uma com 3 variações, sorteadas sem repetir) ----
    const PC = (s, sr, sl, f) => K(s, sr, sl, f, { perc: true });
    const tombo = (S, o, f1, f2, tq, amp, t60) => { let p = 0; const d = Math.pow(0.001, 1 / (t60 * S.sr)); let e = amp; for (let i = 0; i < o.length; i++) { const t = i / S.sr; p += TAU * (f2 + (f1 - f2) * Math.exp(-t / tq)) / S.sr; o[i] += Math.sin(p) * e * Math.min(1, t / 0.002); e *= d; } };
    B.bumbo = PC(0.5, 32000, null, (S, o, f, m, v) => { tombo(S, o, 150 + v * 9, 52, 0.022, 0.8, 0.38); tombo(S, o, 260, 104, 0.02, 0.2, 0.14); ruido(S, o, 0, 700, 0.8, 0.35, 0.001, 0.02); });
    B.zabumba = PC(0.5, 32000, [0.25, 0.7, 0.3], (S, o, f, m, v) => { tombo(S, o, 120 + v * 6, 66, 0.03, 0.8, 0.42); tombo(S, o, 230, 132, 0.03, 0.28, 0.2); ruido(S, o, 0, 500, 0.8, 0.5, 0.002, 0.04); });
    B.bacalhau = PC(0.2, 48000, [0.25, 0.6, 0.5], (S, o, f, m, v) => { ruido(S, o, 1, 2100 + v * 180, 1.6, 0.8, 0.001, 0.06); parcial(S, o, 420, 0.15, 0.05, 0.001); });
    B.taiko = PC(1.2, 32000, [0.6, 1.8, 0.25], (S, o, f, m, v) => { tombo(S, o, 130 + v * 5, 74, 0.05, 0.8, 0.8); tombo(S, o, 190, 118, 0.05, 0.3, 0.45); ruido(S, o, 0, 650, 0.8, 0.5, 0.002, 0.05); });
    B.timpano = PC(1.6, 32000, [0.6, 1.8, 0.25], (S, o, f) => { [[1, 0.6, 1.5], [1.5, 0.3, 1.0], [1.98, 0.18, 0.7], [2.44, 0.1, 0.5]].forEach(([r, a, d]) => parcial(S, o, f * r, a, d, 0.004)); ruido(S, o, 0, 420, 0.8, 0.5, 0.002, 0.06); });
    B.tambor = PC(0.35, 48000, [0.45, 1.2, 0.4], (S, o, f, m, v) => { ruido(S, o, 1, 2400 + v * 150, 0.8, 0.5, 0.002, 0.12); parcial(S, o, 190, 0.25, 0.1, 0.002); });
    B.aro = PC(0.25, 48000, [0.45, 1.0, 0.45], (S, o, f, m, v) => { parcial(S, o, 820 + v * 25, 0.4, 0.05, 0.001); parcial(S, o, 1730, 0.2, 0.03, 0.001); ruido(S, o, 1, 2100, 2.5, 0.4, 0.001, 0.03); });
    B.bloco = PC(0.35, 48000, [0.55, 1.4, 0.4], (S, o, f, m, v) => { const q = 780 + v * 35; parcial(S, o, q, 0.6, 0.12, 0.001); parcial(S, o, q * 2.41, 0.16, 0.05, 0.001); ruido(S, o, 1, 1500, 1.5, 0.2, 0.001, 0.012); });
    B.bambu = PC(0.9, 48000, [0.6, 1.8, 0.3], (S, o, f, m, v) => { parcial(S, o, 372 + v * 14, 0.6, 0.13, 0.001); parcial(S, o, 911, 0.24, 0.07, 0.001); ruido(S, o, 1, 640, 3, 0.7, 0.001, 0.05); ruido(S, o, 1, 1300, 5, 0.25, 0.001, 0.05, 0.07); });
    B.tique = PC(0.12, 48000, [0.35, 1.2, 0.4], (S, o, f, m, v) => { parcial(S, o, (v % 2 ? 2350 : 2900), 0.35, 0.03, 0.0008); ruido(S, o, 2, 4200, 1, 0.3, 0.0008, 0.014); });
    B.gota = PC(0.6, 48000, [0.7, 1.7, 0.4], (S, o, f, m, v) => { let p = 0; const q = 620 + v * 130; for (let i = 0; i < o.length; i++) { const t = i / S.sr; p += TAU * (q + 900 * (1 - Math.exp(-t / 0.035))) / S.sr; o[i] = Math.sin(p) * 0.5 * Math.min(1, t / 0.002) * Math.exp(-t / 0.028); } });
    B.gelo = PC(0.5, 48000, [0.7, 1.8, 0.6], (S, o, f, m, v) => { [3950, 5230, 6870].forEach((q, k) => parcial(S, o, q * (1 + v * 0.03), 0.3 - k * 0.08, 0.12 - k * 0.02, 0.001)); });
    B.ganza = PC(0.16, 48000, [0.2, 0.6, 0.6], (S, o, f, m, v) => { ruido(S, o, 2, 5200 + v * 350, 0.8, 0.4, 0.018, 0.055); ruido(S, o, 1, 7800, 1.5, 0.3, 0.012, 0.05); });
    B.vassoura = PC(0.4, 48000, [0.2, 0.7, 0.6], (S, o, f, m, v) => { ruido(S, o, 1, 3300 + v * 260, 0.7, 0.4, 0.05, 0.2); ruido(S, o, 2, 6500, 0.8, 0.12, 0.03, 0.12); });
    B.prato = PC(0.8, 48000, [0.3, 1.0, 0.7], (S, o, f, m, v) => { [3180, 4230, 5170, 6630, 8210].forEach((q, k) => parcial(S, o, q * (1 + v * 0.006), 0.1, 0.55 - k * 0.06, 0.001)); ruido(S, o, 2, 7000, 0.8, 0.12, 0.001, 0.22); });
    B.triA = PC(0.6, 48000, [0.2, 0.8, 0.7], (S, o, f, m, v) => { [4180, 6340, 9050, 11800].forEach((q, k) => parcial(S, o, q * (1 + v * 0.003), 0.3 / (k + 1), 0.5 - k * 0.07, 0.001)); });
    B.triF = PC(0.12, 48000, [0.15, 0.5, 0.7], (S, o, f, m, v) => { [4180, 6340, 9050].forEach((q, k) => parcial(S, o, q * (1 + v * 0.003), 0.3 / (k + 1), 0.055, 0.001)); });

    // ---- efeitos: escritos em dó (tônica 60) e transpostos para a tônica do mundo ao tocar ----
    const FX = (s, sl, f, x) => K(s, 48000, sl, f, Object.assign({ fx: true }, x));
    B.fxSolta = FX(0.4, [0.2, 0.6, 0.6], (S, o, f, m, v) => {      // a seta escapa: estalo macio na hora do toque + ar que sobe
      parcial(S, o, 523 * [1, 1.5, 1.125, 1.335][v], 0.16, 0.05, 0.0015); ruido(S, o, 1, 700 + v * 90, 1.4, 0.4, 0.05, 0.2, 0, 4200 + v * 350); ruido(S, o, 1, 1500, 2, 0.16, 0.001, 0.012);
    });
    B.fxBloqueio = FX(0.5, [0.25, 0.7, 0.3], (S, o, f, m, v) => {   // batida seca e grave, com a corda abafada
      tombo(S, o, 150 + v * 8, 62, 0.025, 0.6, 0.24); corda(S, o, 65.4 * [1, 1.0595, 0.944][v % 3], 0.4, 0.3, 0.1, 0.4); corda(S, o, 69.3, 0.25, 0.3, 0.13, 0.35); filtro(S, o, 0, t => 260 + 1700 * Math.exp(-t / 0.05), 0.8); ruido(S, o, 1, 480, 1.2, 0.4, 0.001, 0.04);
    });
    B.fxArma = FX(0.5, [0.35, 0.9, 0.4], (S, o, f, m, v) => { parcial(S, o, 1046.5, 0.3, 0.2, 0.002); parcial(S, o, 1046.5 * 3.94, 0.06, 0.05, 0.001); ruido(S, o, 1, 1900 + v * 200, 2, 0.25, 0.001, 0.02); });
    B.fxAbre = FX(1.2, [0.5, 1.3, 0.5], (S, o, f, m, v) => { ruido(S, o, 1, 2600, 3, 0.45, 0.001, 0.025); ruido(S, o, 1, 1700, 3, 0.4, 0.001, 0.03, 0.055); [[1046.5, 0.05], [1568, 0.12]].forEach(([q, t]) => { parcial(S, o, q * (v % 2 ? 1 : 1.0004), 0.26, 0.7, 0.003, t); parcial(S, o, q * 2.76, 0.05, 0.25, 0.002, t); }); });
    B.fxGira = FX(0.14, [0.2, 0.6, 0.4], (S, o, f, m, v) => { parcial(S, o, 1240 + v * 90, 0.22, 0.035, 0.001); ruido(S, o, 1, 2500, 2, 0.35, 0.001, 0.018); parcial(S, o, 310, 0.2, 0.04, 0.001, 0.03); });
    B.fxPortal = FX(0.9, [0.6, 1.3, 0.5], (S, o, f, m, v) => { let p = 0; for (let i = 0; i < o.length; i++) { const t = i / S.sr; p += TAU * (260 + 780 * Math.min(1, t / 0.22) + 26 * Math.sin(TAU * 13 * t)) / S.sr; o[i] = Math.sin(p) * 0.2 * Math.min(1, t / 0.03) * Math.exp(-t / 0.13); } ruido(S, o, 1, 900 + v * 80, 4, 0.5, 0.09, 0.3, 0, 3600); });
    B.fxToque = FX(0.12, [0.15, 0.5, 0.4], (S, o, f, m, v) => { parcial(S, o, 785 + v * 40, 0.3, 0.045, 0.001); parcial(S, o, 1960, 0.08, 0.02, 0.001); ruido(S, o, 1, 2400, 1.5, 0.2, 0.001, 0.01); });
    B.fxVolta = FX(0.16, [0.15, 0.5, 0.4], (S, o, f, m, v) => { parcial(S, o, 587 - v * 20, 0.3, 0.05, 0.001); parcial(S, o, 392, 0.24, 0.07, 0.001, 0.045); ruido(S, o, 1, 1500, 1.5, 0.2, 0.001, 0.012); });
    B.fxMoeda = FX(0.7, [0.35, 0.9, 0.5], (S, o, f, m, v) => { [[987.8, 0], [1480, 0.065]].forEach(([q, t]) => { parcial(S, o, q, 0.28, 0.35, 0.002, t); parcial(S, o, q * 2.63, 0.12, 0.2, 0.001, t); parcial(S, o, q * 4.3, 0.05, 0.1, 0.001, t); }); void v; });
    B.fxFim = FX(1.8, [0.5, 1.5, 0.3], (S, o) => { [[50, 0], [48, 0.2], [43, 0.44]].forEach(([n, t]) => { const q = mtof(n + 12); parcial(S, o, q, 0.3, 1.0, 0.006, t); parcial(S, o, q * 2, 0.12, 0.6, 0.004, t); parcial(S, o, q * 3, 0.05, 0.3, 0.004, t); ruido(S, o, 0, 420, 0.8, 0.25, 0.002, 0.04, t); }); });
    // vitória: curta e seca (regra do Estevão) — duas notas, quinta, sem sala; tudo acaba em < 0,3 s
    B.fxVitoria = FX(0.29, null, (S, o) => { [[1046.5, 0], [1568, 0.065]].forEach(([q, t]) => { parcial(S, o, q, 0.3, 0.24, 0.003, t); parcial(S, o, q * 2, 0.06, 0.14, 0.002, t); parcial(S, o, q * 4, 0.02, 0.05, 0.002, t); }); });
    B.fxLogo = FX(3.0, [0.6, 2.0, 0.4], (S, o) => { [48, 55, 62, 64, 71].forEach((n, i) => { const t = i * 0.085, q = mtof(n + 12); parcial(S, o, q, 0.24, 2.2, 0.004, t); parcial(S, o, q * 1.002, 0.12, 2.0, 0.01, t); parcial(S, o, q * 2.005, 0.07, 0.9, 0.002, t); parcial(S, o, q * 4.18, 0.025, 0.4, 0.002, t); }); });

    /** Calcula uma amostra. Retorna { sr, canais: [Float32Array, ...] }. Nível igualado: RMS do trecho mais forte = -20 dBFS. */
    function render(nome, midi, vari) {
      const d = B[nome]; if (!d) throw new Error('som desconhecido: ' + nome);
      const S = { sr: d.sr, r: rng(1 + (vari || 0) * 977 + (midi || 0) * 131 + nome.length * 7 + nome.charCodeAt(1)) };
      const cauda = d.sala ? Math.min(0.5, d.sala[1] * 0.35) : 0, o = buf(S, d.s + (d.perc || d.fx ? cauda : 0));
      const corpo = o.subarray(0, Math.ceil(d.s * d.sr)); d.f(S, corpo, mtof(midi || 60), midi || 60, vari || 0);
      const ch = d.sala ? sala(S, o, d.sala[0], d.sala[1], d.sala[2], 1.25) : [o];
      // corta contínua, faz a borda final descer até zero (sem estalo) e iguala o nível
      const nf = Math.floor(o.length * (d.perc || d.fx ? 0.2 : 0.3)); let forte = 0, pico = 0;
      const jan = Math.floor(d.sr * (d.perc || d.fx ? 0.05 : 0.2)); let som = 0;
      ch.forEach((c, lado) => {
        let x1 = 0, y1 = 0; for (let i = 0; i < c.length; i++) { const y = c[i] - x1 + 0.9975 * y1; x1 = c[i]; y1 = y; c[i] = y; }
        for (let i = 0; i < nf; i++) c[c.length - 1 - i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / nf);
        if (d.trem) for (let i = 0; i < c.length; i++) c[i] *= 1 + d.trem[1] * Math.sin(TAU * d.trem[0] * i / d.sr) * (lado ? -1 : 1);
      });
      const c0 = ch[0]; for (let i = 0; i < c0.length; i++) { som += c0[i] * c0[i]; if (i >= jan) som -= c0[i - jan] * c0[i - jan]; if (som > forte) forte = som; }
      ch.forEach(c => { for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > pico) pico = v; } });
      const g = Math.min(0.1 / Math.sqrt(forte / jan + 1e-12), 0.8 / (pico + 1e-9));
      ch.forEach(c => { for (let i = 0; i < c.length; i++) c[i] *= g; });
      return { sr: d.sr, canais: ch };
    }
    return { render, nomes: Object.keys(B), info: B };
  };
})(typeof window !== 'undefined' ? window.SS : globalThis.SS);
