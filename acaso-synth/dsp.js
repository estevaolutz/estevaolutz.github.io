// Acaso Synth — motor (AudioWorklet). Tradução direta de lutz-audio-plugins/plugins/AcasoSynth/Source/dsp/AcasoSynthDSP.h
// Dez fontes de acaso (Geral + uma própria por parte). A cada passo da grade (ou nota do teclado/MIDI) a fonte sorteia
// se dispara (chance) e catorze números; cada parte (Osc 1–4, Acordes, Baixo, Kick, Snare, Hi-hat) traduz o sorteio em nota,
// acorde, passo do baixo, velocidade, duração, filtro, pan, tom e decay.

const SQ2 = Math.SQRT2, TAU = Math.PI * 2;
const DIVQ = [4, 2, 1, 0.5, 0.25, 0.125, 2 / 3, 1 / 3, 1 / 6, 1.5, 0.75];
const LACO = [0, 2, 4, 8, 16];
const SCALES = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 9, 10],
  [0, 1, 3, 5, 7, 8, 10], [0, 2, 4, 5, 7, 9, 10], [0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 3, 5, 6, 7, 10], [0, 2, 4, 6, 8, 10]
].map(a => a.reduce((m, b) => m | (1 << b), 0));
// consumidores na ordem de criação (igual ao enum Consumer do plugin) e fontes (Geral + 9)
const C_O1 = 0, C_O2 = 1, C_KICK = 2, C_SNARE = 3, C_HAT = 4, C_O3 = 5, C_O4 = 6, C_CHORD = 7, C_BASS = 8;
const NC = 9, NS = 10, NR = 14, NO = 4, STEPS = 16;
const R_NOTA = 0, R_VEL = 1, R_DUR = 2, R_FILT = 3, R_PAN = 4, R_TOM = 5, R_DEC = 6, R_SALTO = 7,
      R_GRAU = 8, R_INV = 9, R_TIPO = 10, R_ACENTO = 11, R_SLIDE = 12, R_MUT = 13;
const OSC_OF = [0, 1, -1, -1, -1, 2, 3, -1, -1]; // parte -> oscilador
const ORDER_FIRE = [C_CHORD, C_O1, C_O2, C_O3, C_O4, C_BASS, C_KICK, C_SNARE, C_HAT]; // acordes antes do baixo
const CHORD_DEG = [[0, 2, 4], [0, 2, 4, 6], [0, 2, 4, 6, 8], [0, 1, 4], [0, 3, 4], [0, 3, 6, 9]];
const NO_STEP = -100000;
const u01 = r => r * 0.5 + 0.5;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function quantize(note, tonica, scale) {
  const m = SCALES[clamp(scale, 0, 9)];
  for (let d = 0; d < 12; d++)
    for (let k = 0; k < 2; k++) {
      const n = note + (k ? -d : d);
      if (m & (1 << ((((n - tonica) % 12) + 12) % 12))) return n;
    }
  return note;
}

// escala da harmonia (acordes e baixo andam por graus): a Cromática vira Maior
class HarmScale {
  constructor(scale) {
    const m = SCALES[scale === 0 ? 1 : clamp(scale, 0, 9)];
    this.pcs = []; for (let i = 0; i < 12; i++) if (m & (1 << i)) this.pcs.push(i);
    this.n = this.pcs.length;
  }
  semis(deg) { const o = Math.floor(deg / this.n); return this.pcs[deg - o * this.n] + 12 * o; }
  degreeOf(note, tonica) {
    const rel = note - (48 + tonica), o = Math.floor(rel / 12), pc = rel - 12 * o;
    let best = 0; for (let i = 0; i < this.n; i++) if (Math.abs(this.pcs[i] - pc) < Math.abs(this.pcs[best] - pc)) best = i;
    return best + o * this.n;
  }
}

class Noise {
  constructor(seed) { this.s = seed | 0 || 0x9e3779b9 | 0; }
  next() { let s = this.s; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.s = s; return s / 2147483648; }
}

class SVF { // filtro de estado variável (TPT)
  constructor() { this.ic1 = 0; this.ic2 = 0; this.k = 1.4; this.a1 = 0; this.a2 = 0; this.a3 = 0; }
  set(cut, res, fs) {
    cut = clamp(cut, 20, fs * 0.45);
    const g = Math.tan(Math.PI * cut / fs);
    this.k = 2 - 1.96 * clamp(res, 0, 1);
    this.a1 = 1 / (1 + g * (g + this.k)); this.a2 = g * this.a1; this.a3 = g * this.a2;
  }
  process(x, mode) {
    const v3 = x - this.ic2, v1 = this.a1 * this.ic1 + this.a2 * v3, v2 = this.ic2 + this.a2 * this.ic1 + this.a3 * v3;
    this.ic1 = 2 * v1 - this.ic1; this.ic2 = 2 * v2 - this.ic2;
    if (!isFinite(this.ic1) || !isFinite(this.ic2)) { this.ic1 = this.ic2 = 0; return 0; }
    return mode === 0 ? v2 : mode === 1 ? v1 : x - this.k * v1 - v2;
  }
  reset() { this.ic1 = this.ic2 = 0; }
}

class Line {
  constructor(max) { let n = 1; while (n < max + 4) n <<= 1; this.buf = new Float32Array(n); this.mask = n - 1; this.w = 0; }
  read(d) {
    let pos = this.w - clamp(d, 1, this.mask - 2); if (pos < 0) pos += this.mask + 1;
    const i0 = pos | 0, fr = pos - i0, a = this.buf[i0 & this.mask], b = this.buf[(i0 + 1) & this.mask];
    return a + fr * (b - a);
  }
  push(x) { this.buf[this.w] = x; this.w = (this.w + 1) & this.mask; }
  reset() { this.buf.fill(0); }
}

