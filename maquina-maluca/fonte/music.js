// ---------- trilha sonora (gerada na hora com WebAudio, sem arquivos) ----------
// Um tema por nível: quarto (F) = ragtime de piano de brinquedo; oficina (M) = suingue de marimba;
// laboratório (D) = "pé ante pé" de pizzicato em lá menor; observatório (G) = arpejos espaciais em ré dórico.
// Parada = arranjo leve; com a máquina ligada entram bateria e a melodia sobe.
const MUS = (() => {
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 11], DOR = [0, 2, 3, 5, 7, 9, 10];
  const TEMAS = {
    F: { bpm: 116, key: 60, scale: MAJ, chords: [0, 5, 1, 4, 0, 5, 3, 4], swing: 0.08, mel: 'sino', bass: 'oompah', comp: [4, 12], compInst: 'stab', seed: 7 },
    M: { bpm: 124, key: 65, scale: MAJ, chords: [0, 3, 0, 4, 0, 3, 4, 0], swing: 0.22, mel: 'marimba', bass: 'walk', comp: [4, 10, 12], compInst: 'stab', seed: 21 },
    D: { bpm: 104, key: 57, scale: MIN, chords: [0, 3, 0, 4, 0, 5, 3, 4], swing: 0.12, mel: 'pizz', bass: 'staccato', comp: [2, 6, 10, 14], compInst: 'pluck', seed: 5 },
    G: { bpm: 90, key: 62, scale: DOR, chords: [0, 3, 0, 3, 6, 3, 4, 0], swing: 0, mel: 'sinoEco', bass: 'long', comp: [0, 2, 4, 6, 8, 10, 12, 14], compInst: 'arpejo', seed: 13 },
  };
  TEMAS.L = TEMAS.F;
  let tema = null, energia = false, step = 0, nextT = 0, timer = null, bus = null, eco = null, nbuf = null, mel = null;

  const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const nota = (T, idx) => T.key + T.scale[((idx % 7) + 7) % 7] + 12 * Math.floor(idx / 7);
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // melodia de 8 compassos, sempre a mesma para cada tema (semente fixa), forma A A' com cadência
  function compor(T) {
    const r = rng(T.seed), RIT = [[0, 4, 8, 12], [0, 2, 4, 8, 12], [0, 3, 6, 8, 12], [0, 4, 6, 8, 10, 12], [0, 2, 4, 6, 8, 12], [0, 6, 8, 14], [0, 4, 8, 10, 12, 14]];
    const bars = []; let prev = 9;
    for (let b = 0; b < 8; b++) {
      if (b === 4 || b === 5) { bars.push(bars[b - 4].map(n => ({ ...n }))); continue; }
      const ch = T.chords[b], tons = [ch, ch + 2, ch + 4, ch + 7, ch + 9, ch + 11].filter(i => i >= 7 && i <= 15);
      const cad = b === 3 || b === 7, rit = cad ? (b === 7 ? [0] : [0, 4, 8]) : RIT[Math.floor(r() * RIT.length)], bar = [];
      rit.forEach((s, k) => {
        let idx;
        if (s % 8 === 0 || cad) idx = tons.reduce((a, c) => Math.abs(c - prev) < Math.abs(a - prev) ? c : a, tons[0]);
        else idx = prev + [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)];
        if (b === 7) idx = 7; idx = Math.max(6, Math.min(16, idx)); prev = idx;
        const dur = (k + 1 < rit.length ? rit[k + 1] : 16) - s;
        bar.push({ s, idx, dur });
      });
      bars.push(bar);
    }
    return bars;
  }

  // ---- instrumentos ----
  function voz(t, f, type, peak, dec, dest, att) {
    const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + (att || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + (att || 0.005) + dec);
    o.connect(g).connect(dest || bus); o.start(t); o.stop(t + (att || 0.005) + dec + 0.05); return g;
  }
  function filtro(type, f) { const x = AC.createBiquadFilter(); x.type = type; x.frequency.value = f; x.connect(bus); return x; }
  function ruido(t, type, f, peak, dec) { const s = AC.createBufferSource(), x = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = nbuf; x.type = type; x.frequency.value = f; g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dec); s.connect(x).connect(g).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dec + 0.02); }
  function melodia(T, t, m, dur, alto) {
    const f = hz(m), v = alto ? 1 : 0.6, d = Math.min(dur, 0.9);
    if (T.mel === 'sino') { voz(t, f, 'sine', 0.22 * v, 0.5 + d * 0.3); voz(t, f * 2, 'sine', 0.06 * v, 0.3); voz(t, f * 4.2, 'sine', 0.03 * v, 0.08); }
    else if (T.mel === 'marimba') { voz(t, f, 'sine', 0.26 * v, 0.35); voz(t, f * 4, 'sine', 0.05 * v, 0.05); voz(t, f * 10, 'sine', 0.02 * v, 0.02); }
    else if (T.mel === 'pizz') { const x = filtro('lowpass', 2200); voz(t, f, 'triangle', 0.24 * v, 0.16 + d * 0.1, x); voz(t, f * 2, 'sine', 0.05 * v, 0.08); }
    else { voz(t, f, 'sine', 0.16 * v, 0.6 + d * 0.5, null, 0.02); voz(t, f, 'sine', 0.07 * v, 0.6 + d * 0.5, eco, 0.02); voz(t, f * 2, 'triangle', 0.02 * v, 0.4, eco); }
  }
  function baixo(T, t, m, dur) {
    const f = hz(m);
    if (T.bass === 'oompah') voz(t, f, 'triangle', 0.32, 0.22);
    else if (T.bass === 'walk') { voz(t, f, 'triangle', 0.3, 0.28); voz(t, f / 2, 'sine', 0.18, 0.25); }
    else if (T.bass === 'staccato') voz(t, f, 'square', 0.1, 0.1, filtro('lowpass', 520));
    else { voz(t, f, 'sine', 0.3, dur, null, 0.03); voz(t, f * 2, 'triangle', 0.03, dur * 0.6, eco, 0.05); }
  }
  function acomp(T, t, tons, i) {
    if (T.compInst === 'stab') { const x = filtro('lowpass', 1500); tons.forEach(m => voz(t, hz(m), 'square', 0.025, 0.1, x)); }
    else if (T.compInst === 'pluck') voz(t, hz(tons[i % 3] + (i % 4 === 3 ? 12 : 0)), 'triangle', 0.05, 0.1, filtro('lowpass', 1400));
    else voz(t, hz(tons[i % 3] + 12 * (i >> 2 & 1)), 'triangle', 0.045, 0.35, eco);
  }
  function bateria(T, t, s) {
    const kick = T.bass === 'oompah' ? [0, 8, 10] : T.bass === 'walk' ? [0, 7, 10] : T.bass === 'staccato' ? [0, 6, 8] : [0, 10];
    if (kick.includes(s)) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g).connect(bus); o.start(t); o.stop(t + 0.2); }
    if (s === 4 || s === 12) { ruido(t, 'bandpass', T.mel === 'sinoEco' ? 900 : 1800, 0.35, 0.12); voz(t, 190, 'triangle', 0.1, 0.06); }
    if (s % 2 === 0) ruido(t, 'highpass', 7000, s % 4 === 2 ? 0.16 : 0.08, 0.035);
  }

  function tocar(s, t) {
    const T = TEMAS[tema], bar = (s >> 4) % 8, st = s & 15, sd = 60 / T.bpm / 4;
    const ch = T.chords[bar], tons = [0, 2, 4].map(k => nota(T, ch + k));
    // baixo
    const root = nota(T, ch) - 24, quinta = nota(T, ch + 4) - 24;
    if (T.bass === 'oompah' && (st === 0 || st === 8)) baixo(T, t, st ? quinta : root);
    if (T.bass === 'walk' && st % 4 === 0) { const nx = nota(T, T.chords[(bar + 1) % 8]) - 24; baixo(T, t, [root, nota(T, ch + 2) - 24, quinta, nx + (nx > quinta ? -1 : 1)][st / 4]); }
    if (T.bass === 'staccato' && [0, 3, 6, 8, 11, 14].includes(st)) baixo(T, t, [root, root, quinta, root, root + 12, quinta][[0, 3, 6, 8, 11, 14].indexOf(st)]);
    if (T.bass === 'long' && (st === 0 || st === 10)) baixo(T, t, st ? quinta : root, st ? sd * 6 : sd * 10);
    // acompanhamento
    const ci = T.comp.indexOf(st); if (ci >= 0) acomp(T, t, tons, ci);
    // melodia (parada: só nos compassos pares de cada volta, mais baixa; ligada: inteira)
    const volta = Math.floor(s / 128);
    if (energia || volta % 2 === 0) for (const n of mel[bar]) if (n.s === st) melodia(T, t, nota(T, n.idx) + 12 * (T.mel === 'pizz' ? 0 : 0), n.dur * sd, energia);
    if (energia) bateria(T, t, st);
  }

  function agenda() {
    if (!AC || !tema) return;
    const T = TEMAS[tema], sd = 60 / T.bpm / 4;
    if (nextT < AC.currentTime - 0.5) nextT = AC.currentTime + 0.05; // voltou de uma pausa
    while (nextT < AC.currentTime + 0.15) {
      tocar(step, nextT + (step & 1 ? T.swing * sd : 0));
      step++; nextT += sd;
    }
  }

  function montar() {
    if (bus || !AC) return;
    bus = AC.createGain(); bus.gain.value = 0;
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    bus.connect(comp).connect(AC.destination);
    eco = AC.createGain(); const d = AC.createDelay(1), fb = AC.createGain(), lp = AC.createBiquadFilter();
    d.delayTime.value = 0.5; fb.gain.value = 0.38; lp.type = 'lowpass'; lp.frequency.value = 2400;
    eco.connect(d); d.connect(lp).connect(fb).connect(d); lp.connect(bus); eco.connect(bus);
    nbuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const nd = nbuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  const alvo = () => !save.musica ? 0 : energia ? 0.13 : 0.08;
  function volume(v, tc) { if (bus) bus.gain.setTargetAtTime(v, AC.currentTime, tc || 0.3); }

  return {
    iniciar() {
      if (!AC || !save.musica) return;
      montar(); if (!tema) return;
      if (!timer) { nextT = AC.currentTime + 0.1; timer = setInterval(agenda, 30); }
      volume(alvo(), 0.6);
    },
    tema(n) {
      const novo = TEMAS[n] ? n : 'F'; if (TEMAS[novo] === TEMAS[tema]) { tema = novo; return; }
      tema = novo; mel = compor(TEMAS[tema]); step = 0; if (AC) nextT = AC.currentTime + 0.1;
    },
    energia(on) { energia = on; if (!on) step = step - (step % 16) + 16; volume(alvo(), 0.4); },
    parar() { volume(0, 0.2); clearInterval(timer); timer = null; },
    abaixar(seg) { if (!bus || !save.musica) return; volume(0.015, 0.1); setTimeout(() => volume(alvo(), 0.8), seg * 1000); },
  };
})();

// ligar o áudio no primeiro toque (o navegador exige um gesto)
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { ensureAudio(); MUS.iniciar(); }, { passive: true }));
function updMus() { $('bMus').textContent = '♪ Música'; $('bMus').title = save.musica ? 'Música ligada (clique para desligar)' : 'Música desligada'; $('bMus').setAttribute('aria-pressed', !!save.musica); }
$('bMus').addEventListener('click', () => { save.musica = !save.musica; persist(); updMus(); if (save.musica) { ensureAudio(); MUS.iniciar(); } else MUS.parar(); });
document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) AC.suspend(); else if (save.som || save.musica) AC.resume(); });
updMus();
