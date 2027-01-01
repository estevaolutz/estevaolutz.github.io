/* Câmera + reconhecimento do corpo (MediaPipe Pose). Cada dançarino tem um leitor próprio, que olha só para um recorte
   da imagem em volta do lugar dele: o modo de várias pessoas do MediaPipe perde gente quando há 2 ou mais na sala.
   Cada pessoa vira uma lista de amostras {t, ang[9], vis[9], pts, vel}; os ângulos seguem a convenção de passos.js, já espelhados. */
{
const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', MODELOS = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/';
const cam = { video: null, on: false, pronto: false, carregando: false, erro: '', slots: [], n: 0, ms: 0, relogio: () => performance.now() / 1000, corpos: 0 };
let olhos = [], fabrica = null, vez = 0, tsAnt = -1;
const existe = async u => { try { const r = await fetch(u); return r.ok ? r : null; } catch (e) { return null; } };
const deB64 = async u => { const e = window.EMBUTIDO?.[u]; let d = e && document.getElementById(e)?.textContent; if (!d) { const r = await existe(u); if (!r) return null; d = (await r.json()).dados; } const b = atob(d.trim()); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };

async function abrir() {
  if (cam.on) return;
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('sem câmera'), { name: 'NotFoundError' });
  let st = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: false });
  try { // prefere a Logitech quando ela está ligada
    const logi = (await navigator.mediaDevices.enumerateDevices()).find(d => d.kind === 'videoinput' && /logi|brio|streamcam|c9\d\d|c6\d\d/i.test(d.label));
    if (logi && logi.deviceId !== st.getVideoTracks()[0].getSettings().deviceId) { const s2 = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: logi.deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } } }); st.getTracks().forEach(t => t.stop()); st = s2; }
  } catch (e) {}
  cam.video.srcObject = st; await cam.video.play(); cam.on = true;
}
async function trocar() {
  const l = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); if (l.length < 2) return l.length;
  const st = cam.video.srcObject, at = st.getVideoTracks()[0].getSettings().deviceId, i = l.findIndex(d => d.deviceId === at);
  st.getTracks().forEach(t => t.stop()); cam.video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: l[(i + 1) % l.length].deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } } }); await cam.video.play(); return l.length;
}
function fechar() { cam.video.srcObject?.getTracks().forEach(t => t.stop()); cam.video.srcObject = null; cam.on = false; }

async function carregar(aviso = () => {}) {
  if (cam.pronto || cam.carregando) return; cam.carregando = true; cam.erro = '';
  try {
    aviso('Carregando o olho do jogo…');
    const mod = await import(CDN + '/vision_bundle.mjs');
    const leve = navigator.maxTouchPoints > 0;
    // arquivos ao lado da página primeiro (funciona sem buscar fora); senão, a internet
    const [w, m] = await Promise.all([deB64('mediapipe/motor.json'), deB64('mediapipe/corpo.json')]);
    const js = CDN + '/wasm/vision_wasm_internal.js';
    const cria = async (delegate) => {
      const files = { wasmLoaderPath: js, wasmBinaryPath: CDN + '/wasm/vision_wasm_internal.wasm' };
      if (w) { // entrega o motor já baixado
        self.ModuleFactory = undefined; await new Promise((ok, no) => { const s = document.createElement('script'); s.src = js; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = no; document.head.append(s); });
        const orig = self.ModuleFactory; self.ModuleFactory = a => { a.wasmBinary = w.slice().buffer; return orig(a); }; files.wasmLoaderPath = '';
      }
      const base = m ? { modelAssetBuffer: m.slice() } : { modelAssetPath: MODELOS + (leve ? 'pose_landmarker_lite/float16/1/pose_landmarker_lite.task' : 'pose_landmarker_full/float16/1/pose_landmarker_full.task') };
      return mod.PoseLandmarker.createFromOptions(files, { baseOptions: { ...base, delegate }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .4, minPosePresenceConfidence: .5, minTrackingConfidence: .5 });
    };
    try { olhos[0] = await cria('GPU'); fabrica = () => cria('GPU'); } catch (e) { console.warn('GPU', e); olhos[0] = await cria('CPU'); fabrica = () => cria('CPU'); }
    await completar();
    cam.pronto = true;
  } catch (e) { console.warn(e); cam.erro = 'Não consegui carregar o reconhecimento de corpo.'; throw e; } finally { cam.carregando = false; }
}

