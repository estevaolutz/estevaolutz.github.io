/* Medição do som: node caca-ao-tesouro/testes/som.js [segundos de trilha por clima] [pasta para gravar WAV]
   Renderiza efeitos e trilha num OfflineAudioContext (Chromium, 48 kHz, estéreo), com os volumes padrão do jogo,
   e mede pico, RMS, volume percebido (LUFS, BS.1770 com portão), amostras no teto, DC, silêncio e saltos (estalos). */
'use strict';
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SEG = +process.argv[2] || 40, PASTA = process.argv[3];

function naPagina(spec) {
  const SR = 48000, { criaMotor, Som } = window.SomTesouro;
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const db = x => x > 0 ? 20 * Math.log10(x) : -Infinity;
  function biquad(x, b0, b1, b2, a1, a2) { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
  const kPeso = x => biquad(biquad(x, 1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585), 1, -2, 1, -1.99004745483398, 0.99007225036621);
  function lufs(L, Rr) {
    const a = kPeso(L), b = kPeso(Rr), bl = Math.floor(.4 * SR), passo = Math.floor(.1 * SR), z = [];
    for (let i = 0; i + bl <= a.length; i += passo) { let s = 0; for (let j = i; j < i + bl; j++) s += a[j] * a[j] + b[j] * b[j]; z.push(s / bl); }
    const l = v => -0.691 + 10 * Math.log10(v); let g = z.filter(v => v > 0 && l(v) > -70); if (!g.length) return -Infinity;
    const rel = l(g.reduce((s, v) => s + v, 0) / g.length) - 10; g = g.filter(v => l(v) > rel); return g.length ? l(g.reduce((s, v) => s + v, 0) / g.length) : -Infinity;
  }
  function mede(buf) {
    const L = buf.getChannelData(0), Rr = buf.getChannelData(1), n = L.length; let pk = 0, sq = 0, dc = 0, teto = 0, salto = 0, lr = 0, ll = 0, r2 = 0;
    for (let i = 0; i < n; i++) { const a = L[i], b = Rr[i]; pk = Math.max(pk, Math.abs(a), Math.abs(b)); sq += a * a + b * b; dc += a + b; if (Math.abs(a) >= .97 || Math.abs(b) >= .97) teto++; if (i) salto = Math.max(salto, Math.abs(a - L[i - 1]), Math.abs(b - Rr[i - 1])); lr += a * b; ll += a * a; r2 += b * b; }
    // pico real estimado: interpolação por 4 (sinc janelado, 16 pontos) em torno dos maiores picos
    let tp = pk; const sinc = x => x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
    for (const d of [L, Rr]) for (let i = 8; i < n - 8; i++) if (Math.abs(d[i]) > pk * .85) for (const fr of [.25, .5, .75]) { let v = 0; for (let k = -7; k <= 8; k++) { const x = k - fr; v += d[i + k] * sinc(x) * (.5 + .5 * Math.cos(Math.PI * x / 8.5)); } tp = Math.max(tp, Math.abs(v)); }
    let sil = 0, blocos = 0; const bl = Math.floor(.1 * SR); for (let i = 0; i + bl <= n; i += bl) { let s = 0; for (let j = i; j < i + bl; j++) s += L[j] * L[j] + Rr[j] * Rr[j]; blocos++; if (Math.sqrt(s / (2 * bl)) < 1e-3) sil++; }
    return { pico: +db(pk).toFixed(2), picoReal: +db(tp).toFixed(2), rms: +db(Math.sqrt(sq / (2 * n))).toFixed(1), lufs: +lufs(L, Rr).toFixed(1), noTeto: teto, dc: +(dc / (2 * n)).toFixed(5), saltoMax: +salto.toFixed(3), silencio: +(sil / blocos * 100).toFixed(0), correl: +(lr / Math.sqrt(ll * r2 || 1)).toFixed(2), fimZero: Math.abs(L[n - 1]) < 1e-3 && Math.abs(Rr[n - 1]) < 1e-3, comeco: Math.abs(L[0]) + Math.abs(Rr[0]) };
  }
  function wav(buf) {
    const n = buf.length, L = buf.getChannelData(0), Rr = buf.getChannelData(1), dv = new DataView(new ArrayBuffer(44 + n * 4)), w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, SR, true); dv.setUint32(28, SR * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { dv.setInt16(44 + i * 4, Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), true); dv.setInt16(46 + i * 4, Math.round(Math.max(-1, Math.min(1, Rr[i])) * 32767), true); }
    let s = ''; const u = new Uint8Array(dv.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s);
  }
  async function render(seg, seed, monta, vol) {
    const ctx = new OfflineAudioContext(2, Math.floor(seg * SR), SR), m = criaMotor(ctx, { rnd: rng(seed), espia: (papel, midi, t, dur, ac) => notas.push({ papel, midi, t, dur, ac }) });
    const [gm, gs] = Som.ganhos(vol || Som.cfg); m.volumes(gm, gs, false, 0); m.nos.soma.gain.value = 1;
    await monta(m, ctx); return ctx.startRendering();
  }
  const notas = [];
  return (async () => {
    const { tipo } = spec; let buf, extra = {};
    if (tipo === 'calibra') { // seno baixo pela cadeia inteira: o ganho tem de ser ~0 dB
      buf = await render(1, 1, (m, ctx) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 440; g.gain.value = spec.nivel; o.connect(g); g.connect(m.nos.soma); o.start(0); }, { mus: 1, sfx: 1 });
      const d = buf.getChannelData(0); let pk = 0; for (let i = SR / 2; i < SR; i++) pk = Math.max(pk, Math.abs(d[i])); return { ganho: +db(pk / spec.nivel).toFixed(2) };
    }
    if (tipo === 'afina') { // altura real de uma nota (autocorrelação com interpolação) contra a altura pedida
      buf = await render(1.2, spec.seed, m => { const t = m.tijolos; if (spec.inst === 'corda') t.corda(.05, spec.midi, .9, { destino: m.nos.busSfx, tipo: spec.midi < 50 ? 'baixo' : 'viola' }); else if (spec.inst === 'flauta') t.flauta(.05, spec.midi, .9, .9, { destino: m.nos.busSfx }); else t.sanfona(.05, spec.midi, .9, .9, { destino: m.nos.busSfx }); });
      const d = buf.getChannelData(0), ini = Math.floor(.3 * SR), n = 16384, f0 = 440 * Math.pow(2, (spec.midi - 69) / 12), l0 = SR / f0; let melhor = 0, ml = 0; const ac = l => { let s = 0; for (let i = 0; i < n; i++) s += d[ini + i] * d[ini + i + l]; return s; };
      for (let l = Math.floor(l0 * .94); l <= Math.ceil(l0 * 1.06); l++) { const v = ac(l); if (v > melhor) { melhor = v; ml = l; } }
      const a = ac(ml - 1), c = ac(ml + 1), lag = ml + .5 * (a - c) / (a - 2 * melhor + c); return { cents: +(1200 * Math.log2((SR / lag) / f0)).toFixed(1) };
    }
    if (tipo === 'fx') buf = await render(spec.seg || 3.5, spec.seed, m => { m.fx(spec.nome, spec.o || {}, .05); });
    if (tipo === 'trilha') { let m0; buf = await render(spec.seg, spec.seed, m => { m0 = m; m.clima(spec.clima, 0); m.agenda(spec.seg); }); }
    if (tipo === 'viagem') buf = await render(spec.seg, spec.seed, m => { // troca de clima e pausas como numa partida, com efeitos por cima
      const cl = ['capa', 'mapa', 'ilha', 'raio', 'monstro', 'mapa']; let t = 0, i = 0; const r = rng(spec.seed + 7);
      // o motor agenda em tempo real; aqui imitamos isso avançando de 0,3 em 0,3 s
      const passos = []; for (let x = 0; x < spec.seg; x += .3) passos.push(x);
      let troca = 0, ci = 0; m.clima(cl[0], 0);
      // OfflineAudioContext não tem relógio andando: usamos suspend/resume para agendar "ao vivo"
      return (async () => { const ctx = m.nos.soma.context; for (const x of passos) ctx.suspend(x).then(() => {
        if (x >= troca) { troca += spec.seg / cl.length; m.clima(cl[ci++ % cl.length], x); if (ci === 4) { m.fx('vitoria', {}, x); m.segura(2.5, x); } }
        if (r() < .5) m.fx(spec.fxs[Math.floor(r() * spec.fxs.length)], { d: Math.floor(r() * 10), seq: Math.floor(r() * 8), h: Math.floor(r() * 6), k: Math.floor(r() * 3), resta: Math.floor(r() * 10) }, x);
        m.agenda(x + .7); ctx.resume(); }); })();
    });
    if (tipo === 'pior') buf = await render(6, spec.seed, m => { // tudo ao mesmo tempo, volumes no máximo
      m.clima('raio', 0); m.agenda(6); for (const t of [1, 3]) { m.fx('bau', {}, t); m.fx('vitoria', {}, t); m.fx('golpe', {}, t); m.fx('ataque', {}, t); m.fx('tempo', {}, t); for (let k = 0; k < 10; k++) { m.fx('tique', { d: k }, t + k * .01); m.fx('moeda', {}, t + k * .012); m.fx('bloco', { h: k }, t); } }
    }, { mus: 1, sfx: 1 });
    const r = mede(buf); if (spec.wav) r.wav = wav(buf);
    if (tipo === 'trilha') { // o que a trilha tocou: extensão, choques de semitom entre melodia longa e acorde, repetição
      const mel = notas.filter(x => x.papel === 'melodia'), mid = mel.map(x => x.midi), ac = notas.filter(x => x.papel === 'viola' || x.papel === 'baixo').map(x => x.midi);
      const longas = mel.filter(x => x.dur >= 2), choque = longas.filter(x => x.ac.some(a => { const k = ((x.midi - a) % 12 + 12) % 12; return k === 1 || k === 11; })).length;
      r.musica = { notas: notas.length, melodia: mel.length, melMin: Math.min(...mid), melMax: Math.max(...mid), acMin: Math.min(...ac), acMax: Math.max(...ac), choques: longas.length ? +(choque / longas.length * 100).toFixed(1) : 0, saltoMel: Math.max(0, ...mid.slice(1).map((v, i) => Math.abs(v - mid[i]))) };
    }
    return r;
  })();
}

