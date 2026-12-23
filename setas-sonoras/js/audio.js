/* Setas Sonoras (EN: Arrowtone) — Lutz Lab
 * audio.js: toca o jogo. A síntese fica em synth.js (amostras calculadas num Worker) e a composição em score.js.
 *
 * Feito para não engasgar no Android (22/12/2026):
 *  - durante o jogo só se criam AudioBufferSourceNodes (1 por nota); ganhos e panorâmicas são fixos, em 3 grupos de
 *    vozes com teto (notas das setas, banda, efeitos). Passou do teto, a voz mais velha sai em 8 ms, sem estalo;
 *  - a sala já vem dentro das amostras: não há convolução nem filtros ao vivo, só um eco e um limitador;
 *  - a banda é agendada 0,5 s à frente; se a página travar mais que isso, os passos perdidos são pulados (antes
 *    saíam todos de uma vez);
 *  - se o aparelho mesmo assim não acompanhar, o "modo leve" corta vozes e o eco.
 * A nota de cada seta entra na próxima semicolcheia livre (ou fusa, em toques rápidos) e, nos tempos fortes, é puxada
 * para o acorde. Quando ela toca, a banda abaixa um pouco: a seta é a protagonista.
 */
(function (SS) {
  'use strict';
  let ctx = null, bandaG, abafaG, duckG, musicaG, efeitosG, notasG, ecoIn, ecoOut, dlyL, dlyR, analyser, leve = false;
  const levelBuf = new Float32Array(256), HORIZONTE = 0.5;

  // ---------- instrumentos ----------
  // free: sempre liberados. pack: pacote da loja.
  const INSTRUMENTS = {
    cristal:  { name: { pt: 'Sino de cristal', en: 'Crystal bell' }, pack: null },
    kalimba:  { name: { pt: 'Kalimba', en: 'Kalimba' }, pack: null },
    marimba:  { name: { pt: 'Marimba', en: 'Marimba' }, pack: null },
    violao:   { name: { pt: 'Violão de nylon', en: 'Nylon guitar' }, pack: 'pack_brasil' },
    sanfona:  { name: { pt: 'Sanfona', en: 'Accordion' }, pack: 'pack_brasil' },
    neon:     { name: { pt: 'Sintetizador neon', en: 'Neon synth' }, pack: 'pack_cosmos' },
    pulsar:   { name: { pt: 'Pulsar', en: 'Pulsar' }, pack: 'pack_cosmos' },
    rhodes:   { name: { pt: 'Piano elétrico', en: 'Electric piano' }, pack: 'pack_noite' },
    vibra:    { name: { pt: 'Vibrafone', en: 'Vibraphone' }, pack: 'pack_noite' }
  };
  const PACKS = {
    pack_brasil: { name: { pt: 'Pacote Brasil', en: 'Brazil pack' }, txt: { pt: 'Violão de nylon e sanfona.', en: 'Nylon guitar and accordion.' }, price: 'R$ 9,90', usd: 'US$ 1.99', inst: ['violao', 'sanfona'] },
    pack_cosmos: { name: { pt: 'Pacote Cosmos', en: 'Cosmos pack' }, txt: { pt: 'Sintetizador neon e Pulsar.', en: 'Neon synth and Pulsar.' }, price: 'R$ 9,90', usd: 'US$ 1.99', inst: ['neon', 'pulsar'] },
    pack_noite: { name: { pt: 'Pacote Noite', en: 'Night pack' }, txt: { pt: 'Piano elétrico e vibrafone.', en: 'Electric piano and vibraphone.' }, price: 'R$ 9,90', usd: 'US$ 1.99', inst: ['rhodes', 'vibra'] }
  };


  // ---------- banco de amostras ----------
  // Zonas: uma amostra a cada 3 semitons para as setas (afinação corrigida em ±1) e a cada 2 para a banda.
  const banco = new Map(), espera = new Map(), fila = []; let trab = null, emVoo = 0, fabrica = null, serie = 0;
  const FX = { whoosh: 4, blocked: 3, armed: 3, unlock: 2, gira: 3, portal: 2, click: 3, volta: 2, coin: 1, fail: 1, win: 1, logo: 1 };
  const FXN = { whoosh: 'fxSolta', blocked: 'fxBloqueio', armed: 'fxArma', unlock: 'fxAbre', gira: 'fxGira', portal: 'fxPortal', click: 'fxToque', volta: 'fxVolta', coin: 'fxMoeda', fail: 'fxFim', win: 'fxVitoria', logo: 'fxLogo' };
  const FXG = { whoosh: 0.42, blocked: 1.15, armed: 0.5, unlock: 0.62, gira: 0.16, portal: 0.3, click: 0.3, volta: 0.32, coin: 0.5, fail: 0.95, win: 0.62, logo: 0.95 };
  const VARI = 3, zonaNota = m => Math.round(m / 3) * 3, zonaBanda = m => Math.round(m / 2) * 2;
  const chave = (n, z, v) => n + '|' + (z == null ? 'p' : z) + '|' + (v || 0);

  function guardar(k, r) {
    emVoo--;
    try { const b = new AudioBuffer({ length: r.canais[0].length, numberOfChannels: r.canais.length, sampleRate: r.sr }); r.canais.forEach((c, i) => b.copyToChannel(c, i)); banco.set(k, b); } catch (e) { /* sem Web Audio: o jogo segue mudo */ }
    const w = espera.get(k); if (w) { espera.delete(k); w.forEach(f => f()); }
    bombear();
  }
  function iniciarWorker() {
    try {
      const src = '(' + function (F) { const S = F(); self.onmessage = e => { const { k, n, z, v } = e.data, r = S.render(n, z, v); self.postMessage({ k, r }, r.canais.map(c => c.buffer)); }; }.toString() + ')(' + SS.SynthFactory.toString() + ')';
      trab = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      trab.onmessage = e => guardar(e.data.k, e.data.r);
      trab.onerror = () => { trab = null; const voando = [...espera.keys()].filter(k => !fila.some(f => f.k === k)); emVoo = 0; voando.forEach(k => { const [n, z, v] = k.split('|'); fila.unshift({ k, n, z: z === 'p' ? null : +z, v: +v }); }); bombear(); };
    } catch (e) { trab = null; }
  }
  function bombear() {
    if (!SS.SynthFactory) return;
    if (serie === 0) { serie = 1; iniciarWorker(); }
    while (fila.length && emVoo < (trab ? 2 : 1)) {
      const f = fila.shift(); emVoo++;
      if (trab) trab.postMessage(f);
      else setTimeout(() => { fabrica = fabrica || SS.SynthFactory(); guardar(f.k, fabrica.render(f.n, f.z, f.v)); }, 30);   // sem Worker: uma por vez, com folga
    }
  }
  /** Pede uma amostra; devolve promessa que se cumpre quando ela existir. */
  function pedir(n, z, v, urgente) {
    const k = chave(n, z, v); if (banco.has(k)) return null;
    let nova = false; if (!espera.has(k)) { espera.set(k, []); nova = true; }
    const p = new Promise(r => espera.get(k).push(r));
    if (nova) fila[urgente ? 'unshift' : 'push']({ k, n, z, v: v || 0 });
    else if (urgente) { const i = fila.findIndex(f => f.k === k); if (i > 0) fila.unshift(fila.splice(i, 1)[0]); }
    return p;
  }
  function zonasInstr(W) { const out = []; for (let m = zonaNota(W.root); m <= W.root + 32; m += 3) out.push(m); return out.sort((a, b) => Math.abs(a - W.root - 10) - Math.abs(b - W.root - 10)); }
  function pedirInstr(inst, W, urgente) { const z = zonasInstr(W); if (urgente) z.reverse(); return Promise.all(z.map(m => pedir(inst, m, 0, urgente))); }
  const semente = 1 + Math.floor(Math.random() * 1e6); const cacheNotas = new Map();
  function notasDe(W) { if (!cacheNotas.has(W.key)) cacheNotas.set(W.key, SS.Score.notas(W, semente)); return cacheNotas.get(W.key); }
  /** Calcula tudo o que um mundo precisa: efeitos, instrumento do jogador e banda; joga fora o que é de outros mundos. */
  function preparar(W) {
    const inst = SS.save.data.instrument, quer = new Set(), ps = [];
    const p = (n, z, v) => { quer.add(chave(n, z, v)); ps.push(pedir(n, z, v)); };
    p('fxLogo', null, 0); for (const f of ['whoosh', 'click', 'blocked', 'win']) for (let v = 0; v < FX[f]; v++) p(FXN[f], null, v);
    zonasInstr(W).forEach(z => p(inst, z, 0));
    notasDe(W).forEach(e => { if (e.m === null) for (let v = 0; v < VARI; v++) p(e.i, null, v); else p(e.i, zonaBanda(e.m), 0); });
    for (const f in FX) for (let v = 0; v < FX[f]; v++) p(FXN[f], null, v);
    for (let i = fila.length - 1; i >= 0; i--) if (!quer.has(fila[i].k)) { espera.delete(fila[i].k); fila.splice(i, 1); }
    for (const k of banco.keys()) if (!quer.has(k)) banco.delete(k);
    bombear(); return Promise.all(ps);
  }
  /** Amostra da nota m ou a vizinha mais próxima já calculada (até 7 semitons). → [buffer, velocidade] */
  function amostra(n, m, zona) {
    const z = zona(m); let b = banco.get(chave(n, z, 0)); if (b) return [b, Math.pow(2, (m - z) / 12)];
    pedir(n, z, 0, true); bombear();
    for (let d = 1; d <= 7; d++) for (const q of [z - d, z + d]) { b = banco.get(chave(n, q, 0)); if (b) return [b, Math.pow(2, (m - q) / 12)]; }
    return null;
  }

  // ---------- vozes ----------
  function grupo(n, dest) {
    const v = []; for (let i = 0; i < n; i++) { const g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; g.gain.value = 0; if (p) { g.connect(p); p.connect(dest); } else g.connect(dest); v.push({ g, p, src: null, ini: 0, fim: 0, vel: 0 }); }
    return { v, max: n };
  }
  let vNotas, vBanda, vFx;
  function soltar(x, t, dur) { // esvazia a voz sem estalo
    if (!x.src || x.fim <= t) return;
    x.g.gain.cancelScheduledValues(t); x.g.gain.setValueAtTime(x.ini > t ? 0 : x.vel, t); x.g.gain.linearRampToValueAtTime(0, t + dur); try { x.src.stop(t + dur + 0.005); } catch (e) { /* */ } x.fim = t + dur;
  }
  function tocar(gr, buf, t, vel, pan, rate) {
    let x = null; for (let i = 0; i < gr.max; i++) { const y = gr.v[i]; if (y.fim <= t) { x = y; break; } if (!x || y.ini < x.ini) x = y; }
    let t1 = Math.max(t, ctx.currentTime); if (x.fim > t1) { soltar(x, t1, 0.008); t1 += 0.009; }
    const s = ctx.createBufferSource(); s.buffer = buf; if (rate && rate !== 1) s.playbackRate.value = rate;
    s.connect(x.g); x.g.gain.setValueAtTime(vel, t1); if (x.p) x.p.pan.setValueAtTime(SS.clamp(pan || 0, -1, 1), t1); s.start(t1);
    x.src = s; x.ini = t1; x.fim = t1 + buf.duration / (rate || 1); x.vel = vel;
  }
  function playInst(n, m, t, vel, pan) { const a = amostra(n, m, zonaNota); if (a) tocar(vNotas, a[0], t, vel * (GANHO[n] || 1), pan, a[1]); return !!a; }
  // equilíbrio entre os instrumentos do jogador (as amostras já saem com o mesmo RMS; aqui entra o ouvido: brilho cansa mais)
  const GANHO = { cristal: 0.95, kalimba: 1.05, marimba: 1.12, violao: 0.92, sanfona: 0.8, neon: 0.78, pulsar: 0.88, rhodes: 1.05, vibra: 0.88 };

  // ---------- sequenciador ----------
  const seq = { playing: false, t0: 0, step: 0, nextT: 0, timer: null, layers: 1, atual: 1, world: null, used: new Set(), replay: null };
  function stepDur() { return 60 / seq.world.bpm / 4; }
  function stepTime(n) {
    const f = n % 1; if (f) return (stepTime(n - f) + stepTime(n - f + 1)) / 2;
    let t = seq.t0 + n * stepDur();
    if (seq.world.swing && n % 4 === 2) t += stepDur() * (seq.world.swing - 0.5) * 2 * 0.66;
    return t;
  }
  function chordAt(n) { return SS.Score.acorde(seq.world, Math.floor(n / 16)); }
  const ultimaVar = {};
  function variar(k, n) { let v = Math.floor(Math.random() * n); if (n > 1 && v === ultimaVar[k]) v = (v + 1 + Math.floor(Math.random() * (n - 1))) % n; ultimaVar[k] = v; return v; }   // nunca repete a anterior

  function scheduleStep(n) {
    const W = seq.world, t = stepTime(n);
    // camada nova entra no próximo tempo; ao voltar para trás (menu, recomeço), no próximo compasso
    if (seq.layers > seq.atual ? n % 4 === 0 : n % 16 === 0) seq.atual = seq.layers;
    for (const e of SS.Score.passo(W, n, seq.atual, semente)) {
      if (e.m === null) { const b = banco.get(chave(e.i, null, variar(e.i, VARI))); if (b) tocar(vBanda, b, t + e.dt, e.v, e.pan); }
      else { const a = amostra(e.i, e.m, zonaBanda); if (a) tocar(vBanda, a[0], t + e.dt, e.v, e.pan, a[1]); }
    }
    if (seq.replay) {
      const r = seq.replay, idx = (n - r.start) / r.every;
      if (idx >= 0 && Number.isInteger(idx) && idx < r.notes.length) { const m = snap(r.notes[idx], n); playInst(r.inst, m, t, 0.85, panFor(m)); abaixar(t); if (SS.Audio.onNote) SS.Audio.onNote(t, m, idx, true); }
      if (idx === r.notes.length + 1) { const c = chordAt(n); playInst(r.inst, W.root + c.p[0], t, 0.5, -0.3); playInst(r.inst, W.root + c.p[2], t + 0.03, 0.5, 0.3); }
      if (idx >= r.notes.length + 4) { const done = r.done; seq.replay = null; seq.layers = r.volta; if (done) setTimeout(done, 50); }
    }
  }
  function snap(m, n) {
    // tempo forte (1 e 3): puxa para a nota do acorde mais próxima, preservando a oitava
    if (n % 8 !== 0) return m;
    const W = seq.world, ch = chordAt(n), pcs = ch.p.concat([ch.b]).map(x => ((x % 12) + 12) % 12);
    const rel = m - W.root, pc = ((rel % 12) + 12) % 12;
    if (pcs.includes(pc)) return m;
    let best = m, bd = 99;
    for (let dlt = -2; dlt <= 2; dlt++) { const q = (((pc + dlt) % 12) + 12) % 12; if (pcs.includes(q) && Math.abs(dlt) < bd) { bd = Math.abs(dlt); best = m + dlt; } }
    return best;
  }
  function panFor(m) { return SS.clamp((m - 66) / 18, -0.7, 0.7); }
  /** A banda abre espaço para a nota da seta (cerca de -3,5 dB por um instante). */
  function abaixar(t) { const g = duckG.gain; t = Math.max(t - 0.02, ctx.currentTime); g.cancelScheduledValues(t); g.setTargetAtTime(0.66, t, 0.02); g.setTargetAtTime(1, t + 0.28, 0.22); }

  function tick() {
    if (!seq.playing || !ctx) return;
    const agora = ctx.currentTime;
    while (seq.nextT < agora - 0.02) seq.nextT = stepTime(++seq.step);   // a página travou: pula o que passou, não despeja tudo junto
    while (seq.nextT < agora + HORIZONTE) { scheduleStep(seq.step); seq.nextT = stepTime(++seq.step); }
    vigiar(agora);
  }
  // Modo leve: o relógio do áudio só anda quando há som pronto. Se ele atrasa em relação ao relógio da página, faltou CPU.
  const vig = { p: 0, a: 0, falhas: [] };
  function vigiar(a) {
    if (leve || ctx.baseLatency === undefined || ctx.state !== 'running') { vig.p = 0; return; }
    const p = performance.now() / 1000; if (!vig.p) { vig.p = p; vig.a = a; return; }
    if (p - vig.p < 1) return;
    const atraso = (p - vig.p) - (a - vig.a), janela = p - vig.p; vig.p = p; vig.a = a;
    if (janela > 1.5 || atraso < 0.06) return;
    vig.falhas.push(p); vig.falhas = vig.falhas.filter(x => p - x < 30);
    if (vig.falhas.length >= 4) modoLeve();
  }
  function modoLeve() { leve = true; if (!ctx) return; vNotas.max = 6; vBanda.max = 9; vFx.max = 4; [vNotas, vBanda, vFx].forEach(g => g.v.forEach((x, i) => { if (i >= g.max) soltar(x, ctx.currentTime, 0.05); })); ecoOut.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => { try { notasG.disconnect(ecoIn); } catch (e) { /* */ } }, 400); }

  // ---------- mesa ----------
  function buildGraph() {
    const G = (v, d) => { const g = ctx.createGain(); g.gain.value = v; if (d) g.connect(d); return g; };
    const pos = G(0.88, ctx.destination);                                // desconta o ganho automático do compressor do navegador
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 4; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.12; lim.connect(pos);
    analyser = ctx.createAnalyser(); analyser.fftSize = 256; pos.connect(analyser);
    const mestre = G(1, lim);
    musicaG = G(0, mestre); abafaG = G(1, musicaG); duckG = G(1, abafaG); bandaG = G(1, duckG);
    efeitosG = G(0, mestre); notasG = G(1, efeitosG);
    // eco pingue-pongue no andamento, só para as notas das setas
    ecoIn = G(0.24); dlyL = ctx.createDelay(1.2); dlyR = ctx.createDelay(1.2); const fbL = G(0.36, dlyR), fbR = G(0.36, dlyL), merge = ctx.createChannelMerger(2);
    ecoIn.channelCount = 1; ecoIn.channelCountMode = 'explicit'; ecoIn.connect(dlyL); dlyL.connect(fbL); dlyR.connect(fbR); dlyL.connect(merge, 0, 0); dlyR.connect(merge, 0, 1); ecoOut = G(0.75, efeitosG); merge.connect(ecoOut); notasG.connect(ecoIn);
    vNotas = grupo(12, notasG); vBanda = grupo(16, bandaG); vFx = grupo(8, efeitosG);
    applyVolumes();
  }
  function applyVolumes() {
    if (!ctx) return;
    const s = SS.save.data.settings, t = ctx.currentTime;
    musicaG.gain.setTargetAtTime(Math.pow(s.music, 1.6) * 1.7, t, 0.05); efeitosG.gain.setTargetAtTime(Math.pow(s.sfx, 1.6) * 1.15, t, 0.05);
  }
  function setDelayTime() {
    if (!ctx || !seq.world) return; const b = 60 / seq.world.bpm * 0.75, t = ctx.currentTime;
    dlyL.delayTime.setTargetAtTime(b, t, 0.05); dlyR.delayTime.setTargetAtTime(b, t, 0.05);
  }

  SS.Audio = {
    INSTRUMENTS, PACKS, onNote: null, preparar,
    unlock() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        try { ctx = new AC({ latencyHint: 'balanced' }); } catch (e) { return false; }
        buildGraph();
        if (seq.world) setDelayTime();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    },
    ready() { return !!ctx && ctx.state === 'running'; },
    now() { return ctx ? ctx.currentTime : 0; },
    applyVolumes,
    suspend() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); vig.p = 0; },
    resume() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); vig.p = 0; },
    level() {
      if (!analyser) return 0;
      analyser.getFloatTimeDomainData(levelBuf); let s = 0;
      for (let i = 0; i < levelBuf.length; i++) s += levelBuf[i] * levelBuf[i];
      return Math.sqrt(s / levelBuf.length);
    },
    /** Inicia (ou troca) a trilha do mundo. */
    startMusic(world) {
      const changed = seq.world !== world, tocava = seq.playing;
      seq.world = world; seq.layers = 1; seq.replay = null;
      if (changed || !tocava) preparar(world);
      if (!ctx) return;
      this.abafar(false); setDelayTime();
      if (seq.playing && !changed) return;
      if (seq.timer) clearInterval(seq.timer);
      if (tocava) calarBanda(0.3);
      seq.playing = true; seq.atual = 1; seq.t0 = ctx.currentTime + (tocava ? 0.35 : 0.1); seq.step = 0; seq.nextT = seq.t0; seq.used.clear();
      seq.timer = setInterval(tick, 50); tick();
    },
    stopMusic() { seq.playing = false; if (seq.timer) clearInterval(seq.timer); seq.timer = null; seq.replay = null; calarBanda(0.4); },
    /** Progresso do tabuleiro 0..1 → camadas da trilha. */
    setProgress(p) { seq.layers = p >= 0.88 ? 5 : p >= 0.7 ? 4 : p >= 0.42 ? 3 : p >= 0.14 ? 2 : 1; },
    setLayers(n) { seq.layers = n; },
    /** Pausa e janelas: a banda recua para o fundo sem parar. */
    abafar(on) { if (ctx) abafaG.gain.setTargetAtTime(on ? 0.45 : 1, ctx.currentTime, 0.12); },
    /** Nota de uma seta: quantizada para a próxima semicolcheia livre (fusa em toques muito rápidos). Retorna {time, midi}. */
    arrowNote(deg, opts) {
      opts = opts || {};
      const W = seq.world || SS.WORLDS[0], sc = W.scale;
      let m = W.root + sc[deg % sc.length] + 12 * Math.floor(deg / sc.length) + (opts.interval || 0);
      if (!ctx) return { time: 0, midi: m };
      let t = ctx.currentTime + 0.01;
      if (seq.playing) {
        let n = Math.max(0, Math.ceil((ctx.currentTime + 0.015 - seq.t0) / stepDur()));
        seq.used.forEach(q => { if (q < n - 1) seq.used.delete(q); });
        const n0 = n; while (seq.used.has(n) && n < n0 + 2.5) n += 0.5;   // toques mais rápidos que isso soam juntos: a nota nunca fica para trás do dedo
        seq.used.add(n); t = stepTime(n); m = snap(m, n);
        abaixar(t);
      }
      playInst(SS.save.data.instrument, m, t, 0.85 + Math.random() * 0.08, panFor(m));
      return { time: t, midi: m };
    },
    /** Toca a melodia da fase com acompanhamento completo (só quando o jogador pede). notes: lista de MIDI. */
    replay(notes, done) {
      if (!ctx || !seq.playing || !notes.length) { if (done) setTimeout(done, 300); return; }
      const inst = SS.save.data.instrument, volta = seq.replay ? seq.replay.volta : seq.layers, every = notes.length > 28 ? 1 : 2, pedido = {}; this._pedido = pedido;
      const ir = () => {
        if (this._pedido !== pedido || !seq.playing) return;
        const nextBar = Math.max(Math.ceil((ctx.currentTime + 0.05 - seq.t0) / stepDur() / 16) * 16, Math.ceil(seq.step / 16) * 16);   // nunca num compasso já agendado
        seq.layers = 4; seq.replay = { notes, start: nextBar, every, inst, done, volta };
      };
      pedirInstr(inst, seq.world).then(ir); bombear();
    },
    stopReplay() { this._pedido = null; if (seq.replay) seq.layers = seq.replay.volta; seq.replay = null; },
    preview(inst) { // amostra de instrumento na loja: calcula na hora, se preciso
      if (!ctx) return;
      const W = seq.world || SS.WORLDS[0], ns = [0, 2, 4, 7].map(k => W.root + W.scale[k % W.scale.length] + (k >= W.scale.length ? 12 : 0)), p = this._previa = {};
      Promise.all(ns.map(m => pedir(inst, zonaNota(m), 0, true))).then(() => { if (this._previa !== p) return; const t = ctx.currentTime + 0.02; ns.forEach((m, i) => { playInst(inst, m, t + i * 0.16, 0.8, (i - 1.5) * 0.3); }); if (seq.playing) abaixar(t); });
      bombear();
    },
    /** Troca de instrumento: calcula as notas do mundo atual. */
    usarInstrumento() { if (seq.world) preparar(seq.world); },
    // ---------- efeitos (escritos em dó, transpostos para a tônica do mundo; variações sem repetir) ----------
    sfx(name, pan) {
      if (!ctx || !FX[name]) return;
      const v = variar(name, FX[name]), b = banco.get(chave(FXN[name], null, v)) || banco.get(chave(FXN[name], null, 0)); if (!b) return;
      const root = (seq.world || SS.WORLDS[0]).root, tr = name === 'logo' ? 0 : ((root - 60 + 18) % 12) - 6;
      const seco = name === 'win' || name === 'logo';
      tocar(vFx, b, ctx.currentTime + 0.003, FXG[name] * (seco ? 1 : 0.92 + Math.random() * 0.16), pan || 0, Math.pow(2, tr / 12));
    },
    estado() { return { amostras: banco.size, fila: fila.length + emVoo, worker: !!trab, leve, camada: seq.atual, bytes: [...banco.values()].reduce((s, b) => s + b.length * b.numberOfChannels * 4, 0) }; },
    _modoLeve: modoLeve
  };
  function calarBanda(dur) { if (!ctx) return; const t = ctx.currentTime; vBanda.v.forEach(x => { if (x.src && x.ini > t) { try { x.src.stop(); } catch (e) { /* */ } x.g.gain.cancelScheduledValues(t); x.g.gain.setValueAtTime(0, t); x.fim = t; } else soltar(x, t, dur); }); }
})(window.SS);