function polyBlep(t, dt) {
  if (dt <= 0) return 0;
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}

// ---------------------------------------------------------------- fonte de acaso
class Source {
  constructor(seed) {
    this.rng = seed | 0;
    this.hist = Array.from({ length: 16 }, () => ({ fired: false, r: new Float32Array(NR), dens: new Float32Array(NC) }));
    this.w = 0; this.filled = 0; this.ls = 0;
  }
  uni() { // mulberry32
    let t = (this.rng = (this.rng + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  step(st) {
    const laco = LACO[clamp(st.laco, 0, 4)];
    if (laco > 0 && this.filled >= laco) { // repete os últimos N sorteios
      const e = this.hist[(this.w - laco + this.ls + 16) % 16];
      this.ls = (this.ls + 1) % laco;
      return e;
    }
    this.ls = 0;
    const e = this.hist[this.w];
    e.fired = this.uni() < st.chance;
    for (let i = 0; i < NR; i++) e.r[i] = this.uni() * 2 - 1;
    for (let i = 0; i < NC; i++) e.dens[i] = this.uni();
    this.w = (this.w + 1) % 16; this.filled = Math.min(16, this.filled + 1);
    return e;
  }
}

// ---------------------------------------------------------------- voz de oscilador
function wave(w, t, dt) {
  switch (w) {
    case 0: return Math.sin(TAU * t);
    case 1: return 4 * Math.abs(t - 0.5) - 1;
    case 2: return 2 * t - 1 - polyBlep(t, dt);
    default: {
      let y = t < 0.5 ? 1 : -1; y += polyBlep(t, dt);
      let t2 = t + 0.5; if (t2 >= 1) t2 -= 1;
      return y - polyBlep(t2, dt);
    }
  }
}

class OscVoice {
  constructor() {
    this.active = false; this.age = 0; this.wait = 0; this.freq = 220; this.vel = 1; this.cutMul = 1; this.panL = 1; this.panR = 1;
    this.gate = 0; this.pm = [0, 0]; this.ps = [0, 0]; this.stage = 0; this.env = 0; this.fenv = 0; this.filt = new SVF(); this.ctr = 0;
  }
  start(f, v, gate, cm, pan, age, wait = 0) {
    this.wait = Math.max(0, wait | 0);
    if (!this.active || this.wait > 0) { this.filt.reset(); this.pm[0] = this.pm[1] = this.ps[0] = this.ps[1] = 0; this.env = 0; }
    this.freq = f; this.vel = v; this.gate = Math.max(1, gate); this.cutMul = cm; this.age = age; this.active = true;
    this.stage = 0; this.fenv = 1; this.ctr = 0;
    const p = (clamp(pan, -1, 1) + 1) * Math.PI * 0.25;
    this.panL = Math.cos(p) * SQ2; this.panR = Math.sin(p) * SQ2;
  }
  render(o, k, fs, acc) {
    if (!this.active) return;
    if (this.wait > 0) { this.wait--; return; }
    if (this.gate > 0 && --this.gate === 0) this.stage = 3;
    switch (this.stage) {
      case 0: this.env += k.atk; if (this.env >= 1) { this.env = 1; this.stage = 1; } break;
      case 1: this.env = o.sus + k.decK * (this.env - o.sus); if (this.env - o.sus < 1e-4) this.stage = 2; break;
      case 2: this.env = o.sus; break;
      case 3: this.env *= k.relK; if (this.env < 1e-4) { this.active = false; return; } break;
    }
    this.fenv *= k.fdK;
    let x = 0;
    for (let j = 0; j < k.nSub; j++) {
      const inc = Math.min(0.45, this.freq * k.cm[j] / fs);
      if (o.sync) {
        const sInc = Math.min(0.45, inc * k.ratio);
        this.pm[j] += inc; this.ps[j] += sInc;
        if (this.pm[j] >= 1) { this.pm[j] -= 1; let s = this.pm[j] * k.ratio; this.ps[j] = s - Math.floor(s); } // hard sync
        else if (this.ps[j] >= 1) this.ps[j] -= Math.floor(this.ps[j]);
        x += wave(o.wave, this.ps[j], sInc);
      } else {
        this.ps[j] += inc; if (this.ps[j] >= 1) this.ps[j] -= 1;
        x += wave(o.wave, this.ps[j], inc);
      }
    }
    x /= k.nSub;
    if ((this.ctr++ & 7) === 0) this.filt.set(o.cutoff * this.cutMul * Math.pow(2, o.fenv * this.fenv * 6), o.res, fs);
    x = this.filt.process(x, o.ftype) * this.env * this.vel * o.level;
    acc.l += x * this.panL; acc.r += x * this.panR;
  }
  // mesmo cálculo de render(), mas um trecho inteiro de amostras por chamada (bem mais leve que uma chamada por amostra)
  renderBlock(o, k, fs, L, R, i0, i1) {
    for (let i = i0; i < i1; i++) {
      if (!this.active) return;
      if (this.wait > 0) { this.wait--; continue; }
      if (this.gate > 0 && --this.gate === 0) this.stage = 3;
      switch (this.stage) {
        case 0: this.env += k.atk; if (this.env >= 1) { this.env = 1; this.stage = 1; } break;
        case 1: this.env = o.sus + k.decK * (this.env - o.sus); if (this.env - o.sus < 1e-4) this.stage = 2; break;
        case 2: this.env = o.sus; break;
        case 3: this.env *= k.relK; if (this.env < 1e-4) { this.active = false; return; } break;
      }
      this.fenv *= k.fdK;
      let x = 0;
      for (let j = 0; j < k.nSub; j++) {
        const inc = Math.min(0.45, this.freq * k.cm[j] / fs);
        if (o.sync) {
          const sInc = Math.min(0.45, inc * k.ratio);
          this.pm[j] += inc; this.ps[j] += sInc;
          if (this.pm[j] >= 1) { this.pm[j] -= 1; let s = this.pm[j] * k.ratio; this.ps[j] = s - Math.floor(s); }
          else if (this.ps[j] >= 1) this.ps[j] -= Math.floor(this.ps[j]);
          x += wave(o.wave, this.ps[j], sInc);
        } else {
          this.ps[j] += inc; if (this.ps[j] >= 1) this.ps[j] -= 1;
          x += wave(o.wave, this.ps[j], inc);
        }
      }
      x /= k.nSub;
      if ((this.ctr++ & 7) === 0) this.filt.set(o.cutoff * this.cutMul * Math.pow(2, o.fenv * this.fenv * 6), o.res, fs);
      x = this.filt.process(x, o.ftype) * this.env * this.vel * o.level;
      L[i] += x * this.panL; R[i] += x * this.panR;
    }
  }
}

// ---------------------------------------------------------------- baixo (monofônico, com slide e acento)
class BassVoice {
  constructor() {
    this.active = false; this.accent = false; this.lf = 0; this.lt = 0; this.ph = 0; this.phs = 0; this.env = 0; this.fenv = 0;
    this.vel = 1; this.panL = 1; this.panR = 1; this.gate = 0; this.ctr = 0; this.rel = false; this.f1 = new SVF(); this.f2 = new SVF();
  }
  note(freq, v, gate, acc, legato, pan) {
    const l = Math.log2(Math.max(10, freq)), glide = legato && this.active && !this.rel;
    if (!glide) { this.lf = l; if (!this.active) { this.ph = this.phs = 0; this.f1.reset(); this.f2.reset(); this.env = 0; } this.fenv = 1; }
    this.lt = l; this.vel = v; this.accent = acc; this.gate = Math.max(1, gate); this.rel = false; this.active = true;
    const p = (clamp(pan, -1, 1) + 1) * Math.PI * 0.25; this.panL = Math.cos(p) * SQ2; this.panR = Math.sin(p) * SQ2;
  }
  held() { return this.active && !this.rel; }
  render(b, fs, k, acc) {
    if (!this.active) return;
    if (this.gate > 0 && --this.gate === 0) this.rel = true;
    if (this.rel) { this.env *= k.rel; if (this.env < 1e-4) { this.active = false; return; } }
    else this.env = Math.min(1, this.env + k.atk);
    this.lf = this.lt + k.glide * (this.lf - this.lt);
    this.fenv *= k.fdec;
    const inc = Math.min(0.45, Math.pow(2, this.lf) / fs);
    this.ph += inc; if (this.ph >= 1) this.ph -= 1;
    this.phs += inc * 0.5; if (this.phs >= 1) this.phs -= 1;
    let x = wave(b.wave === 0 ? 2 : 3, this.ph, inc) + b.sub * wave(3, this.phs, inc * 0.5);
    if ((this.ctr++ & 3) === 0) {
      const accAmt = this.accent ? b.accent : 0, cut = b.cutoff * Math.pow(2, b.envMod * (1 + accAmt) * this.fenv * 5);
      this.f1.set(cut, b.res * 0.85, fs); this.f2.set(cut, 0, fs);
    }
    x = this.f2.process(this.f1.process(x, 0), 0);
    const drv = 1 + b.drive * 6;
    x = Math.tanh(x * drv) / Math.tanh(drv) * this.env * this.vel * b.level * (this.accent ? 1 + 0.5 * b.accent : 1);
    acc.l += x * this.panL; acc.r += x * this.panR;
  }
}

// ---------------------------------------------------------------- bateria
class Kick {
  constructor() { this.ph = 0; this.penv = 0; this.aenv = 0; this.clk = 0; this.vel = 0; this.tomMul = 1; this.decMul = 1; this.n = new Noise(0x1234567); }
  trigger(v, tm, dm) { this.vel = v; this.tomMul = tm; this.decMul = dm; this.penv = 1; this.aenv = 1; this.clk = 1; this.ph = 0; }
  render(k, fs) {
    if (this.aenv < 1e-5) return 0;
    const f = k.tom * this.tomMul * (1 + k.punch * 7 * this.penv);
    this.ph += f / fs; if (this.ph >= 1) this.ph -= 1;
    let y = Math.sin(TAU * this.ph) * this.aenv + k.click * this.clk * this.n.next() * 0.6;
    this.penv *= Math.exp(-1 / (0.001 * k.queda * fs));
    this.aenv *= Math.exp(-1 / (0.001 * k.decay * this.decMul * fs));
    this.clk *= Math.exp(-1 / (0.0015 * fs));
    const drv = 1 + k.drive * 8;
    y = Math.tanh(y * drv) / Math.tanh(drv);
    return y * this.vel * k.vol;
  }
}

class Snare {
  constructor() { this.ph1 = 0; this.ph2 = 0; this.penv = 0; this.benv = 0; this.nenv = 0; this.vel = 0; this.tomMul = 1; this.decMul = 1; this.n = new Noise(0x7654321); this.hp = new SVF(); this.lastCut = -1; }
  trigger(v, tm, dm) { this.vel = v; this.tomMul = tm; this.decMul = dm; this.penv = 1; this.benv = 1; this.nenv = 1; this.ph1 = this.ph2 = 0; }
  render(s, fs) {
    if (this.lastCut !== s.filtro) { this.hp.set(s.filtro, 0.1, fs); this.lastCut = s.filtro; }
    if (this.benv < 1e-5 && this.nenv < 1e-5) return 0;
    const f = s.tom * this.tomMul * (1 + 0.5 * this.penv);
    this.ph1 += f / fs; if (this.ph1 >= 1) this.ph1 -= 1;
    this.ph2 += f * 1.62 / fs; if (this.ph2 >= 1) this.ph2 -= 1;
    const body = (Math.sin(TAU * this.ph1) + 0.6 * Math.sin(TAU * this.ph2)) * 0.6 * this.benv;
    const noise = this.hp.process(this.n.next(), 2) * this.nenv;
    this.penv *= Math.exp(-1 / (0.010 * fs));
    this.benv *= Math.exp(-1 / (0.001 * s.corpo * this.decMul * fs));
    this.nenv *= Math.exp(-1 / (0.001 * s.esteira * this.decMul * fs));
    return ((1 - s.mist) * body + s.mist * noise * 1.4) * this.vel * s.vol;
  }
}

const HAT_RATIOS = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0];
class Hat {
  constructor() { this.ph = new Float64Array(6); this.env = 0; this.vel = 0; this.tomMul = 1; this.decMul = 1; this.n = new Noise(0x2468ace); this.bp = new SVF(); this.hp = new SVF(); this.lastCut = -1; this.lastTom = -1; }
  trigger(v, tm, dm) { this.vel = v; this.tomMul = tm; this.decMul = dm; this.env = 1; }
  render(h, fs) {
    const t = h.tom * this.tomMul;
    if (this.lastCut !== h.filtro || this.lastTom !== t) { this.hp.set(h.filtro, 0.15, fs); this.bp.set(9000 * t, 0.3, fs); this.lastCut = h.filtro; this.lastTom = t; }
    if (this.env < 1e-5) return 0;
    let metal = 0;
    for (let i = 0; i < 6; i++) { this.ph[i] += HAT_RATIOS[i] * t / fs; if (this.ph[i] >= 1) this.ph[i] -= 1; metal += this.ph[i] < 0.5 ? 1 : -1; }
    metal = this.bp.process(metal / 6, 1);
    let y = h.metal * metal * 2.5 + (1 - h.metal) * this.n.next();
    y = this.hp.process(y, 2) * this.env;
    this.env *= Math.exp(-1 / (0.001 * h.decay * this.decMul * fs));
    return y * this.vel * h.vol * 2.5;
  }
}

// ---------------------------------------------------------------- reverb (mesmo algoritmo do juce::Reverb / Freeverb)
class Comb {
  constructor(n) { this.b = new Float32Array(Math.max(1, n | 0)); this.i = 0; this.last = 0; }
  p(x, damp, fb) {
    const o = this.b[this.i];
    this.last = o * (1 - damp) + this.last * damp;
    if (Math.abs(this.last) < 1e-20) this.last = 0;
    this.b[this.i] = x + this.last * fb;
    if (++this.i >= this.b.length) this.i = 0;
    return o;
  }
  reset() { this.b.fill(0); this.last = 0; }
}
class AllPass {
  constructor(n) { this.b = new Float32Array(Math.max(1, n | 0)); this.i = 0; }
  p(x) {
    const bv = this.b[this.i];
    this.b[this.i] = x + bv * 0.5;
    if (++this.i >= this.b.length) this.i = 0;
    return bv - x;
  }
  reset() { this.b.fill(0); }
}
class Reverb {
  constructor(fs) {
    const ct = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], at = [556, 441, 341, 225], sp = 23;
    this.comb = [ct.map(t => new Comb(fs * t / 44100)), ct.map(t => new Comb(fs * (t + sp) / 44100))];
    this.ap = [at.map(t => new AllPass(fs * t / 44100)), at.map(t => new AllPass(fs * (t + sp) / 44100))];
    this.set(0.5, 0.5, 1, 0.33);
  }
  set(size, damp, width, wetLevel) {
    const wet = wetLevel * 3;
    this.wet1 = 0.5 * wet * (1 + width); this.wet2 = 0.5 * wet * (1 - width);
    this.dry = 2; this.damp = damp * 0.4; this.fb = size * 0.28 + 0.7;
  }
  process(L, R, n) {
    const c0 = this.comb[0], c1 = this.comb[1], a0 = this.ap[0], a1 = this.ap[1];
    for (let i = 0; i < n; i++) {
      const input = (L[i] + R[i]) * 0.015;
      let oL = 0, oR = 0;
      for (let j = 0; j < 8; j++) { oL += c0[j].p(input, this.damp, this.fb); oR += c1[j].p(input, this.damp, this.fb); }
      for (let j = 0; j < 4; j++) { oL = a0[j].p(oL); oR = a1[j].p(oR); }
      L[i] = oL * this.wet1 + oR * this.wet2 + L[i] * this.dry;
      R[i] = oR * this.wet1 + oL * this.wet2 + R[i] * this.dry;
    }
  }
  reset() { for (const s of this.comb) for (const c of s) c.reset(); for (const s of this.ap) for (const a of s) a.reset(); }
}

// ---------------------------------------------------------------- motor
class Engine {
  constructor(fs) {
    this.fs = fs;
    const seed = (Date.now() ^ (Math.random() * 4294967296)) | 0;
    this.sources = Array.from({ length: NS }, (_, i) => new Source((seed * 7919 + i * 104729 + 1) | 0));
    this.voices = Array.from({ length: NO }, () => Array.from({ length: 6 }, () => new OscVoice()));
    this.chordV = Array.from({ length: 16 }, () => new OscVoice());
    this.bass = new BassVoice(); this.bk = { glide: 0, fdec: 0, rel: 0, atk: 0 };
    this.bassStep = -1; this.chordRoot = 0; this.prevSlide = false;
    this.bassNotes = new Int32Array(STEPS).fill(NO_STEP); this.bassAcc = new Uint8Array(STEPS); this.bassSlide = new Uint8Array(STEPS);
    this.steps = []; // [passo, posição] para a interface
    this.age = 0;
    this.kick = new Kick(); this.snare = new Snare(); this.hat = new Hat();
    this.ticks = Array.from({ length: 512 }, () => ({ pos: 0, src: 0, note: 0, stepQ: 0 })); this.nt = 0;
    this.L = new Float32Array(4096); this.R = new Float32Array(4096);
    this.md = [new Line(0.08 * fs), new Line(0.08 * fs)]; this.pp = [new Line(4.5 * fs), new Line(4.5 * fs)];
    this.mdPhase = 0; this.ppLP = [0, 0]; this.ppTime = -1;
    this.reverb = new Reverb(fs); this.rvKey = '';
    this.limGain = 1; this.limRel = 1 - Math.exp(-1 / (0.12 * fs));
    this.ppq = 0; this.wasRunning = false;
    this.k = [0, 1, 2, 3, 4].map(() => ({ atk: 0, decK: 0, relK: 0, fdK: 0, nSub: 1, cm: [1, 1], ratio: 1 }));
    this.acc = { l: 0, r: 0 };
    this.events = [];
  }

