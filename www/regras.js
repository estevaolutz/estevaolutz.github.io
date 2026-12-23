/* Batalha Naval — regras, frota e robôs. Sem tela: tudo aqui roda também em teste.
   Um "lado" (side) guarda a frota de um jogador e o que ele sabe do mar inimigo:
     ships  frota  [{t,r,c,rot,hits}]
     rec    tiros recebidos        "r,c" -> hit | miss
     shots  o que descobri do mar  "r,c" -> hit | miss | sunk | auto (água certa)
     seen   navio visto pelo avião "r,c" -> 1
     marks  leituras do sonar      [{r,c,n}]
     found  navios que afundei     [{t,r,c,rot}] */
"use strict";
if(typeof tr==="undefined") globalThis.tr=p=>p;   // nos testes em Node não há idioma
const TYPES = {
  pa:{n:tr("Porta-aviões","Carrier"), k:"line", s:5, m:1},
  de:{n:"Destroyer",    k:"line", s:4, m:1},
  hi:{n:tr("Hidroavião","Seaplane"),   k:"y",    s:3, m:1},
  en:{n:tr("Encouraçado","Cruiser"),  k:"line", s:2, m:1},
  su:{n:tr("Submarino","Submarine"),    k:"line", s:1, m:1},
};
const ORDER = ["pa","de","hi","en","su"];
const MODES = {
  rapida:  {n:tr("Rápida","Quick"),   rows:10, cols:8,  fleet:{de:1,hi:1,en:2,su:2}},
  classica:{n:tr("Clássica","Classic"), rows:18, cols:12, fleet:{pa:1,de:2,hi:3,en:3,su:4}},
};
const POWERS = {
  sonar:{n:"Sonar",   d:tr("Escuta uma área de 3 × 3 e conta quantas casas de navio há nela.","Listens to a 3 × 3 area and counts the ship squares in it.")},
  torp: {n:"Torpedo", d:tr("Sobe pela coluna e explode no primeiro navio que encontrar.","Runs up the column and hits the first ship it meets.")},
  plane:{n:tr("Avião","Plane"),   d:tr("Sobrevoa a linha inteira e mostra onde há navio.","Flies over the whole row and shows where ships are.")},
};
const LET = "ABCDEFGHIJKL";
const key = (r,c)=>r+","+c, unkey = k=>k.split(",").map(Number);
const coord = (r,c)=>LET[c]+(r+1);
const pick = a=>a[Math.floor(Math.random()*a.length)];

/* ---------- formatos ---------- */
const _off={};
function offs(t,rot){
  const T=TYPES[t], id=t+(rot%4); if(_off[id]) return _off[id];
  let o = T.k==="y" ? [[0,0],[0,2],[1,1]] : Array.from({length:T.s},(_,i)=>[0,i]);
  const n = T.k==="y" ? rot%4 : rot%2;
  for(let i=0;i<n;i++) o=o.map(([r,c])=>[c,-r]);
  const mr=Math.min(...o.map(x=>x[0])), mc=Math.min(...o.map(x=>x[1]));
  return _off[id]=o.map(([r,c])=>[r-mr,c-mc]);
}
function box(t,rot){ const o=offs(t,rot); return [Math.max(...o.map(x=>x[0]))+1, Math.max(...o.map(x=>x[1]))+1]; }
const cellsOf = s=>offs(s.t,s.rot).map(([a,b])=>[s.r+a,s.c+b]);
function occ(ships,except){ const m={}; ships.forEach((s,i)=>{ if(i!==except&&s.r!=null) cellsOf(s).forEach(([r,c])=>m[key(r,c)]=i); }); return m; }
function around(r,c,M,f){ for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ const y=r+a,x=c+b; if(y>=0&&x>=0&&y<M.rows&&x<M.cols) f(y,x); } }
// nenhum navio encosta em outro, nem na diagonal
function fits(M,ships,i,r,c,rot){
  const o=occ(ships,i);
  for(const [a,b] of offs(ships[i].t,rot)){
    const y=r+a,x=c+b; if(y<0||x<0||y>=M.rows||x>=M.cols) return false;
    let ok=true; around(y,x,M,(p,q)=>{ if(o[key(p,q)]!=null) ok=false; }); if(!ok) return false;
  }
  return true;
}
function newFleet(M){ const a=[]; ORDER.forEach(t=>{ for(let i=0;i<(M.fleet[t]||0);i++) a.push({t,r:null,c:null,rot:0,hits:0}); }); return a; }
function randomFleet(M){
  for(;;){ const a=newFleet(M); let good=true;
    for(let i=0;i<a.length&&good;i++){ good=false;
      for(let g=0;g<600;g++){ const rot=Math.floor(Math.random()*4), r=Math.floor(Math.random()*M.rows), c=Math.floor(Math.random()*M.cols);
        if(fits(M,a,i,r,c,rot)){ Object.assign(a[i],{r,c,rot}); good=true; break; } } }
    if(good) return a; }
}
function newSide(name,pw){ return {name, ships:[], rec:{}, shots:{}, seen:{}, marks:[], found:[], ready:false, again:false,
  pw: pw?{sonar:1,torp:1,plane:1}:{}, st:{shots:0,hits:0,run:0,best:0,round:0,bestRound:0}}; }

