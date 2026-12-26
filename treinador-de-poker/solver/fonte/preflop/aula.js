/* atualiza a lição do curso com as aberturas calculadas */
const fs=require('fs'),E=require('../engine/engine.js');require('../content/preflop6.js');const R='AKQJT98765432';
function resumo(S){const o=[];const seq=(l,f)=>{ // l: lista de rótulos do melhor ao pior
  let i=0;while(i<l.length){if(!S.has(l[i])){i++;continue}let j=i;while(j+1<l.length&&S.has(l[j+1]))j++;o.push(i===0?(j===0?l[0]:l[j]+'+'):i===j?l[i]:l[j]+'-'+l[i]);i=j+1}};
 seq([...R].map(r=>r+r));for(const t of'so')for(let a=0;a<12;a++)seq([...R].slice(a+1).map(b=>R[a]+b+t));return o.join(', ')}
const L=['UTG','HJ','CO','BTN'].map((p,i)=>{const t=E.solved('ffff'.slice(0,i)),r=t.actions.find(a=>a.k==='r');return`${p} (cerca de ${Math.round(E.solvedPct('ffff'.slice(0,i)))}%): ${resumo(new Set(E.HANDS.filter((h,j)=>r.freq[j]>=.5&&t.actions.find(a=>a.k==='f').loss[j]>.005)))}.`});
let s=fs.readFileSync(__dirname+'/../content/course.js','utf8');const i=s.search(/Faixas (de partida|calculadas) para seis jogadores/),j=s.indexOf('Leia \\"+\\" como',i);if(i<0||j<0)throw 1;
s=s.slice(0,i)+('Faixas calculadas para seis jogadores com 100 bb e taxa de 5%, abrindo para 2,5 bb. São as mãos que a solução abre. Ficaram de fora algumas em que abrir ou desistir dá quase no mesmo. As porcentagens exatas e as respostas a cada aumento estão em Treinos.\n\n'+L.join('\n')+'\n\n').replace(/\n/g,'\\n')+s.slice(j);
fs.writeFileSync(__dirname+'/../content/course.js',s);console.log(L.join('\n'));
