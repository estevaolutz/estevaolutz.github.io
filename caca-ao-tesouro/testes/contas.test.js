/* Teste das contas: node caca-ao-tesouro/testes/contas.test.js [amostras por gerador]
   Refaz cada conta por um caminho independente (lê o texto mostrado à criança e calcula com BigInt)
   e confere resposta, resto, faixas de cada nível, histórias, dicas, explicação e a conferência do que é digitado. */
'use strict';
const C = require('../contas.js');
const N = +process.argv[2] || 20000;
let erros = 0, checagens = 0;
const tipos = {};
const falha = (m, q) => { erros++; const k = m.replace(/\d+/g, '#'); tipos[k] = (tipos[k] || 0) + 1; if (tipos[k] <= 3) console.log('ERRO:', m, q ? JSON.stringify(q) : ''); };
const ok = (cond, m, q) => { checagens++; if (!cond) falha(m, q); };
const semTags = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const num = s => BigInt(s.replace(/\./g, ''));
const alg = n => String(n).length;

// calcula a resposta só a partir do texto da conta, como a criança lê
function resolveTexto(txt) {
  ok(/^[\d.]+( [+−×÷] [\d.]+)+$/.test(txt), 'texto da conta fora do padrão: ' + txt);
  const p = txt.split(' '); let v = num(p[0]), resto = null;
  for (let i = 1; i < p.length; i += 2) {
    const n = num(p[i + 1]);
    if (p[i] === '+') v += n; else if (p[i] === '−') v -= n; else if (p[i] === '×') v *= n;
    else if (p[i] === '÷') { resto = v % n; v = v / n; } else falha('operador estranho ' + p[i]);
  }
  return { v, resto };
}
// milhar à brasileira: grupos de 3 com ponto, sem zero à esquerda
const bemFormatado = s => /^([1-9]\d{0,2}(\.\d{3})*|0)$/.test(s);

const FAIXA = {  // [algarismos de a], [algarismos de b] por nível, como diz o Painel dos pais
  add: [, [2, 2, 2, 2], [3, 3, 2, 3], [4, 4, 3, 4], [5, 5, 4, 5], [4, 4, 3, 4]],
  sub: [, [2, 2, 2, 2], [3, 3, 2, 3], [4, 4, 3, 4], [5, 5, 4, 5], [5, 5, 4, 5]],
  mul: [, [1, 1, 1, 2], [2, 2, 1, 1], [3, 3, 1, 1], [2, 2, 2, 2], [3, 3, 2, 2]],
  div: [, [1, 2, 1, 1], [2, 3, 1, 1], [2, 4, 1, 1], [2, 3, 1, 1], [3, 4, 2, 2]]
};