/* ---------- jogadas ---------- */
// quem recebe a jogada resolve contra a própria frota
function resolveShot(side,r,c){
  const k=key(r,c), i=occ(side.ships)[k];
  if(i==null){ side.rec[k]="miss"; return {r,c,res:"miss"}; }
  const s=side.ships[i]; if(side.rec[k]!=="hit"){ side.rec[k]="hit"; s.hits++; }
  const out={r,c,res:"hit"};
  if(s.hits>=TYPES[s.t].s) out.ship={t:s.t,r:s.r,c:s.c,rot:s.rot};
  if(side.ships.every(x=>x.hits>=TYPES[x.t].s)) out.over=true;
  return out;
}
function resolve(M,side,a){
  const o=occ(side.ships), alive=(r,c)=>o[key(r,c)]!=null&&side.rec[key(r,c)]!=="hit";
  if(a.a==="shot") return {a:"shot",...resolveShot(side,a.r,a.c)};
  if(a.a==="sonar"){ let n=0; around(a.r,a.c,M,(r,c)=>{ if(alive(r,c)) n++; }); return {a:"sonar",r:a.r,c:a.c,n}; }
  if(a.a==="plane"){ const cs=[]; for(let c=0;c<M.cols;c++) if(alive(a.r,c)) cs.push(c); return {a:"plane",r:a.r,cs}; }
  if(a.a==="torp"){ const path=[]; for(let r=M.rows-1;r>=0;r--){
      if(alive(r,a.c)) return {a:"torp",c:a.c,path,hit:resolveShot(side,r,a.c)};
      path.push(r); }
    return {a:"torp",c:a.c,path,hit:null}; }
}
// quem jogou anota o que descobriu
function learnShot(M,me,h){
  const k=key(h.r,h.c); me.shots[k]=h.res; delete me.seen[k];
  if(h.ship){ me.found.push(h.ship); const cs=cellsOf(h.ship);
    cs.forEach(([r,c])=>around(r,c,M,(y,x)=>{ if(!me.shots[key(y,x)]) me.shots[key(y,x)]="auto"; }));
    cs.forEach(([r,c])=>me.shots[key(r,c)]="sunk"); }
}
function learn(M,me,x){
  const st=me.st; st.shots++; const h = x.a==="shot"?x:x.a==="torp"?x.hit:null, hit=!!h&&h.res==="hit";
  const water=(r,c)=>{ if(!me.shots[key(r,c)]) me.shots[key(r,c)]="auto"; };
  if(x.a==="torp") x.path.forEach(r=>water(r,x.c));
  if(h) learnShot(M,me,h);
  if(x.a==="sonar"){ if(x.n) me.marks.push({r:x.r,c:x.c,n:x.n}); else around(x.r,x.c,M,water); }
  if(x.a==="plane") for(let c=0;c<M.cols;c++){ if(x.cs.includes(c)) me.seen[key(x.r,c)]=1; else water(x.r,c); }
  if(x.a!=="shot") me.pw[x.a]=0;
  if(hit){ st.hits++; st.run++; st.round++; st.best=Math.max(st.best,st.run); st.bestRound=Math.max(st.bestRound,st.round); } else if(h||x.a==="torp") st.run=0;
}
const resOver = x=>!!(x.over||(x.hit&&x.hit.over));

