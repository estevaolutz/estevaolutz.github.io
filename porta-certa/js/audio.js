/* Porta Certa — mesa de som: toca os buffers prontos (synth.js) e a trilha (score.js).
 *
 *   efeitos ─────────────► sfx ─┐
 *   trilha (deck do mundo) ► duck ┼─► passa-alta 35 Hz ► limitador ► teto -1,2 dBFS ► saída
 *   sala (convolução curta) e eco no andamento recebem envios dos dois.
 *
 * Nada é sintetizado durante o jogo. A trilha é agendada com 0,7 s de folga.
 * Os efeitos afinados (portas, vitória, dica) usam o acorde que está tocando.
 * Tudo passa pela classe Rig, que aceita AudioContext ou OfflineAudioContext:
 * o mesmo caminho do jogo é renderizado para WAV e medido (tests/audio_test.py).
 */
(function () {
  'use strict';
  const PC = (window.PC = window.PC || {});
  const Y = PC.Synth, SC = PC.Score;
  const KITS = ['toy', 'wood', 'crystal', 'neon'];
  const settings = { sfx: true, music: true, sfxVol: 0.9, musicVol: 0.5 };
  const CEIL = 0.87; // -1,2 dBFS
  // equilíbrio entre os mundos (dB), medido com tests/audio_test.py
  const TRIM = [0.3, -1, 2.3, -0.6, -0.8, 0, 0.5, -1.2, 1, 0.4, -0.5, 2, 2];
  const db = (x) => Math.pow(10, x / 20);

  function makeIR(ctx, seconds) {
    const r = ctx.sampleRate, n = Math.floor(r * seconds), b = ctx.createBuffer(2, n, r);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0, e = 0;
      for (let i = 0; i < n; i++) { const q = i / n, k = 0.4 + 0.52 * q; lp += (1 - k) * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - q, 3) * Math.min(1, i / (r * 0.01)); e += d[i] * d[i]; }
      const g = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= g;
    }
    return b;
  }
  function ceiling() {
    const n = 4097, c = new Float32Array(n), knee = 0.68;
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x), y = a <= knee ? a : knee + (CEIL - knee) * Math.tanh((a - knee) / (CEIL - knee)); c[i] = Math.sign(x) * y; }
    return c;
  }

  class Rig {
    constructor(ctx) {
      this.ctx = ctx; this.kit = 'toy'; this.harm = []; this.voices = 0; this.tail = 0;
      const g = (v) => { const n = ctx.createGain(); n.gain.value = v; return n; };
      this.master = g(1); this.sfx = g(settings.sfx ? settings.sfxVol : 0); this.music = g(settings.music ? settings.musicVol * 2 : 0); this.duck = g(1);
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 35;
      const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12;
      const ws = ctx.createWaveShaper(); ws.curve = ceiling();
      this.master.connect(hp); hp.connect(lim); lim.connect(ws); ws.connect(ctx.destination);
      this.sfx.connect(this.master); this.music.connect(this.duck); this.duck.connect(this.master);
      // sala curta (1,3 s: leve para celular fraco)
      const conv = ctx.createConvolver(); conv.normalize = false; conv.buffer = makeIR(ctx, 1.3);
      const rhp = ctx.createBiquadFilter(); rhp.type = 'highpass'; rhp.frequency.value = 260;
      this.room = g(1); const ret = g(0.55); this.room.connect(rhp); rhp.connect(conv); conv.connect(ret); ret.connect(this.master);
      this.sfxRoom = g(1); this.sfx.connect(this.sfxRoom); this.sfxRoom.gain.value = 0.10; this.sfxRoom.connect(this.room);
      // eco no andamento
      this.dl = ctx.createDelay(1.5); const fb = g(0.3), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400;
      this.echo = g(1); this.echo.connect(this.dl); this.dl.connect(f); f.connect(fb); fb.connect(this.dl); const eo = g(0.5); f.connect(eo); eo.connect(this.music);
    }
    /** Toca um buffer. o: t, gain, rate, pan, room, echo, dur, dest */
    play(buf, o) {
      if (!buf || this.voices > 44) return null;
      const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.playbackRate.value = o.rate || 1;
      const t = Math.max(0, o.t), v = o.gain; let node = g;
      g.gain.setValueAtTime(v, t); s.connect(g);
      if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, o.pan)); g.connect(p); node = p; }
      node.connect(o.dest || this.sfx);
      const extra = []; for (const [amt, to] of [[o.room, this.room], [o.echo, this.echo]]) if (amt) { const q = c.createGain(); q.gain.value = amt; node.connect(q); q.connect(to); extra.push(q); }
      s.start(t);
      if (o.dur && o.dur < buf.duration / (o.rate || 1)) { g.gain.setValueAtTime(v, t + o.dur); g.gain.setTargetAtTime(0, t + o.dur, 0.05); s.stop(t + o.dur + 0.4); }
      this.voices++; s.onended = () => { this.voices--; s.disconnect(); g.disconnect(); if (node !== g) node.disconnect(); extra.forEach((q) => q.disconnect()); };
      return s;
    }
    note(inst, midi, o) { const n = Y.note(inst, midi); return n && this.play(n.buf, Object.assign({}, o, { rate: n.rate })); }
    fx(name, o) { return this.play(Y.fx(name), o); }

    /* ---------- trilha ---------- */
    startScore(idx, t, rnd) {
      const c = this.ctx;
      if (this.deck) { const d = this.deck, w = c.currentTime; d.gain.cancelScheduledValues(w); d.gain.setTargetAtTime(0, w, 0.16); this.old = d; setTimeout(() => { try { d.disconnect(); } catch (e) {} }, 2500); }
      this.score = SC.create(idx, rnd); this.next = t; this.harm = [];
      this.deck = c.createGain(); this.deck.gain.setValueAtTime(0, t); this.deck.gain.linearRampToValueAtTime(db(TRIM[idx] || 0), t + 0.05); this.deck.connect(this.music);
      this.deckRoom = c.createGain(); this.deckRoom.gain.value = this.score.style.send; this.musRoom = this.musRoom || c.createGain(); this.deck.connect(this.deckRoom); this.deckRoom.connect(this.musRoom);
      if (!this.musTap) { this.musTap = true; this.musRoom.gain.value = this.music.gain.value; this.musRoom.connect(this.room); }
      this.dl.delayTime.setTargetAtTime(Math.min(1.4, (60 / this.score.style.bpm) * this.score.style.delay), t, 0.05);
    }
    /** Agenda a trilha até o instante `until`. */
    schedule(until, onStep) {
      const S = this.score; if (!S) return;
      while (this.next < until) {
        if (onStep) onStep(this.next, S);
        if (S.step % S.style.steps === 0) { this.harm.push({ t: this.next, ch: S.chordNow() }); if (this.harm.length > 8) this.harm.shift(); }
        const sd = S.stepDur();
        for (const n of S.next()) {
          const o = { t: this.next + n.dt, gain: n.vel, pan: n.pan, dur: n.dur, dest: this.deck };
          if (this.mute && this.mute !== n.tr && !(Array.isArray(this.mute) && this.mute.includes(n.tr))) continue;
          if (n.kit) this.fx(this.kit + '.' + n.kit, o);
          else { if (n.tr === 'lead' || n.tr === 'counter') o.echo = 0.26 * (settings.music ? 1 : 0); this.note(n.inst, n.midi, o); }
        }
        this.next += sd;
      }
    }
    chordAt(t) { let c = null; for (const h of this.harm) if (h.t <= t + 0.03) c = h.ch; return c || (this.harm[0] && this.harm[0].ch) || SC.chord(SC.STYLES[SC.MENU], 0); }
    /** n-ésima nota do acorde atual, subindo a partir de `from` (midi). */
    tone(t, n, from) {
      const pcs = Array.from(new Set(this.chordAt(t).map((m) => ((m % 12) + 12) % 12))), L = []; for (let m = from; L.length <= n; m++) if (pcs.includes(m % 12)) L.push(m);
      return L[n];
    }
    dip(t, depth, hold) { const g = this.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(depth, t, 0.04); g.setTargetAtTime(1, t + hold, 0.3); }
  }

  /* ---------- efeitos em camadas (R = Rig, t = instante) ---------- */
  const rv = (a) => a * (0.92 + Math.random() * 0.16);
  const SFX = {
    grab(R, t, pan) { R.fx('grab', { t, gain: rv(0.3), pan }); R.fx(R.kit + '.hit', { t, gain: 0.07, pan, rate: 1.3 }); },
    // batida: corpo (peso pelo tamanho) + toque do material + poeira de sala
    impact(R, t, size, kind, pan, strength) {
      const s = Math.max(1, size || 1), v = Math.min(1, 0.4 + (strength || 1) * 0.13), pitch = Math.pow(s, -0.2) * (kind === 'block' ? 1.12 : kind === 'pillar' ? 1.05 : 0.95);
      R.fx(R.kit + '.lo', { t, gain: rv(0.52) * v, pan, rate: pitch * 1.35 });
      R.fx(R.kit + '.hit', { t, gain: rv(0.4) * v, pan, rate: Math.pow(s, -0.09) * (kind === 'block' ? 1.1 : 1), room: 0.12 });
      if (kind === 'pillar') R.fx('rattle', { t, gain: 0.05 * v, pan, rate: 1.5 });
    },
    slide(R, t, dist, ms, pan) { if (dist > 0) R.fx('slide', { t, gain: Math.min(0.26, 0.09 + dist * 0.03), pan, dur: Math.max(0.06, ms / 1000), rate: 0.9 + Math.min(0.5, dist * 0.06) }); },
    // porta certa: trinco + ar + três notas do acorde da trilha no timbre da cor, subindo a cada bloco
    exit(R, t, color, combo, pan) {
      R.fx('latch', { t, gain: 0.42, pan }); R.fx('air', { t, gain: 0.16, pan, room: 0.3 }); R.fx(R.kit + '.lo', { t: t + 0.05, gain: 0.3, pan, rate: 0.9 });
      const b = Math.min(7, combo || 0), from = 57;
      [0, 1, 3].forEach((k, i) => { const inst = color === 8 ? Y.COLOR_INST[[2, 6, 7][i]] : Y.COLOR_INST[color] || 'marimba'; R.note(inst, R.tone(t, b + k, from), { t: t + 0.045 + i * 0.078, gain: [0.46, 0.38, 0.36][i], pan: (pan || 0) * (1 - i * 0.3), room: 0.3, echo: i === 2 ? 0.12 : 0 }); });
      R.dip(t, 0.62, 0.35);
    },
    invalid(R, t, pan) { R.fx('dull', { t, gain: rv(0.45), pan }); },
    frozen(R, t, pan) { R.fx('ice', { t, gain: rv(0.24), pan, room: 0.35 }); R.fx('dull', { t, gain: 0.2, pan }); },
    crack(R, t, pan) { R.fx('crack', { t, gain: rv(0.3), pan, room: 0.25 }); },
    melt(R, t, pan) { R.fx('melt', { t, gain: 0.26, pan, room: 0.4 }); [0, 2, 3].forEach((k, i) => R.note('vidro', R.tone(t, k, 74), { t: t + 0.06 + i * 0.07, gain: 0.13, pan, room: 0.4 })); },
    rattle(R, t, pan) { R.fx('rattle', { t, gain: rv(0.28), pan }); },
    unlock(R, t, pan) { R.fx('unlock', { t, gain: 0.36, pan, room: 0.2 }); [0, 2].forEach((k, i) => R.note('sino', R.tone(t, k, 67), { t: t + 0.12 + i * 0.09, gain: 0.2, pan, room: 0.4 })); },
    gateOpen(R, t, pan) { R.fx('gate', { t, gain: 0.4, pan, room: 0.3 }); [0, 1].forEach((k, i) => R.note('marimba', R.tone(t, k, 52), { t: t + 0.3 + i * 0.09, gain: 0.32, pan, room: 0.3 })); },
    doorTick(R, t) { R.fx('tick', { t, gain: rv(0.13) }); },
    select(R, t, pan) { R.fx('tick', { t, gain: rv(0.2), pan, rate: 0.8 }); },
    tap(R, t) { R.fx('tap', { t, gain: rv(0.34) }); },
    back(R, t) { R.fx('tap', { t, gain: 0.3, rate: 0.75 }); },
    undo(R, t) { R.fx('slide', { t, gain: 0.13, rate: 0.75, dur: 0.16 }); R.fx('tap', { t: t + 0.09, gain: 0.22, rate: 0.7 }); },
    pop(R, t) { R.fx('pop', { t, gain: rv(0.13) }); },
    whoosh(R, t) { R.fx('whoosh', { t, gain: 0.17, room: 0.2 }); },
    coin(R, t, i) { R.fx('coin', { t: t + (i || 0) * 0.06, gain: rv(0.2), pan: ((i || 0) % 3 - 1) * 0.3, room: 0.1 }); },
    chest(R, t) { SFX.unlock(R, t, 0); for (let i = 0; i < 5; i++) SFX.coin(R, t + 0.25, i); },
    hint(R, t) { R.fx('air', { t, gain: 0.08, room: 0.3 }); [0, 2, 3].forEach((k, i) => R.note('vibe', R.tone(t, k, 69), { t: t + i * 0.09, gain: 0.22, pan: (i - 1) * 0.3, room: 0.5 })); },
    // vitória: a cadência resolve em acorde maior na tônica do mundo, no timbre dele
    win(R, t) {
      const st = R.score ? R.score.style : SC.STYLES[SC.MENU]; let k = st.key; while (k < 48) k += 12; while (k > 59) k -= 12;
      const lead = Y.has(st.inst.lead) ? st.inst.lead : 'vibe';
      R.dip(t, 0.12, 2.6);
      [[k + 5, 0.4], [k + 9, 0.3], [k + 14, 0.28]].forEach(([m, g], i) => R.note('eletrico', m, { t: t + 0.02 + i * 0.012, gain: g * 0.72, pan: (i - 1) * 0.35, room: 0.4, dur: 0.42 }));
      [[k - 12, 0.5, 'marimba'], [k, 0.34, 'eletrico'], [k + 7, 0.3, 'eletrico'], [k + 11, 0.2, 'eletrico'], [k + 16, 0.28, 'eletrico']].forEach(([m, g, inst], i) => R.note(inst, m, { t: t + 0.46 + i * 0.014, gain: g * 0.72, pan: (i - 2) * 0.2, room: 0.5 }));
      [[14, 0.02], [19, 0.24], [21, 0.36], [18, 0.5 + 0.0], [19, 0.66], [28, 0.86]].forEach(([d, at], i) => { if (i !== 3) R.note(lead, k + d - (lead === 'sopro' ? 12 : 0), { t: t + at, gain: [0.22, 0.22, 0.23, 0, 0.26, 0.22][i], pan: 0.15, room: 0.45, echo: i > 3 ? 0.2 : 0 }); });
      R.fx('latch', { t: t + 0.44, gain: 0.3 }); R.fx(R.kit + '.lo', { t: t + 0.46, gain: 0.4, rate: 0.85, room: 0.3 });
    },
    logo(R, t) { [[38, 'marimba', 0, 0.5], [57, 'eletrico', 0.02, 0.34], [62, 'vibe', 0.16, 0.3], [66, 'vibe', 0.3, 0.3], [73, 'vibe', 0.62, 0.32]].forEach(([m, inst, at, g]) => R.note(inst, m, { t: t + at, gain: g, room: 0.5, echo: 0.15 })); R.fx('latch', { t: t + 0.6, gain: 0.3, room: 0.3 }); },
  };

  /* ---------- ao vivo ---------- */
  let ctx = null, rig = null, timer = null, want = SC.MENU, playing = -1, prog = 0, left = 99, lastAct = 0, rubSrc = null, rubG = null, rubF = null, winHold = 0, loadToken = 0;
  const instsOf = (i) => Array.from(new Set(Object.values(SC.STYLES[i].inst)));

  function preload() {
    if (!(window.OfflineAudioContext || window.webkitOfflineAudioContext)) return Promise.resolve();
    const kitN = kitNow();
    return Y.loadFx(['tap', 'grab', 'slide', 'dull', 'latch', 'air', 'whoosh', 'pop', 'tick'].concat(kitFx(kitN)))
      .then(() => Y.loadRub(kitN)).then(() => Promise.all(instsOf(SC.MENU).map((i) => Y.loadInst(i))))
      .then(() => Promise.all(Y.COLOR_INST.map((i) => Y.loadInst(i)))).then(() => Y.loadFx(Object.keys(Y.FX).filter((k) => !/^(toy|wood|crystal|neon)\./.test(k))));
  }
  const kitFx = (k) => ['lo', 'mid', 'hi', 'hit'].map((x) => k + '.' + x);
  const kitNow = () => (rig ? rig.kit : liveKit);
  let liveKit = 'toy';

  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { ctx = new AC({ latencyHint: 'balanced' }); } catch (e) { return null; }
    rig = new Rig(ctx); rig.kit = liveKit;
    document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); });
    return ctx;
  }
  function unlock() {
    if (!init()) return;
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    if (settings.music && !timer) { timer = setInterval(tick, 160); tick(); }
  }
  function applySettings() {
    if (!ctx) return;
    const t = ctx.currentTime;
    rig.sfx.gain.setTargetAtTime(settings.sfx ? settings.sfxVol : 0, t, 0.03);
    rig.music.gain.setTargetAtTime(settings.music ? settings.musicVol * 2 : 0, t, 0.12);
    if (rig.musRoom) rig.musRoom.gain.setTargetAtTime(settings.music ? settings.musicVol * 2 : 0, t, 0.12);
  }
  function tick() {
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    if (!settings.music) return;
    if (playing !== want && [SC.STYLES[want].inst.pulse, SC.STYLES[want].inst.bass].every(Y.has)) {
      const at = t + (playing < 0 ? 0.1 : 0.55); playing = want; rig.startScore(want, at);
      if (want !== SC.MENU) Y.trim(Y.COLOR_INST.concat(instsOf(want), instsOf(SC.MENU)));
    }
    if (!rig.score || playing < 0) return;
    if (rig.next < t) rig.next = t + 0.06; // voltou do fundo ou a aba dormiu
    rig.score.setLevel(playing === SC.MENU || winHold > t ? 0 : SC.levelFor(prog, left));
    rig.score.setThinking(playing !== SC.MENU && t - lastAct > 14);
    rig.schedule(t + 0.7);
  }

  PC.Audio = {
    SFX, Rig, KITS, init, unlock, settings,
    get ctx() { return ctx; }, get rig() { return rig; }, get playing() { return playing; },
    preload,
    configure(s) {
      for (const k of ['sfx', 'music', 'sfxVol', 'musicVol']) if (k in s) settings[k] = s[k];
      applySettings();
      if (ctx && settings.music && !timer) { timer = setInterval(tick, 160); }
      if (ctx && !settings.music && timer) { clearInterval(timer); timer = null; }
    },
    /** Trilha do capítulo (0–11) ou do menu. */
    world(i) { const w = i == null ? SC.MENU : ((i % 12) + 12) % 12; want = w; prog = 0; left = 99; winHold = 0; if (ctx) lastAct = ctx.currentTime; const tk = ++loadToken; setTimeout(() => { if (tk === loadToken) Y.urgent(() => ['pulse', 'bass', 'lead', 'counter', 'pad'].forEach((k) => Y.loadInst(SC.STYLES[w].inst[k]))); }, 60); },
    material(m) { const k = KITS.includes(m) ? m : 'toy'; Y.loadFx(kitFx(k)); Y.loadRub(k); liveKit = k; if (rig) { rig.kit = k; if (rubSrc) { try { rubSrc.stop(); } catch (e) {} rubSrc = null; } } },
    /** Fração de blocos que já saíram: decide as camadas. */
    progress(f, remaining) { prog = f; left = remaining == null ? 99 : remaining; if (ctx) lastAct = ctx.currentTime; },
    /** Atrito do arrasto: v = px/ms do dedo; size = casas do bloco. */
    rub(v, size, pan) {
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      if (!rubSrc) { const b = v > 0 && Y.rub(rig.kit); if (!b) return; rubSrc = ctx.createBufferSource(); rubSrc.buffer = b; rubSrc.loop = true; rubF = ctx.createBiquadFilter(); rubF.type = 'lowpass'; rubG = ctx.createGain(); rubG.gain.value = 0; rubSrc.connect(rubF); rubF.connect(rubG); rubG.connect(rig.sfx); rubSrc.start(t, Math.random()); }
      const q = Math.min(1, v / 1.6); rubG.gain.cancelScheduledValues(t);
      rubG.gain.setTargetAtTime(v > 0.02 ? 0.05 + 0.3 * q : 0, t, 0.018); rubG.gain.setTargetAtTime(0, t + 0.07, 0.04); // dedo parado = silêncio
      rubF.frequency.setTargetAtTime(700 + 5200 * q, t, 0.03); if (size) rubSrc.playbackRate.setTargetAtTime(Math.pow(size, -0.12), t, 0.02);
    },
    play(name, ...args) {
      if (!ctx || !settings.sfx || ctx.state !== 'running' || !SFX[name]) return;
      try { if (name === 'win') winHold = ctx.currentTime + 9; SFX[name](rig, ctx.currentTime + 0.003, ...args); } catch (e) { /* o som nunca derruba o jogo */ }
    },
    /** Renderiza fora do tempo real (testes): trilha + efeitos pelo mesmo caminho do jogo. */
    async renderOffline(o) {
      const rate = 44100, c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(o.seconds * rate), rate);
      const kitN = o.kit || 'toy'; await Y.loadFx(); await Promise.all(Y.COLOR_INST.concat(instsOf(o.style || 0)).map((i) => Y.loadInst(i)));
      const R = new Rig(c); R.kit = kitN; if (o.tracks) R.mute = o.tracks; R.voices = -1e6;
      R.sfx.gain.value = o.sfxVol == null ? 0.9 : o.sfxVol; R.music.gain.value = (o.musicVol == null ? 0.5 : o.musicVol) * 2;
      R.startScore(o.style || 0, 0.05, o.seed ? PC.Engine.makeRng(o.seed) : undefined); R.musRoom.gain.value = R.music.gain.value;
      const lv = o.levels || [[0, 4]];
      if (o.music !== false) R.schedule(o.seconds, (t, S) => { let l = 0; for (const [a, b] of lv) if (t >= a) l = b; S.setLevel(l); });
      else { R.harm.push({ t: 0, ch: SC.chord(SC.STYLES[o.style || 0], 0) }); }
      for (const [t, name, ...a] of o.events || []) SFX[name](R, t, ...a);
      return c.startRendering();
    },
  };
})();
