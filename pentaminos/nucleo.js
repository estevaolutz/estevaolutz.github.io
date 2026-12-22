/* Pentaminós de Titanita — núcleo sem tela: peças, tabuleiros, solucionador.
   Roda no navegador (window.Pento), em Web Worker (dicas) e no Node (testes). */
(function (raiz) {
'use strict';

const SHAPES = {
  F: [[0,1],[0,2],[1,0],[1,1],[2,1]], I: [[0,0],[1,0],[2,0],[3,0],[4,0]], L: [[0,0],[1,0],[2,0],[3,0],[3,1]],
  N: [[0,1],[1,1],[2,0],[2,1],[3,0]], P: [[0,0],[0,1],[1,0],[1,1],[2,0]], T: [[0,0],[0,1],[0,2],[1,1],[2,1]],
  U: [[0,0],[0,2],[1,0],[1,1],[1,2]], V: [[0,0],[1,0],[2,0],[2,1],[2,2]], W: [[0,0],[1,0],[1,1],[2,1],[2,2]],
  X: [[0,1],[1,0],[1,1],[1,2],[2,1]], Y: [[0,1],[1,0],[1,1],[2,1],[3,1]], Z: [[0,0],[0,1],[1,1],[2,1],[2,2]]
};
const IDS = Object.keys(SHAPES);

// Mesma convenção da primeira versão do jogo (os jogos salvos dependem dela).
function transform(cells, rot, flip) {
  let c = cells.map(([r, q]) => [r, flip ? -q : q]);
  for (let i = 0; i < rot; i++) c = c.map(([r, q]) => [q, -r]);
  const mr = Math.min(...c.map(x => x[0])), mc = Math.min(...c.map(x => x[1]));
  return c.map(([r, q]) => [r - mr, q - mc]);
}
const chave = cells => cells.map(x => x[0] * 8 + x[1]).sort((a, b) => a - b).join(',');

// Orientações distintas de cada peça: [{rot, flip, cells, k}]
const ORI = {};
const ORI_DE = {};   // id -> { chave das células -> {rot, flip} }
for (const id of IDS) {
  ORI[id] = []; ORI_DE[id] = {};
  for (let f = 0; f < 2; f++) for (let r = 0; r < 4; r++) {
    const cells = transform(SHAPES[id], r, !!f), k = chave(cells);
    if (ORI_DE[id][k]) continue;
    ORI_DE[id][k] = { rot: r, flip: !!f };
    ORI[id].push({ rot: r, flip: !!f, cells, k });
  }
}
// (rot, flip) que desenha exatamente estas células (já encostadas em 0,0), ou null
function orientacaoDe(id, cells) {
  const mr = Math.min(...cells.map(x => x[0])), mc = Math.min(...cells.map(x => x[1]));
  return ORI_DE[id][chave(cells.map(([r, c]) => [r - mr, c - mc]))] || null;
}

/* ---------- tabuleiros ----------
   mapa: linhas de texto, '#' = casa, qualquer outra coisa = fora. */
function ret(h, w) { return Array.from({ length: h }, () => '#'.repeat(w)); }
const TODAS = IDS.join('');

const CAPITULOS = [
  { id: 'c1', nome: 'Primeiros cristais', sub: 'Titã · poucas peças, caixas pequenas' },
  { id: 'c2', nome: 'A bordo da Sirius', sub: 'A caminho da Terra · caixas médias' },
  { id: 'c3', nome: 'A caixa da avó', sub: 'Os quatro retângulos das doze peças' },
  { id: 'c4', nome: 'Formas de Saturno', sub: 'As doze peças fora do retângulo' }
];

const NIVEIS = [
  // --- Primeiros cristais ---
  { id: 'a1', cap: 'c1', nome: 'Três cristais', mapa: ret(3, 5), pecas: 'LPV', total: 1,
    txt: 'Três peças, uma caixa de 3 × 5. Para pegar o jeito de girar e espelhar.' },
  { id: 'a2', cap: 'c1', nome: 'Quatro por cinco', mapa: ret(4, 5), pecas: 'LPVY', total: 3 },
  { id: 'a3', cap: 'c1', nome: 'O quadrado', mapa: ret(5, 5), pecas: 'ILPTV', total: 8 },
  { id: 'a4', cap: 'c1', nome: 'Meia dúzia', mapa: ret(5, 6), pecas: 'ILUVYZ', total: 7 },
  { id: 'a5', cap: 'c1', nome: 'Três de altura', mapa: ret(3, 10), pecas: 'LNPUVY', total: 9,
    txt: 'Caixa estreita: aqui começa o gosto pelo 3 × 20 da avó.' },
  { id: 'a6', cap: 'c1', nome: 'Sete peças', mapa: ret(5, 7), pecas: 'ILNPUWY', total: 12 },
  // --- A bordo da Sirius ---
  { id: 'b1', cap: 'c2', nome: 'Camarote', mapa: ret(5, 8), pecas: 'ILPUVWYZ', total: 29 },
  { id: 'b2', cap: 'c2', nome: 'Corredor', mapa: ret(4, 10), pecas: 'FILNPUVX', total: 11,
    txt: 'Entram o F e o X, as duas peças mais teimosas.' },
  { id: 'b3', cap: 'c2', nome: 'Escotilha', mapa: ret(5, 9), pecas: 'FLNPTVWYZ', total: 31 },
  { id: 'b4', cap: 'c2', nome: 'Passadiço', mapa: ret(3, 15), pecas: 'ILNPTUVWY', total: 11 },
  { id: 'b5', cap: 'c2', nome: 'Convés', mapa: ret(5, 10), pecas: 'ILNPTUWXYZ', total: 36 },
  { id: 'b6', cap: 'c2', nome: 'Ponte de comando', mapa: ret(5, 11), pecas: 'FILNPTVWXYZ', total: 185,
    txt: 'Onze peças. Falta uma para a caixa da avó.' },
  // --- A caixa da avó ---
  { id: '6x10', cap: 'c3', nome: 'A caixa 6 × 10', mapa: ret(6, 10), pecas: TODAS, total: 2339,
    txt: 'A caixa que Duncan Makenzie ganha da avó em <i>Terra Imperial</i>.', fim: 'Clarke levou um mês para fechar esta caixa pela primeira vez.' },
  { id: '5x12', cap: 'c3', nome: 'Retângulo 5 × 12', mapa: ret(5, 12), pecas: TODAS, total: 1010 },
  { id: '4x15', cap: 'c3', nome: 'Retângulo 4 × 15', mapa: ret(4, 15), pecas: TODAS, total: 368 },
  { id: '3x20', cap: 'c3', nome: 'O desafio da avó: 3 × 20', mapa: ret(3, 20), pecas: TODAS, total: 2,
    txt: '“Existem apenas duas soluções.” Quem acha uma, acha a outra.', fim: 'A outra solução difere só por um bloco central de sete peças, girado meia-volta.' },
  // --- Formas de Saturno ---
  { id: 'cantos', cap: 'c4', nome: 'Cantos cortados', mapa: ['.######.', '########', '########', '########', '########', '########', '########', '.######.'], pecas: TODAS, total: 2170 },
  { id: 'tita', cap: 'c4', nome: 'Titã', mapa: ['..####..', '.######.', '########', '########', '########', '########', '########', '.######.', '..####..'], pecas: TODAS, total: 1595,
    txt: 'O disco da maior lua de Saturno.' },
  { id: 'escotilhas', cap: 'c4', nome: 'Três escotilhas', mapa: ['#########', '#########', '#########', '##.#.#.##', '#########', '#########', '#########'], pecas: TODAS, total: 275 },
  { id: 'piramide', cap: 'c4', nome: 'Pirâmide', mapa: ['.....#####.....', '....#######....', '...#########...', '..###########..', '.#############.', '###############'], pecas: TODAS, total: 142 },
  { id: '8x8', cap: 'c4', nome: 'Quadrado com janela', mapa: ['########', '########', '########', '###..###', '###..###', '########', '########', '########'], pecas: TODAS, total: 65,
    txt: 'O 8 × 8 com a janela no meio: resolvido por computador por Dana Scott, em 1958.' },
  { id: 'saturno', cap: 'c4', nome: 'Saturno', mapa: ['....####....', '...######...', '..########..', '############', '############', '..########..', '...######...', '....####....'], pecas: TODAS, total: 37,
    txt: 'O planeta e os anéis, vistos de Titã.' },
  { id: 'cruz', cap: 'c4', nome: 'Cruz', mapa: ['....####....', '....####....', '....####....', '############', '############', '############', '....####....', '....####....', '....####....'], pecas: TODAS, total: 24 },
  { id: 'portal', cap: 'c4', nome: 'Portal', mapa: ['##########', '##########', '##########', '###....###', '###....###', '###....###', '###....###', '###....###'], pecas: TODAS, total: 22 }
];

function preparaNivel(n) {
  const h = n.mapa.length, w = Math.max(...n.mapa.map(l => l.length));
  const casas = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (n.mapa[r][c] === '#') casas.push([r, c]);
  n.h = h; n.w = w; n.casas = casas; n.ids = n.pecas.split('');
  return n;
}
NIVEIS.forEach(preparaNivel);
const NIVEL = {}; NIVEIS.forEach(n => NIVEL[n.id] = n);

/* ---------- solucionador ----------
   Casas numeradas ao longo do lado curto; cada jogada cobre a primeira casa livre.
   Ocupação em dois inteiros de 32 bits (até 64 casas). */
function montaBusca(h, w, casas, ids) {
  const deitado = w > h;
  const ordem = casas.slice().sort((a, b) => deitado ? (a[1] - b[1] || a[0] - b[0]) : (a[0] - b[0] || a[1] - b[1]));
  const idx = new Map(); ordem.forEach(([r, c], i) => idx.set(r * 64 + c, i));
  const N = ordem.length;
  const porPrimeira = Array.from({ length: N }, () => []);
  ids.forEach((id, pi) => {
    for (const o of ORI[id]) {
      for (const [r0, c0] of ordem) {
        // encaixa a 1ª célula da orientação em cada casa: gera todas as posições
        const dr = r0 - o.cells[0][0], dc = c0 - o.cells[0][1];
        let lo = 0, hi = 0, min = 99, ok = true;
        for (const [a, b] of o.cells) {
          const i = idx.get((dr + a) * 64 + (dc + b));
          if (i === undefined || dr + a < 0 || dc + b < 0) { ok = false; break; }
          if (i < 32) lo |= (1 << i); else hi |= (1 << (i - 32));
          if (i < min) min = i;
        }
        if (ok) porPrimeira[min].push({ pi, id, rot: o.rot, flip: o.flip, pos: [dr, dc], lo, hi });
      }
    }
  });
  // vizinhas de cada casa (para a poda por ilhas)
  const viz = ordem.map(([r, c]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => idx.get((r + a) * 64 + c + b)).filter(i => i !== undefined && r + 0 >= 0));
  return { N, ordem, idx, porPrimeira, viz };
}

/* resolve({h,w,casas,ids, postas:[{id,rot,flip,pos}], max, embaralha, limite})
   -> {n, sols:[ [{id,rot,flip,pos}...] ], estouro}
   postas = peças já no tabuleiro (ficam onde estão). max = quantas soluções guardar/contar (Infinity conta todas;
   com guarda=false só conta). */
function resolve(op) {
  const postas = op.postas || [];
  const fixas = new Set(postas.map(p => p.id));
  const livres = op.ids.filter(id => !fixas.has(id));
  const B = montaBusca(op.h, op.w, op.casas, livres);
  let lo = 0, hi = 0;
  for (const p of postas) for (const [a, b] of transform(SHAPES[p.id], p.rot, p.flip)) {
    const i = B.idx.get((p.pos[0] + a) * 64 + (p.pos[1] + b));
    if (i === undefined) return { n: 0, sols: [], invalido: true };
    if (i < 32) { if (lo & (1 << i)) return { n: 0, sols: [], invalido: true }; lo |= (1 << i); }
    else { if (hi & (1 << (i - 32))) return { n: 0, sols: [], invalido: true }; hi |= (1 << (i - 32)); }
  }
  if (op.embaralha) for (const l of B.porPrimeira) for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1)); const t = l[i]; l[i] = l[j]; l[j] = t;
  }
  const max = op.max || 1, guarda = op.guarda !== false, limite = op.limite || Infinity;
  const usada = new Uint8Array(livres.length), pilha = [], sols = [];
  let n = 0, nos = 0, estouro = false, faltam = livres.length;
  const N = B.N, PP = B.porPrimeira, VIZ = B.viz, visto = new Uint8Array(N), fila = new Int32Array(N);
  // poda: toda ilha de casas livres precisa ter um múltiplo de 5 casas
  function ilhasOk() {
    for (let i = 0; i < N; i++) visto[i] = i < 32 ? (lo >>> i) & 1 : (hi >>> (i - 32)) & 1;
    for (let i = 0; i < N; i++) {
      if (visto[i]) continue;
      let n = 0, fim = 0; fila[fim++] = i; visto[i] = 1;
      while (fim) { const k = fila[--fim]; n++; const v = VIZ[k]; for (let j = 0; j < v.length; j++) if (!visto[v[j]]) { visto[v[j]] = 1; fila[fim++] = v[j]; } }
      if (n % 5) return false;
    }
    return true;
  }
  function vai(de) {
    if (faltam === 0) { n++; if (guarda) sols.push(pilha.map(p => ({ id: p.id, rot: p.rot, flip: p.flip, pos: p.pos }))); return n >= max; }
    let i = de;
    while (i < N && (i < 32 ? (lo >>> i) & 1 : (hi >>> (i - 32)) & 1)) i++;
    if (i >= N) return false;
    if (++nos > limite) { estouro = true; return true; }
    const lista = PP[i];
    for (let k = 0; k < lista.length; k++) {
      const p = lista[k];
      if (usada[p.pi] || (lo & p.lo) || (hi & p.hi)) continue;
      usada[p.pi] = 1; lo |= p.lo; hi |= p.hi; pilha.push(p); faltam--;
      const fim = (faltam >= 3 && !ilhasOk()) ? false : vai(i + 1);
      faltam++; pilha.pop(); lo ^= p.lo; hi ^= p.hi; usada[p.pi] = 0;
      if (fim) return true;
    }
    return false;
  }
  // nº de casas livres tem de bater com as peças livres
  let ocup = 0; for (let i = 0; i < N; i++) if (i < 32 ? (lo >>> i) & 1 : (hi >>> (i - 32)) & 1) ocup++;
  if (N - ocup !== livres.length * 5) return { n: 0, sols: [], invalido: true };
  if (ilhasOk()) vai(0);
  return { n, sols, estouro, nos };
}