async function completar() { while (fabrica && olhos.length < cam.n) olhos.push(await fabrica()); }

const ang = (a, b, lado, asp) => Math.atan2((b.x - a.x) * asp * lado, b.y - a.y) / Math.PI * 180;
function medir(lm, asp) {        // 33 pontos -> ângulos (lado D da tela espelhada = lado direito da pessoa)
  const A = (i, j, l) => ang(lm[i], lm[j], l, asp), v = (...i) => Math.min(...i.map(k => lm[k].visibility ?? 1));
  const om = { x: (lm[11].x + lm[12].x) / 2, y: (lm[11].y + lm[12].y) / 2 }, qu = { x: (lm[23].x + lm[24].x) / 2, y: (lm[23].y + lm[24].y) / 2 };
  return { ang: [A(12, 14, -1), A(14, 16, -1), A(11, 13, 1), A(13, 15, 1), A(24, 26, -1), A(26, 28, -1), A(23, 25, 1), A(25, 27, 1), Math.atan2(-(om.x - qu.x) * asp, qu.y - om.y) / Math.PI * 180],
    vis: [v(12, 14), v(14, 16), v(11, 13), v(13, 15), v(24, 26), v(26, 28), v(23, 25), v(25, 27), v(11, 12, 23, 24)], c: { x: 1 - qu.x, y: qu.y }, tam: Math.hypot((om.x - qu.x) * asp, om.y - qu.y) };
}
function vagas(n) { cam.n = n; cam.slots = Array.from({ length: n }, (_, i) => ({ x: (i + .5) / n, casa: (i + .5) / n, amostras: [], visto: -9, tela: document.createElement('canvas'), achado: null })); return completar(); }
let ultimoVideo = -1;
function recorte(s) {           // faixa da imagem (já em 0..1 da câmera crua, que não é espelhada)
  const larg = Math.min(1, cam.n === 1 ? 1 : 1.45 / cam.n), perto = cam.relogio() - s.visto < 1, alvo = perto ? Math.max(s.casa - .6 / cam.n, Math.min(s.casa + .6 / cam.n, s.x)) : s.casa;
  s.foco = s.foco === undefined ? alvo : s.foco + (alvo - s.foco) * .15; return [Math.max(0, Math.min(1 - larg, 1 - s.foco - larg / 2)), larg];
}
function quadro() {
  const v = cam.video; if (!olhos.length || !cam.on || v.readyState < 2 || v.currentTime === ultimoVideo) return; ultimoVideo = v.currentTime;
  const asp = v.videoWidth / v.videoHeight, n = Math.min(cam.n, olhos.length), porQuadro = cam.ms * n > 26 ? Math.max(1, Math.min(n, Math.floor(26 / cam.ms))) : n, t = cam.relogio();
  for (let k = 0; k < porQuadro; k++) {
    const i = vez++ % n, s = cam.slots[i], [x0, larg] = recorte(s), H = 480, W = Math.round(H * asp * larg), c = s.tela; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d'); g.drawImage(v, x0 * v.videoWidth, 0, larg * v.videoWidth, v.videoHeight, 0, 0, W, H);
    // enquanto o dono da faixa não aparece, tapa os vizinhos para o leitor não grudar neles
    if (n > 1 && t - s.visto > .5) { const a = (1 - s.casa - .5 / cam.n - x0) / larg * W, b = (1 - s.casa + .5 / cam.n - x0) / larg * W; g.fillStyle = '#777'; g.fillRect(0, 0, a, H); g.fillRect(b, 0, W - b, H); }
    const t0 = performance.now(); let r; try { r = olhos[i].detectForVideo(c, tsAnt = Math.max(tsAnt + 1, t0)); } catch (e) { continue; }
    cam.ms = cam.ms * .9 + (performance.now() - t0) * .1; const lm = r.landmarks?.[0]; s.achado = lm ? { t, lm: lm.map(p => ({ x: x0 + p.x * larg, y: p.y, z: p.z, visibility: p.visibility })) } : null; s.novo = true;
  }
  registrar(asp, t);
}
function registrar(asp, t) {
  const ps = cam.slots.map((s, i) => { if (!s.achado || t - s.achado.t > .25) return null; const m = medir(s.achado.lm, asp); return m.tam > .035 && Math.abs(m.c.x - s.casa) < (cam.n === 1 ? .6 : .95 / cam.n) ? { ...m, lm: s.achado.lm, i } : null; });
  // dois leitores na mesma pessoa: fica com quem está na própria faixa
  for (const a of ps) for (const b of ps) if (a && b && a.i < b.i && ps[a.i] && ps[b.i] && Math.hypot((a.c.x - b.c.x) * asp, a.c.y - b.c.y) < .4 * Math.max(a.tam, b.tam)) { const pior = Math.abs(a.c.x - cam.slots[a.i].casa) > Math.abs(b.c.x - cam.slots[b.i].casa) ? a : b; ps[pior.i] = null; cam.slots[pior.i].achado = null; cam.slots[pior.i].x = cam.slots[pior.i].casa; cam.slots[pior.i].visto = -9; }
  cam.corpos = ps.filter(Boolean).length;
  cam.slots.forEach((s, i) => { const p = ps[i]; if (!p || !s.novo) return; s.novo = false;
    const u = s.amostras.at(-1); let vel = 0;
    if (u && t > u.t && t - u.t < .4) { let sm = 0, n = 0; for (const k of [0, 11, 12, 15, 16, 25, 26]) if ((p.lm[k].visibility ?? 1) > .5) { sm += Math.hypot((p.lm[k].x - u.lm[k].x) * asp, p.lm[k].y - u.lm[k].y); n++; } vel = n ? sm / n / p.tam / (t - u.t) : 0; vel = u.vel * .5 + vel * .5; }
    s.amostras.push({ t, lm: p.lm, ang: p.ang, vis: p.vis, c: p.c, tam: p.tam, vel }); if (s.amostras.length > 150) s.amostras.splice(0, 30); s.x = p.c.x; s.visto = t; });
}
const LIG = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
function desenhar(g, x, y, w, h, cores, cobre) { // vídeo espelhado com o esqueleto de cada um
  const v = cam.video; g.save(); g.beginPath(); g.roundRect(x, y, w, h, 14); g.clip(); g.fillStyle = '#000'; g.fillRect(x, y, w, h);
  const vw = v.videoWidth || 16, vh = v.videoHeight || 9, e = (cobre ? Math.max : Math.min)(w / vw, h / vh), W = vw * e, H = vh * e, ox = x + (w - W) / 2, oy = y + (h - H) / 2;
  if (cam.on) { g.save(); g.translate(ox + W, oy); g.scale(-1, 1); g.drawImage(v, 0, 0, W, H); g.restore(); }
  const t = cam.relogio(); cam.slots.forEach((s, i) => { const a = s.amostras.at(-1); if (!a || t - s.visto > .5) return; g.strokeStyle = g.fillStyle = cores[i]; g.lineCap = 'round'; g.lineWidth = Math.max(3, h * .014);
    const P = k => [ox + (1 - a.lm[k].x) * W, oy + a.lm[k].y * H]; for (const [p, q] of LIG) if ((a.lm[p].visibility ?? 1) > .5 && (a.lm[q].visibility ?? 1) > .5) { g.beginPath(); g.moveTo(...P(p)); g.lineTo(...P(q)); g.stroke(); } });
  g.restore();
}
const maoNoAlto = s => { const a = s.amostras.at(-1); return !!a && cam.relogio() - s.visto < .4 && [[16, 12], [15, 11]].some(([m, o]) => a.lm[m].visibility > .5 && a.lm[m].y < a.lm[0].y - a.tam * .25 && a.lm[o].visibility > .5); };
window.Camera = Object.assign(cam, { abrir, trocar, fechar, carregar, vagas, quadro, desenhar, maoNoAlto, medir });
}
