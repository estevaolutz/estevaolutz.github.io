/* Mede o som de verdade (mesmo código do jogo) num OfflineAudioContext do Chromium.
   Uso: (servidor em :8811 na raiz do site)  node pentaminos/testes/som.js [segundos de música=240] [pasta para WAV]
   Sai: pico e RMS de cada efeito, variação entre repetições, e da trilha: pico, RMS, % de silêncio, maior trecho sem silêncio. */
const { chromium } = require('playwright');
const fs = require('fs');
const URL = process.env.PENTO_URL || 'http://localhost:8811/pentaminos/';
const SEG = +(process.argv[2] || 240), PASTA = process.argv[3];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', e => console.log('ERRO', e.message));
  await p.goto(URL); await p.waitForTimeout(500);
  const res = await p.evaluate(async ({ SEG, wav }) => {
    const sr = 48000, db = x => x > 0 ? 20 * Math.log10(x) : -Infinity;
    function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    const med = buf => { let pico = 0, s = 0, n = 0, salto = 0; for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); let ant = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > pico) pico = a; s += d[i] * d[i]; n++; const j = Math.abs(d[i] - ant); if (j > salto) salto = j; ant = d[i]; } } return { pico, rms: Math.sqrt(s / n), salto }; };
    const out = { fx: {}, mus: {} };
    // 0) ganho de compensação do compressor: seno a -30 dBFS tem de sair a -30 dBFS
    { const c = new OfflineAudioContext(2, sr, sr), M = window.SomPentoMotor(c, { rnd: rng(1) }); const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 440; g.gain.value = Math.pow(10, -30 / 20); o.connect(g); g.connect(M.nos.soma); o.start(0);
      const r = await c.startRendering(), d = r.getChannelData(0); let pk = 0; for (let i = sr / 2; i < sr; i++) pk = Math.max(pk, Math.abs(d[i])); out.unidade = db(pk) + 30; }
    // 1) efeitos: 12 repetições de cada, 2,5 s (vitória: 9 s)
    const nomes = ['pegar', 'ima', 'encaixar', 'voltar', 'girar', 'espelhar', 'erro', 'foco', 'passo', 'abrir', 'fechar', 'confirma', 'desfazer', 'refazer', 'dica', 'semSaida', 'recolher', 'inicio', 'vitoria'];
    for (const nome of nomes) {
      const picos = [], rmss = [], assin = []; let fimMax = 0, ini = 0, salto = 0;
      for (let k = 0; k < (nome === 'vitoria' ? 4 : 12); k++) {
        const dur = nome === 'vitoria' ? 10 : 2.5, c = new OfflineAudioContext(2, sr * dur, sr), M = window.SomPentoMotor(c, { rnd: rng(100 + k * 7 + nome.length) });
        M.vol('sfx', 0.8); M.vol('mus', 0.7);
        M.fx(nome, { id: 'FILNPTUVWXYZ'[k % 12], pan: (k % 5 - 2) * 0.3, n: k / 12, em: 0.05, total: 12 });
        const r = await c.startRendering(), m = med(r); picos.push(m.pico); rmss.push(m.rms); salto = Math.max(salto, m.salto);
        const d = r.getChannelData(0); ini = Math.max(ini, Math.abs(d[Math.floor(0.054 * sr)])); let f = 0; for (let i = d.length - 480; i < d.length; i++) f = Math.max(f, Math.abs(d[i])); fimMax = Math.max(fimMax, f);
        let h = 0; for (let i = 0; i < d.length; i += 37) h = (h * 31 + Math.round(d[i] * 1e5)) | 0; assin.push(h);
      }
      out.fx[nome] = { picoMax: +db(Math.max(...picos)).toFixed(1), picoMin: +db(Math.min(...picos)).toFixed(1), rms: +db(rmss.reduce((a, x) => a + x, 0) / rmss.length).toFixed(1), distintos: new Set(assin).size + '/' + assin.length, cauda: +db(fimMax).toFixed(0), salto: +salto.toFixed(3) };
    }
    // 2) trilha: SEG segundos, cena de jogo com progresso subindo; depois menu
    for (const cena of ['jogo', 'menu']) {
      const dur = cena === 'jogo' ? SEG : Math.min(SEG, 120), c = new OfflineAudioContext(2, sr * dur, sr), M = window.SomPentoMotor(c, { rnd: rng(cena === 'jogo' ? 2276 : 1975) });
      M.vol('mus', 0.7); M.vol('sfx', 0.8); M.musica.cena(cena);
      const secoes = [];
      // agenda aos poucos, com o progresso subindo, como no jogo
      for (let t = 0; t < dur; t += 5) { c.suspend(t).then(() => { M.musica.progresso(cena === 'jogo' ? t / dur : 0); M.musica.avanca(t + 6.5); const e = M.musica.estado(); secoes.push(e.sec + ':' + e.modo + e.centro); c.resume(); }); }
      const r = await c.startRendering(), m = med(r), L = r.getChannelData(0), Rr = r.getChannelData(1);
      const jan = Math.floor(sr * 0.5), nj = Math.floor(L.length / jan), niv = [];
      for (let j = 0; j < nj; j++) { let s = 0; for (let i = j * jan; i < (j + 1) * jan; i++) s += L[i] * L[i] + Rr[i] * Rr[i]; niv.push(db(Math.sqrt(s / (2 * jan)))); }
      const sil = niv.filter(x => x < -60).length / nj, baixo = niv.filter(x => x < -48).length / nj;
      let maior = 0, cur = 0, msil = 0, cs = 0; for (const x of niv) { if (x >= -48) { cur++; maior = Math.max(maior, cur); } else cur = 0; if (x < -60) { cs++; msil = Math.max(msil, cs); } else cs = 0; }
      const ord = niv.filter(x => isFinite(x)).sort((a, b) => a - b);
      // correlação estéreo e energia por faixa (grave/médio/agudo) por filtros simples de 1 polo
      let lr = 0, ll = 0, rr2 = 0; for (let i = 0; i < L.length; i += 3) { lr += L[i] * Rr[i]; ll += L[i] * L[i]; rr2 += Rr[i] * Rr[i]; }
      let lp1 = 0, lp2 = 0, eg = 0, em = 0, ea = 0; const a1 = 1 - Math.exp(-2 * Math.PI * 200 / sr), a2 = 1 - Math.exp(-2 * Math.PI * 2500 / sr);
      for (let i = 0; i < L.length; i++) { lp1 += a1 * (L[i] - lp1); lp2 += a2 * (L[i] - lp2); eg += lp1 * lp1; em += (lp2 - lp1) * (lp2 - lp1); ea += (L[i] - lp2) * (L[i] - lp2); }
      out.mus[cena] = { seg: dur, pico: +db(m.pico).toFixed(1), rms: +db(m.rms).toFixed(1), silencio60: +(sil * 100).toFixed(0) + '%', abaixo48: +(baixo * 100).toFixed(0) + '%', maiorTrechoSonoro: maior * 0.5 + ' s', maiorSilencio: msil * 0.5 + ' s',
        p10: +ord[Math.floor(ord.length * 0.1)].toFixed(0), p50: +ord[Math.floor(ord.length * 0.5)].toFixed(0), p95: +ord[Math.floor(ord.length * 0.95)].toFixed(0),
        correlacaoLR: +(lr / Math.sqrt(ll * rr2)).toFixed(2), grave: +db(Math.sqrt(eg / L.length)).toFixed(1), medio: +db(Math.sqrt(em / L.length)).toFixed(1), agudo: +db(Math.sqrt(ea / L.length)).toFixed(1),
        secoes: secoes.filter((x, i, a) => x !== a[i - 1]).join(' ') };
      if (wav) { const n = L.length, pcm = new Int16Array(n * 2); for (let i = 0; i < n; i++) { pcm[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[2 * i + 1] = Math.max(-1, Math.min(1, Rr[i])) * 32767; }
        let bin = ''; const u8 = new Uint8Array(pcm.buffer); for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); out.mus[cena].pcm = btoa(bin); }
      out.mus[cena].niveis = niv.map(x => Math.max(-99, Math.round(x)));
    }
    return out;
  }, { SEG, wav: !!PASTA });
  console.log('Ganho de um seno de -30 dBFS pela saída (tem de ser ~0 dB):', res.unidade.toFixed(2), 'dB');
  console.log('\nEFEITOS (dBFS; volume de efeitos 80%)'); console.table(res.fx);
  for (const k in res.mus) {
    const m = res.mus[k]; const niv = m.niveis; delete m.niveis; const pcm = m.pcm; delete m.pcm;
    console.log('\nTRILHA', k); console.log(m);
    console.log('nível a cada 5 s (dBFS):', niv.filter((_, i) => i % 10 === 0).join(' '));
    if (PASTA && pcm) { const d = Buffer.from(pcm, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(48000, 24); h.writeUInt32LE(48000 * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40);
      fs.writeFileSync(PASTA + '/trilha-' + k + '.wav', Buffer.concat([h, d])); console.log('WAV em', PASTA + '/trilha-' + k + '.wav'); }
  }
  await b.close();
})();