/* Dica: acha uma solução que respeite as peças postas; se não existir, tira as últimas postas
   (da mais recente para a mais antiga) até existir. -> {ok, sol, tirar:[ids]} */
function dica(op) {
  const postas = op.postas.slice();
  const tirar = [];
  for (;;) {
    const r = resolve({ h: op.h, w: op.w, casas: op.casas, ids: op.ids, postas, max: 1, embaralha: true, limite: op.limite || 3e7 });
    if (r.estouro) return { ok: false, estouro: true };
    if (r.n) return { ok: true, sol: r.sols[0], tirar };
    if (!postas.length) return { ok: false };
    tirar.push(postas.pop().id);
  }
}

// Forma canônica de uma arrumação completa (mesmo formato da 1ª versão: linhas unidas por '/').
// grade: matriz h×w com a letra da peça ou '.'
function canonica(grade) {
  const T = x => x[0].map((_, c) => x.map(r => r[c]));
  const g = grade;
  const vars = [g, g.map(r => [...r].reverse()), [...g].reverse(), [...g].reverse().map(r => [...r].reverse())];
  if (g.length === g[0].length) vars.push(...vars.map(T));
  return vars.map(v => v.map(r => r.join('')).join('/')).sort()[0];
}
function gradeDe(h, w, postas) {
  const g = Array.from({ length: h }, () => Array(w).fill('.'));
  for (const p of postas) for (const [a, b] of transform(SHAPES[p.id], p.rot, p.flip)) g[p.pos[0] + a][p.pos[1] + b] = p.id;
  return g;
}

const api = { SHAPES, IDS, ORI, transform, orientacaoDe, CAPITULOS, NIVEIS, NIVEL, preparaNivel, ret, resolve, dica, canonica, gradeDe };

if (typeof module !== 'undefined' && module.exports) module.exports = api;
else if (typeof importScripts === 'function' && typeof window === 'undefined') {
  // Web Worker: {tipo:'dica'|'resolve', ...}
  raiz.onmessage = e => {
    const d = e.data;
    try { raiz.postMessage(d.tipo === 'dica' ? dica(d) : resolve(d)); }
    catch (err) { raiz.postMessage({ ok: false, erro: String(err) }); }
  };
} else raiz.Pento = api;
})(typeof self !== 'undefined' ? self : this);
