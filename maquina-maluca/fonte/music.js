// ---------- trilha sonora: conjunto de câmara gerado na hora (nada gravado, nada repetido) ----------
// Cada nível tem estilo, andamento e harmonia próprios; a música nunca volta igual:
//  • forma longa: seções de 8 compassos (A/B/C) sorteadas sem repetir, com modulação de tom de vez em quando;
//  • melodia composta a cada seção a partir de um motivo do tema (repete, varia, responde, cadencia e respira);
//  • baixo, acompanhamento e percussão escolhem levadas novas por seção; a densidade do arranjo sobe e desce;
//  • parada (montando) = arranjo de pensar, sem bateria; ligada = conjunto inteiro; vitória = cadência no tom.
// Todos os instrumentos são notas que nascem e morrem (cordas dedilhadas, teclas, lâminas): nenhum som fica parado soando.
const MUS = (() => {
  // intervalos (em semitons a partir da fundamental): acorde para o acompanhamento, escala da melodia (sem notas a evitar) e notas de apoio
  const VOZ = { maj7: [4, 11, 14, 7], maj6: [4, 9, 14, 7], m7: [3, 10, 14, 7], dom: [4, 10, 14, 9], sus: [5, 10, 14, 7], m7b5: [3, 6, 10], lid: [4, 11, 18, 14], domb9: [4, 10, 13, 7] };
  const ESC = { maj7: [0, 2, 4, 7, 9, 11], maj6: [0, 2, 4, 7, 9], m7: [0, 2, 3, 5, 7, 10], dom: [0, 2, 4, 7, 9, 10], sus: [0, 2, 5, 7, 9, 10], m7b5: [0, 3, 5, 6, 10], lid: [0, 2, 4, 6, 7, 9, 11], domb9: [1, 4, 7, 8, 10] };
  const APOIO = { maj7: [4, 7, 11, 2], maj6: [4, 7, 9, 2], m7: [3, 7, 10, 2], dom: [4, 10, 2, 7], sus: [5, 10, 2, 7], m7b5: [3, 6, 10], lid: [4, 6, 11, 7], domb9: [4, 10, 7] };
  const REG = { vibra: [62, 84], kalimba: [67, 88], pizz: [60, 79], marimba: [60, 84], clav: [55, 76], celesta: [72, 93], tecla: [60, 82] };
  const GI = { baixo: 0.5, tecla: 0.2, vibra: 0.3, marimba: 0.34, kalimba: 0.3, pizz: 0.34, clav: 0.26, celesta: 0.22 };   // ganho de cada instrumento
  const TEMAS = {
    // quarto: suingue leve de trio (teclas, baixo, vassourinhas) com vibrafone
    F: { bpm: [106, 116], tempos: 4, ppb: 4, sw: 0.64, baixo: 'swing', comp: 'swing', bat: 'swing', leads: ['vibra', 'kalimba', 'pizz'], calmo: 'kalimba', final: [0, 'maj6'],
      cel: [[3, [0]], [4, [0, 2]], [2, [2]], [2, []], [1, [0, 2, 3]]],
      sec: { A: [[0, 'maj7'], [9, 'm7'], [2, 'm7'], [7, 'dom'], [4, 'm7'], [9, 'dom'], [2, 'm7'], [7, 'dom']],
        B: [[5, 'maj7'], [10, 'dom'], [4, 'm7'], [9, 'dom'], [2, 'm7'], [7, 'dom'], [0, 'maj6'], [2, 'm7', 7, 'dom']],
        C: [[2, 'm7'], [7, 'dom'], [0, 'maj7'], [5, 'maj7'], [11, 'm7b5'], [4, 'domb9'], [9, 'm7'], [2, 'm7', 7, 'dom']] } },
    // oficina: funk dórico de engrenagem (clavinete, latas e blocos)
    M: { bpm: [94, 102], tempos: 4, ppb: 4, sw16: 0.035, baixo: 'funk', comp: 'funk', bat: 'funk', leads: ['marimba', 'tecla', 'vibra'], calmo: 'marimba', final: [3, 'maj6'],
      cel: [[2, [0]], [3, [0, 3]], [3, [2]], [2, [0, 2, 3]], [2, [3]], [3, []], [1, [1, 2]]],
      sec: { A: [[0, 'm7'], [0, 'm7'], [5, 'dom'], [5, 'dom'], [0, 'm7'], [0, 'm7'], [10, 'maj7'], [5, 'dom']],
        B: [[8, 'maj7'], [10, 'dom'], [0, 'm7'], [0, 'm7'], [8, 'maj7'], [10, 'dom'], [7, 'm7'], [5, 'dom']],
        C: [[5, 'm7'], [10, 'dom'], [3, 'maj7'], [8, 'maj7'], [2, 'm7b5'], [7, 'domb9'], [0, 'm7'], [0, 'm7']] } },
    // laboratório: pulsos em 5/4 que entram e saem de fase (marimba e kalimba), harmonia lídia
    D: { bpm: [118, 128], tempos: 5, ppb: 2, baixo: 'ost5', comp: 'pulso', bat: 'cinco', leads: ['vibra', 'pizz', 'celesta'], calmo: 'vibra', final: [0, 'maj6'],
      cel: [[4, [0]], [3, [0, 1]], [2, [1]], [3, []]],
      sec: { A: [[0, 'lid'], [0, 'lid'], [10, 'lid'], [10, 'lid'], [0, 'lid'], [0, 'lid'], [3, 'maj7'], [3, 'maj7']],
        B: [[9, 'm7'], [5, 'maj7'], [2, 'm7'], [7, 'sus'], [9, 'm7'], [5, 'maj7'], [2, 'm7'], [7, 'sus']],
        C: [[8, 'maj7'], [10, 'sus'], [0, 'maj6'], [0, 'maj6'], [8, 'maj7'], [10, 'sus'], [4, 'sus'], [4, 'sus']] } },
    // observatório: lento e espaçoso, menor, arpejos de teclas e celesta
    G: { bpm: [72, 80], tempos: 4, ppb: 4, baixo: 'lento', comp: 'arpejo', bat: 'meio', leads: ['celesta', 'vibra', 'pizz'], calmo: 'celesta', final: [3, 'maj6'],
      cel: [[4, [0]], [2, [0, 2]], [2, [2]], [4, []], [1, [0, 3]]],
      sec: { A: [[0, 'm7'], [0, 'm7'], [8, 'maj7'], [8, 'maj7'], [5, 'm7'], [5, 'm7'], [10, 'sus'], [7, 'sus']],
        B: [[3, 'maj7'], [10, 'sus'], [8, 'lid'], [7, 'm7'], [5, 'm7'], [3, 'maj7'], [1, 'lid'], [7, 'sus']],
        C: [[5, 'm7'], [10, 'dom'], [3, 'maj7'], [8, 'maj7'], [2, 'm7b5'], [7, 'domb9'], [0, 'm7'], [1, 'lid']] } },
    // modo livre: bossa de ateliê
    L: { bpm: [92, 100], tempos: 4, ppb: 4, baixo: 'bossa', comp: 'bossa', bat: 'bossa', leads: ['vibra', 'kalimba', 'pizz'], calmo: 'kalimba', final: [0, 'maj6'],
      cel: [[3, [0]], [3, [0, 2]], [3, [2]], [3, []], [1, [0, 3]], [1, [1, 2]]],
      sec: { A: [[0, 'maj7'], [0, 'maj7'], [2, 'dom'], [2, 'dom'], [2, 'm7'], [7, 'dom'], [0, 'maj6'], [2, 'm7', 7, 'dom']],
        B: [[5, 'maj7'], [10, 'dom'], [4, 'm7'], [9, 'dom'], [2, 'm7'], [7, 'dom'], [0, 'maj6'], [7, 'sus']],
        C: [[9, 'm7'], [2, 'dom'], [7, 'sus'], [7, 'dom'], [4, 'm7'], [9, 'domb9'], [2, 'm7'], [7, 'dom']] } },
  };
  let rnd = Math.random;
  const esc = (a) => a[Math.floor(rnd() * a.length)], chance = (p) => rnd() < p, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const peso = (lista) => { let t = 0; for (const [w] of lista) t += w; let r = rnd() * t; for (const [w, v] of lista) { r -= w; if (r <= 0) return v; } return lista[0][1]; };

  let T = null, tid = null, tom = 0, espb = 0.5, ligado = false, timer = null, vivo = false;
  let tom0 = 0, sec = null, prox = null, nSec = 0, dens = 0, bar = 0, passo = 0, tBar = 0, evs = [], pausaAte = 0, motivo = null, cel5 = null, ultSec = '', acordeAgora = [0, 'maj7'];
  const agora = () => SOM.agora();
  const grade = () => T.tempos * T.ppb;
  // posição do passo dentro do compasso, em tempos (com o suingue do tema)
  function posPasso(s) {
    const b = Math.floor(s / T.ppb), k = s % T.ppb;
    if (T.ppb === 2) return b + k * 0.5;
    if (T.sw) return b + [0, T.sw / 2, T.sw, T.sw + (1 - T.sw) / 2][k];
    return b + k * 0.25 + (k & 1 ? (T.sw16 || 0) : 0);
  }
  const acorde = (S, b, s) => { const c = S.ac[b]; return c.length > 2 && s >= grade() / 2 ? [c[2], c[3]] : [c[0], c[1]]; };
  const pc = (ch, iv) => (tom + ch[0] + iv) % 12;
  function notasDe(ch, conj, lo, hi) { const ps = conj.map(iv => pc(ch, iv)), out = []; for (let m = lo; m <= hi; m++) if (ps.includes(m % 12)) out.push(m); return out; }
  const perto = (lista, alvo) => lista.reduce((a, c) => Math.abs(c - alvo) < Math.abs(a - alvo) ? c : a, lista[0]);
  const fund = (ch) => { let m = 36 + (tom + ch[0]) % 12; if (m > 43) m -= 12; return m; };
  function vozes(ch) { return VOZ[ch[1]].map(iv => { let m = 48 + pc(ch, iv); while (m < 54) m += 12; while (m > 66) m -= 12; return m; }).sort((a, b) => a - b); }

  // ---- composição ----
  function ritmo(nComp, respiro) {   // ataques (em passos) de uma frase de nComp compassos, deixando 'respiro' tempos de pausa no fim
    const on = [], nb = T.tempos * nComp - respiro;
    for (let b = 0; b < nb; b++) for (const k of peso(T.cel)) on.push(b * T.ppb + k);
    if (on.length < 3) return ritmo(nComp, respiro);
    return on;
  }
  const contorno = (n) => { const mv = []; let d = chance(.5) ? 1 : -1; for (let i = 0; i < n; i++) { if (chance(.3)) d = -d; mv.push(d * peso([[5, 1], [2, 2], [1, 0], [1, 3]])); } return mv; };
  function novoMotivo() { const on = ritmo(2, chance(.5) ? 2 : 1); return { on, mv: contorno(on.length) }; }
  function comporMelodia(S) {
    tom = S.tom; const g = grade(), frases = [];
    const A = S.nome === 'A' && motivo ? motivo : novoMotivo(); if (S.nome === 'A' && !motivo) motivo = A;
    const A2 = { on: A.on.slice(), mv: A.mv.map((m, i) => i >= A.mv.length - 2 ? -m || 1 : m) };            // repete o motivo mudando o final
    const Bm = chance(.5) ? novoMotivo() : { on: A.on.map(o => o).filter((_, i) => i % 3 !== 2), mv: A.mv.map(m => -m) };   // contraste: motivo novo ou o espelho do primeiro
    const cad = { on: ritmo(1, 1).concat([g]), mv: null }; cad.mv = contorno(cad.on.length);
    [A, A2, Bm, cad].forEach((f, k) => frases.push(f.on.map((o, i) => ({ abs: k * 2 * g + o, mv: f.mv[i % f.mv.length], fim: i === f.on.length - 1 }))));
    const notas = []; const [lo, hi] = REG[S.lead]; let p = (lo + hi) / 2 + 2;
    frases.forEach((fr, k) => fr.forEach((n, i) => {
      const b = Math.floor(n.abs / g), s = n.abs % g, ch = acorde(S, b, s), prx = fr[i + 1];
      const dur = prx ? Math.min(prx.abs - n.abs, T.ppb * 2) : T.ppb * (k === 3 ? 3 : 2);
      const forte = n.fim || dur >= T.ppb * 1.5 || (s % (T.ppb * 2) === 0);
      let mv = n.mv; if (p > hi - 4) mv = -Math.abs(mv) || -1; if (p < lo + 3) mv = Math.abs(mv) || 1;
      if (forte) { const c = notasDe(ch, APOIO[ch[1]], lo, hi); let q = perto(c, p + mv * 1.6); if (q === p && mv) { const j = c.indexOf(q) + Math.sign(mv); if (c[j] != null) q = c[j]; } p = q; }
      else { const c = notasDe(ch, ESC[ch[1]], lo, hi); let j = c.indexOf(perto(c, p)) + mv; p = c[cl(j, 0, c.length - 1)]; }
      notas.push({ b, s, m: p, dur, frase: k, g: forte ? 1 : 0.78 });
    }));
    return notas;
  }
  function novaSecao(primeira) {
    const nomes = Object.keys(T.sec).filter(n => n !== ultSec || chance(.25)); const nome = primeira ? 'A' : esc(nomes); ultSec = nome;
    let tomS = sec ? sec.tom : tom0; if (!primeira && nSec % 2 === 0 && chance(.6)) tomS = (tomS + esc([5, 5, 9, 2, 7])) % 12;   // modula: quarta acima, terça menor abaixo, tom acima...
    dens = primeira ? 0 : cl(dens + esc([-1, 0, 1, 1]), dens === 0 ? 1 : 0, 2); nSec++;
    const S = { nome, tom: tomS, ac: T.sec[nome], dens, lead: esc(T.leads), lead2: chance(.4) ? esc(T.leads) : null, fase: 1 + Math.floor(rnd() * 4), v: Math.floor(rnd() * 3), v2: Math.floor(rnd() * 3), vb: Math.floor(rnd() * 3),
      melL: dens > 0 || chance(.5), melP: chance(.55), riff: null, rit: null };
    S.mel = comporMelodia(S);
    // levadas da seção
    S.riff = [0, 2, 3, 6, 8, 10, 11, 14].filter(() => chance(.62)).map(s => [s, esc([0, 0, 1, 2, 3, 4])]);
    S.rit = [0, 1].map(() => esc(T.comp === 'swing' ? [[0, 6], [6, -14], [0, 10], [4, -14], [2, 10], [0, 6, -14]] : T.comp === 'funk' ? [[0], [3, 10], [6, -14], [0, 7], [10]] : T.comp === 'bossa' ? [[0, 3, 6, 11, -14], [3, 6, 10, -14], [0, 6, 10, 13], [2, 5, 8, 11, -14]] : [[0]]));
    S.arp = esc([[0, 1, 2, 3, 2, 1, 3, 2], [0, 2, 1, 3, 0, 2, 3, 1], [3, 2, 1, 0, 1, 2, 3, 1], [0, 1, 3, 2, 0, 3, 1, 2]]);
    return S;
  }

  // ---- um compasso vira lista de eventos { s: passo, n: som, o: opções, c: camada 'A' sempre | 'P' só parada | 'L' só ligada } ----
  function compasso(S, b, SN) {
    const E = [], g = grade(), ult = b === 7, ch0 = acorde(S, b, 0), chN = b < 7 ? acorde(S, b + 1, 0) : acorde(SN, 0, 0), d = S.dens;
    tom = b < 7 ? S.tom : SN.tom; const Rn = fund(chN), VN = vozes(chN); tom = S.tom;   // o compasso seguinte pode já estar em outro tom
    const ev = (c, s, n, o) => { if (s >= 0 && s < g) E.push({ s, n, o: o || {}, c }); };
    const nota = (c, s, inst, m, gn, dur, rev) => ev(c, s, inst, { midi: m, g: GI[inst] * gn, dur, rev: rev == null ? 0.16 : rev, pan: inst === 'baixo' ? 0 : inst === 'tecla' ? -0.15 : inst === 'clav' ? 0.3 : 0.18 });
    const bt = (c, s, n, gn, o) => ev(c, s, n, Object.assign({ g: gn * (0.88 + rnd() * 0.24), rev: 0.1 }, o));
    const seg = (passos) => passos * espb / T.ppb;
    // --- baixo ---
    const R = fund(ch0), q = ch0[1], t3 = R + (VOZ[q][0] === 5 ? 7 : VOZ[q][0]), t5 = R + (q === 'm7b5' ? 6 : 7), t7 = R + (q === 'maj7' || q === 'maj6' || q === 'lid' ? 9 : 10), apr = Rn + (chance(.5) ? 1 : -1);
    const dois = S.ac[b].length > 2, R2 = dois ? fund(acorde(S, b, g - 1)) : R;
    if (T.baixo === 'swing') {
      const w = dois ? [R, chance(.5) ? t5 : t3, R2, apr] : esc([[R, t3, t5, apr], [R, t5, t3, apr], [R, R + 2, t3, apr], [R, t5, t7, apr]]);
      w.forEach((m, i) => nota('L', i * 4, 'baixo', m, i ? 0.8 : 1, seg(3.6)));
      nota('P', 0, 'baixo', R, 0.85, seg(7)); nota('P', 8, 'baixo', dois ? R2 : t5, 0.7, seg(5)); if (chance(.3)) nota('P', 14, 'baixo', apr, 0.55, seg(2));
    } else if (T.baixo === 'funk') {
      const pat = [[[0, R], [3, R + 12], [6, R], [10, t7], [12, R], [14, apr]], [[0, R], [2, R], [6, t5], [7, R + 12], [10, R], [13, t7]], [[0, R], [4, R + 12], [7, t7], [8, t5], [11, R], [14, apr]]][S.vb];
      for (const [s, m] of pat) nota('L', s, 'baixo', m, s ? 0.75 : 1, seg(s === 0 ? 2.5 : 1.4));
      nota('P', 0, 'baixo', R, 0.85, seg(5)); if (b & 1) nota('P', 10, 'baixo', t5, 0.6, seg(3)); if (chance(.35)) nota('P', 14, 'baixo', apr, 0.5, seg(1.5));
    } else if (T.baixo === 'ost5') {
      const pat = [[[0, R], [3, t5], [6, R + 12], [8, t5]], [[0, R], [2, R], [3, t5], [6, R + 12], [8, t7]], [[0, R], [3, R + 12], [5, t5], [6, R], [8, apr]]][S.vb];
      for (const [s, m] of pat) nota('L', s, 'baixo', m, s ? 0.75 : 1, seg(1.8));
      nota('P', 0, 'baixo', R, 0.8, seg(5)); if (chance(.5)) nota('P', 6, 'baixo', t5, 0.6, seg(3));
    } else if (T.baixo === 'lento') {
      nota('L', 0, 'baixo', R, 1, seg(7)); if (S.vb) nota('L', 6, 'baixo', t5, 0.6, seg(3)); nota('L', 10, 'baixo', S.vb === 2 ? R + 12 : R, 0.7, seg(3)); if (chance(.4)) nota('L', 14, 'baixo', apr, 0.55, seg(2));
      if (!(b & 1) || d > 0) nota('P', 0, 'baixo', R, 0.8, seg(9));
    } else {
      nota('L', 0, 'baixo', R, 1, seg(5)); nota('L', 6, 'baixo', t5, 0.6, seg(1.6)); nota('L', 8, 'baixo', dois ? R2 : t5, 0.8, seg(5)); nota('L', 14, 'baixo', Rn, 0.6, seg(1.6));
      nota('P', 0, 'baixo', R, 0.8, seg(7)); nota('P', 8, 'baixo', dois ? R2 : t5, 0.65, seg(6));
    }
    // --- acompanhamento ---
    const V = vozes(ch0), V2 = dois ? vozes(acorde(S, b, g - 1)) : V;
    const bloco = (c, s, vz, gn, dur, rev) => vz.forEach((m, i) => nota(c, s, 'tecla', m, gn * (i === vz.length - 1 ? 1 : 0.8), dur, rev));
    if (T.comp === 'swing' || T.comp === 'bossa' || T.comp === 'funk') {
      for (const s0 of S.rit[b & 1]) { const s = Math.abs(s0), vz = s0 < 0 ? VN : s >= g / 2 ? V2 : V; bloco('L', s, vz, 0.85, seg(T.comp === 'funk' ? 1.2 : 2), 0.2); }
      bloco('P', 0, V, 0.7, seg(g * 0.8), 0.3); if (dois) bloco('P', g / 2, V2, 0.6, seg(g * 0.4), 0.3); else if (d > 0 && chance(.5)) bloco('P', 10, V.slice(1), 0.45, seg(4), 0.3);
    }
    if (T.comp === 'funk') {   // riff de clavinete: o mesmo desenho rítmico a seção inteira, sobre as notas do acorde
      const tons = [R + 24, t7 + 12, t5 + 12, R + 12, t3 + 12];
      for (const [s, k] of S.riff) { nota('L', s, 'clav', tons[k], s % 4 === 0 ? 0.9 : 0.6, seg(0.9), 0.08); if ((s % 4 === 0 || (s === 6 && d > 0)) && d > 0) nota('P', s, 'clav', tons[k], 0.4, seg(0.9), 0.15); }
    }
    if (T.comp === 'pulso') {  // dois instrumentos tocam a mesma célula; o segundo vem deslocado e o deslocamento muda a cada seção
      const tons = V.concat([V[0] + 12, V[1] + 12]);
      for (let s = 0; s < g; s++) {
        const k = cel5[s], ac = s === 0 || s === 3 || s === 6 || s === 8;
        nota('L', s, 'marimba', tons[k], ac ? 0.85 : 0.5, seg(1.5), 0.18);
        if ([0, 2, 3, 5, 6, 8].includes(s)) nota('P', s, 'marimba', tons[k], ac ? 0.55 : 0.34, seg(1.5), 0.25);
        const k2 = cel5[(s + S.fase) % g];
        if (d > 0) nota('L', s, 'kalimba', tons[k2] + 12, ac ? 0.5 : 0.36, seg(1.5), 0.25); if (d > 1 && (s & 1) === 0) nota('P', s, 'kalimba', tons[k2] + 12, 0.3, seg(1.5), 0.3);
      }
      bloco('A', 0, V, 0.5, seg(5), 0.3); bloco('L', 6, V, 0.4, seg(3.5), 0.3);
    }
    if (T.comp === 'arpejo') {
      const tons = V.concat([V[0] + 12, V[1] + 12]), ps = d > 0 ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 3, 6, 10, 13];
      ps.forEach((s, i) => nota('L', s, 'tecla', tons[S.arp[i % 8] + (i > 3 ? 1 : 0)], i ? 0.6 : 0.85, seg(4), 0.45));
      bloco('P', 0, V.slice(0, 3), 0.6, seg(12), 0.45); if (d > 0) [6, 10].forEach((s, i) => nota('P', s, 'tecla', tons[S.arp[i] + 2], 0.45, seg(5), 0.5));
    }
    // --- melodia ---
    for (const n of S.mel) if (n.b === b) {
      const inst = n.frase === 1 && S.lead2 ? S.lead2 : S.lead, [lo, hi] = REG[inst]; let m = n.m; while (m < lo) m += 12; while (m > hi) m -= 12;
      if (S.melL) nota('L', n.s, inst, m, n.g, seg(n.dur) * 0.95, 0.28);
      if (S.melP && (n.frase === 0 || n.frase === 3)) { const [l2, h2] = REG[T.calmo]; let m2 = n.m; while (m2 < l2) m2 += 12; while (m2 > h2) m2 -= 12; nota('P', n.s, T.calmo, m2, n.g * 0.6, seg(n.dur) * 0.95, 0.4); }
    }
    // --- percussão ---
    const fill = ult && chance(.75);
    if (T.bat === 'swing') {
      [0, 4, 6, 8, 12, 14].forEach(s => bt('L', s, 'prato', s % 4 === 0 ? 0.2 : 0.12, { rate: 1 + (s === 6 || s === 14 ? 0.01 : 0), pan: 0.25 }));
      bt('L', 4, 'chimbal', 0.2, { pan: -0.2 }); bt('L', 12, 'chimbal', 0.2, { pan: -0.2 });
      bt('L', 0, 'bumbo', 0.3); if (S.v) bt('L', 8, 'bumbo', 0.22); if (d > 0 && chance(.4)) bt('L', esc([6, 14]), 'bumbo', 0.3);
      if (d > 0) for (const s of [2, 6, 10, 14]) if (chance(.3)) bt('L', s, 'caixa', 0.14, { pan: 0.1 });
      if (fill) [8, 10, 12, 14].forEach((s, i) => bt('L', s, i < 2 ? 'caixa' : 'tom', 0.2 + i * 0.05, { rate: i === 3 ? 0.8 : 1 }));
      if (d > 0) [0, 4, 8, 12].forEach((s, i) => bt('P', s, 'vass', i & 1 ? 0.16 : 0.1, { pan: 0.15 })); if (d > 1) { bt('P', 4, 'chimbal', 0.1); bt('P', 12, 'chimbal', 0.1); }
    } else if (T.bat === 'funk') {
      for (const s of [[0, 6, 10], [0, 3, 10], [0, 7, 10, 13]][S.v]) bt('L', s, 'bumbo', s ? 0.42 : 0.5);
      bt('L', 4, d > 0 ? 'caixa' : 'aro', 0.34, { pan: 0.08 }); bt('L', 12, d > 0 ? 'caixa' : 'aro', 0.34, { pan: 0.08 }); if (d > 0) for (const s of [7, 9, 15]) if (chance(.35)) bt('L', s, 'caixa', 0.08, { pan: 0.08 });
      for (let s = 0; s < 16; s++) { if (s === 14 && S.v2 === 1) bt('L', s, 'chimbalA', 0.13, { pan: -0.25 }); else if (d > 0 || s % 2 === 0) bt('L', s, 'chimbal', s % 4 === 0 ? 0.16 : s % 2 === 0 ? 0.12 : 0.06, { pan: -0.25 }); }
      if (d > 1) for (const s of [[3, 6, 11], [2, 9, 14], [5, 8, 13]][S.v2]) bt('L', s, s % 3 ? 'lata' : 'bloco2', 0.18, { pan: 0.4, rate: s % 2 ? 1 : 0.84 });
      if (fill) [12, 13, 14, 15].forEach((s, i) => bt('L', s, i === 3 ? 'tom' : 'caixa', 0.16 + i * 0.05));
      [0, 4, 8, 12].forEach(s => bt('P', s, 'tique', 0.2, { pan: -0.2 })); if (d > 0) [2, 6, 10, 14].forEach(s => bt('P', s, 'taque', 0.14, { pan: 0.2 })); if (d > 1) for (let s = 0; s < 16; s += 2) bt('P', s + 1, 'ganza', 0.07);
    } else if (T.bat === 'cinco') {
      [0, 3, 6, 8].forEach((s, i) => bt('L', s, i % 2 ? 'bloco2' : 'bloco1', i ? 0.2 : 0.28, { pan: i % 2 ? 0.3 : -0.3 }));
      for (let s = 0; s < 10; s++) bt('L', s, 'ganza', s === 0 || s === 6 ? 0.16 : 0.09, { pan: 0.1 });
      bt('L', 0, 'bumbo', 0.42); bt('L', 6, 'bumbo', 0.34); if (d > 0) { bt('L', 3, 'aro', 0.24); bt('L', 8, 'aro', 0.24); } if (d > 1) bt('L', 5, 'lata', 0.12, { pan: -0.4 });
      if (fill) [6, 7, 8, 9].forEach((s, i) => bt('L', s, 'tom', 0.16 + i * 0.04, { rate: 1.2 - i * 0.1 }));
      if (d > 0) { bt('P', 0, 'bloco1', 0.14, { pan: -0.3 }); bt('P', 6, 'bloco2', 0.11, { pan: 0.3 }); } if (d > 1) for (const s of [3, 8]) bt('P', s, 'tique', 0.12);
    } else if (T.bat === 'meio') {
      bt('L', 0, 'bumbo', 0.46); if (S.v) bt('L', 10, 'bumbo', 0.3); bt('L', 8, 'aro', 0.3, { rev: 0.4 });
      for (let s = 0; s < 16; s += 2) if (d > 0 || s % 4 === 0) bt('L', s, s === 14 && S.v2 === 1 ? 'chimbalA' : 'chimbal', s % 4 === 0 ? 0.11 : 0.07, { pan: -0.2 });
      if (d > 1) for (const s of [3, 11]) if (chance(.6)) bt('L', s, 'ganza', 0.08);
      if (fill) [12, 14].forEach((s, i) => bt('L', s, 'tom', 0.2, { rate: 1 - i * 0.2, rev: 0.4 }));
      if (d > 1) { bt('P', 0, 'tique', 0.1, { rev: 0.5 }); bt('P', 8, 'taque', 0.08, { rev: 0.5 }); }
    } else {
      [0, 6, 8, 14].forEach(s => bt('L', s, 'bumbo', s % 8 ? 0.26 : 0.38));
      for (const s of (b & 1 ? [2, 6, 11, 14] : [0, 3, 6, 10, 13])) bt('L', s, 'aro', 0.26, { pan: 0.2 });
      for (let s = 0; s < 16; s++) bt('L', s, 'ganza', s % 4 === 2 ? 0.14 : 0.07, { pan: -0.2 });
      if (d > 1) { bt('L', 4, 'bloco1', 0.12, { pan: 0.4 }); bt('L', 11, 'bloco2', 0.12, { pan: 0.4 }); }
      if (d > 0) for (let s = 0; s < 16; s += 2) bt('P', s, 'ganza', s % 4 === 2 ? 0.09 : 0.05, { pan: -0.2 }); if (d > 1) for (const s of [0, 6, 13]) bt('P', s, 'aro', 0.12, { pan: 0.2 });
    }
    return E;
  }

  // ---- agenda ----
  function tocarPasso() {
    const g = grade();
    if (passo === 0) {
      if (bar === 0 && prox) { sec = prox; prox = null; }
      if (!prox && bar === 7) prox = novaSecao(false);
      evs = compasso(sec, bar, prox || sec);
    }
    const t = tBar + posPasso(passo) * espb; acordeAgora = acorde(sec, bar, passo);
    if (t >= pausaAte) for (const e of evs) {
      if (e.s !== passo || (e.c === 'L' && !ligado) || (e.c === 'P' && ligado)) continue;
      const hum = e.n === 'baixo' || e.n === 'bumbo' ? 0.003 : 0.008;
      SOM.tocar(e.n, Object.assign({}, e.o, { t: t + rnd() * hum, mus: true, g: e.o.g * (0.92 + rnd() * 0.16) }));
    }
    passo++; if (passo >= g) { passo = 0; tBar += T.tempos * espb; bar = (bar + 1) % 8; }
  }
  function avancarAte(ate) { if (!T || !vivo) return; while (tBar + posPasso(passo) * espb < ate) tocarPasso(); }
  function agenda() { if (!SOM.AC || !T || !vivo) return; const n = agora(); if (tBar + posPasso(passo) * espb < n - 0.3) { tBar = n + 0.08; passo = 0; } avancarAte(n + 0.22); }
  const volAlvo = () => (save.musica ? (save.vMus == null ? 0.7 : save.vMus) : 0) * (ligado ? 0.9 : 1) * 1.5;   // parada toca menos coisa: compensa para não despencar
  function volume(tc) { if (SOM.AC) SOM.mus.gain.setTargetAtTime(volAlvo(), agora(), tc || 0.25); }
  function comecar() {   // (re)começa o tema atual: tom, andamento, motivo e célula novos
    tom0 = tom = Math.floor(rnd() * 12); sec = null; espb = 60 / (T.bpm[0] + rnd() * (T.bpm[1] - T.bpm[0])); motivo = null; nSec = 0; dens = 0; ultSec = '';
    cel5 = Array.from({ length: 20 }, (_, i) => [0, 2, 1, 3, 2, 4, 1, 3, 0, 5][(i * 3 + Math.floor(rnd() * 2)) % 10] % 4);
    sec = novaSecao(true); prox = null; bar = 0; passo = 0; tBar = agora() + 0.9; pausaAte = 0;   // quase 1 s de folga: os instrumentos são gerados nesse meio-tempo
  }
  function aquecer() {
    if (!T) return; const l = []; for (const n of ['bumbo', 'aro', 'caixa', 'vass', 'chimbal', 'chimbalA', 'prato', 'pratoG', 'ganza', 'bloco1', 'bloco2', 'tique', 'taque', 'lata', 'tom']) l.push([n, 0]);
    for (let m = 30; m <= 63; m += 3) l.push(['baixo', m]); for (let m = 45; m <= 87; m += 3) l.push(['tecla', m]);
    for (let m = 57; m <= 96; m += 3) { l.push(['vibra', m]); l.push(['celesta', m]); } for (let m = 54; m <= 90; m += 3) l.push(['pizz', m]);   // cadências de vitória e de ovo quebrado
    for (const i of new Set(T.leads.concat([T.calmo, T.comp === 'funk' ? 'clav' : T.comp === 'pulso' ? 'marimba' : 'tecla']))) for (let m = REG[i][0] - 1; m <= REG[i][1] + 2; m++) if (m % 3 === 0) l.push([i, m]);
    SOM.aquecer(l, true);
  }
  // cadência de vitória no tom da música: arpejo que sobe, acorde final, prato
  function vitoria() {
    if (!SOM.AC || !T || !save.musica) return; tom = sec.tom; const t = agora() + 0.04, ch = T.final, R = fund(ch), tons = notasDe(ch, [0, 4, 7, 9, 2], 60, 91);
    pausaAte = t + 2.9; const o = (inst, m, gn, q, dur, rev) => SOM.tocar(inst, { midi: m, g: GI[inst] * gn, t: t + q, mus: true, rev: rev == null ? 0.35 : rev, dur });
    SOM.tocar('pratoG', { g: 0.16, t, mus: true, rev: 0.3 }); o('baixo', R, 1, 0, 1.6, 0.1);
    const sobe = tons.filter(m => m >= 64 && m <= 86).filter((_, i) => i % 2 === 0 || i > 5).slice(0, 7);
    sobe.forEach((m, i) => { o('vibra', m, 0.75 + i * 0.04, i * 0.07, 1.2); o('tecla', m - 12, 0.6, i * 0.07, 0.8); });
    const tf = sobe.length * 0.07 + 0.1; vozes(ch).forEach(m => o('tecla', m, 0.9, tf, 2)); o('celesta', perto(tons, 86), 0.9, tf, 2); o('celesta', perto(tons, 79), 0.6, tf, 2); o('baixo', R + 12, 0.9, tf, 2, 0.1); SOM.tocar('bumbo', { g: 0.4, t: t + tf, mus: true });
    ligado = false; dens = 0; sec = novaSecao(false); sec.dens = 0; prox = null; bar = 0; passo = 0; tBar = t + 2.9; evs = []; volume(0.3);
  }
  function perdeu() {
    if (!SOM.AC || !T || !save.musica) return; tom = sec.tom; const t = agora() + 0.04, R = fund([0, 'm7']); pausaAte = t + 1.9;
    [7, 6, 5].forEach((iv, i) => SOM.tocar('pizz', { midi: R + 24 + iv, g: GI.pizz * 0.9, t: t + i * 0.2, mus: true, rev: 0.3 }));
    SOM.tocar('baixo', { midi: R + 3, g: GI.baixo, t: t + 0.62, mus: true, dur: 1 }); SOM.tocar('tom', { g: 0.3, t: t + 0.62, mus: true, rate: 0.7 });
  }
  return {
    iniciar() {
      if (!SOM.AC || !save.musica || !T) return;
      if (!vivo) { vivo = true; comecar(); aquecer(); }
      if (!timer) timer = setInterval(agenda, 40);
      volume(0.5);
    },
    tema(n) {
      const novo = TEMAS[n] ? n : 'F'; if (novo === tid) { if (vivo && sec) { prox = novaSecao(false); } return; }   // mesma sala: a música segue e muda de seção
      tid = novo; T = TEMAS[novo]; if (vivo && SOM.AC) { comecar(); aquecer(); }
    },
    energia(on) {
      if (ligado === on) return; ligado = on; volume(0.2);
      if (on && vivo && SOM.AC && save.musica) { if (sec && sec.dens === 0) sec.dens = 1; SOM.tocar('prato', { g: 0.12, t: agora() + 0.02, mus: true, rev: 0.3, rate: 0.9 }); }
    },
    parar() { if (SOM.AC) SOM.mus.gain.setTargetAtTime(0, agora(), 0.1); clearInterval(timer); timer = null; vivo = false; },
    volume, vitoria, perdeu, avancarAte,
    // notas (MIDI, agudas, subindo) do acorde que está soando: as estrelas tocam nelas
    notasAgora() { if (!T || !sec || !vivo) return [84, 86, 88, 91, 93, 96]; tom = sec.tom; return notasDe(acordeAgora, [0].concat(APOIO[acordeAgora[1]]), 79, 100); },
    semente(n) { rnd = n == null ? Math.random : SOM.rngF(n); },
    get estado() { return { tema: tid, tom: sec ? sec.tom : tom, bpm: T ? 60 / espb : 0, sec: sec && sec.nome, dens, bar, ligado, vivo }; },
    TEMAS,
  };
})();

// ligar o áudio no primeiro toque (o navegador exige um gesto) e pausar quando a aba some
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { ensureAudio(); MUS.iniciar(); }, { passive: true }));
document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) AC.suspend(); else if (save.som || save.musica) AC.resume(); });
