/* faixas de cada situação: uma linha com pote, stack e nome; duas linhas com 1326 pesos (quem fala antes, quem fala depois) */
const fs=require('fs'),E=require('../engine/engine.js');require('../content/preflop6.js');const R='23456789TJQKA',N='cdhs',id=c=>R.indexOf(c[0])*4+N.indexOf(c[1]);
const S=[['fffrfc','BB','BTN',55,975],['ffrffc','BB','CO',55,975],['ffffrc','SB','BB',60,970],['fffrfrc','BB','BTN',245,880],['fffrrfc','SB','BTN',230,890]];
const w=l=>{const v=Array(1326).fill(0);for(const[a,b,p]of l){let x=id(a),y=id(b);if(x>y)[x,y]=[y,x];v[x*(101-x)/2+y-1]=p}return v.join(' ')};
fs.writeFileSync(__dirname+'/faixas.txt',S.map(([k,o,i,p,s])=>[k+' '+p+' '+s,w(E.solvedRange(k,o)),w(E.solvedRange(k,i))].join('\n')).join('\n')+'\n');
for(const[k,o,i]of S)console.log(k,E.solvedRange(k,o).length,E.solvedRange(k,i).length);