function confereQ(q, onde) {
  const { op, a, b, c, res, res2 } = q;
  // 1. números inteiros, positivos, sem absurdo
  for (const [k, v] of [['a', a], ['b', b], ['res', res]]) ok(Number.isInteger(v) && v > 0, `${onde}: ${k} não é inteiro positivo`, q);
  if (c !== undefined) ok(Number.isInteger(c) && c > 0, onde + ': c inválido', q);
  // 2. resposta refeita a partir do texto
  const t = resolveTexto(q.txt);
  ok(t.v === BigInt(res), `${onde}: resposta ${res} ≠ ${t.v} calculado do texto "${q.txt}"`, q);
  if (op === 'div') {
    if (res2 === null) ok(t.resto === 0n, onde + ': divisão que devia ser exata tem resto', q);
    else { ok(t.resto === BigInt(res2), onde + ': resto errado', q); ok(res2 >= 1 && res2 < b, onde + ': resto fora de 1..divisor-1', q); ok(b * res + res2 === a, onde + ': prova real falhou', q); }
  } else ok(res2 === null, onde + ': resto em conta que não é divisão', q);
  if (op === 'sub') ok(res >= 1 && b < a, onde + ': subtração negativa ou nula', q);
  q.txt.split(' ').filter((_, i) => i % 2 === 0).forEach(s => ok(bemFormatado(s), onde + ': número mal formatado ' + s, q));
  // 3. cabe no teclado do jogo (7 algarismos) e a resposta certa é aceita em todas as formas de digitar
  ok(alg(res) <= 7, onde + ': resposta não cabe no visor', q);
  const r2 = res2 === null ? '' : String(res2);
  ok(C.confere(q, String(res), r2), onde + ': resposta certa recusada', q);
  ok(C.confere(q, ' 00' + res + ' ', res2 === null ? '' : '0' + r2), onde + ': recusou zeros à esquerda/espaços', q);
  ok(C.confere(q, C.fmt(res), r2), onde + ': recusou ponto de milhar', q);
  ok(!C.confere(q, String(res + 1), r2) && !C.confere(q, String(res - 1), r2) && !C.confere(q, '', r2) && !C.confere(q, res + ',0', r2) && !C.confere(q, '-' + res, r2), onde + ': aceitou resposta errada', q);
  if (res2 !== null) {
    ok(!C.confere(q, String(res), '') && !C.confere(q, String(res), String(res2 + 1)), onde + ': aceitou resto errado', q);
    ok(!C.confere(q, String(res - 1), String(res2 + b)), onde + ': aceitou quociente menor com resto maior que o divisor', q);
    if (res !== res2) ok(!C.confere(q, String(res2), String(res)), onde + ': aceitou campos trocados', q);
  }
  // 4. história: mesmos números da conta, pergunta coerente com a operação
  const h = q.historia; ok(typeof h === 'string' && h.length > 20 && !/undefined|NaN|null/.test(h) && /\?$/.test(h), onde + ': história quebrada', q);
  const nh = (h.match(/<b>([\d.]+)<\/b>/g) || []).map(s => Number(num(s.replace(/<\/?b>/g, '')))).sort((x, y) => x - y);
  const esperado = [a, b].concat(c ? [c] : []).sort((x, y) => x - y);
  ok(JSON.stringify(nh) === JSON.stringify(esperado), onde + ': números da história ≠ números da conta', q);
  const ht = semTags(h);
  ok(!/\d/.test(ht.replace(/[\d.]+/g, m => esperado.includes(Number(num(m.replace(/\.$/, '')))) ? '' : m)), onde + ': número sobrando na história: ' + ht, q);
  if (op === 'sub' || op === 'div') { // a ordem importa: o primeiro número citado tem de ser o todo, salvo na frase "b piratas dividem a moedas"
    const prim = Number(num(h.match(/<b>([\d.]+)<\/b>/)[1]));
    ok(prim === a || /piratas dividem/.test(h), onde + ': ordem dos números na história', q);
  }
  if (/piratas no navio/.test(h)) ok(a <= 99 && b <= 99, onde + ': navio com piratas demais', q);
  if (/remou/.test(h)) ok(a <= 9999 && b <= 9999, onde + ': remou longe demais', q);
  if (/bananas no porão/.test(h)) ok(a <= 999, onde + ': bananas demais', q);
  if (/marujos/.test(h)) ok(res <= 12, onde + ': bote lotado', q);
  if (/cocos guardados/.test(h)) ok(res <= 60, onde + ': cesto grande demais', q);
  if (/fileiras/.test(h)) ok(a <= 99, onde + ': fileiras demais', q);
  if (res2 !== null) ok(/sobram\?$/.test(h) && /máximo/.test(h), onde + ': história com resto sem dizer que é o máximo', q);
  if (/ em cada /.test(h) && op === 'mul') { // "a caixas com b em cada uma" e "a fileiras com b em cada uma": a primeiro
    ok(h.indexOf(`<b>${C.fmt(a)}</b>`) <= h.lastIndexOf(`<b>${C.fmt(b)}</b>`), onde + ': ordem na multiplicação', q);
  }
  // 5. dica: sem lixo e com contas certas
  const d = C.dicaHTML(q), dt = semTags(d);
  ok(d.length > 20 && !/undefined|NaN|null/.test(d), onde + ': dica quebrada', q);
  if (op === 'add' || op === 'sub') {
    for (const n of esperado) ok(dt.includes(String(n)), onde + ': conta armada sem o número ' + n, q);
    const armada = semTags(d.split('<div class="lin"')[0]);
    ok(!armada.includes(String(res)) || esperado.some(n => String(n).includes(String(res))), onde + ': a conta armada entrega a resposta', q);
  }
  if (op === 'mul') {
    if (a <= 10 && b <= 10) { ok((d.match(/<i><\/i>/g) || []).length === res, onde + ': bolinhas ≠ produto', q); ok(d.includes(`repeat(${b},`) && dt.includes(`${a} fileiras com ${b} bolinhas`), onde + ': grade de bolinhas', q); }
    else if (/Quebre/.test(d)) {
      const m = dt.match(/([\d.]+) × ([\d.]+) = ((?:\([\d.]+ × [\d.]+\)(?: \+ )?)+)/); ok(!!m, onde + ': dica de quebrar fora do padrão', q);
      if (m) { let s = 0n; const ps = [...m[3].matchAll(/\(([\d.]+) × ([\d.]+)\)/g)]; ps.forEach(x => s += num(x[1]) * num(x[2])); ok(s === BigInt(res) && num(m[1]) * num(m[2]) === BigInt(res) && ps.length >= 2, onde + ': pedaços não somam o produto', q); }
    } else {
      const m = dt.match(/: (\d) × ([\d.]+) = \? Depois escreva (um zero|(\d) zeros) no final, porque ([\d.]+) é (\d) × ([\d.]+)\./); ok(!!m, onde + ': dica dos zeros fora do padrão', q);
      if (m) { const z = m[3] === 'um zero' ? 1 : +m[4]; ok(BigInt(m[1]) * num(m[2]) * BigInt(10 ** z) === BigInt(res) && num(m[5]) === BigInt(m[6]) * num(m[7]) && num(m[7]) === BigInt(10 ** z), onde + ': dica dos zeros errada', q); }
    }
  }
  if (op === 'div') {
    if (/Reparta/.test(d)) { ok((d.match(/class="grupo"/g) || []).length === b && (d.match(/<i><\/i>/g) || []).length === a, onde + ': grupos de bolinhas errados', q); }
    else if (/tabuada/.test(d)) {
      const l = dt.match(/:\s*((?:[\d.]+, )*[\d.]+) Quantos números/); ok(!!l, onde + ': lista da tabuada fora do padrão', q);
      if (l) { const v = l[1].split(', ').map(s => Number(num(s))); ok(v.length === res && v.every((x, i) => x === b * (i + 1)) && v[v.length - 1] <= a && v[v.length - 1] + b > a, onde + ': lista da tabuada errada', q); }
    } else {
      const m = dt.match(/(\d+) × (\d+) = ([\d.]+) · (\d+) × (\d+) = ([\d.]+) A resposta está de (\d+) a (\d+)\./); ok(!!m, onde + ': dica de aproximação fora do padrão', q);
      if (m) ok(+m[1] === b && +m[4] === b && BigInt(m[1]) * BigInt(m[2]) === num(m[3]) && BigInt(m[4]) * BigInt(m[5]) === num(m[6]) && +m[2] <= res && res <= +m[5] && +m[7] === +m[2] && +m[8] === +m[5] && Number(num(m[3])) <= a && a <= Number(num(m[6])) + (res2 === null ? 0 : b), onde + ': dica de aproximação errada', q);
    }
    if (res2 !== null) ok(dt.includes(`sempre menor que ${b}.`), onde + ': dica sem a regra do resto', q);
  }
  // 6. explicação mostrada depois do segundo erro
  const e = semTags(C.explicacao(q));
  ok(e.startsWith(q.txt + ' = ' + C.fmt(res)) && !/undefined|NaN/.test(e), onde + ': explicação', q);
  if (op === 'div') { const m = e.match(/porque (\d+) × ([\d.]+) = ([\d.]+)(?:, e ([\d.]+) \+ (\d+) = ([\d.]+))?\)/); ok(!!m && BigInt(m[1]) * num(m[2]) === num(m[3]) && (res2 === null ? num(m[3]) === BigInt(a) : num(m[4]) + BigInt(m[5]) === num(m[6]) && num(m[6]) === BigInt(a) && +m[5] === res2), onde + ': prova real da explicação', q); }
  // 7. o comentário do erro nunca é dado para a resposta certa, nem sai quebrado
  for (const x of [res + 1, res - 1, res + 10, res * 10, a + b, Math.abs(a - b), a, b]) {
    if (x === res || x < 0) continue;
    const m = C.analisaErro(q, String(x), res2 === null ? '' : String(res2)); ok(typeof m === 'string' && !/undefined|NaN/.test(m), onde + ': analisaErro quebrado', q);
  }
}

