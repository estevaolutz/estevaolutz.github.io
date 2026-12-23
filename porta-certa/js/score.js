/* Porta Certa — partitura: decide as notas da trilha, passo a passo (lógica pura,
 * sem Web Audio; testada no Node).
 *
 * Cada capítulo tem estilo próprio (tom, escala, andamento, compasso, timbres,
 * desenho rítmico). O que une todos é o motivo do jogo — cinco notas, "procura a
 * porta, erra, volta, encaixa" — transformado em cada mundo (invertido, de trás
 * para a frente, alongado, transposto pelo acorde).
 *
 * Camadas (0 a 4) acompanham os blocos que já saíram:
 *   0 começo: só o desenho principal, rarefeito   1 baixo e pouca percussão
 *   2 motivo e percussão completa                 3 contracanto (desenho de outro tamanho)
 *   4 últimos blocos: notas repetidas, andamento +4%
 * Jogador pensando há mais de 14 s: a música abre espaço (sem percussão nem motivo).
 * Forma de 16 compassos (A, B, A', respiro) para não repetir nem virar drone.
 */
(function (root) {
  'use strict';
  const MODES = {
    dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], harmonic: [0, 2, 3, 5, 7, 8, 11],
    mixolydian: [0, 2, 4, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], ionian: [0, 2, 4, 5, 7, 9, 11],
    phrygian: [0, 1, 3, 5, 7, 8, 10], phrdom: [0, 1, 4, 5, 7, 8, 10],
  };
  const MOTIF = [0, 4, 3, 1, 2]; // graus: salta, hesita, recua, encaixa

  /* steps = semicolcheias por compasso; pulse = [passo, nota do acorde, oitava]; bass = [passo, grau relativo, força]
   * perc: lo, mid, hi = passos; motif = [forma, passos]; prog = grau da fundamental por compasso (8 compassos) */
  const STYLES = [
    { id: 'oficina', key: 50, mode: 'dorian', bpm: 92, steps: 16, swing: 0.08, prog: [0, 0, 3, 3, 5, 5, 4, 1],
      inst: { pulse: 'marimba', bass: 'baixo', lead: 'feltro', counter: 'nylon', pad: 'ar' },
      pulse: [[0, 0, 0], [3, 2, 0], [6, 1, 0], [10, 3, 0], [13, 2, 0]], bass: [[0, 0, 1], [7, 0, 0.6], [10, 4, 0.75]],
      lo: [0, 10], mid: [4, 13], hi: [2, 6, 7, 11, 14], motif: ['prime', [0, 3, 6, 11, 14]], send: 0.22, delay: 0.75 },
    { id: 'pilares', key: 52, mode: 'aeolian', bpm: 84, steps: 12, swing: 0, prog: [0, 5, 2, 6, 0, 3, 5, 4],
      inst: { pulse: 'nylon', bass: 'baixo', lead: 'vibe', counter: 'marimba', pad: 'ar' },
      pulse: [[0, 0, 0], [2, 1, 0], [4, 2, 0], [7, 3, 0], [9, 1, 0], [10, 2, 0]], bass: [[0, 0, 1], [5, 4, 0.6], [9, 2, 0.6]],
      lo: [0, 7], mid: [3, 10], hi: [2, 5, 6, 11], motif: ['prime', [0, 2, 6, 8, 11]], send: 0.3, delay: 0.5 },
    { id: 'geleira', key: 47, mode: 'aeolian', bpm: 72, steps: 16, swing: 0, prog: [0, 0, 5, 5, 2, 2, 6, 3],
      inst: { pulse: 'vidro', bass: 'sub', lead: 'sino', counter: 'vibe', pad: 'ar' },
      pulse: [[0, 0, 1], [5, 2, 1], [8, 3, 1], [14, 1, 1]], bass: [[0, 0, 1], [11, 4, 0.55]],
      lo: [0], mid: [10], hi: [3, 6, 9, 13], motif: ['long', [0, 6, 12, 18, 26]], send: 0.5, delay: 0.75 },
    { id: 'cofre', key: 48, mode: 'harmonic', bpm: 96, steps: 16, swing: 0.1, prog: [0, 0, 3, 0, 5, 3, 4, 4],
      inst: { pulse: 'nylon', bass: 'baixo', lead: 'eletrico', counter: 'marimba', pad: 'sopro' },
      pulse: [[0, 0, 0], [3, 1, 0], [4, 2, 0], [8, 0, 0], [11, 3, 0], [14, 2, 0]], bass: [[0, 0, 1], [6, 4, 0.7], [8, 0, 0.6], [14, 6, 0.6]],
      lo: [0, 11], mid: [6, 12], hi: [2, 4, 7, 10, 15], motif: ['inv', [2, 5, 8, 11, 13]], send: 0.24, delay: 0.75 },
    { id: 'maounica', key: 45, mode: 'mixolydian', bpm: 104, steps: 14, swing: 0, prog: [0, 0, 6, 6, 3, 3, 0, 4],
      inst: { pulse: 'kalimba', bass: 'baixo', lead: 'nylon', counter: 'vibe', pad: 'ar' },
      pulse: [[0, 0, 1], [2, 2, 1], [4, 1, 1], [7, 3, 1], [10, 2, 1], [12, 1, 1]], bass: [[0, 0, 1], [4, 4, 0.6], [10, 0, 0.7]],
      lo: [0, 8], mid: [4, 10], hi: [2, 6, 7, 12], motif: ['prime', [0, 4, 7, 10, 12]], send: 0.24, delay: 0.5 },
    { id: 'camaleao', key: 54, mode: 'dorian', bpm: 88, steps: 16, swing: 0.16, prog: [0, 3, 0, 3, 1, 4, 5, 6], shift: [0, 0, 0, 0, 2, 2, 0, 0],
      inst: { pulse: 'eletrico', bass: 'baixo', lead: 'sopro', counter: 'kalimba', pad: 'ar' },
      pulse: [[0, 1, 0], [3, 3, 0], [7, 2, 0], [10, 1, 0]], bass: [[0, 0, 1], [3, 0, 0.5], [9, 4, 0.7], [14, 1, 0.55]],
      lo: [0, 9], mid: [4, 12], hi: [2, 5, 8, 11, 14], motif: ['retro', [0, 3, 7, 10, 14]], send: 0.26, delay: 0.75 },
    { id: 'arcoiris', key: 43, mode: 'lydian', bpm: 100, steps: 20, swing: 0, prog: [0, 1, 0, 4, 5, 1, 3, 4],
      inst: { pulse: 'vibe', bass: 'baixo', lead: 'feltro', counter: 'marimba', pad: 'ar' },
      pulse: [[0, 0, 1], [3, 1, 1], [6, 2, 1], [9, 3, 1], [12, 1, 1], [16, 2, 1]], bass: [[0, 0, 1], [6, 4, 0.6], [12, 0, 0.7]],
      lo: [0, 12], mid: [8, 16], hi: [3, 6, 10, 14, 18], motif: ['prime', [0, 3, 6, 12, 16]], send: 0.3, delay: 0.5 },
    { id: 'portoes', key: 50, mode: 'phrygian', bpm: 80, steps: 12, swing: 0, prog: [0, 0, 1, 1, 0, 6, 1, 0],
      inst: { pulse: 'nylon', bass: 'baixo', lead: 'sopro', counter: 'sino', pad: 'sopro' },
      pulse: [[0, 0, 0], [3, 2, 0], [5, 1, 0], [6, 3, 0], [10, 2, 0]], bass: [[0, 0, 1], [8, 0, 0.6], [10, 1, 0.5]],
      lo: [0, 5, 9], mid: [3, 8], hi: [2, 6, 11], motif: ['inv', [0, 3, 5, 8, 9]], send: 0.34, delay: 0.75 },
    { id: 'noite', key: 46, mode: 'dorian', bpm: 66, steps: 16, swing: 0.2, prog: [0, 3, 6, 2, 5, 1, 4, 0],
      inst: { pulse: 'eletrico', bass: 'baixo', lead: 'feltro', counter: 'vibe', pad: 'ar' },
      pulse: [[0, 1, 0], [6, 2, 0], [7, 3, 0], [13, 1, 0]], bass: [[0, 0, 1], [6, 4, 0.6], [12, 2, 0.7], [15, 1, 0.45]],
      lo: [0], mid: [4, 12], hi: [3, 7, 8, 11, 15], motif: ['retro', [2, 5, 8, 11, 15]], send: 0.38, delay: 0.75 },
    { id: 'recife', key: 51, mode: 'lydian', bpm: 90, steps: 12, swing: 0, prog: [0, 4, 5, 1, 0, 2, 5, 4],
      inst: { pulse: 'kalimba', bass: 'sub', lead: 'vibe', counter: 'vidro', pad: 'ar' },
      pulse: [[0, 0, 1], [2, 1, 1], [5, 3, 1], [6, 2, 1], [9, 1, 1]], bass: [[0, 0, 1], [7, 4, 0.6]],
      lo: [0, 8], mid: [6], hi: [1, 3, 5, 7, 9, 11], motif: ['prime', [0, 3, 5, 8, 10]], send: 0.42, delay: 0.5 },
    { id: 'vulcao', key: 48, mode: 'phrdom', bpm: 102, steps: 16, swing: 0, prog: [0, 0, 1, 0, 0, 6, 1, 1],
      inst: { pulse: 'marimba', bass: 'baixo', lead: 'sopro', counter: 'nylon', pad: 'sopro' },
      pulse: [[0, 0, -1], [3, 1, -1], [6, 2, -1], [8, 0, -1], [11, 3, -1], [14, 1, -1]], bass: [[0, 0, 1], [3, 0, 0.6], [11, 1, 0.7]],
      lo: [0, 3, 11], mid: [6, 14], hi: [2, 5, 8, 10, 13], motif: ['inv', [0, 2, 6, 9, 14]], send: 0.24, delay: 0.75 },
    { id: 'cosmos', key: 45, mode: 'aeolian', bpm: 78, steps: 16, swing: 0, prog: [0, 0, 5, 5, 3, 3, 6, 4],
      inst: { pulse: 'pulso', bass: 'sub', lead: 'sino', counter: 'vidro', pad: 'ar' },
      pulse: [[0, 0, 0], [3, 1, 1], [6, 2, 0], [9, 3, 1], [12, 1, 0], [14, 2, 1]], bass: [[0, 0, 1], [10, 4, 0.6]],
      lo: [0, 10], mid: [7], hi: [2, 5, 9, 12, 15], motif: ['long', [0, 6, 14, 20, 28]], send: 0.48, delay: 0.75 },
    { id: 'menu', key: 50, mode: 'lydian', bpm: 74, steps: 16, swing: 0.06, prog: [0, 4, 1, 5, 0, 2, 3, 4],
      inst: { pulse: 'feltro', bass: 'baixo', lead: 'vibe', counter: 'nylon', pad: 'ar' },
      pulse: [[0, 0, 0], [4, 2, 0], [7, 1, 0], [11, 3, 0]], bass: [[0, 0, 0.9], [10, 4, 0.55]],
      lo: [], mid: [12], hi: [6, 14], motif: ['prime', [0, 3, 6, 10, 14]], send: 0.36, delay: 0.75 },
  ];
  const MENU = 12;

  const GAIN = { pulse: 0.42, bass: 0.42, lead: 0.44, counter: 0.26, pad: 0.2, lo: 0.32, mid: 0.2, hi: 0.11, trem: 0.2 };

  function degToMidi(st, deg, oct) {
    const m = MODES[st.mode], n = m.length, o = Math.floor(deg / n);
    return st.key + 12 * ((oct || 0) + o) + m[((deg % n) + n) % n];
  }
  /** Notas do acorde do compasso (midi, fundamental na oitava da tônica): 1, 5, 7/9, 3. */
  function chord(st, bar) {
    const r = st.prog[bar % st.prog.length], sh = st.shift ? st.shift[bar % st.shift.length] : 0;
    return [0, 4, 8, 2].map((k) => degToMidi(st, r + k, 0) + sh);
  }
  function motif(st, turn) {
    let m = MOTIF.slice(); const f = st.motif[0];
    if (f === 'inv') m = m.map((x) => 4 - x);
    if (f === 'retro') m = m.reverse();
    if (turn % 2) m = m.map((x, i) => x + (i > 2 ? 1 : 0)); // resposta: termina aberta
    return m;
  }

  function create(idx, rnd) {
    const st = STYLES[idx] || STYLES[MENU];
    rnd = rnd || Math.random;
    let step = 0, level = 0, heard = 0, thinking = false, mut = null, counterPos = 0, last = {};
    const near = (m, c) => { while (m < c - 6) m += 12; while (m > c + 6) m -= 12; return m; };
    const S = {
      style: st, idx,
      get bar() { return Math.floor(step / st.steps); },
      get level() { return heard; },
      setLevel(l) { level = Math.max(0, Math.min(4, l | 0)); },
      setThinking(b) { thinking = !!b; },
      chordNow() { return chord(st, S.bar); },
      stepDur() { return (60 / st.bpm / 4) / (heard >= 4 ? 1.04 : 1); },
      /** Notas deste passo: [{ tr, inst|kit, midi, dt, vel, pan, dur }] */
      next() {
        const s = step % st.steps, bar = S.bar, form = bar % 16, sec = Math.floor(form / 4), out = [];
        if (s % 4 === 0) heard = level; // camada nova entra no tempo seguinte
        const L = heard, sd = S.stepDur(), ch = chord(st, bar), late = s % 2 ? st.swing * sd * 2 : 0;
        const breath = sec === 3 && form % 4 >= 2 && L < 4; // respiro no fim da forma
        const menu = idx === MENU;
        const add = (tr, o) => { const v = GAIN[tr] * o.vel * (0.88 + rnd() * 0.2); out.push(Object.assign({ tr, dt: late + rnd() * 0.006, pan: 0 }, o, { vel: v })); };
        // desenho principal: muda uma nota a cada 4 compassos, volta ao tema a cada 16
        if (s === 0 && form % 4 === 0) mut = form === 0 ? null : { i: Math.floor(rnd() * st.pulse.length), to: Math.floor(rnd() * 4) };
        st.pulse.forEach((p, i) => {
          if (p[0] !== s) return;
          if (L === 0 && i % 2 && (bar + i) % 3) return;      // começo rarefeito
          if (breath && i % 2) return;
          if (form % 4 === 3 && i === st.pulse.length - 1) return; // fim de frase respira
          const k = mut && mut.i === i ? mut.to : p[1];
          add('pulse', { inst: st.inst.pulse, midi: near(ch[k], st.key + 14) + 12 * p[2], vel: i === 0 ? 1 : 0.72 + 0.1 * (i % 2), pan: (i % 2 ? 0.22 : -0.22) });
        });
        // baixo: fora no respiro
        if ((L >= 1 || menu) && !breath && !(menu && sec === 0)) st.bass.forEach((b, i) => {
          if (b[0] !== s) return;
          if (i && L < 2 && (bar + i) % 2) return;
          const sh = st.shift ? st.shift[bar % st.shift.length] : 0;
          let m = degToMidi(st, st.prog[bar % st.prog.length] + b[1], -1) + sh; while (m > 45) m -= 12; while (m < 31) m += 12;
          const nx = st.bass[i + 1] ? st.bass[i + 1][0] : st.steps;
          add('bass', { inst: st.inst.bass, midi: m, vel: b[2], dur: Math.min(1.5, (nx - s) * sd * 0.92) });
        });
        // percussão (timbre pelo material dos blocos): nunca bumbo reto
        if (!thinking && !breath && (L >= 1 || menu)) {
          if (L >= 2 && st.lo.includes(s) && !(form % 4 === 3 && s)) add('lo', { kit: 'lo', vel: s ? 0.7 : 1 });
          if (st.mid.includes(s) && (L >= 2 || bar % 2)) add('mid', { kit: 'mid', vel: 0.85, pan: 0.18 });
          if (st.hi.includes(s) && (L >= 3 || rnd() < (L >= 2 ? 0.8 : 0.5))) add('hi', { kit: 'hi', vel: s % 4 === 2 ? 1 : 0.65, pan: -0.3 });
        }
        // motivo: dois compassos sim, dois não; nunca em cima do começo da forma
        const turn = Math.floor(bar / 4), inPhrase = form % 4 < 2;
        if ((L >= 2 || (menu && sec % 2 === 1)) && !thinking && sec !== 0 && inPhrase) {
          const at = s + (form % 4) * st.steps, k = st.motif[1].indexOf(at);
          if (k >= 0) {
            const root = st.prog[(bar - (form % 4)) % st.prog.length];
            let m = near(degToMidi(st, root + motif(st, turn)[k], 0), st.key + 24 + (sec === 3 ? 5 : 0));
            if (m === last.lead && k === 4) m = near(ch[3], m);
            last.lead = m;
            add('lead', { inst: st.inst.lead, midi: m, vel: k === 0 || k === 4 ? 1 : 0.8, pan: 0.1, dur: 2.2 });
          }
        }
        // contracanto: ciclo de 7 passos contra o compasso
        if (L >= 3 && !thinking && !breath && sec !== 1) {
          if (counterPos % 7 === 0 || counterPos % 7 === 3) { const c = Math.floor(counterPos / 7); add('counter', { inst: st.inst.counter, midi: near(ch[(c + (counterPos % 7 ? 2 : 0)) % 4], st.key + 26), vel: counterPos % 7 ? 0.7 : 1, pan: c % 2 ? 0.45 : -0.45 }); }
          counterPos++;
        }
        // últimos blocos: nota repetida em 3+3+2 que aproxima
        if (L >= 4 && !thinking && [0, 3, 6, 8, 11, 14].includes(s) && s < st.steps) add('trem', { inst: st.inst.pulse, midi: near(ch[1], st.key + 26), vel: 0.6 + 0.4 * (s / st.steps), pan: s % 2 ? 0.3 : -0.3, dur: sd * 2 });
        // ar: um acorde que cresce e some, só em metade da forma (sem drone)
        if (s === 0 && form % 4 === 0 && (sec === 1 || sec === 3) && (L >= 1 || menu)) [ch[0], ch[1], ch[3]].forEach((n, i) => add('pad', { inst: st.inst.pad === 'sopro' ? 'sopro' : 'ar', midi: near(n, st.key + 9), vel: 0.8, pan: (i - 1) * 0.5, dur: st.steps * sd * 2 }));
        step++;
        return out;
      },
      get step() { return step; },
    };
    return S;
  }
  const levelFor = (frac, left) => (frac <= 0 ? 0 : left <= 2 && frac > 0.5 ? 4 : frac < 0.3 ? 1 : frac < 0.6 ? 2 : 3);

  const Score = { STYLES, MODES, MOTIF, MENU, GAIN, create, chord, degToMidi, levelFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = Score;
  else { root.PC = root.PC || {}; root.PC.Score = Score; }
})(typeof window !== 'undefined' ? window : globalThis);
