/* Setas Sonoras — Lutz Lab
 * worlds.js: os 8 mundos (escala, harmonia, ritmo, paleta e mecânica nova de cada um).
 *
 * Harmonia: cada acorde tem b (baixo, semitons sobre a tônica, tocado 2 oitavas abaixo)
 * e p (voicing do pad, semitons sobre a tônica, 1 oitava abaixo). A melodia do jogador
 * usa a escala a partir da tônica (root, MIDI).
 * Ritmo: padrões de 16 passos. k = bumbo/zabumba, s = aro, h = chimbal/chocalho, x = extra do mundo.
 */
(function (SS) {
  'use strict';
  const P = s => s.split('').map(c => (c === 'x' ? 1 : c === 'o' ? 0.55 : 0));

  SS.LEVELS_PER_WORLD = 25;

  SS.WORLDS = [
    {
      key: 'aurora', name: { pt: 'Aurora', en: 'Aurora' },
      scaleName: { pt: 'Pentatônica maior', en: 'Major pentatonic' },
      mech: 'straight', mechName: { pt: 'Setas retas', en: 'Straight arrows' },
      mechTxt: { pt: 'Toque nas setas na ordem certa para que saiam sem bater em nada.', en: 'Tap arrows in the right order so they leave without hitting anything.' },
      root: 60, scale: [0, 2, 4, 7, 9], bpm: 90, swing: 0,
      chords: [{ b: 0, p: [4, 7, 12, 14] }, { b: 9, p: [4, 7, 9, 12] }, { b: 5, p: [5, 9, 12, 16] }, { b: 7, p: [2, 7, 12, 14] }],
      drums: { k: P('x.......x.......'), s: P('....o.......o...'), h: P('o.o.o.o.o.o.o.o.'), x: P('................') }, xKind: 'shaker',
      bg: ['#03051a', '#0a1550', '#2a0b52'], notes: ['#38f3ff', '#ff4fd8', '#ffd23f', '#7cff8a', '#8f7dff', '#ff8a3d'], accent: '#38f3ff'
    },
    {
      key: 'mare', name: { pt: 'Maré', en: 'Tide' },
      scaleName: { pt: 'Dórico', en: 'Dorian' },
      mech: 'bent', mechName: { pt: 'Setas dobradas', en: 'Bent arrows' },
      mechTxt: { pt: 'Setas com curvas: o corpo segue a cabeça como uma cobra. Só importa o caminho à frente da ponta.', en: 'Curvy arrows: the body follows the head like a snake. Only the path ahead of the tip matters.' },
      root: 62, scale: [0, 2, 3, 5, 7, 9, 10], bpm: 84, swing: 0,
      chords: [{ b: 0, p: [3, 7, 10, 14] }, { b: 5, p: [3, 9, 14, 16] }, { b: 7, p: [7, 10, 14, 17] }, { b: 10, p: [2, 5, 9, 14] }],
      drums: { k: P('x.........x.....'), s: P('....o.......o...'), h: P('.ooo.ooo.ooo.ooo'), x: P('................') }, xKind: 'shaker',
      bg: ['#020a14', '#04314a', '#0b5a6b'], notes: ['#3dffd5', '#46a6ff', '#c8f7ff', '#ff6fa8', '#9cff57', '#ffc857'], accent: '#3dffd5'
    },
    {
      key: 'zen', name: { pt: 'Jardim Zen', en: 'Zen Garden' },
      scaleName: { pt: 'Escala japonesa (In)', en: 'Japanese In scale' },
      mech: 'rotor', mechName: { pt: 'Setas giratórias', en: 'Rotating arrows' },
      mechTxt: { pt: 'Setas giratórias viram 90° no sentido horário toda vez que outra seta sai. Solte-as na hora certa.', en: 'Rotating arrows turn 90° clockwise every time another arrow leaves. Release them at the right moment.' },
      root: 64, scale: [0, 1, 5, 7, 8], bpm: 72, swing: 0,
      chords: [{ b: 5, p: [0, 5, 8, 12] }, { b: 1, p: [1, 5, 8, 12] }, { b: 0, p: [0, 5, 7, 12] }, { b: 0, p: [0, 7, 12, 13] }],
      drums: { k: P('................'), s: P('................'), h: P('..o.......o.....'), x: P('x.....x...x.....') }, xKind: 'wood',
      bg: ['#0b0610', '#2a0f24', '#5a1a2e'], notes: ['#ff7aa2', '#ffd1e0', '#ffb347', '#e4ff8a', '#b08cff', '#ff5d5d'], accent: '#ff7aa2'
    },
    {
      key: 'blues', name: { pt: 'Portal Blues', en: 'Portal Blues' },
      scaleName: { pt: 'Escala blues', en: 'Blues scale' },
      mech: 'portal', mechName: { pt: 'Portais', en: 'Portals' },
      mechTxt: { pt: 'O caminho que entra num portal sai pelo portal gêmeo, na mesma direção.', en: 'A path that enters a portal comes out of its twin, in the same direction.' },
      root: 57, scale: [0, 3, 5, 6, 7, 10], bpm: 96, swing: 0.62,
      chords: [{ b: 0, p: [4, 7, 10, 12] }, { b: 5, p: [3, 5, 9, 12] }, { b: 0, p: [4, 7, 10, 12] }, { b: 7, p: [5, 7, 11, 14] }],
      drums: { k: P('x.......x.......'), s: P('....x.......x...'), h: P('x.o.x.o.x.o.x.o.'), x: P('................') }, xKind: 'shaker',
      bg: ['#030414', '#101a5c', '#0a3a80'], notes: ['#5aa9ff', '#ff5f6d', '#ffe66d', '#4ff7c8', '#d07bff', '#ff9a3c'], accent: '#5aa9ff'
    },
    {
      key: 'sertao', name: { pt: 'Sertão Neon', en: 'Neon Sertão' },
      scaleName: { pt: 'Modo nordestino (baião)', en: 'Northeast Brazil mode (baião)' },
      mech: 'lock', mechName: { pt: 'Setas trancadas', en: 'Locked arrows' },
      mechTxt: { pt: 'Uma seta com cadeado só sai depois que a seta-chave da mesma cor saiu.', en: 'A padlocked arrow can only leave after the key arrow of the same colour has left.' },
      root: 67, scale: [0, 2, 4, 6, 7, 9, 10], bpm: 104, swing: 0,
      chords: [{ b: 0, p: [4, 7, 10, 12] }, { b: 2, p: [2, 6, 9, 14] }, { b: 9, p: [7, 9, 12, 16] }, { b: 0, p: [4, 7, 10, 12] }],
      drums: { k: P('x..x....x..x....'), s: P('......o.......o.'), h: P('................'), x: P('oxooox.xoxooox.x') }, xKind: 'triangle',
      bg: ['#120502', '#4a1306', '#7a2a05'], notes: ['#ffb000', '#ff5e3a', '#ffe08a', '#36e0c0', '#ff4fa0', '#b6ff4f'], accent: '#ffb000'
    },
    {
      key: 'noturno', name: { pt: 'Noturno', en: 'Nocturne' },
      scaleName: { pt: 'Menor harmônica', en: 'Harmonic minor' },
      mech: 'double', mechName: { pt: 'Setas duplas', en: 'Double arrows' },
      mechTxt: { pt: 'Setas duplas precisam de dois toques com caminho livre. Cada toque toca uma nota do intervalo.', en: 'Double arrows need two taps with a clear path. Each tap plays one note of the interval.' },
      root: 59, scale: [0, 2, 3, 5, 7, 8, 11], bpm: 78, swing: 0,
      chords: [{ b: 0, p: [3, 7, 12, 14] }, { b: 8, p: [3, 7, 8, 12] }, { b: 5, p: [5, 8, 12, 15] }, { b: 7, p: [5, 7, 11, 14] }],
      drums: { k: P('x.........x.....'), s: P('............o...'), h: P('o...o...o...o...'), x: P('................') }, xKind: 'shaker',
      bg: ['#04020c', '#1a0b3a', '#3b0f4f'], notes: ['#b18cff', '#ff6ad5', '#6ae3ff', '#ffd36a', '#7affb0', '#ff7a7a'], accent: '#b18cff'
    },
    {
      key: 'cristal', name: { pt: 'Cristal', en: 'Crystal' },
      scaleName: { pt: 'Lídio', en: 'Lydian' },
      mech: 'mix', mechName: { pt: 'Tudo junto', en: 'All together' },
      mechTxt: { pt: 'Dobras, giros e portais no mesmo tabuleiro.', en: 'Bends, rotations and portals on the same board.' },
      root: 65, scale: [0, 2, 4, 6, 7, 9, 11], bpm: 86, swing: 0,
      chords: [{ b: 0, p: [4, 7, 11, 18] }, { b: 0, p: [2, 6, 9, 14] }, { b: -1, p: [2, 6, 9, 11] }, { b: 4, p: [7, 11, 14, 16] }],
      drums: { k: P('x...............'), s: P('................'), h: P('.o.o.o.o.o.o.o.o'), x: P('..x.....x.....x.') }, xKind: 'chime',
      bg: ['#010a10', '#06324a', '#1d1660'], notes: ['#9ff7ff', '#ffffff', '#7fd8ff', '#ff9ff3', '#c2ff9f', '#ffe29f'], accent: '#9ff7ff'
    },
    {
      key: 'sinfonia', name: { pt: 'Sinfonia', en: 'Symphony' },
      scaleName: { pt: 'Maior (jônio)', en: 'Major (Ionian)' },
      mech: 'all', mechName: { pt: 'Mestre', en: 'Master' },
      mechTxt: { pt: 'Todas as mecânicas, tabuleiros maiores. A orquestra é sua.', en: 'Every mechanic, bigger boards. The orchestra is yours.' },
      root: 63, scale: [0, 2, 4, 5, 7, 9, 11], bpm: 96, swing: 0,
      chords: [{ b: 0, p: [4, 7, 11, 14] }, { b: 7, p: [2, 7, 11, 14] }, { b: 9, p: [4, 9, 12, 16] }, { b: 5, p: [5, 9, 12, 16] }],
      drums: { k: P('x.......x.......'), s: P('....x.......x...'), h: P('o.o.o.o.o.o.o.o.'), x: P('................') }, xKind: 'shaker',
      bg: ['#06040a', '#2b1a08', '#4a0f2a'], notes: ['#ffd86b', '#ff6b8b', '#6bd5ff', '#b98bff', '#8bff9e', '#ff9b5c'], accent: '#ffd86b'
    }
  ];

  SS.TOTAL_LEVELS = SS.WORLDS.length * SS.LEVELS_PER_WORLD; // 200

  /** Dificuldade-alvo (0–100, métrica v2 de SS.Levels.difficulty) da fase global n (0-based).
   *  Revisão de 20/12/2026 (o dono achou fácil até a fase 96): a fase 4 já começa no nível da antiga
   *  fase 30, a fase 10 no da antiga fase 100 e da fase 30 em diante fica acima do antigo topo,
   *  continuando a subir até ~92 na fase 200. Ver DIFICULDADE.md. */
  SS.targetDifficulty = function (n) {
    if (n <= 2) return [5, 20, 40][n];                                     // tutorial (fases 1–3)
    const wi = Math.floor(n / SS.LEVELS_PER_WORLD), li = n % SS.LEVELS_PER_WORLD;
    const g = n / (SS.TOTAL_LEVELS - 1);
    let t = 56 + 18 * (1 - Math.exp(-(n - 3) / 9)) + 10 * g;               // fase 4 ≈ 56, fase 10 ≈ 65 (+4 chefe), fase 30 ≈ 75, fase 100 ≈ 79, fase 200 ≈ 84 (+6 chefe)
    if (li === SS.LEVELS_PER_WORLD - 1) t += 6;                             // chefe do mundo (fase 25, 50, …)
    else if (li % 10 === 9) t += 4;                                         // chefe a cada 10 (fase 10, 20, …)
    else if (li % 5 === 4) t += 2;                                          // pico menor a cada 5
    else if (li % 10 === 0 && li > 0) t -= 4;                               // respiro curto depois do chefe
    if (wi >= 1 && li < 3) t -= [6, 4, 2][li];                              // mundo novo: apresenta a mecânica com um pouco de folga
    return Math.round(Math.min(98, t) * 10) / 10;
  };

  /** Parâmetros de geração para a fase global n (0-based). O gerador já constrói fases com poucas setas
   *  livres por vez (maxFree), armadilhas e setas longas dobradas; depois escolhe, entre alguns
   *  candidatos, o de dificuldade mais próxima de SS.targetDifficulty(n). */
  SS.levelParams = function (n) {
    const wi = Math.floor(n / SS.LEVELS_PER_WORLD), li = n % SS.LEVELS_PER_WORLD;
    const t = li / (SS.LEVELS_PER_WORLD - 1);              // 0..1 dentro do mundo
    const g = n / (SS.TOTAL_LEVELS - 1);                     // 0..1 no jogo inteiro
    const world = SS.WORLDS[wi];
    const target = SS.targetDifficulty(n);
    const boss = li === SS.LEVELS_PER_WORLD - 1 || li % 10 === 9;
    let wf = 5.8 + 3.4 * (1 - Math.exp(-n / 16)) + (boss ? 0.4 : 0);   // fase 4: 6×9 · fase 10: 7×10 · fase 20: 8×11 · fase 30+: 9×13
    if (n === 2) wf = 4.6;
    const w = SS.clamp(Math.round(wf), 4, 9);
    const h = SS.clamp(Math.round(w * 1.42), 5, 13);
    const mech = world.mech;
    const p = {
      n, world: wi, w, h, target,
      coverage: n < 3 ? 0.75 : SS.clamp(0.86 + t * 0.03 + g * 0.03, 0.6, 0.93),
      // setas nascem curtas (muitas setas, cadeia longa) e depois o tapa-buracos alonga as caudas até tailMax
      maxLen: 4, lenPow: 1.4, tailMax: n < 3 ? 4 : 9 + Math.round(5 * Math.min(1, n / 30)),
      // setas dobradas só a partir do mundo Maré (onde são apresentadas como novidade); o mundo 1 é só de setas retas
      bend: n >= 3 && wi >= 1 ? 0.4 + 0.2 * t : 0, straight: wi === 0, rotors: 0, portals: 0, locks: 0, doubles: 0,
      // no máximo 2 setas livres em cada momento da solução (1 nos chefes); sem folga
      maxFree: n < 3 ? 3 : boss ? 1 : 2,
      strict: n < 3 ? 0.5 : 1, relaxAfter: n < 3 ? 25 : 1e9, maxFails: 60,
      samples: n < 3 ? 24 : 48, rayBonus: 1, candidates: n < 3 ? 3 : 10
    };
    // Revisão 3: ritmo. A fase alterna "nós" (1 seta livre, com armadilhas) e "rajadas" (várias livres para soltar rápido).
    // Revisão 4 (21/12/2026, o dono jogou até a fase 120 e achou fácil): a dificuldade SOBE ao longo do jogo.
    // e = progresso 0..1 (85% global + 15% dentro do mundo). Com e crescendo: nós mais longos, rajadas menores,
    // menos setas livres em média, mais passos apertados e mais setas por fase. Ver DIFICULDADE.md.
    const e = SS.clamp(0.85 * g + 0.15 * t, 0, 1);
    if (n >= 3) { p.target = 58 + 30 * e + (boss ? 4 : 0); p.candidates = e > 0.4 ? 8 : 5; }   // alvo da métrica v2 na escala das fases com ritmo
    if (n >= 3) p.rhythm = {
      cycles: w >= 9 ? 4 : w >= 8 ? 3 : 2,
      knot: SS.clamp(0.48 + 0.4 * e + (boss ? 0.07 : 0), 0, 0.92),       // fração de cada ciclo em "nó" (1 livre): 0,48 → 0,88
      burst: e < 0.2 ? 4 : e < 0.5 ? 3 : 2,                               // livres numa rajada: 4 → 3 → 2
      density: (mech === 'portal' ? 0.22 : 0.32) + 0.05 * e,              // mais setas por fase
      minAvg: 2.0 - 0.6 * e, maxAvg: 3.2 - 1.1 * e,                      // livres em média: até 3,2 no começo, até 2,1 no fim
      minNarrow: 0.3 + 0.45 * e                                           // passos com 1–2 livres: ≥ 30% → ≥ 75%
    };
    const has = m => mech === m || mech === 'all' || (mech === 'mix' && (m === 'bent' || m === 'rotor' || m === 'portal'));
    if (has('bent')) p.bend = 0.5 + 0.2 * t;
    if (has('rotor')) p.rotors = li === 0 && mech === 'rotor' ? 1 : 1 + Math.floor(t * 3);
    if (has('portal')) {
      if (mech === 'portal') {                                // mundo dos portais: TODA seta precisa atravessar um portal para sair
        p.portals = li < 2 ? 2 : 3 + Math.floor(t * 1.5); p.portalFrac = 0.7; p.portalNeed = 1; p.portalBias = 3; p.tailMax = 18; p.candidates = 8; p.target += 10;
      }
      else { p.portals = 1; p.portalNeed = 0.35; p.portalBias = 1.5; }
    }
    if (has('lock')) p.locks = li === 0 && mech === 'lock' ? 1 : 1 + Math.floor(t * 2.5);
    if (has('double')) p.doubles = li === 0 && mech === 'double' ? 1 : 1 + Math.floor(t * 3);
    if (mech === 'all') { p.rotors = Math.min(p.rotors, 2); p.locks = Math.min(p.locks, 2); p.doubles = Math.min(p.doubles, 2); }
    if (wi === 1 && li < 2) p.bend = 0.6; // apresenta as dobras logo de cara
    return p;
  };

  /** Desafio diário: semente pela data, mistura de mecânicas, dificuldade média-alta. */
  SS.dailyParams = function (dateStr) {
    const r = SS.rng(SS.hash('daily:' + dateStr));
    const wi = r.int(SS.WORLDS.length);
    const p = SS.levelParams(wi * SS.LEVELS_PER_WORLD + 14 + r.int(8));
    p.daily = true; p.straight = false; p.seed = SS.hash('daily:' + dateStr);
    p.world = wi;
    const extra = r.int(4);
    if (extra === 0) p.rotors = Math.max(p.rotors, 1);
    if (extra === 1 && !p.portals) { p.portals = 1; p.portalNeed = 0.35; p.portalBias = 1.5; } // portal sempre obrigatório
    if (extra === 2) p.locks = Math.max(p.locks, 1);
    if (extra === 3) p.doubles = Math.max(p.doubles, 1);
    p.bend = Math.max(p.bend, 0.3);
    return p;
  };
})(window.SS);