  addTick(pos, src, note, stepQ) {
    if (this.nt >= this.ticks.length) return;
    const t = this.ticks[this.nt++]; t.pos = pos; t.src = src; t.note = note; t.stepQ = stepQ;
  }

  process(outL, outR, n, st, notes) {
    const fs = this.fs, running = !!st.running, bpm = st.bpm;
    if (running && !this.wasRunning) this.ppq = 0; // play recomeça a grade no 1
    this.wasRunning = running;
    const ppq0 = this.ppq; if (running) this.ppq += n * bpm / 60 / fs;
    const qps = bpm / 60 / fs, spq = 1 / qps, ppq1 = ppq0 + n * qps;

    const used = new Array(NS).fill(false);
    for (let c = 0; c < NC; c++) used[st.cons[c].propria ? c + 1 : 0] = true;

    this.nt = 0;
    for (let s = 0; s < NS; s++) {
      if (!used[s]) continue;
      const ss = s === 0 ? st.geral : st.cons[s - 1].src;
      const d = DIVQ[clamp(ss.div, 0, 10)];
      if (ss.modo === 0) {
        if (!running) continue;
        const off = clamp(ss.desloc, 0, 0.99) * d, sw = clamp(st.swing, 0, 0.75) * d * 0.5;
        for (let k = Math.floor((ppq0 - off) / d) - 1; ; k++) {
          const t = k * d + off + (Math.abs(k) % 2 > 0.5 ? sw : 0);
          if (t >= ppq1) { if (k * d + off >= ppq1) break; else continue; }
          if (t < ppq0) continue;
          this.addTick(((t - ppq0) * spq) | 0, s, -1, d);
        }
      } else for (let i = 0; i < notes.length; i++) this.addTick(0, s, notes[i], 0.5);
    }
    const tk = this.ticks;
    for (let i = 1; i < this.nt; i++) { const t = tk[i]; let j = i - 1; while (j >= 0 && tk[j].pos > t.pos) { tk[j + 1] = tk[j]; j--; } tk[j + 1] = t; }

    for (let o = 0; o <= NO; o++) { // o último é o timbre dos acordes
      const os = o < NO ? st.osc[o] : st.acorde.som, k = this.k[o];
      k.atk = 1 / Math.max(1, 0.001 * os.att * fs);
      k.decK = Math.exp(-1 / (0.001 * Math.max(1, os.dec) * fs * 0.25));
      k.relK = Math.exp(-1 / (0.001 * Math.max(1, os.rel) * fs * 0.25));
      k.fdK = Math.exp(-1 / (0.001 * Math.max(1, os.fdec) * fs * 0.25));
      k.nSub = os.detune > 0.5 ? 2 : 1;
      k.cm[0] = k.nSub === 1 ? 1 : Math.pow(2, -0.5 * os.detune / 1200); k.cm[1] = Math.pow(2, 0.5 * os.detune / 1200);
      k.ratio = os.sync ? Math.pow(2, os.syncAmt * 4) : 1;
    }
    const bs = st.baixo, bk = this.bk;
    bk.glide = Math.exp(-1 / (0.001 * Math.max(1, bs.glide) * fs * 0.25));
    bk.fdec = Math.exp(-1 / (0.001 * Math.max(5, bs.decay) * fs * 0.25));
    bk.rel = Math.exp(-1 / (0.004 * fs)); bk.atk = 1 / (0.002 * fs);

    const L = this.L, R = this.R, acc = this.acc;
    const sp = st.snare.pan, hpn = st.hat.pan;
    const spa = (clamp(sp, -1, 1) + 1) * Math.PI * 0.25, hpa = (clamp(hpn, -1, 1) + 1) * Math.PI * 0.25;
    const sL = Math.cos(spa) * SQ2, sR = Math.sin(spa) * SQ2, hL = Math.cos(hpa) * SQ2, hR = Math.sin(hpa) * SQ2;
    // o bloco é cortado nos golpes: entre dois golpes cada voz ativa renderiza o trecho inteiro de uma vez
    L.fill(0, 0, n); R.fill(0, 0, n);
    const cv = this.chordV, cs = st.acorde.som, ck = this.k[NO];
    let ti = 0, i = 0;
    while (i < n) {
      while (ti < this.nt && tk[ti].pos <= i) { this.fire(tk[ti], st, spq); ti++; }
      const end = ti < this.nt ? Math.min(n, tk[ti].pos) : n;
      for (let o = 0; o < NO; o++) {
        const vs = this.voices[o], os = st.osc[o], k = this.k[o];
        for (let v = 0; v < 6; v++) if (vs[v].active) vs[v].renderBlock(os, k, fs, L, R, i, end);
      }
      for (let v = 0; v < 16; v++) if (cv[v].active) cv[v].renderBlock(cs, ck, fs, L, R, i, end);
      const bass = this.bass, kick = this.kick, snare = this.snare, hat = this.hat;
      for (let j = i; j < end; j++) {
        acc.l = 0; acc.r = 0;
        bass.render(bs, fs, bk, acc);
        const kk = kick.render(st.kick, fs), sn = snare.render(st.snare, fs), hh = hat.render(st.hat, fs);
        L[j] += acc.l + kk + sn * sL + hh * hL;
        R[j] += acc.r + kk + sn * sR + hh * hR;
      }
      i = end;
    }

    this.effects(st, n, spq);

    // proteção: um valor inválido nunca pode calar o instrumento para sempre (contaminaria delay e reverb)
    for (let i = 0; i < n; i++) if (!isFinite(L[i]) || !isFinite(R[i])) { this.panic(); L.fill(0, 0, n); R.fill(0, 0, n); this.limGain = 1; break; }
    const ceil = 0.966;
    for (let i = 0; i < n; i++) {
      let l = L[i] * st.master, r = R[i] * st.master;
      if (st.limiter) {
        const pk = Math.max(Math.abs(l), Math.abs(r)), want = pk > ceil ? ceil / pk : 1;
        this.limGain = want < this.limGain ? want : this.limGain + (1 - this.limGain) * this.limRel;
        l *= this.limGain; r *= this.limGain;
      }
      outL[i] = l; outR[i] = r;
    }
  }

