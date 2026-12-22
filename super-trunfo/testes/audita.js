/* Auditoria dos baralhos do Super Trunfo: node super-trunfo/testes/audita.js
   Confere contagem (48), códigos A1…D12 em ordem, um Super Trunfo, desafiantes e leque válidos, 7 atributos de 1 a 10,
   nomes e imagens repetidos, arquivos locais existentes, textos preenchidos e pontuados. Sai com erro se achar problema. */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..'), PASTAS = { grega: '', egipcia: 'egipcia', romana: 'romana', brasileira: 'brasileira', 'asteca-maia': 'asteca-maia', nordica: 'nordica', hindu: 'hindu' };
let total = 0;
for (const [id, d] of Object.entries(PASTAS)) {
  const B = new Function(fs.readFileSync(path.join(RAIZ, d, 'baralho.js'), 'utf8') + ';return BARALHO')(), p = [];
  if (B.id !== id) p.push('id ' + B.id);
  if (B.cartas.length !== 48) p.push('contagem ' + B.cartas.length);
  const cods = B.cartas.map(c => c[0]), esp = []; for (const g of 'ABCD') for (let i = 1; i <= 12; i++) esp.push(g + i);
  if (cods.join() !== esp.join()) p.push('códigos fora de ordem ou repetidos: ' + cods.filter((c, i) => c !== esp[i]).join(','));
  if (Object.keys(B.grupos).join('') !== 'ABCD') p.push('grupos ' + Object.keys(B.grupos));
  const nomes = {}, imgs = {};
  for (const [cod, nome, v, img, obra, mito] of B.cartas) {
    if (v.length !== 7) p.push(cod + ': ' + v.length + ' atributos');
    v.forEach(x => { if (!Number.isInteger(x) || x < 1 || x > 10) p.push(cod + ': valor ' + x); });
    if (nomes[nome]) p.push('nome repetido ' + nome + ' (' + cod + ', ' + nomes[nome] + ')'); nomes[nome] = cod;
    if (imgs[img]) p.push('imagem repetida ' + cod + '/' + imgs[img]); imgs[img] = cod;
    if (!obra || !mito) p.push(cod + ': sem obra ou sem mito');
    if (img.startsWith('img/') && !fs.existsSync(path.join(RAIZ, d, img))) p.push(cod + ': arquivo ausente ' + img);
    if (!/[.!?…]$/.test(mito)) p.push(cod + ': mito sem ponto final');
    if (/\s{2,}|\s[,.;:!?]/.test(nome + obra + mito)) p.push(cod + ': espaço sobrando');
  }
  if (typeof B.superTrunfo !== 'string' || !cods.includes(B.superTrunfo)) p.push('Super Trunfo inválido');
  (B.desafiantes || []).forEach(c => { if (!cods.includes(c) || c === B.superTrunfo) p.push('desafiante inválido ' + c); });
  B.leque.forEach(c => { if (!cods.includes(c)) p.push('leque inválido ' + c); });
  Object.keys(B.enquadramento || {}).forEach(c => { if (!cods.includes(c)) p.push('enquadramento inválido ' + c); });
  ['facil', 'medio', 'dificil'].forEach(k => { if (!B.bots[k]) p.push('falta adversário ' + k); });
  const tot = B.cartas.map(c => c[2].reduce((a, b) => a + b, 0)), nome = c => B.cartas.find(x => x[0] === c)[1];
  const dez = B.cartas.filter(c => c[2].includes(10)).length, fracas = B.cartas.filter(c => Math.max(...c[2]) <= 7).map(c => c[0] + ' ' + c[1]);
  console.log(`${id.padEnd(12)} ${B.cartas.length} cartas | Super Trunfo ${B.superTrunfo} ${nome(B.superTrunfo)} | desafiantes ${B.desafiantes.map(nome).join(', ')} | soma dos atributos ${Math.min(...tot)}–${Math.max(...tot)} (média ${(tot.reduce((a, b) => a + b) / 48).toFixed(1)}) | cartas com algum 10: ${dez} | imagens locais ${B.cartas.filter(c => c[3].startsWith('img/')).length}, do Commons ${B.cartas.filter(c => !c[3].startsWith('img/')).length}`);
  if (fracas.length) console.log('   sem nenhum atributo acima de 7: ' + fracas.join('; '));
  console.log('   problemas: ' + (p.length ? p.join(' | ') : 'nenhum')); total += p.length;
}
process.exit(total ? 1 : 0);
