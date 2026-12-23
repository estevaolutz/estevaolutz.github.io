/* Setas Sonoras (EN: Arrowtone) — Lutz Lab
 * score.js: a partitura da trilha. Decide, passo a passo (semicolcheias), o que a banda de cada mundo toca.
 * Só regras puras (sem Web Audio): roda no Node, onde os testes conferem as regras do Estevão.
 *
 * Princípios: a nota da seta é a protagonista, então a banda fica abaixo dela em altura e volume, com pausas;
 * nada de som parado, nada de bumbo reto, nada infantil. O motivo muda uma nota a cada 4 compassos, a harmonia tem
 * forma A A B A (16 compassos) e o último compasso de cada 8 respira.
 *
 * Camadas (o tabuleiro esvaziando): 1 figura rarefeita + almofada de vez em quando · 2 figura inteira + baixo ·
 * 3 percussão · 4 contracanto em ciclo de outro tamanho (defasa contra o compasso) · 5 últimas setas: tensão.
 */
(function (SS) {
  'use strict';
  // Harmonia da parte B de cada mundo (a parte A é a de worlds.js). b = baixo, p = notas do acorde (semitons sobre a tônica).
  // Nas figuras: x forte, o fraco. No baixo: r fundamental, 5 quinta, 8 oitava, a = aproximação do próximo acorde.
  const BANDAS = {
    aurora: {
      B: [{ b: 5, p: [4, 9, 12, 14] }, { b: 4, p: [4, 7, 11, 14] }, { b: 2, p: [5, 9, 12, 14] }, { b: 7, p: [5, 7, 12, 14] }],
      fig: { i: 'feltro', g: 0.62, calmo: ['x.....x.........', 'x.......o..x....', '..x.....x.......'], ativo: ['x..o..x...o..x..', 'x.....o..x..o...', '..x..o..x.....o.'] },
      pad: { i: 'sopro', g: 0.15 }, baixo: { i: 'baixo', g: 0.6, p: ['r.........5.....', 'r.....r.........', 'r..........8..a.'] },
      perc: [{ i: 'bumbo', g: 0.4, p: ['x.........o.....', 'x......o........', 'x.............o.'] }, { i: 'aro', g: 0.16, p: ['....o........o..', '....o...........', '............o...'] }, { i: 'ganza', g: 0.13, p: ['..o...o...o...o.', '..o..oo...o..o..', '......o...o...oo'] }],
      contra: { i: 'pizz', g: 0.36, ciclo: 'x..o..o...', o: 0 }
    },
    mare: {
      B: [{ b: 3, p: [3, 7, 10, 14] }, { b: 5, p: [3, 5, 9, 12] }, { b: 2, p: [2, 5, 9, 12] }, { b: 7, p: [2, 7, 10, 14] }],
      fig: { i: 'harpa', g: 0.6, calmo: ['x..o..o.........', '....x..o..o.....', 'x..o........x..o'], ativo: ['x..o..o..x..o..o', 'x.o...x.o...x.o.', '..x..o..o..x..o.'] },
      pad: { i: 'sopro', g: 0.15 }, baixo: { i: 'baixo', g: 0.6, p: ['r.......5.......', 'r............5..', 'r.....8.......a.'] },
      perc: [{ i: 'gota', g: 0.2, p: ['...x......o.....', '.......x........', '.....o.......x..'] }, { i: 'ganza', g: 0.13, p: ['..o..o..o..o..o.', '...o..o....o..o.', '.o...o...o...o..'] }, { i: 'bumbo', g: 0.36, p: ['x...........o...', 'x...............', 'x.........o.....'] }],
      contra: { i: 'madeira', g: 0.32, ciclo: 'x..o...', o: 0 }
    },
    zen: {
      B: [{ b: 8, p: [0, 5, 8, 12] }, { b: 5, p: [1, 5, 8, 12] }, { b: 1, p: [1, 5, 8, 13] }, { b: 0, p: [0, 5, 7, 13] }],
      fig: { i: 'koto', g: 0.5, calmo: ['x..........o....', '....x...........', 'x.....oo........'], ativo: ['x.....oo....x...', '..x........o.o..', 'x...o.......x...'] },
      pad: { i: 'shaku', g: 0.26, uma: true }, baixo: { i: 'baixo', g: 0.5, p: ['r...............', '................', 'r.........5.....'] },
      perc: [{ i: 'taiko', g: 0.42, p: ['x...............', '..........o.....', 'x.....o.........', '................'] }, { i: 'bloco', g: 0.17, p: ['......x...o.....', '............x...', '....o..........o'] }, { i: 'bambu', g: 0.2, p: ['................', '..............x.', '................', '................'] }],
      contra: { i: 'rin', g: 0.24, ciclo: 'x............o.....', o: 0 }
    },
    blues: {
      B: [{ b: 5, p: [3, 9, 12, 15] }, { b: 5, p: [3, 5, 9, 14] }, { b: 0, p: [4, 7, 10, 14] }, { b: 7, p: [5, 11, 14, 15] }],
      fig: { i: 'wurli', g: 0.5, acorde: true, calmo: ['......x.........', '..x.......o.....', '..........x.....'], ativo: ['..x...o.........', '......x.....o...', '..x.......x...o.'] },
      pad: { i: 'orgao', g: 0.14 }, baixo: { i: 'contrabaixo', g: 0.68, p: ['r...5...8...a...', 'r.....5...r.....', 'r...8.....5...a.'] },
      perc: [{ i: 'vassoura', g: 0.2, p: ['....x.......x...', '....x.....o.x...', '..o.x.......x..o'] }, { i: 'prato', g: 0.12, p: ['x...x.o.x...x.o.', 'x.....o.x...x...', 'x...x.....o.x.o.'] }, { i: 'bumbo', g: 0.32, p: ['x.........o.....', 'o.....x.........', '..............o.'] }],
      contra: { i: 'mute', g: 0.36, ciclo: 'x..o.o....', o: 0 }
    },
    sertao: {
      B: [{ b: 2, p: [2, 6, 9, 12] }, { b: 10, p: [2, 6, 9, 14] }, { b: 9, p: [4, 7, 9, 12] }, { b: 0, p: [4, 7, 10, 14] }],
      fig: { i: 'viola', g: 0.44, calmo: ['x..o..x.........', '........x..o..o.', 'x.....o..o......'], ativo: ['x..o..x.o..x..o.', 'x.oo..x...o..x..', '..x..ox..o..x.o.'] },
      pad: { i: 'rabeca', g: 0.13, uma: true }, baixo: { i: 'baixo', g: 0.55, p: ['r..5............', 'r..r......5.....', 'r.....8....a....'] },
      perc: [{ i: 'zabumba', g: 0.46, p: ['x..x............', 'x..x......o.....', 'x..o.......x....', 'x.....x.........'] }, { i: 'bacalhau', g: 0.13, p: ['......x.......o.', '......x....o....', '..o...x.......x.'] }, { i: 'triA', g: 0.09, p: ['..x...x...x...x.', '..x.......x...x.', '......x...x.....'] }, { i: 'triF', g: 0.1, p: ['oo.oo..oo..oo..o', 'o..oo..oo.....oo', '.o..o..oo..oo...'] }],
      contra: { i: 'pifano', g: 0.2, ciclo: 'x.oo..x.....', o: 0 }
    },
    noturno: {
      B: [{ b: 3, p: [3, 7, 11, 14] }, { b: 5, p: [5, 8, 12, 14] }, { b: 2, p: [2, 5, 8, 12] }, { b: 7, p: [5, 8, 11, 14] }],
      fig: { i: 'feltro', g: 0.62, calmo: ['x...o...o.......', '....x...o.......', 'x.......o...o...'], ativo: ['x..o..x..o..x...', '..x.o...x.o...x.', 'x...o..x....o..x'] },
      pad: { i: 'cordas', g: 0.17 }, baixo: { i: 'contrabaixo', g: 0.6, p: ['r...............', 'r.........5.....', 'r.....8.......a.'] },
      perc: [{ i: 'tique', g: 0.1, p: ['..o...o...o...o.', '..o..oo...o.....', 'o.....o...oo..o.'] }, { i: 'bumbo', g: 0.34, p: ['x.........o.....', 'x..o............', '................'] }, { i: 'vassoura', g: 0.13, p: ['............x...', '....o.......x...', '..........o.....'] }],
      contra: { i: 'celesta', g: 0.28, ciclo: 'x...o..o...', o: 0 }
    },
    cristal: {
      B: [{ b: 9, p: [4, 7, 11, 14] }, { b: 2, p: [2, 6, 9, 16] }, { b: 7, p: [2, 7, 11, 14] }, { b: 4, p: [4, 7, 11, 14] }],
      fig: { i: 'vidro', g: 0.54, calmo: ['x.......o.......', '...x......o.....', '......x.......o.'], ativo: ['x..o....x..o....', '..x..o....x..o..', 'x....o..o....x..'] },
      pad: { i: 'taca', g: 0.18 }, baixo: { i: 'baixo', g: 0.56, p: ['r...............', 'r..........5....', 'r......8........'] },
      perc: [{ i: 'gelo', g: 0.09, p: ['..x.....o.......', '......o....x....', '...o..........o.'] }, { i: 'bumbo', g: 0.32, p: ['x...............', '................', 'x..........o....'] }, { i: 'tique', g: 0.08, p: ['.o.....o...o....', '....o....o.....o', '..o...o.........'] }],
      contra: { i: 'celesta', g: 0.28, ciclo: 'x..o.o.......', o: 0 }
    },
    sinfonia: {
      B: [{ b: 2, p: [5, 9, 12, 14] }, { b: 4, p: [4, 7, 11, 14] }, { b: 5, p: [5, 9, 12, 16] }, { b: 7, p: [5, 7, 11, 14] }],
      fig: { i: 'pizz', g: 0.52, calmo: ['x.....o...o.....', '..x...o.........', 'x.......x..o....'], ativo: ['x..o..x..o..x.o.', 'x.o.o...x.o.o...', '..x..o..x..o..x.'] },
      pad: { i: 'cordas', g: 0.18 }, baixo: { i: 'arco', g: 0.5, p: ['r...............', 'r.......5.......', 'r...........a...'] },
      perc: [{ i: 'timpano', g: 0.36, p: ['x...............', 'x.........oo....', '................', '............o.o.'], afinado: true }, { i: 'tambor', g: 0.12, p: ['....o..o....o...', '..........o.o.oo', '....o.......o..o'] }, { i: 'prato', g: 0.09, p: ['................', '........o.......', '..o...o.....o...'] }],
      contra: { i: 'trompa', g: 0.26, ciclo: 'x.....o......', o: -12 }
    }
  };
  function acaso(...k) { let h = 2166136261; for (const v of k) { h ^= v + 0x9e37; h = Math.imul(h, 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 15), 0x5bd1e995); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }
  const FORMA = 64;   // compassos até a partitura se repetir (~3 min); a semente muda a cada partida

  const Score = {
    BANDAS, FORMA,
    /** Acorde do compasso: forma A A B A. */
    acorde(W, comp) { const c = ((comp % 16) + 16) % 16, l = c >= 8 && c < 12 ? BANDAS[W.key].B : W.chords; return l[c % 4]; },
    /** Eventos do passo n (semicolcheia) na camada L. → [{ i, m, v, dt, pan, vari }] (dt em segundos; m = null na percussão). */
    passo(W, n, L, sem) {
      const B = BANDAS[W.key], s = n % 16, comp = Math.floor(n / 16) % FORMA, ch = Score.acorde(W, comp), ev = [], respiro = comp % 8 === 7;
      const hum = (k, a) => (acaso(sem, comp, s, k) - 0.5) * a, teto = W.root + 2;
      const baixo = m => { while (m > teto) m -= 12; while (m < W.root - 14) m += 12; return m; };
      // figura: motivo de 5 notas do acorde; a cada 4 compassos muda uma nota
      const F = B.fig, padr = L >= 2 ? F.ativo : F.calmo, pf = padr[(comp + (comp >> 2)) % padr.length], c = pf[s];
      if (c !== '.' && !(respiro && s > 0)) {
        let k = 0; for (let q = 0; q < s; q++) if (pf[q] !== '.') k++;
        const casa = (k + comp * 2) % 5, fase = comp >> 2; let nota = Math.floor(acaso(sem, casa, 77) * 4);
        for (let f = 1; f <= fase; f++) if (Math.floor(acaso(sem, f, 5) * 5) === casa) nota = Math.floor(acaso(sem, f, casa, 9) * 4);
        const v = F.g * (c === 'x' ? 1 : 0.62) * (1 + hum(1, 0.24));
        if (F.acorde) [0, 1, 2].forEach(j => ev.push({ i: F.i, m: baixo(W.root - 12 + ch.p[(nota + j) % 4]), v: v * 0.62, dt: j * 0.006, pan: -0.25 + j * 0.12 }));
        else ev.push({ i: F.i, m: baixo(W.root - 12 + ch.p[nota]), v, dt: 0.004 + hum(2, 0.008), pan: ((k % 3) - 1) * 0.28 });
      }
      // almofada: respira (entra e sai no compasso); sempre deixa compassos sem ela
      const P = B.pad;
      if (s === 0 && !respiro && (L >= 5 ? comp % 4 !== 3 : L >= 3 ? comp % 4 < 2 : comp % 4 === (L >= 2 ? 0 : 2)))
        (P.uma ? [ch.p[comp % 3]] : [ch.p[0], ch.p[1], ch.p[2]]).forEach((q, j) => ev.push({ i: P.i, m: baixo(W.root - 12 + q), v: P.g * (P.uma ? 1.5 : 1), dt: j * 0.03, pan: P.uma ? -0.2 : (j - 1) * 0.35 }));
      if (L >= 2) {
        const pb = B.baixo.p[(comp + (comp >> 3)) % B.baixo.p.length], q = pb[s];
        if (q !== '.' && !(respiro && s > 0)) {
          const r = W.root - 24 + ch.b, prox = W.root - 24 + Score.acorde(W, comp + 1).b; let m = q === '5' ? r + (r > W.root - 20 ? -5 : 7) : q === '8' ? r + 12 : q === 'a' ? prox + (prox > r ? -2 : 2) : r;
          if (q === 'a' && !W.scale.includes((((m - W.root) % 12) + 12) % 12)) m = prox;
          while (m > W.root - 12) m -= 12; while (m < 33) m += 12;
          ev.push({ i: B.baixo.i, m, v: B.baixo.g * (q === 'r' ? 1 : 0.75) * (1 + hum(3, 0.12)), dt: 0, pan: 0 });
        }
      }
      if (L >= 3 && !(respiro && s >= 8)) B.perc.forEach((p, j) => {
        const pt = p.p[(comp + (comp >> 2) * (j + 1)) % p.p.length], q = pt[s];
        if (q !== '.' && acaso(sem, comp, s, j, 31) > 0.06) ev.push({ i: p.i, m: p.afinado ? W.root - 24 + ch.b + (ch.b > 6 ? -12 : 0) + (s > 8 ? 7 : 0) : null, v: p.g * (q === 'x' ? 1 : 0.6) * (1 + hum(10 + j, 0.3)), dt: hum(20 + j, 0.006) + 0.003, pan: j === 0 ? 0 : (j % 2 ? 0.3 : -0.35) });
      });
      if (L >= 4 && !respiro) {
        const C = B.contra, cic = C.ciclo, g = n % (FORMA * 16), q = cic[g % cic.length];
        if (q !== '.') {
          const v = Math.floor(g / cic.length), k = (v * 3 + (q === 'x' ? 0 : 1) + (g % cic.length > 6 ? 1 : 0)) % 4; let m = baixo(W.root - 12 + ch.p[k]); if (C.o) m += C.o;
          ev.push({ i: C.i, m, v: C.g * (q === 'x' ? 1 : 0.65) * (1 + hum(4, 0.2)), dt: hum(5, 0.006) + 0.003, pan: v % 2 ? 0.42 : -0.42 });
          if (L >= 5 && q === 'x') ev.push({ i: C.i, m: m === baixo(W.root - 12 + ch.p[(k + 1) % 4]) ? m : baixo(W.root - 12 + ch.p[(k + 1) % 4]) + (C.o || 0), v: C.g * 0.55, dt: 60 / W.bpm / 4, pan: v % 2 ? -0.3 : 0.3 });
        }
      }
      return ev;
    },
    /** Tudo o que a banda pode tocar nesta partida: [{ i, m }] — para calcular as amostras antes. A ordem segue as camadas. */
    notas(W, sem) {
      const vistos = new Set(), out = [], B = BANDAS[W.key], ordem = [B.fig.i, B.pad.i, B.baixo.i, ...B.perc.map(p => p.i), B.contra.i];
      for (const L of [1, 5]) for (let n = 0; n < FORMA * 16; n++) for (const e of Score.passo(W, n, L, sem)) { const k = e.i + '|' + e.m; if (!vistos.has(k)) { vistos.add(k); out.push({ i: e.i, m: e.m }); } }   // a camada 5 contém tudo o que as do meio tocam
      return out.sort((a, b) => ordem.indexOf(a.i) - ordem.indexOf(b.i));
    }
  };
  SS.Score = Score;
})(typeof window !== 'undefined' ? window.SS : globalThis.SS);