  fire(t, st, spq) {
    const src = t.src, ss = src === 0 ? st.geral : st.cons[src - 1].src;
    const e = this.sources[src].step(ss);
    // o sequenciador de baixo anda um passo a cada tique da sua fonte, mesmo quando o sorteio não dispara
    const bassHere = (st.cons[C_BASS].propria ? C_BASS + 1 : 0) === src;
    if (bassHere) { this.bassStep = (this.bassStep + 1) % clamp(st.baixo.passos, 1, STEPS); this.steps.push(this.bassStep, t.pos); }
    if (!e.fired) { if (bassHere) this.prevSlide = false; return; }
    for (const c of ORDER_FIRE) {
      if ((st.cons[c].propria ? c + 1 : 0) !== src) continue;
      if (e.dens[c] >= st.cons[c].densidade) continue;
      const oi = OSC_OF[c];
      const range = oi >= 0 ? st.osc[oi].rVel : c === C_CHORD ? st.acorde.som.rVel : c === C_BASS ? 0
        : c === C_KICK ? st.kick.rVel : c === C_SNARE ? st.snare.rVel : st.hat.rVel;
      const vel = clamp(1 - range * (e.r[R_VEL] * 0.5 + 0.5), 0.05, 1);
      let note = -1, extra = 0;
      if (oi >= 0) { if (!st.osc[oi].on) continue; note = this.playOsc(c, e, t, st, spq, vel); }
      else if (c === C_CHORD) { if (!st.acorde.on) continue; note = this.playChord(e, t, st, spq, vel); extra = this.chordType; }
      else if (c === C_BASS) { if (!st.baixo.on) continue; note = this.playBass(e, t, st, spq); if (note < 0) continue; extra = this.bassAcc[this.bassStep] ? 1 : 0; }
      else if (c === 2) { if (!st.kick.on) continue; this.kick.trigger(vel, Math.pow(2, e.r[R_TOM] * st.kick.rTom / 12), Math.pow(2, e.r[R_DEC] * st.kick.rDecay * 1.5)); }
      else if (c === 3) { if (!st.snare.on) continue; this.snare.trigger(vel, Math.pow(2, e.r[R_TOM] * st.snare.rTom / 12), Math.pow(2, e.r[R_DEC] * st.snare.rDecay * 1.5)); }
      else { if (!st.hat.on) continue; this.hat.trigger(vel, Math.pow(2, e.r[R_TOM] * st.hat.rTom / 12), Math.pow(2, e.r[R_DEC] * st.hat.rDecay * 2)); }
      this.events.push(c, note, vel, t.pos, extra);
    }
  }

