/* Simula partidas do Super Trunfo para medir os três níveis do computador e a duração das partidas.
   Uso: node super-trunfo/testes/simula.js [partidas por confronto]
   "Jogadores" de referência: criança (escolhe o maior número da carta), esperto (o atributo que mais vence no baralho todo)
   e contador (como o nível difícil: sabe quais cartas ainda estão com o adversário, não a ordem). */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..'), PASTAS = { grega: '', egipcia: 'egipcia', romana: 'romana', brasileira: 'brasileira', 'asteca-maia': 'asteca-maia', nordica: 'nordica', hindu: 'hindu' };
const K = 7, N = +process.argv[2] || 3000;
function carrega(d) { const B = new Function(fs.readFileSync(path.join(RAIZ, d, 'baralho.js'), 'utf8') + ';return BARALHO')(); return B.cartas.map(c => ({ cod: c[0], v: c[2], st: c[0] === B.superTrunfo, des: B.desafiantes.includes(c[0]) })); }
function cmp(a, b, k) { if (a.st && !b.des) return 0; if (b.st && !a.des) return 1; return a.v[k] > b.v[k] ? 0 : b.v[k] > a.v[k] ? 1 : -1; }
// a mesma conta do jogo (nucleo/jogo.js, BOT.melhor): chance de vencer cada atributo contra um conjunto de cartas
function melhor(c, contra) {
  let bk = 0, bm = -1;
  for (let k = 0; k < K; k++) { let p = 0; for (const o of contra) { if (o === c) continue; const r = cmp(c, o, k); p += r === 0 ? 1 : r < 0 ? 0.45 : 0; } p += Math.random() * 0.01; if (p > bm) { bm = p; bk = k; } }
  return bk;
}
function maior(c) { const m = Math.max(...c.v), o = []; c.v.forEach((x, k) => x === m && o.push(k)); return o[Math.floor(Math.random() * o.length)]; }
const E = (C) => ({
  aleatorio: () => Math.floor(Math.random() * K),
  facil: c => Math.random() < 0.8 ? maior(c) : Math.floor(Math.random() * K),
  crianca: maior, medio: c => Math.random() < 0.85 ? maior(c) : melhor(c, C),
  esperto: c => melhor(c, C),
  dificil: (c, adv) => melhor(c, adv), contador: (c, adv) => melhor(c, adv),
});
function jogo(C, s0, s1, max, st) {
  const d = [...C]; for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  const m = [[], []]; d.forEach((c, i) => m[i % 2].push(c)); let monte = [], vez = Math.random() < 0.5 ? 0 : 1, r = 0;
  for (;;) {
    const a = m[0].shift(), b = m[1].shift(), k = vez ? s1(b, [a, ...m[0]]) : s0(a, [b, ...m[1]]), v = cmp(a, b, k);
    if (v >= 0) { m[v].push(...(v === 0 ? [a, b] : [b, a]), ...monte); monte = []; vez = v; } else monte.push(a, b);
    r++; if (!m[0].length || !m[1].length || (max && r >= max) || r >= 400) break;
  }
  st.push(r); return m[0].length > m[1].length ? 0 : m[1].length > m[0].length ? 1 : -1;
}
console.log(`% de vitórias do JOGADOR (linha) contra o COMPUTADOR (fácil / médio / difícil), ${N} partidas cada; duração em rodadas (mediana / 90%)`);
for (const [id, pasta] of Object.entries(PASTAS)) {
  const C = carrega(pasta), S = E(C); let out = id.padEnd(12);
  for (const max of [0, 20]) {
    for (const h of ['crianca', 'esperto', 'contador']) {
      out += ` | ${max || 'até o fim'} ${h}:`;
      for (const b of ['facil', 'medio', 'dificil']) { const st = []; let w = 0; for (let i = 0; i < N; i++) if (jogo(C, S[h], S[b], max, st) === 0) w++; st.sort((x, y) => x - y); out += ` ${(100 * w / N).toFixed(0)}%` + (max === 0 && h === 'crianca' ? `(${st[N >> 1]}/${st[Math.floor(N * 0.9)]})` : ''); }
    }
  }
  console.log(out);
}
