/* Ouvido: recebe a música do Spotify/Tidal por dentro do computador (captura de áudio do Chrome) ou pelo microfone, acha a batida e a acompanha.
   Nada é gravado nem enviado: só a energia dos ataques dos últimos segundos fica na memória. */
{
const FPS = 100, JAN = 9 * FPS;
const O = { on: false, travado: false, bpm: 0, inicio: 0, dentro: false, fino: 0, nivel: 0, pico: 0, forca: 0, silencio: 0, quadros: 0, ctx: null };
let st = null, no = null, fonte = null, at = [], gr = [], tFim = 0, ult = 0, est = [], fora = 0, contra = 0;
// caminho reserva para onde o navegador não deixa carregar o processador de áudio
let Classe = null;
const reserva = ctx => new Promise((ok, no) => { if (Classe) return ok(); window.sampleRate = ctx.sampleRate; window.AudioWorkletProcessor = class { constructor() { this.port = { postMessage: ouvir }; } }; window.registerProcessor = (n, c) => { Classe = c; }; const s = document.createElement('script'); if (window.EMBUTIDO) { s.textContent = document.getElementById('worklet').textContent; document.head.append(s); return ok(); } s.src = 'js/ouvido-worklet.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
function porBlocos(ctx) { const p = new Classe(), n = ctx.createScriptProcessor(1024, 1, 1); n.onaudioprocess = e => { window.currentTime = ctx.currentTime - 1024 / ctx.sampleRate; p.process([[e.inputBuffer.getChannelData(0)]]); }; return n; }
async function ligarDentro(ctx, aqui) {   // som interno: o Chrome abre a janela dele e a pessoa escolhe a aba da música ou o sistema
  const s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 1, width: 320 }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false }, ...(aqui ? { preferCurrentTab: true, selfBrowserSurface: 'include', systemAudio: 'exclude', surfaceSwitching: 'exclude' } : { systemAudio: 'include', windowAudio: 'system', selfBrowserSurface: 'exclude', surfaceSwitching: 'include' }) });
  if (!s.getAudioTracks().length) { s.getTracks().forEach(t => t.stop()); throw Object.assign(new Error('sem som'), { name: 'SemSom' }); }
  s.getAudioTracks()[0].onended = () => { if (st === s) { desligar(); dispatchEvent(new Event('som-acabou')); } }; await ligar(ctx, null, s); O.aqui = !!aqui;   // aqui = o tocador está dentro do próprio jogo: um pedido só do Chrome, sem lista
}
const atraso = () => O.dentro ? .02 - (O.ctx?.outputLatency || .02) - O.fino / 1000 : .02;       // por dentro o som chega ao jogo antes de sair na caixa
function ajustar(ms) { O.fino = Math.max(-300, Math.min(600, O.fino + ms)); if (O.travado) O.inicio += ms / 1000; }
async function ligar(ctx, id, interno) {
  desligar(); O.ctx = ctx; if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NotFoundError' });
  O.dentro = !!interno; st = interno || await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, ...(id ? { deviceId: { exact: id } } : {}) } });
  if (!ctx.temOuvido) { try { if (O.semWorklet) throw 0; await ctx.audioWorklet.addModule(window.EMBUTIDO ? 'data:text/javascript;charset=utf-8,' + encodeURIComponent(document.getElementById('worklet').textContent) : 'js/ouvido-worklet.js'); ctx.temOuvido = 'w'; } catch (e) { console.warn('worklet', e); await reserva(ctx); ctx.temOuvido = 's'; } }
  fonte = ctx.createMediaStreamSource(st); no = ctx.temOuvido === 'w' ? new AudioWorkletNode(ctx, 'ouvido', { numberOfOutputs: 1 }) : porBlocos(ctx); fonte.connect(no); const mudo = ctx.createGain(); mudo.gain.value = 0; no.connect(mudo).connect(ctx.destination); if (no.port) no.port.onmessage = e => ouvir(e.data);
  O.on = true; reset(0, true);
}
function reset(bpm, novo) { ult = -9; at = []; gr = []; est = []; fora = 0; O.travado = false; O.bpm = 0; O.dica = bpm || 0; O.pico = 0; O.silencio = 0; O.quadros = 0; O.pular = novo ? 80 : 0; }
function desligar() { st?.getTracks().forEach(t => t.stop()); try { fonte?.disconnect(); no?.disconnect(); } catch (e) {} st = no = fonte = null; O.on = false; O.dentro = false; O.aqui = false; O.travado = false; }
async function trocar() { const l = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.deviceId !== 'default' && d.deviceId !== 'communications'); if (!l.length) return ''; const a = st?.getAudioTracks()[0].getSettings().deviceId, d = l[(l.findIndex(x => x.deviceId === a) + 1) % l.length]; await ligar(O.ctx, d.deviceId); return d.label; }
const beat = t => (t - O.inicio) * O.bpm / 60;
function ouvir({ t, d }) {
  for (let i = 0; i < d.length; i += 3) { if (O.pular > 0) { O.pular--; continue; } at.push(d[i]); gr.push(d[i + 1]); const n = d[i + 2]; O.nivel += (n - O.nivel) * (n > O.nivel ? .5 : .06); O.pico = Math.max(O.pico * .9999, O.nivel); O.quadros++; if (O.nivel < Math.max(.0006, O.pico * .09)) O.silencio += 1 / FPS; else O.silencio = 0; }
  if (at.length > JAN) { at.splice(0, at.length - JAN); gr.splice(0, gr.length - JAN); } tFim = t;
  if (t - ult > .4 && at.length > 4.5 * FPS) { ult = t; estimar(); }
}
// estalo isolado (palma, porta) não pode valer mais que a batida
const aparar = v => { let m = 0; for (const x of v) m += x; m = m / v.length * 5 + 1e-6; return v.map(x => Math.min(x, m)); };
function estimar() {
  if (O.silencio > .6 || (!O.travado && O.nivel < .0012)) { est = []; return; }
  const on = aparar(at), gv = aparar(gr), t0 = tFim - at.length / FPS - atraso(), livre = Musicas.achar(on, gv, FPS), perto = O.travado ? Musicas.achar(on, gv, FPS, O.bpm) : O.dica && est.length < 6 ? Musicas.achar(on, gv, FPS, O.dica) : null, r = perto && perto.forca > livre.forca * .8 ? perto : livre; O.forca = r.forca; O.per = r.per;
  if (!O.travado) {
    est.push(r); if (est.length > 4) est.shift(); const m = r.bpm, ok = est.length >= 3 && est.slice(-3).every(e => Math.abs(e.bpm - m) < 1.6 && e.forca > 1.7) && est.slice(-3).reduce((s, e) => s + e.per, 0) / 3 > (O.quadros > 1600 ? .14 : .22);
    if (ok) { O.bpm = est.slice(-3).reduce((s, e) => s + e.bpm, 0) / 3; O.inicio = t0 + r.inicio; O.travado = true; O.desde = tFim; fora = 0; } return;
  }
  // já travado: corrige a fase aos poucos e o andamento bem devagar; barulho de gente pulando não derruba
  if (Math.abs(livre.bpm - O.bpm) > 4 && Math.abs(livre.bpm / O.bpm - 2) > .06 && Math.abs(livre.bpm / O.bpm - .5) > .03 && livre.forca > perto.forca * 1.25 && livre.forca > 1.9) { if (++fora > 7) { const b = Math.floor(beat(tFim) / 4) * 4; O.bpm = livre.bpm; const L = 240 / O.bpm, base = t0 + livre.inicio; O.inicio = base + Math.round((tFim - base) / L) * L - b * 60 / O.bpm; fora = 0; } return; } fora = Math.max(0, fora - 1);
  if (perto.forca < 1.45) return; const L = 60 / perto.bpm, tb = t0 + perto.f0 + Math.floor((at.length / FPS - perto.f0) / L) * L; let e = beat(tb); e -= Math.round(e); const novo = tFim - O.desde < 8; if (Math.abs(e) > (novo ? .3 : .17)) { if (++contra > 9) { O.inicio += e * 60 / O.bpm; contra = 0; } return; } contra = Math.max(0, contra - 2); // travou no contratempo: se insistir, vira
  const bAgora = beat(tFim) - e * (novo ? .5 : .15), lim = novo ? .8 : .12; O.bpm += Math.max(-lim, Math.min(lim, (perto.bpm - O.bpm) * (novo ? .5 : .15))); O.inicio = tFim - bAgora * 60 / O.bpm;
}
function mexer(f) { const b = beat(tFim); O.bpm = Math.max(50, Math.min(200, O.bpm * f)); O.inicio = tFim - Math.round(b * f) * 60 / O.bpm - (b - Math.round(b)) * 60 / O.bpm; }
window.Ouvido = Object.assign(O, { ligar, ligarDentro, ajustar, desligar, trocar, reset, beat, mexer, ouvir });
}