  playOsc(c, e, t, st, spq, vel) {
    const o = st.osc[OSC_OF[c]];
    const center = t.note >= 0 ? t.note : 48 + st.tonica;
    let n = center + Math.round(e.r[R_NOTA] * o.rNota);
    if (e.r[R_SALTO] * 0.5 + 0.5 < o.rSalto) n += e.r[R_DEC] >= 0 ? 12 : -12;
    if (t.note < 0 || o.rNota > 0.5 || o.rSalto > 0) n = quantize(n, st.tonica, st.escala);
    const midi = n + o.oct * 12 + o.pitch;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const steps = Math.max(0.02, o.dur * (1 + o.rDur * e.r[R_DUR]));
    const gate = (steps * t.stepQ * spq) | 0;
    const cm = Math.pow(2, e.r[R_FILT] * o.rFiltro * 4);
    const pan = o.pan + e.r[R_PAN] * o.rPan;
    const vs = this.voices[OSC_OF[c]];
    let best = vs[0];
    for (const v of vs) { if (!v.active) { best = v; break; } if (v.age < best.age) best = v; }
    best.start(freq, vel, gate, cm, pan, ++this.age);
    return n;
  }

  playChord(e, t, st, spq, vel) {
    const a = st.acorde, o = a.som, hs = new HarmScale(st.escala);
    let tipo = clamp(a.tipo, 0, 5);
    if (u01(e.r[R_TIPO]) < a.rTipo) tipo = clamp((u01(e.r[R_TIPO]) / Math.max(1e-6, a.rTipo) * 6) | 0, 0, 5);
    const base = t.note >= 0 ? hs.degreeOf(t.note, st.tonica) : 0;
    const root = base + Math.round(e.r[R_GRAU] * a.rGrau);
    const notes = CHORD_DEG[tipo].map(d => 48 + st.tonica + hs.semis(root + d));
    const k0 = notes.length, inv = Math.round(u01(e.r[R_INV]) * a.rInv * (k0 - 1));
    for (let i = 0; i < inv; i++) { let lo = 0; for (let j = 1; j < notes.length; j++) if (notes[j] < notes[lo]) lo = j; notes[lo] += 12; }
    notes.sort((x, y) => x - y);
    if (a.abertura === 1) for (let j = 1; j < notes.length; j += 2) notes[j] += 12;
    if (a.abertura === 2) notes.push(48 + st.tonica + hs.semis(root) - 12);
    notes.sort((x, y) => x - y);
    const rootNote = 48 + st.tonica + hs.semis(root);
    this.chordRoot = root; this.chordType = tipo;
    const steps = Math.max(0.02, o.dur * (1 + o.rDur * e.r[R_DUR])), gate = (steps * t.stepQ * spq) | 0;
    const cm = Math.pow(2, e.r[R_FILT] * o.rFiltro * 4), pan = o.pan + e.r[R_PAN] * o.rPan;
    const strum = (0.001 * a.strum * this.fs) | 0, k = notes.length;
    for (let i = 0; i < k; i++) {
      const freq = 440 * Math.pow(2, (notes[i] + o.oct * 12 + o.pitch - 69) / 12);
      let best = this.chordV[0];
      for (const v of this.chordV) { if (!v.active) { best = v; break; } if (v.age < best.age) best = v; }
      best.start(freq, vel * (k > 3 ? 0.85 : 1), gate, cm, pan + (k > 1 ? (i / (k - 1) - 0.5) * 0.3 : 0), ++this.age, i * strum);
    }
    return rootNote;
  }

