/* Mede o som do Super Trunfo: renderiza efeitos e trilha num OfflineAudioContext (Chromium, via Playwright)
   e imprime pico, volume (LUFS aproximado, BS.1770), amostras no teto, DC, maior salto entre amostras e silêncio.
   Uso: python3 -m http.server 8855 (na raiz do site) e, em outro terminal: node super-trunfo/testes/som.js [segundos de trilha] */
const { chromium } = require('playwright');
const SEG = +process.argv[2] || 150;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  p.on('pageerror', e => console.log('ERRO', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
  await p.goto('http://localhost:8855/super-trunfo/testes/vazio.html');
  await p.addScriptTag({ url: '/super-trunfo/nucleo/som.js' });
  const r = await p.evaluate(async (SEG) => {
    const SR = 48000, db = x => x > 0 ? 20 * Math.log10(x) : -Infinity;
    function semente(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function kfiltro(x) {   // pré-filtro K (48 kHz)
      const st = [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]];
      let y = x; for (const [b0, b1, b2, a1, a2] of st) { const o = new Float32Array(y.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < y.length; i++) { const v = b0 * y[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = y[i]; y2 = y1; y1 = v; o[i] = v; } y = o; } return y;
    }
    function mede(buf) {
      const L = buf.getChannelData(0), Rr = buf.getChannelData(1), n = L.length;
      let pico = 0, teto = 0, dc = 0, salto = 0, soma = 0, lr = 0, ll = 0, rrr = 0;
      for (let i = 0; i < n; i++) { const a = Math.abs(L[i]), c = Math.abs(Rr[i]); if (a > pico) pico = a; if (c > pico) pico = c; if (a >= 0.979 || c >= 0.979) teto++; dc += L[i] + Rr[i]; soma += L[i] * L[i] + Rr[i] * Rr[i]; lr += L[i] * Rr[i]; ll += L[i] * L[i]; rrr += Rr[i] * Rr[i]; if (i) { const d = Math.max(Math.abs(L[i] - L[i - 1]), Math.abs(Rr[i] - Rr[i - 1])); if (d > salto) salto = d; } }
      const kl = kfiltro(L), kr = kfiltro(Rr), bl = Math.floor(0.4 * SR), hop = Math.floor(0.1 * SR), blocos = [];
      for (let s = 0; s + bl <= n; s += hop) { let e = 0; for (let i = s; i < s + bl; i++) e += kl[i] * kl[i] + kr[i] * kr[i]; blocos.push(e / bl); }
      const lk = e => -0.691 + 10 * Math.log10(e || 1e-12);
      let g = blocos.filter(e => lk(e) > -70); const m1 = g.reduce((a, c) => a + c, 0) / (g.length || 1); g = g.filter(e => lk(e) > lk(m1) - 10);
      const lufs = g.length ? lk(g.reduce((a, c) => a + c, 0) / g.length) : -Infinity;
      let sil = 0, jan = 0; const w = Math.floor(0.1 * SR); for (let s = 0; s + w <= n; s += w) { let e = 0; for (let i = s; i < s + w; i++) e += L[i] * L[i] + Rr[i] * Rr[i]; jan++; if (db(Math.sqrt(e / (2 * w))) < -60) sil++; }
      let fimSom = n - 1; while (fimSom > 0 && Math.abs(L[fimSom]) < 1e-4 && Math.abs(Rr[fimSom]) < 1e-4) fimSom--;
      return { pico: +db(pico).toFixed(1), lufs: +lufs.toFixed(1), rms: +db(Math.sqrt(soma / (2 * n))).toFixed(1), teto, dc: +(dc / (2 * n)).toFixed(5), salto: +salto.toFixed(3), sil: Math.round(100 * sil / jan), corr: +(lr / Math.sqrt(ll * rrr || 1)).toFixed(2), dur: +(fimSom / SR).toFixed(2), fimAmp: +Math.max(Math.abs(L[n - 1]), Math.abs(Rr[n - 1])).toFixed(5) };
    }
    async function render(seg, cor, sem, prep, extra) {
      const ctx = new OfflineAudioContext(2, Math.floor(seg * SR), SR);
      const m = criaMotorTrunfo(ctx, Object.assign({ cor, rnd: semente(sem), volMus: 1, volSfx: 1 }, extra)); prep(m, ctx);
      return ctx.startRendering();
    }
    const out = { sfx: {}, mus: {}, pior: {}, ganho: null };
    // ganho da cadeia de saída com sinal baixo (deve ser ~0 dB: o `pos` desfaz a compensação do compressor)
    { const buf = await render(1, 'grega', 1, (m, ctx) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 1000; g.gain.value = 0.0316; o.connect(g); g.connect(m.nos.soma); o.start(0); });
      const d = buf.getChannelData(0); let pk = 0; for (let i = 24000; i < 48000; i++) pk = Math.max(pk, Math.abs(d[i])); out.ganho = +(db(pk) - db(0.0316)).toFixed(2); }
    const cores = Object.keys(CORES_TRUNFO);
    const efeitos = [['foco'], ['botao'], ['volta'], ['carta'], ['embaralhar'], ['escolha'], ['virada'], ['comparar'], ['ganhou'], ['perdeu'], ['empate'], ['monte', 6, -0.5], ['desafio'], ['trunfo', true], ['trunfo', false], ['fim', 'ganhou'], ['fim', 'perdeu'], ['fim', 'empate']];
    for (const cor of cores) {
      out.sfx[cor] = {};
      for (const [nome, a, b2] of efeitos) {
        const buf = await render(7, cor, 7 + nome.length, m => m.SFX[nome](0.05, a, b2));
        out.sfx[cor][nome + (a === false ? '-contra' : typeof a === 'string' ? '-' + a : '')] = mede(buf);
      }
      // variação: o mesmo efeito com sementes diferentes não pode sair idêntico
      const a1 = (await render(1.5, cor, 1, m => m.SFX.ganhou(0.05))).getChannelData(0), a2 = (await render(1.5, cor, 2, m => m.SFX.ganhou(0.05))).getChannelData(0);
      let dif = 0; for (let i = 0; i < a1.length; i++) dif += Math.abs(a1[i] - a2[i]); out.sfx[cor].variacao = +(dif / a1.length).toFixed(5);
      const diario = [];
      const buf = await render(SEG, cor, 42, m => { m.emJogo(true); m.ligaMusica(true); m.agendar(SEG - 14); }, { diario });
      out.mus[cor] = Object.assign(mede(buf), { secoes: diario.length, tipos: diario.map(d => d.tipo[0]).join(''), raizes: [...new Set(diario.map(d => d.raiz))].join('/') });
      // pior caso: trilha + Super Trunfo + rodada ganha + monte + fim de jogo, tudo junto, nos volumes máximos
      const pior = await render(12, cor, 5, m => { m.ligaMusica(true); m.estado.tProx = 0.1; m.agendar(1); m.estado.pausaAte = 0; const t = 1.2; m.SFX.trunfo(t, true); m.SFX.ganhou(t); m.SFX.monte(t, 7, -0.5); m.SFX.fim(t + 0.1, 'ganhou'); m.SFX.virada(t); m.SFX.embaralhar(t); });
      out.pior[cor] = mede(pior);
    }
    return out;
  }, SEG);
  console.log('ganho da saída com sinal baixo (dB):', r.ganho);
  const linha = (n, m) => `${n.padEnd(15)} pico ${String(m.pico).padStart(6)} dBFS  ${String(m.lufs).padStart(6)} LUFS  teto ${m.teto}  dc ${m.dc}  salto ${m.salto}  dur ${m.dur}s  fim ${m.fimAmp}`;
  for (const cor of Object.keys(r.sfx)) {
    console.log('\n== ' + cor + ' ==');
    for (const [n, m] of Object.entries(r.sfx[cor])) if (n !== 'variacao') console.log(linha(n, m));
    console.log('variação entre duas execuções de "ganhou" (dif. média):', r.sfx[cor].variacao);
    const m = r.mus[cor]; console.log(linha('TRILHA ' + SEG + 's', m) + `  silêncio ${m.sil}%  estéreo ${m.corr}  seções ${m.secoes} [${m.tipos}] tônicas ${m.raizes}`);
    console.log(linha('PIOR CASO', r.pior[cor]));
  }
  await b.close();
})();
