// Substituto do vision_bundle.mjs do MediaPipe só para tirar miniaturas das obras de mãos
// (tools/miniaturas_maos.py). Em vez de detectar, devolve um corpo e duas mãos sintéticos que se
// movem devagar (lissajous), abrem e fecham e fazem pinças — o bastante para as obras reagirem.
// Não é usado pelo site.
const T0 = performance.now();
const t = () => (performance.now() - T0) / 1000;

export const FilesetResolver = { forVisionTasks: async () => ({}) };

// globalThis.MAOS_CFG (posto pelo tools/miniaturas_maos.py --cfg) muda onde as mãos ficam:
// { d: [x, y], e: [x, y], amp: [ax, ay], nenhuma: true (nenhuma mão: a obra carrega e o mouse toca) } — d = mão direita do performer, e = esquerda (coordenadas da imagem, 0–1)
const CFG = Object.assign({ d: [0.38, 0.42], e: [0.62, 0.42], amp: [0.12, 0.22] }, globalThis.MAOS_CFG || {});
function pos(lado, s) {   // lado 1 = mão direita do performer (lado esquerdo da imagem, vídeo não espelhado)
  const f = lado === 1 ? 1 : 1.37, ph = lado === 1 ? 0 : 2.1;
  const c = lado === 1 ? CFG.d : CFG.e;   // perto do centro: as miniaturas também aparecem recortadas em quadrado
  return {
    x: c[0] + CFG.amp[0] * Math.sin(s * 0.55 * f + ph),
    y: c[1] + CFG.amp[1] * Math.sin(s * 0.83 * f + ph * 1.7),
    abre: 0.5 + 0.5 * Math.sin(s * 0.9 * f + ph),
    pinca: Math.sin(s * 1.7 * f + ph) > 0.7
  };
}

function mao(lado, s) {
  const p = pos(lado, s), pts = [], sz = 0.11;
  const w = { x: p.x, y: p.y + sz * 0.9, z: 0 };
  pts.push(w);
  // 5 dedos: polegar (1-4), indicador (5-8), médio (9-12), anelar (13-16), mínimo (17-20)
  const ang = [-1.05, -0.35, -0.05, 0.25, 0.55].map(a => (lado === 1 ? -a : a));
  for (let d = 0; d < 5; d++) {
    const a = ang[d] - Math.PI / 2, base = d === 0 ? 0.35 : 0.75;
    const comp = (d === 0 ? 0.55 : d === 2 ? 0.95 : d === 4 ? 0.65 : 0.85) * (0.45 + 0.55 * p.abre);
    for (let k = 1; k <= 4; k++) {
      const r = sz * (base + (k / 4) * comp * (k === 1 ? 0 : 1));
      let x = w.x + Math.cos(a) * r, y = w.y + Math.sin(a) * r;
      pts.push({ x, y, z: 0 });
    }
  }
  if (p.pinca) { pts[8] = { ...pts[4] }; pts[7] = { x: (pts[7].x + pts[4].x) / 2, y: (pts[7].y + pts[4].y) / 2, z: 0 }; }
  return pts;
}

function corpo(s) {
  const L = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.2 }));
  const set = (i, x, y) => { L[i] = { x, y, z: 0, visibility: 0.98 }; };
  set(0, 0.5, 0.2); set(7, 0.45, 0.2); set(8, 0.55, 0.2); set(2, 0.47, 0.18); set(5, 0.53, 0.18);
  set(12, 0.4, 0.38); set(11, 0.6, 0.38); set(24, 0.43, 0.8); set(23, 0.57, 0.8);
  const d = pos(1, s), e = pos(2, s);
  set(14, (0.4 + d.x) / 2 - 0.03, (0.38 + d.y) / 2 + 0.08); set(13, (0.6 + e.x) / 2 + 0.03, (0.38 + e.y) / 2 + 0.08);
  set(16, d.x, d.y + 0.1); set(15, e.x, e.y + 0.1);
  [18, 20, 22].forEach(i => set(i, d.x, d.y)); [17, 19, 21].forEach(i => set(i, e.x, e.y));
  return L;
}

export class PoseLandmarker {
  static async createFromOptions() { return new PoseLandmarker(); }
  detectForVideo() { return { landmarks: [corpo(t())], worldLandmarks: [] }; }
  setOptions() {} close() {}
}
export class HandLandmarker {
  static async createFromOptions() { return new HandLandmarker(); }
  detectForVideo() {
    const s = t();
    if (CFG.nenhuma) return { landmarks: [], worldLandmarks: [], handedness: [], handednesses: [] };   // só carrega (o mouse toca)
    return { landmarks: [mao(1, s), mao(2, s)], worldLandmarks: [],
      handedness: [[{ categoryName: 'Left', score: 0.97 }], [{ categoryName: 'Right', score: 0.97 }]],
      handednesses: [[{ categoryName: 'Left', score: 0.97 }], [{ categoryName: 'Right', score: 0.97 }]] };
  }
  setOptions() {} close() {}
}
export class FaceLandmarker { static async createFromOptions() { return new FaceLandmarker(); } detectForVideo() { return { faceLandmarks: [] }; } close() {} }
export class GestureRecognizer { static async createFromOptions() { return new GestureRecognizer(); } recognizeForVideo() { return { landmarks: [], gestures: [], handedness: [] }; } close() {} }