  // devolve a nota tocada, ou -1 (passo desligado)
  playBass(e, t, st, spq) {
    const b = st.baixo, i = clamp(this.bassStep, 0, STEPS - 1);
    if (this.bassNotes[i] === NO_STEP || u01(e.r[R_MUT]) < b.mut) {
      let deg = Math.round(e.r[R_NOTA] * b.rNota);
      if (u01(e.r[R_SALTO]) < b.rSalto) deg += 1000 * (e.r[R_DEC] >= 0 ? 1 : -1); // marca de salto de oitava
      this.bassNotes[i] = deg;
      this.bassAcc[i] = u01(e.r[R_ACENTO]) < b.rAcento ? 1 : 0;
      this.bassSlide[i] = u01(e.r[R_SLIDE]) < b.rSlide ? 1 : 0;
    }
    if (!b.gates[i]) { this.prevSlide = false; return -1; }
    const hs = new HarmScale(st.escala);
    let deg = this.bassNotes[i], oj = 0;
    if (deg >= 500) { deg -= 1000; oj = 12; } else if (deg <= -500) { deg += 1000; oj = -12; }
    const root = t.note >= 0 ? hs.degreeOf(t.note, st.tonica) : (b.segue && st.acorde.on ? this.chordRoot : 0);
    const n = 48 + st.tonica + hs.semis(root + deg) + oj;
    const freq = 440 * Math.pow(2, (n + b.oct * 12 - 69) / 12);
    const slide = !!this.bassSlide[i];
    const gate = ((slide ? 1.08 : Math.max(0.05, b.dur)) * t.stepQ * spq) | 0;
    const legato = this.prevSlide && this.bass.held();
    this.bass.note(freq, this.bassAcc[i] ? 1 : 0.78, gate, !!this.bassAcc[i], legato, b.pan);
    this.prevSlide = slide;
    return n;
  }