console.log(`Amostras por gerador: ${N}`);
const linhas = [];
for (const op of ['add', 'sub', 'mul', 'div']) for (let nv = 1; nv <= 5; nv++) {
  const e0 = erros, vistos = new Set(); let mn = Infinity, mx = 0;
  const f = FAIXA[op][nv];
  for (let i = 0; i < N; i++) {
    const q = C.gerar(op, nv), onde = `${op} nível ${nv}`;
    ok(q.op === op && q.nv === nv, onde + ': op/nível', q);
    confereQ(q, onde);
    ok(alg(q.a) >= f[0] && alg(q.a) <= f[1] && alg(q.b) >= f[2] && alg(q.b) <= f[3], onde + ': quantidade de algarismos fora do nível', q);
    if (op === 'add') ok((nv === 5) === (q.c !== undefined), onde + ': terceira parcela', q);
    if (op === 'mul' && nv >= 2) ok(q.a > 10 && q.a % 1000 !== 0, onde + ': multiplicação boba', q);
    if (op === 'div') ok(q.b >= 2 && q.res >= 2, onde + ': divisão boba', q);
    vistos.add(q.txt); mn = Math.min(mn, q.res); mx = Math.max(mx, q.res);
  }
  linhas.push(`${op} nível ${nv}: ${N} amostras, ${vistos.size} contas diferentes, respostas de ${mn} a ${mx}, erros ${erros - e0}`);
}
for (const op of ['add', 'sub', 'mul', 'div']) for (const g of [1, 2]) {
  const e0 = erros, vistos = new Set(); let mn = Infinity, mx = 0;
  for (let i = 0; i < N; i++) {
    const q = C.gerarMental(op, g), onde = `${op} de cabeça grau ${g}`;
    confereQ(q, onde);
    ok(q.mental === true && q.res2 === null && q.c === undefined, onde + ': conta de cabeça com resto ou 3 parcelas', q);
    ok(q.a <= 999 && q.b <= 99 * 10 && q.res <= 1800, onde + ': grande demais para fazer de cabeça', q);
    if (g === 2) { // de cabeça: ou os dois são dezenas exatas, ou o segundo número tem no máximo 2 algarismos
      if (op === 'add' || op === 'sub') ok((q.a % 10 === 0 && q.b % 10 === 0) || q.b <= 89, onde + ': soma/subtração comprida demais', q);
      if (op === 'mul') ok(q.b <= 9 && (q.a % 10 === 0 || q.a <= 20), onde + ': multiplicação comprida demais', q);
      if (op === 'div') ok(q.b <= 9 && (q.res % 10 === 0 || q.res <= 20), onde + ': divisão comprida demais', q);
    }
    vistos.add(q.txt); mn = Math.min(mn, q.res); mx = Math.max(mx, q.res);
  }
  linhas.push(`${op} de cabeça grau ${g}: ${N} amostras, ${vistos.size} contas diferentes, respostas de ${mn} a ${mx}, erros ${erros - e0}`);
}