(async () => {
  const b = await chromium.launch(), p = await b.newPage(); let ruim = 0;
  p.on('console', m => console.log('[página]', m.text())); p.on('pageerror', e => { console.log('[erro na página]', e.message); ruim++; });
  await p.goto('about:blank'); await p.addScriptTag({ path: path.join(__dirname, '..', 'som.js') });
  const roda = spec => p.evaluate(naPagina, spec);
  const grava = (nome, r) => { if (PASTA && r.wav) { fs.mkdirSync(PASTA, { recursive: true }); fs.writeFileSync(path.join(PASTA, nome + '.wav'), Buffer.from(r.wav, 'base64')); } delete r.wav; };
  const fxs = await p.evaluate(() => { const c = new OfflineAudioContext(2, 48000, 48000); return window.SomTesouro.criaMotor(c).FX; });
  const linha = (nome, r) => console.log(`  ${nome.padEnd(22)} pico ${String(r.pico).padStart(7)} dBFS (real ${String(r.picoReal).padStart(6)})  RMS ${String(r.rms).padStart(6)}  ${String(r.lufs).padStart(6)} LUFS  no teto ${r.noTeto}  DC ${r.dc}  salto ${r.saltoMax}  silêncio ${r.silencio}%  L/R ${r.correl}`);
  const exige = (c, m) => { if (!c) { ruim++; console.log('  FALHOU:', m); } };

  console.log('Calibração da cadeia (seno de 440 Hz, volumes em 1):');
  for (const nivel of [.02, .1, .3]) { const r = await roda({ tipo: 'calibra', nivel }); console.log(`  entrada ${(20 * Math.log10(nivel)).toFixed(0)} dBFS → ganho ${r.ganho} dB`); if (nivel <= .1) exige(Math.abs(r.ganho) < 1, 'ganho da cadeia fora de ±1 dB'); }

  console.log('\nAfinação (desvio em cents da nota pedida; a corda tem ±4 cents de variação de propósito):');
  for (const inst of ['corda', 'flauta', 'sanfona']) { const l = []; for (const midi of inst === 'corda' ? [38, 45, 52, 60, 67, 74, 81, 88] : [55, 62, 69, 76, 83]) { const r = await roda({ tipo: 'afina', inst, midi, seed: midi }); l.push(`${midi}: ${r.cents}`); exige(Math.abs(r.cents) < 9, `${inst} ${midi} desafinada (${r.cents} cents)`); } console.log(`  ${inst.padEnd(8)} ${l.join('  ')}`); }

  console.log(`\nEfeitos (${fxs.length}), cada um sozinho, 2 sementes, volumes padrão:`);
  for (const nome of fxs) {
    const a = await roda({ tipo: 'fx', nome, seed: 11, wav: !!PASTA, o: { d: 3, seq: 2, h: 2, k: 1, resta: 5 } }), c = await roda({ tipo: 'fx', nome, seed: 97, o: { d: 3, seq: 2, h: 2, k: 1, resta: 5 } });
    grava('fx-' + nome, a); linha(nome, a);
    exige(a.pico > -45, nome + ': inaudível'); exige(a.pico < -3 && c.pico < -3, nome + ': pico alto demais'); exige(a.noTeto === 0, nome + ': bateu no teto'); exige(a.fimZero, nome + ': não termina em silêncio'); exige(a.comeco < 1e-4, nome + ': começa com degrau'); exige(Math.abs(a.dc) < .003, nome + ': DC');
    exige(a.rms !== c.rms || a.pico !== c.pico, nome + ': duas execuções idênticas');
  }

  console.log(`\nTrilha, ${SEG} s por clima, 2 sementes, volumes padrão:`);
  for (const clima of ['capa', 'mapa', 'ilha', 'raio', 'monstro']) for (const seed of [5, 23]) {
    const r = await roda({ tipo: 'trilha', clima, seg: SEG, seed, wav: !!PASTA && seed === 5 }); grava('trilha-' + clima, r); linha(clima + ' #' + seed, r); const mu = r.musica; console.log(`      ${mu.notas} notas, ${mu.melodia} de melodia (midi ${mu.melMin} a ${mu.melMax}, maior salto ${mu.saltoMel} semitons), base midi ${mu.acMin} a ${mu.acMax}, melodia longa a um semitom do acorde: ${mu.choques}%`);
    exige(r.noTeto === 0 && r.pico < -3, clima + ': pico'); exige(r.lufs > -34 && r.lufs < -18, clima + ': volume fora da faixa'); exige(Math.abs(r.dc) < .003, clima + ': DC');
  }

  console.log('\nViagem (troca de clima a cada trecho, efeitos sorteados por cima, vitória com pausa), 48 s:');
  { const r = await roda({ tipo: 'viagem', seg: 48, seed: 3, fxs, wav: !!PASTA }); grava('viagem', r); linha('viagem', r); exige(r.noTeto === 0, 'viagem: teto'); exige(r.pico < -1, 'viagem: pico'); }

  console.log('\nPior caso (trilha do relâmpago + baú + vitória + golpe + ataque + gongo + 30 toques juntos, volumes no máximo):');
  { const r = await roda({ tipo: 'pior', seed: 9, wav: !!PASTA }); grava('pior-caso', r); linha('pior caso', r); exige(r.noTeto === 0, 'pior caso: amostras no teto'); exige(r.pico <= -0.2, 'pior caso: pico'); }

  await b.close();
  console.log(ruim ? `\n${ruim} problema(s)` : '\nTudo dentro dos limites.');
  process.exit(ruim ? 1 : 0);
})();
