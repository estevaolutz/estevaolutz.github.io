/* Roda no processador de áudio: transforma o som da sala em energia de ataques, 100 vezes por segundo */
registerProcessor('ouvido', class extends AudioWorkletProcessor {
  constructor() { super(); this.zero = new Float32Array(128); this.H = Math.round(sampleRate / 100); this.n = 0; this.g = this.a = this.lp = this.ant = this.e = 0; this.eg = this.ea = 0; this.longo = 1e-5; this.k = 1 - Math.exp(-2 * Math.PI * 150 / sampleRate); this.lote = []; }
  process(ent) {
    const c = ent[0], L = c?.[0] || this.zero, R = c?.[1] || L;   // sem som chegando = silêncio, e o relógio continua
    for (let i = 0; i < L.length; i++) {
      const x = (L[i] + R[i]) / 2; this.lp += this.k * (x - this.lp); this.g += this.lp * this.lp; const h = x - this.ant; this.ant = x; this.a += h * h; this.e += x * x;
      if (++this.n === this.H) {
        const e = this.e / this.H; this.longo += (Math.max(e, 1e-8) - this.longo) * (e > this.longo ? .02 : .004); const z = 24 / this.longo / this.H; // ganho automático só da análise
        const g = Math.log(1 + z * this.g), a = Math.log(1 + z * 6 * this.a), dg = Math.max(0, g - this.eg), da = Math.max(0, a - this.ea);
        this.lote.push(dg * 1.4 + da, dg, Math.sqrt(e)); this.eg = g; this.ea = a; this.n = 0; this.g = this.a = this.e = 0;
        if (this.lote.length >= 15) { this.port.postMessage({ t: currentTime + (i + 1) / sampleRate, d: this.lote }); this.lote = []; }
      }
    }
    return true;
  }
});
