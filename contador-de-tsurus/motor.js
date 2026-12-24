/* Motor do Contador de Tsurus (mesa + pote no centro). Sem interface, para poder ser testado sozinho.
   1. Guarda a mesa limpa (referência). 2. Tudo que difere dela, dentro da mesa e fora do pote, é tsuru ou mão.
   3. Mancha que entra pela beira da mesa = mão/braço: o que está embaixo dela fica "sem ver" e continua valendo como presente.
   4. Contados = total espalhado − os que ainda estão na mesa. Por isso empurrar um tsuru não conta errado,
      e tirar dois de uma vez conta dois. */
const med = a => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
export class Motor {
  constructor() { this.mesa = { x: .467, y: .643, rx: .305, ry: .285 }; this.pote = { x: .453, y: .465, rx: .078, ry: .13 }; this.sens = 1; this.ref = null; this.limpa(); }
  limpa() { this.itens = []; this.total = 0; this.feitos = 0; this.travado = false; this.unid = null; }
  setRef(img) { this.w = img.width; this.h = img.height; const n = this.w * this.h, d = img.data; this.ref = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) this.ref[i * 3 + c] = d[i * 4 + c]; this.zona = null; }
  fazZona() {
    const { w, h } = this, z = this.zona = new Uint8Array(w * h), M = this.mesa, P = this.pote;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = y / h; const e = ((u - M.x) / M.rx) ** 2 + ((v - M.y) / M.ry) ** 2; if (e < 1 && ((u - P.x) / P.rx) ** 2 + ((v - P.y) / P.ry) ** 2 > 1) z[y * w + x] = e > .955 ? 2 : 1; }
  }
  mascara(d) {
    if (!this.zona) this.fazZona();
    const { w, h, ref: f, zona: z } = this, m = new Uint8Array(w * h), G = [1, 1, 1];
    for (let c = 0; c < 3; c++) { const r = []; for (let k = 5; k < w * h; k += 211) if (z[k] && f[k * 3 + c] > 50) r.push(d[k * 4 + c] / f[k * 3 + c]); G[c] = Math.min(1.7, Math.max(.6, med(r) || 1)); }
    const lim = 0.105 / this.sens;
    for (let k = 0; k < w * h; k++) {
      if (!z[k]) continue;
      const a = (d[k * 4] + 8) / (f[k * 3] * G[0] + 8), b = (d[k * 4 + 1] + 8) / (f[k * 3 + 1] * G[1] + 8), c = (d[k * 4 + 2] + 8) / (f[k * 3 + 2] * G[2] + 8);
      const mx = Math.max(a, b, c), mn = Math.min(a, b, c);
      if (mx - mn > lim || mx < .72 || mn > 1.35) m[k] = 1;   // cor diferente, ou bem mais escuro/claro; sombra comum não entra
    }
    this.G = G; return m;
  }
  manchas(m) {
    const { w, h } = this, r = this.rot = new Int32Array(w * h), L = [null], pil = [];
    for (let s = 0; s < w * h; s++) {
      if (!m[s] || r[s]) continue;
      const id = L.length, o = { a: 0, sx: 0, sy: 0, x0: w, x1: 0, y0: h, y1: 0, id }; r[s] = id; pil.push(s);
      while (pil.length) {
        const k = pil.pop(), x = k % w, y = k / w | 0; o.a++; if (this.zona[k] === 2) o.borda = true; o.sx += x; o.sy += y; if (x < o.x0) o.x0 = x; if (x > o.x1) o.x1 = x; if (y < o.y0) o.y0 = y; if (y > o.y1) o.y1 = y;
        for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (m[q] && !r[q]) { r[q] = id; pil.push(q); } }
      }
      o.x = o.sx / o.a; o.y = o.sy / o.a; L.push(o);
    }
    return L;
  }
  area(y) { const u = this.unid; return u ? Math.exp(u.a + u.b * (y / this.h)) : 260 * (this.w / 1280) ** 2 * (.3 + y / this.h); }
  calibra(B) {                       // tamanho típico de um tsuru conforme a distância (perspectiva)
    const base = y => 260 * (this.w / 1280) ** 2 * (.3 + y / this.h), g = B.filter(b => b.a > base(b.y) * .35 && b.a < base(b.y) * 1.8); if (g.length < 6) return;
    
    const b = 1.6; this.unid = { b, a: g.map(q => Math.log(q.a) - b * q.y / this.h).sort((x, y) => x - y)[g.length * .4 | 0] };
  }
  quantos(b) { const q = b.a / this.area(b.y); return q < .22 ? 0 : q < 1.75 ? 1 : Math.max(2, Math.round(q / 1.05)); }
  /* t em ms → {contados, naMesa, mao, novos} */
  passo(img, t) {
    const { w } = this, m = this.mascara(img.data), L = this.manchas(m), todas = L.slice(1);
    const mao = new Set(todas.filter(b => b.a > this.area(b.y) * 3 && b.borda).map(b => b.id));
    const B = todas.filter(b => !mao.has(b.id)), cobre = [...mao].map(i => L[i]);
    const tapado = (x, y, f = 14) => cobre.some(c => { if (x < c.x0 - f || x > c.x1 + f || y < c.y0 - f || y > c.y1 + f) return false; for (let j = -f; j <= f; j += 3) for (let i = -f; i <= f; i += 3) { const X = Math.round(x + i), Y = Math.round(y + j); if (X >= 0 && Y >= 0 && X < w && Y < this.h && this.rot[Y * w + X] === c.id) return true; } return false; });
    if (!this.travado) {
      { this.calibra(B); this.itens = B.map(b => ({ x: b.x, y: b.y, r: Math.sqrt(b.a), n: this.quantos(b), v: t })).filter(i => i.n); }
      return { naMesa: this.presentes(), mao: mao.size > 0, contados: this.feitos };
    }
    const livre = new Set(B.filter(b => this.quantos(b)));
    const pares = []; this.itens.forEach(i => { i.b = null; for (const b of livre) { const e = Math.hypot(b.x - i.x, b.y - i.y); if (e < Math.max(9, i.r * 1.1)) pares.push([e, i, b]); } });
    pares.sort((p, q) => p[0] - q[0]); for (const [, i, b] of pares) if (!i.b && livre.has(b)) { i.b = b; livre.delete(b); }
    for (const i of this.itens) {
      if (tapado(i.x, i.y)) { i.some = null; i.muda = null; i.tap = true; continue; }
      i.tap = false;
      if (i.b) {
        i.some = null; if (i.nasce && t - i.nasce > 700) i.nasce = null;
        const q = this.quantos(i.b);  // num grupo encostado, o tamanho diz quantos ainda estão ali
        if (i.n > 1 || q > 1) { if (q !== i.n && i.b.a / this.area(i.b.y) / i.n < .72 || q > i.n && i.b.a / this.area(i.b.y) / i.n > 1.6) { if (i.muda !== q) { i.muda = q; i.tm = t; } else if (t - i.tm > 700) { i.n = q; i.muda = null; } } else i.muda = null; }
        if (!i.muda) { i.x += (i.b.x - i.x) * .3; i.y += (i.b.y - i.y) * .3; }
      } else i.some ??= t;
    }
    this.itens = this.itens.filter(i => !(i.some && t - i.some > (i.nasce ? 0 : 450)));
    for (const b of livre) if (!tapado(b.x, b.y)) this.itens.push({ x: b.x, y: b.y, r: Math.sqrt(b.a), n: this.quantos(b), nasce: t });
    const pres = this.presentes(); if (this.total - pres < 0) this.total = pres;
    this.feitos = this.total - pres;
    return { naMesa: pres, mao: mao.size > 0, contados: this.feitos };
  }
  presentes() { return this.itens.reduce((s, i) => s + (i.nasce ? 0 : i.n), 0); }
  comeca() { this.total = this.feitos + this.presentes(); this.travado = true; this.itens.forEach(i => i.nasce = null); }
  maisUmaLeva() { this.travado = false; }
}