/* enganos comuns: cada um tem de ser reconhecido */
const Q = (op, a, b, extra) => Object.assign({ op, a, b, c: undefined, res: op === 'add' ? a + b : op === 'sub' ? a - b : op === 'mul' ? a * b : Math.floor(a / b), res2: null, txt: `${C.fmt(a)} ${C.SIM[op]} ${C.fmt(b)}` }, extra || {});
const casos = [
  [Q('add', 478, 356), '724', '', /vai um/], [Q('add', 478, 356), '122', '', /subtraiu/], [Q('add', 478, 356), '844', '', /dezenas/],
  [Q('sub', 632, 187), '555', '', /pedir emprestado/], [Q('sub', 632, 187), '819', '', /somou/], [Q('sub', 632, 187), '545', '', /centenas/], [Q('sub', 632, 187), '446', '', /unidades/],
  [Q('mul', 7, 8), '15', '', /somou/], [Q('mul', 7, 8), '63', '', /vizinho/], [Q('mul', 30, 7), '2100', '', /zeros/], [Q('mul', 30, 7), '21', '', /zeros/],
  [Q('div', 72, 9), '63', '', /subtraiu/], [Q('div', 72, 9), '7', '', /9 × 7 = 63\. Ainda não chegou em 72/], [Q('div', 72, 9), '9', '', /9 × 9 = 81\. Passou de 72/], [Q('div', 240, 6), '4', '', /casas/],
  [Q('div', 47, 5, { res2: 2 }), '2', '9', /trocados/], [Q('div', 47, 5, { res2: 2 }), '8', '7', /menor que 5/], [Q('div', 47, 5, { res2: 2 }), '9', '3', /resto está grande/], [Q('div', 47, 5, { res2: 2 }), '9', '1', /conferir o resto/], [Q('div', 47, 5, { res2: 2 }), '10', '0', /já passa de 47/],
  [Q('add', 478, 356), 'abc', '', /^$/], [Q('add', 478, 356), '900', '', /^$/]
];
for (const [q, r0, r1, re] of casos) { const m = C.analisaErro(q, r0, r1); ok(re.test(m), `analisaErro(${q.txt}, ${r0}, ${r1}) = "${m}"`); ok(!C.confere(q, r0, r1), 'caso de erro aceito como certo: ' + q.txt + ' ' + r0); }
/* digitação */
ok(C.numero('007') === 7 && C.numero(' 1.234 ') === 1234 && isNaN(C.numero('1,5')) && isNaN(C.numero('')) && isNaN(C.numero('-3')) && isNaN(C.numero('1e3')) && isNaN(C.numero('12a')), 'numero()');
ok(C.fmt(0) === '0' && C.fmt(999) === '999' && C.fmt(1000) === '1.000' && C.fmt(89999) === '89.999' && C.fmt(1234567) === '1.234.567', 'fmt()');

linhas.forEach(l => console.log(' ', l));
console.log(`${checagens} checagens, ${erros} erros`);
process.exit(erros ? 1 : 0);
