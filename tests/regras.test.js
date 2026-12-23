// Regras e robôs sem tela: frotas válidas e partidas inteiras em todos os níveis, tamanhos e com poderes.
const R=require("../www/regras.js"), assert=require("assert");
let jogos=0; const media={};
for(const m in R.MODES) for(const pw of[false,true]) for(const lvl in R.BOTS){ const M=R.MODES[m]; let soma=0; const N=m==="classica"?25:60;
  for(let k=0;k<N;k++){ const A=R.newSide("a",pw), B=R.newSide("b",pw); B.ships=R.randomFleet(M); const o=R.occ(B.ships);
    assert.equal(Object.keys(o).length,Object.entries(M.fleet).reduce((s,[t,n])=>s+n*R.TYPES[t].s,0));
    for(const c in o){ const [r,q]=c.split(",").map(Number); for(let a=-1;a<2;a++) for(let b=-1;b<2;b++){ const v=o[R.key(r+a,q+b)]; assert(v==null||v===o[c],"navios encostados"); } }
    let n=0,fim=false; while(!fim){ const a=R.botChoose(M,lvl,A), x=R.resolve(M,B,a); R.learn(M,A,x); fim=R.resOver(x); assert(++n<3000,"partida sem fim"); }
    assert.equal(A.found.length,B.ships.length); soma+=n; jogos++; }
  media[[m,pw?"poderes":"-",lvl].join(" ")]=+(soma/N).toFixed(1); }
console.log(media); console.log(jogos,"partidas · 0 falhas");