  effects(st, n, spq) {
    const fx = st.fx, L = this.L, R = this.R, fs = this.fs;
    if (fx.mdOn) {
      const rateInc = fx.mdRate / fs, base = 0.001 * fx.mdTime * fs;
      for (let i = 0; i < n; i++) {
        this.mdPhase += rateInc; if (this.mdPhase >= 1) this.mdPhase -= 1;
        const lL = Math.sin(TAU * this.mdPhase), lR = Math.cos(TAU * this.mdPhase);
        const yL = this.md[0].read(base * (1 + 0.9 * fx.mdDepth * lL)), yR = this.md[1].read(base * (1 + 0.9 * fx.mdDepth * lR));
        this.md[0].push(L[i] + fx.mdFb * yL); this.md[1].push(R[i] + fx.mdFb * yR);
        L[i] += fx.mdMix * (yL - L[i] * 0.5); R[i] += fx.mdMix * (yR - R[i] * 0.5);
      }
    }
    if (fx.ppOn) {
      const target = clamp(DIVQ[clamp(fx.ppDiv, 0, 10)] * spq, 1, 4.4 * fs);
      if (this.ppTime < 0) this.ppTime = target;
      const a = Math.exp(-1 / (0.05 * fs)), lpG = 1 - Math.exp(-TAU * fx.ppTom / fs), lp = this.ppLP;
      for (let i = 0; i < n; i++) {
        this.ppTime = target + a * (this.ppTime - target);
        const yL = this.pp[0].read(this.ppTime), yR = this.pp[1].read(this.ppTime);
        lp[0] += lpG * (yR - lp[0]); lp[1] += lpG * (yL - lp[1]);
        this.pp[0].push(0.5 * (L[i] + R[i]) + fx.ppFb * lp[0]); // entra pela esquerda
        this.pp[1].push(fx.ppFb * lp[1]);                       // e quica para a direita
        L[i] += fx.ppMix * yL; R[i] += fx.ppMix * yR;
      }
    } else this.ppTime = -1;
    if (fx.rvOn) {
      const key = fx.rvSize + '|' + fx.rvDamp + '|' + fx.rvWidth + '|' + fx.rvMix;
      if (key !== this.rvKey) { this.reverb.set(fx.rvSize, fx.rvDamp, fx.rvWidth, fx.rvMix); this.rvKey = key; }
      this.reverb.process(L, R, n);
    }
  }