/* ---------- robôs ---------- */
const BOTS = {
  peixe: {n:tr("Peixinho","Little Fish"), f:"🐟", tag:tr("Muito fácil","Very easy"), shots:1, d:tr("Só dá 1 tiro por rodada e atira para qualquer lado.","Fires only 1 shot per round, in any direction."),
    hit:[tr("Ué, acertei?!","Huh, I hit something?!"),tr("Glub! Que sorte!","Glub! Lucky me!")], miss:["Glub glub…",tr("Ops, só água!","Oops, just water!"),tr("Cadê os navios?","Where are the ships?")], sunk:[tr("Afundei um! Sem querer!","I sank one! By accident!")], hurt:[tr("Ai, minha nadadeira!","Ouch, my fin!"),tr("Você é bom nisso!","You're good at this!")], lost:[tr("Glub… esse era bonito.","Glub… that was a pretty one.")], win:tr("Glub? Eu ganhei?","Glub? Did I win?"), lose:tr("Você ganhou! Que batalha!","You won! What a battle!")},
  facil: {n:tr("Marujo","Sailor"), f:"🧽", tag:tr("Fácil","Easy"), shots:3, d:tr("Distraído: esquece onde acertou e atira onde já é água.","Absent-minded: forgets his hits and shoots at known water."),
    hit:[tr("Opa! Pegou em alguma coisa.","Whoa! That hit something."),tr("Eita, acertei!","Hey, a hit!")], miss:[tr("Hum… água de novo.","Hmm… water again."),tr("Eu ia jurar que era ali.","I could have sworn it was there."),tr("Errei. Estava olhando a gaivota.","Missed. I was watching the seagull.")], sunk:[tr("Afundou! O capitão vai adorar.","It sank! The captain will love this.")], hurt:[tr("Capitão, tem um furo aqui!","Captain, there's a hole here!"),tr("Isso não estava no contrato.","This wasn't in my contract.")], lost:[tr("Lá se vai o meu beliche…","There goes my bunk…")], win:tr("Ganhei! Nem eu acredito.","I won! I can't believe it either."), lose:tr("Vou esfregar convés pro resto da vida.","I'll be scrubbing decks for life.")},
  normal:{n:tr("Capitão","Captain"), f:"🧔", tag:"Normal", shots:3, d:tr("Varre o mar em xadrez e persegue o navio que acertou.","Sweeps the sea in a checkerboard and hunts down ships he hits."),
    hit:[tr("Na mosca!","Bullseye!"),tr("Ajustar a mira. De novo ali!","Adjust aim. Same spot again!"),tr("Senti o cheiro da pólvora.","I love the smell of gunpowder.")], miss:[tr("Você se esconde bem.","You hide well."),tr("Recarregar!","Reload!"),tr("Água… por enquanto.","Water… for now.")], sunk:[tr("Menos um na sua frota.","One less in your fleet."),tr("Direto para o fundo!","Straight to the bottom!")], hurt:[tr("Belo tiro.","Nice shot."),tr("Controle de danos, já!","Damage control, now!")], lost:[tr("Vai pagar por esse navio.","You'll pay for that ship.")], win:tr("O mar é meu. Boa batalha.","The sea is mine. Good battle."), lose:tr("Você comanda bem. Meus respeitos.","You command well. My respects.")},
  dificil:{n:tr("Almirante","Admiral"), f:"🦅", tag:tr("Difícil","Hard"), shots:3, d:tr("Calcula em que casa cada navio que falta pode estar.","Works out where every remaining ship could be."),
    hit:[tr("Como previsto.","As expected."),tr("Coordenadas confirmadas.","Coordinates confirmed."),tr("A probabilidade não mente.","Probability never lies.")], miss:[tr("Uma hipótese a menos.","One less hypothesis."),tr("Isso também é informação.","That is information too."),tr("O cerco está fechando.","The net is closing.")], sunk:[tr("Alvo eliminado. Próximo.","Target destroyed. Next."),tr("Restam poucos, comandante.","Few remain, commander.")], hurt:[tr("Interessante…","Interesting…"),tr("Um acerto. Não se acostume.","A hit. Don't get used to it.")], lost:[tr("Perda aceitável.","Acceptable loss.")], win:tr("O resultado era só questão de tempo.","It was only a matter of time."), lose:tr("Impossível. Refaçam os cálculos!","Impossible. Redo the calculations!")},
};
function botChoose(M,lvl,me){
  const K=me.shots, unk=[], hits=[];
  for(let r=0;r<M.rows;r++) for(let c=0;c<M.cols;c++){ const v=K[key(r,c)]; if(!v) unk.push([r,c]); else if(v==="hit") hits.push([r,c]); }
  const shot=([r,c])=>({a:"shot",r,c});
  if(lvl==="peixe") return shot(pick(unk));
  const near=(diag)=>{ const s={}; hits.forEach(([r,c])=>around(r,c,M,(y,x)=>{ if(!K[key(y,x)]&&(diag||y===r||x===c)) s[key(y,x)]=1; })); return Object.keys(s).map(unkey); };
  const seen=Object.keys(me.seen).filter(k=>!K[k]).map(unkey);
  // poderes: usados quando não há navio ferido para perseguir
  const pw=Object.keys(me.pw).filter(p=>me.pw[p]);
  if(pw.length&&!hits.length&&!seen.length&&Math.random()<(lvl==="facil"?.06:.12)){
    const p=pick(pw), u=(f)=>{ let b=-1,o=[]; f((n,v)=>{ if(n>b){b=n;o=[v];} else if(n===b) o.push(v); }); return pick(o); };
    if(p==="sonar") return {a:p,...u(add=>{ for(let r=1;r<M.rows-1;r++) for(let c=1;c<M.cols-1;c++){ let n=0; around(r,c,M,(y,x)=>{ if(!K[key(y,x)]) n++; }); add(n,{r,c}); } })};
    if(p==="torp") return {a:p,...u(add=>{ for(let c=0;c<M.cols;c++) add(unk.filter(x=>x[1]===c).length,{c}); })};
    return {a:p,...u(add=>{ for(let r=0;r<M.rows;r++) add(unk.filter(x=>x[0]===r).length,{r}); })};
  }
  if(lvl==="facil"){
    if(seen.length&&Math.random()<.5) return shot(pick(seen));
    if(hits.length&&Math.random()<.35){ const n=near(true); if(n.length) return shot(pick(n)); }
    const waste=Object.keys(K).filter(k=>K[k]==="auto").map(unkey);
    return shot(waste.length&&Math.random()<.3*waste.length/(waste.length+unk.length)*2 ? pick(waste) : pick(unk));
  }
  if(seen.length&&!hits.length) return shot(pick(seen));
  if(lvl==="normal"){
    if(hits.length){ const s=near(true).filter(([r,c])=>me.seen[key(r,c)]); if(s.length) return shot(pick(s));
      const o=near(false); if(o.length&&Math.random()<.75) return shot(pick(o)); const d=near(true); if(d.length) return shot(pick(d)); }
    const mk=unk.filter(([r,c])=>me.marks.some(m=>Math.abs(m.r-r)<2&&Math.abs(m.c-c)<2&&!markDone(M,me,m))); if(mk.length) return shot(pick(mk));
    const par=unk.filter(([r,c])=>(r+c)%2===0); return shot(pick(par.length?par:unk));
  }
  return shot(density(M,me,hits,unk)||pick(near(true).concat(hits.length?[]:unk).concat(unk)));
}
function markDone(M,me,m){ let n=0; around(m.r,m.c,M,(y,x)=>{ const v=me.shots[key(y,x)]; if(v==="hit"||v==="sunk") n++; }); return n>=m.n; }
// Almirante: conta em quantas posições possíveis cada navio que falta cobriria cada casa
function density(M,me,hits,unk){
  const K=me.shots, left={...M.fleet}, score={}, boost={}; me.found.forEach(s=>left[s.t]--);
  me.marks.forEach(m=>{ if(!markDone(M,me,m)) around(m.r,m.c,M,(y,x)=>{ boost[key(y,x)]=(boost[key(y,x)]||1)*(1+m.n); }); });
  for(const t in left){ if(left[t]<=0) continue;
    const rots=TYPES[t].k==="y"?[0,1,2,3]:TYPES[t].s===1?[0]:[0,1];
    for(const rot of rots){ const o=offs(t,rot),[h,w]=box(t,rot);
      for(let r=0;r<=M.rows-h;r++) for(let c=0;c<=M.cols-w;c++){
        let ok=true,cover=0; const mine={};
        for(const [a,b] of o){ const k=key(r+a,c+b),v=K[k]; mine[k]=1; if(v&&v!=="hit"){ok=false;break;} if(v==="hit") cover++; }
        if(!ok||(hits.length&&!cover)) continue;
        if(hits.length){ for(const [a,b] of o) around(r+a,c+b,M,(y,x)=>{ const k=key(y,x); if(K[k]==="hit"&&!mine[k]) ok=false; }); if(!ok) continue; }
        const g=left[t]*(cover?Math.pow(30,cover):1);
        for(const k in mine) if(!K[k]) score[k]=(score[k]||0)+g*(boost[k]||1)*(me.seen[k]?50:1);
      } } }
  let best=0,o=[]; for(const k in score){ if(score[k]>best){best=score[k];o=[k];} else if(score[k]===best) o.push(k); }
  return o.length?unkey(pick(o)):null;
}
if(typeof module!=="undefined") module.exports={MODES,TYPES,BOTS,randomFleet,newSide,resolve,learn,resOver,botChoose,occ,key};
