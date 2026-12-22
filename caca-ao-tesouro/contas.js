/* Caça ao Tesouro da Matemática — as contas.
   Tudo o que é número fica aqui: gerador de perguntas, histórias, dicas, explicação e conferência da resposta.
   Sem tela: roda no navegador (window.Contas) e no Node (testes/contas.test.js). */
(function (g) {
'use strict';

function cria(R) {
  R = R || Math.random;
  const rnd = (a, b) => Math.floor(R() * (b - a + 1)) + a;
  const pick = a => a[Math.floor(R() * a.length)];
  // milhar com ponto, à brasileira (feito à mão para dar igual em qualquer aparelho)
  const fmt = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  const SIM = { add: '+', sub: '−', mul: '×', div: '÷' };

  /* ---------- perguntas dos níveis 1 a 5 (conta no papel) ---------- */
  function gerar(op, nv) {
    nv = Math.max(1, Math.min(5, nv | 0));
    let a, b, c, r = 0, res, res2 = null;
    if (op === 'add') {
      if (nv === 1) { a = rnd(12, 89); b = rnd(11, 89); }
      else if (nv === 2) { a = rnd(120, 899); b = rnd(45, 899); }
      else if (nv === 3) { a = rnd(1200, 8999); b = rnd(150, 8999); }
      else if (nv === 4) { a = rnd(12000, 89999); b = rnd(1500, 89999); }
      else { a = rnd(1200, 9999); b = rnd(300, 9999); c = rnd(100, 4999); }
      res = a + b + (c || 0);
    } else if (op === 'sub') {
      if (nv === 1) { a = rnd(30, 99); b = rnd(11, a - 5); }
      else if (nv === 2) { a = rnd(200, 999); b = rnd(45, a - 20); }
      else if (nv === 3) { a = pick([rnd(1000, 9999), rnd(1, 9) * 1000, rnd(10, 99) * 100]); b = rnd(120, a - 50); }
      else if (nv === 4) { a = rnd(10000, 99999); b = rnd(1500, a - 500); }
      else { a = rnd(2, 9) * 10000 + pick([0, 0, rnd(1, 9) * 100]); b = rnd(1200, a - 800); }
      res = a - b;
    } else if (op === 'mul') {
      if (nv === 1) { a = rnd(2, 9); b = rnd(2, 10); }
      else if (nv === 2) { a = rnd(12, 99); b = rnd(2, 9); }
      else if (nv === 3) { a = rnd(102, 999); b = rnd(2, 9); }
      else if (nv === 4) { a = rnd(12, 99); b = rnd(11, 99); }
      else { a = rnd(102, 999); b = rnd(11, 99); }
      res = a * b;
    } else if (op === 'div') {
      if (nv === 1) { b = rnd(2, 9); res = rnd(2, 10); a = b * res; }
      else if (nv === 2) { b = rnd(2, 9); res = rnd(11, 30); a = b * res; }
      else if (nv === 3) { b = rnd(2, 9); res = rnd(21, 150); a = b * res; }
      else if (nv === 4) { b = rnd(3, 9); res = rnd(8, 99); r = rnd(1, b - 1); a = b * res + r; res2 = r; }
      else { b = rnd(11, 25); res = rnd(12, 60); a = b * res; }
    } else throw new Error('operação desconhecida: ' + op);
    return monta({ op, nv, a, b, c, res, res2 });
  }

  /* ---------- perguntas de cabeça (Vulcão Relâmpago) ---------- */
  // grau 1 = as do nível 1; grau 2 = números maiores, mas redondos ou sem conta comprida
  function gerarMental(op, grau) {
    if (grau <= 1) { const q = gerar(op, 1); q.mental = true; return q; }
    let a, b, res;
    if (op === 'add') {
      if (R() < 0.5) { a = rnd(12, 89) * 10; b = rnd(11, 89) * 10; } else { a = rnd(101, 899); b = rnd(11, 89); }
      res = a + b;
    } else if (op === 'sub') {
      if (R() < 0.5) { a = rnd(30, 99) * 10; b = rnd(11, a / 10 - 5) * 10; } else { a = rnd(120, 999); b = rnd(11, 89); }
      res = a - b;
    } else if (op === 'mul') {
      if (R() < 0.5) { a = rnd(2, 9) * 10; b = rnd(2, 9); } else { a = rnd(11, 20); b = rnd(2, 9); }
      res = a * b;
    } else if (op === 'div') {
      b = rnd(2, 9); res = R() < 0.5 ? rnd(2, 9) * 10 : rnd(11, 20); a = b * res;
    } else throw new Error('operação desconhecida: ' + op);
    const q = monta({ op, nv: 2, a, b, c: undefined, res, res2: null }); q.mental = true; return q;
  }

  function monta(q) {
    const { op, a, b, c } = q;
    q.txt = c ? `${fmt(a)} + ${fmt(b)} + ${fmt(c)}` : `${fmt(a)} ${SIM[op]} ${fmt(b)}`;
    q.historia = historia(q);
    return q;
  }

  /* ---------- histórias (só entram as que fazem sentido com o tamanho dos números) ---------- */
  function historia(q) {
    const { op, a, b, c, res, res2 } = q, A = `<b>${fmt(a)}</b>`, B = `<b>${fmt(b)}</b>`, o = [];
    if (op === 'add') {
      if (c) return `Três baús guardam ${A}, ${B} e <b>${fmt(c)}</b> moedas. Quantas moedas há ao todo?`;
      o.push(`O navio tinha ${A} moedas e achou mais ${B}. Quantas moedas tem agora?`);
      if (a <= 99 && b <= 99) o.push(`São ${A} piratas no navio azul e ${B} no vermelho. Quantos piratas ao todo?`);
      else o.push(`A Ilha do Norte tem ${A} coqueiros e a Ilha do Sul tem ${B}. Quantos coqueiros nas duas ilhas juntas?`);
      if (a <= 9999 && b <= 9999) o.push(`Você remou ${A} metros de manhã e ${B} metros à tarde. Quantos metros no total?`);
      else o.push(`O navio navegou ${A} metros ontem e ${B} metros hoje. Quantos metros no total?`);
    } else if (op === 'sub') {
      o.push(`O baú tinha ${A} pérolas. O polvo roubou ${B}. Quantas pérolas sobraram?`);
      if (a <= 9999) o.push(`A ilha fica a ${A} metros. Você já remou ${B} metros. Quantos metros faltam?`);
      else o.push(`A ilha fica a ${A} metros. O navio já navegou ${B} metros. Quantos metros faltam?`);
      if (a <= 999) o.push(`Havia ${A} bananas no porão. Os macacos comeram ${B}. Quantas bananas restaram?`);
      else o.push(`O capitão tinha ${A} moedas e gastou ${B} no porto. Com quantas moedas ele ficou?`);
    } else if (op === 'mul') {
      o.push(`São ${A} caixas com ${B} bananas em cada uma. Quantas bananas ao todo?`);
      o.push(`Cada baú guarda ${A} moedas. Quantas moedas há em ${B} baús?`);
      if (a <= 99) o.push(`O pomar da ilha tem ${A} fileiras com ${B} coqueiros em cada uma. Quantos coqueiros ao todo?`);
    } else if (op === 'div') {
      if (res2 !== null) return pick([
        `${B} piratas dividem ${A} moedas em partes iguais, o máximo que der para cada um. Quantas moedas cada um recebe e quantas sobram?`,
        `${A} cocos vão para ${B} cestos, a mesma quantidade em cada um, o máximo que der. Quantos cocos ficam em cada cesto e quantos sobram?`]);
      o.push(`${A} moedas divididas igualmente entre ${B} piratas. Quantas moedas cada um recebe?`);
      if (res <= 60) o.push(`${A} cocos guardados em ${B} cestos, a mesma quantidade em cada um. Quantos cocos em cada cesto?`);
      else o.push(`${A} moedas guardadas em ${B} baús, a mesma quantidade em cada um. Quantas moedas em cada baú?`);
      if (res <= 12) o.push(`${A} marujos em ${B} botes, o mesmo número em cada um. Quantos marujos em cada bote?`);
    }
    return pick(o);
  }

  /* ---------- dica (aparece depois do primeiro erro) ---------- */
  function dicaHTML(q) {
    const { op, a, b, c, res } = q;
    if (op === 'add' || op === 'sub') {
      const nums = [a, b].concat(c ? [c] : []), w = Math.max(...nums.map(n => String(n).length)) + 1;
      const lin = nums.map((n, i) => (i === nums.length - 1 ? SIM[op] : '&nbsp;') + String(n).padStart(w - 1, ' ').replace(/ /g, '&nbsp;'));
      const arm = `<div class="centro"><div class="armado">${lin.slice(0, -1).join('<br>')}<br>${lin[lin.length - 1]}<div class="lin" style="height:6px"></div></div></div>`;
      return arm + (op === 'add'
        ? '<b>Monte a conta em pé.</b> Comece pelas unidades, da direita para a esquerda. Se a soma de uma casa passar de 9, escreva só a unidade e <b>vai um</b> para a casa do lado.'
        : '<b>Monte a conta em pé.</b> Comece pelas unidades. Se o algarismo de cima for menor, <b>peça emprestado</b> à casa do lado (ela perde 1 e você ganha 10).');
    }
    if (op === 'mul') {
      if (a <= 10 && b <= 10) {
        let p = ''; for (let i = 0; i < a * b; i++) p += '<i></i>';
        return `<div class="centro"><div class="pontos" style="grid-template-columns:repeat(${b},11px)">${p}</div></div><b>${a} fileiras</b> com <b>${b} bolinhas</b> em cada uma. Conte de ${b} em ${b}!`;
      }
      const [gr, pq] = a >= b ? [a, b] : [b, a];
      const partes = [], s = String(gr);
      for (let i = 0; i < s.length; i++) { const d = +s[i]; if (d) partes.push(d * 10 ** (s.length - 1 - i)); }
      if (partes.length === 1) {
        const z = s.length - 1, d = +s[0];
        return `<b>Tire os zeros, faça a conta e devolva os zeros:</b><br>${d} × ${fmt(pq)} = ?<br>Depois escreva ${z === 1 ? 'um zero' : z + ' zeros'} no final, porque ${fmt(gr)} é ${d} × ${fmt(10 ** z)}.`;
      }
      return `<b>Quebre o número em pedaços:</b><br>${fmt(gr)} × ${fmt(pq)} = ${partes.map(x => `(${fmt(x)} × ${fmt(pq)})`).join(' + ')}<br>Faça cada pedaço e depois some tudo.`;
    }
    if (op === 'div') {
      const comResto = q.res2 !== null;
      if (a <= 40 && !comResto) {
        let gs = ''; for (let i = 0; i < b; i++) { let d = ''; for (let j = 0; j < res; j++) d += '<i></i>'; gs += `<div class="grupo">${d}</div>`; }
        return `Reparta <b>${a}</b> bolinhas em <b>${b}</b> grupos iguais:<div class="grupos">${gs}</div>Quantas ficaram em cada grupo?`;
      }
      let t;
      if (res <= 12) {
        const l = []; for (let k = 1; k <= res; k++) l.push(fmt(b * k));
        t = `<b>Use a tabuada do ${b}.</b> Conte de ${b} em ${b} até chegar ${comResto ? 'o mais perto de ' + fmt(a) + ', sem passar' : 'em ' + fmt(a)}:<br>${l.join(', ')}<br>Quantos números você contou?`;
      } else {
        const passo = res >= 100 ? 50 : 10, lo = Math.floor(res / passo) * passo, hi = lo + passo;
        t = `<b>Qual número vezes ${b} chega perto de ${fmt(a)}?</b><br>${b} × ${lo} = ${fmt(b * lo)} &nbsp;·&nbsp; ${b} × ${hi} = ${fmt(b * hi)}<br>A resposta está de ${lo} a ${hi}. Vá ajustando de pouquinho em pouquinho.`;
      }
      if (comResto) t += `<br><b>Resto</b> é o que sobra no final. Ele é sempre menor que ${b}.`;
      return t;
    }
    return '';
  }

  function explicacao(q) {
    if (q.res2 !== null) return `${q.txt} = <b>${fmt(q.res)}</b> e sobra <b>${q.res2}</b> (porque ${q.b} × ${fmt(q.res)} = ${fmt(q.b * q.res)}, e ${fmt(q.b * q.res)} + ${q.res2} = ${fmt(q.a)})`;
    if (q.op === 'div') return `${q.txt} = <b>${fmt(q.res)}</b> (porque ${q.b} × ${fmt(q.res)} = ${fmt(q.a)})`;
    return `${q.txt} = <b>${fmt(q.res)}</b>`;
  }

  /* ---------- conferência ---------- */
  // aceita espaços, pontos de milhar e zeros à esquerda; qualquer outra coisa (vírgula, letra, vazio) não é número
  function numero(s) {
    s = String(s == null ? '' : s).replace(/[\s.]/g, '');
    return /^\d{1,9}$/.test(s) ? parseInt(s, 10) : NaN;
  }
  function confere(q, r0, r1) {
    if (numero(r0) !== q.res) return false;
    return q.res2 === null || numero(r1) === q.res2;
  }

  /* ---------- o erro ensina: reconhece os enganos mais comuns ---------- */
  function casas(n, w) { return String(n).padStart(w, '0').split('').map(Number); }
  function analisaErro(q, r0, r1) {
    const x = numero(r0), y = numero(r1), { op, a, b, c, res, res2 } = q;
    if (isNaN(x)) return '';
    if (res2 !== null) {
      if (isNaN(y)) return '';
      if (x === res2 && y === res && res !== res2) return 'Os números estão certos, mas em lugares trocados: o primeiro quadro é o de cada um, o segundo é o resto.';
      if (b * x + y === a && y >= b) return `Ainda dá para repartir mais: o resto (${y}) tem de ser menor que ${b}.`;
      if (x === res) return b * x + y > a ? `Cada um recebe ${fmt(res)}, isso está certo! Mas o resto está grande demais: ${b} × ${fmt(res)} + ${y} passa de ${fmt(a)}.` : `Cada um recebe ${fmt(res)}, isso está certo! Falta só conferir o resto: quanto falta de ${b} × ${fmt(res)} até ${fmt(a)}?`;
      if (b * x > a) return `${b} × ${fmt(x)} = ${fmt(b * x)}, que já passa de ${fmt(a)}. Cada um recebe menos.`;
      return '';
    }
    if (op === 'add') {
      if (x === Math.abs(a - b) && !c) return 'Parece que você subtraiu. Aqui é para <b>juntar</b> os dois números.';
      const w = String(res).length, ds = [a, b].concat(c ? [c] : []).map(n => casas(n, w));
      const semVaiUm = +ds[0].map((_, i) => ds.reduce((s, d) => s + d[i], 0) % 10).join('');
      if (x === semVaiUm && semVaiUm !== res) return 'Você esqueceu o <b>vai um</b> em alguma casa. Quando a soma de uma casa passa de 9, a dezena sobe para a casa do lado.';
    }
    if (op === 'sub') {
      if (x === a + b) return 'Parece que você somou. Aqui é para <b>tirar</b> o segundo número do primeiro.';
      const w = String(a).length, da = casas(a, w), db = casas(b, w);
      const invertido = +da.map((d, i) => Math.abs(d - db[i])).join('');
      if (x === invertido && invertido !== res) return 'Em alguma casa você tirou o algarismo de cima do de baixo. Quando o de cima é menor, é preciso <b>pedir emprestado</b> à casa do lado.';
    }
    if (op === 'mul') {
      if (x === a + b) return 'Parece que você somou. Aqui é para <b>multiplicar</b>: ' + fmt(a) + ' repetido ' + fmt(b) + ' vezes.';
      if (a <= 10 && b <= 10 && (x === a * (b + 1) || x === a * (b - 1) || x === (a + 1) * b || x === (a - 1) * b)) return 'Passou perto: esse é um vizinho na tabuada. Conte de novo com calma.';
      if (x === res * 10 || x * 10 === res) return 'Os algarismos estão certos, mas confira os <b>zeros</b> no final.';
    }
    if (op === 'div') {
      if (x === a - b) return 'Parece que você subtraiu. Aqui é para <b>repartir</b> em partes iguais.';
      if (x === res * 10 || x * 10 === res) return 'Os algarismos estão certos, mas confira quantas <b>casas</b> a resposta tem.';
      if (x > 0 && x < 100000) return `Confira multiplicando: ${b} × ${fmt(x)} = ${fmt(b * x)}. ${b * x > a ? 'Passou de' : 'Ainda não chegou em'} ${fmt(a)}.`;
    }
    if (op === 'add' || op === 'sub') {
      const d = Math.abs(x - res), s = String(d);
      if (/^[1-9]0*$/.test(s) && String(x).length === String(res).length) {
        const nome = ['das unidades', 'das dezenas', 'das centenas', 'dos milhares', 'das dezenas de milhar', 'das centenas de milhar'][s.length - 1];
        if (nome) return `Só a casa <b>${nome}</b> está diferente do resultado certo.`;
      }
    }
    return '';
  }

  return { gerar, gerarMental, dicaHTML, explicacao, confere, analisaErro, numero, fmt, SIM };
}

const api = cria();
api.cria = cria;
if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.Contas = api;
})(typeof window !== 'undefined' ? window : globalThis);