  panic() {
    for (const vs of this.voices) for (const v of vs) v.active = false;
    for (const v of this.chordV) v.active = false;
    this.bass.active = false; this.prevSlide = false; this.bass.lf = this.bass.lt = 0; this.bass.f1.reset(); this.bass.f2.reset();
    for (const v of this.chordV) v.filt.reset();
    for (const vs of this.voices) for (const v of vs) v.filt.reset();
    this.kick.aenv = 0; this.snare.benv = this.snare.nenv = 0; this.hat.env = 0;
    this.md[0].reset(); this.md[1].reset(); this.pp[0].reset(); this.pp[1].reset(); this.reverb.reset(); this.ppLP[0] = this.ppLP[1] = 0;
  }
}

// completa ajustes que vierem de uma página de versão anterior (sem as partes novas): parte que falta fica desligada
function normalize(st) {
  if (!st) return st;
  const src = () => ({ modo: 0, div: 3, desloc: 0, chance: 0, laco: 0 });
  st.cons = st.cons || [];
  for (let i = st.cons.length; i < NC; i++) st.cons.push({ propria: true, densidade: 1, src: src() });
  const off = () => ({ on: false, wave: 0, oct: 0, pitch: 0, detune: 0, sync: false, syncAmt: 0, level: 0, pan: 0, att: 5, dec: 100, sus: 0, rel: 100,
    ftype: 0, cutoff: 1000, res: 0, fenv: 0, fdec: 100, rNota: 0, rSalto: 0, rVel: 0, dur: 1, rDur: 0, rFiltro: 0, rPan: 0 });
  st.osc = st.osc || [];
  for (let i = st.osc.length; i < NO; i++) st.osc.push(off());
  if (!st.acorde) st.acorde = { on: false, tipo: 0, abertura: 0, strum: 0, rGrau: 0, rInv: 0, rTipo: 0, som: off() };
  if (st.baixo && !(st.baixo.pan >= -1 && st.baixo.pan <= 1)) st.baixo.pan = 0; // o baixo não tem controle de pan (igual ao plugin)
  if (!st.baixo) st.baixo = { on: false, passos: 16, gates: new Array(STEPS).fill(false), wave: 0, oct: -1, sub: 0, glide: 60, drive: 0, level: 0, pan: 0,
    cutoff: 400, res: 0, envMod: 0, decay: 200, accent: 0, dur: 0.5, rNota: 0, rSalto: 0, rAcento: 0, rSlide: 0, mut: 0, segue: false };
  return st;
}

if (typeof AudioWorkletProcessor !== 'undefined') {
  class AcasoSynthProcessor extends AudioWorkletProcessor {
    constructor(options) {
      super();
      this.engine = new Engine(sampleRate);
      this.st = normalize((options && options.processorOptions && options.processorOptions.st) || null); this.notes = []; this.failed = false;
      this.bev = []; this.bbs = []; this.bt = -1;
      this.port.onmessage = (ev) => {
        const m = ev.data;
        if (m.type === 'settings') { this.st = normalize(m.st); this.failed = false; }
        else if (m.type === 'note') this.notes.push(m.note);
        else if (m.type === 'panic') this.engine.panic();
        else if (m.type === 'novoBaixo') this.engine.bassNotes.fill(NO_STEP); // o acaso reescreve o padrão na próxima volta
      };
    }
    process(inputs, outputs) {
      const out = outputs[0], L = out[0], R = out[1] || out[0];
      if (!this.st) { L.fill(0); if (R !== L) R.fill(0); return true; }
      const n = L.length;
      const notes = this.notes; this.notes = [];
      try {
        this.engine.process(L, R === L ? new Float32Array(n) : R, n, this.st, notes);
      } catch (err) { // nunca ficar mudo em silêncio: avisa a página uma vez
        L.fill(0); if (R !== L) R.fill(0); this.engine.events = []; this.engine.steps = [];
        if (!this.failed) { this.failed = true; this.port.postMessage({ erro: String(err && err.message || err) }); }
        return true;
      }
      // golpes juntados em lotes de ~20 ms: uma mensagem por bloco de 128 amostras sobrecarregava a página
      const ev = this.engine.events, bs = this.engine.steps;
      if (ev.length || bs.length) {
        if (this.bt < 0) this.bt = currentTime;
        const off = Math.round((currentTime - this.bt) * sampleRate);
        for (let i = 0; i < ev.length; i += 5) this.bev.push(ev[i], ev[i + 1], ev[i + 2], ev[i + 3] + off, ev[i + 4]);
        for (let i = 0; i < bs.length; i += 2) this.bbs.push(bs[i], bs[i + 1] + off);
        this.engine.events = []; this.engine.steps = [];
      }
      if (this.bt >= 0 && currentTime - this.bt >= 0.02) {
        this.port.postMessage({ ev: this.bev, bs: this.bbs, t: this.bt });
        this.bev = []; this.bbs = []; this.bt = -1;
      }
      return true;
    }
  }
  registerProcessor('acaso-synth', AcasoSynthProcessor);
}
if (typeof module !== 'undefined') module.exports = { Engine, quantize, HarmScale, normalize };
