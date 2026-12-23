/* Batalha Naval — telas, partida, conexão e recordes.
   A lógica muda na hora; o que aparece vai para uma fila de cenas (enq), cada uma com sua duração.
   G é a partida inteira e pode ser salva: por isso dá para continuar depois de fechar a página. */
"use strict";
const $=id=>document.getElementById(id), clone=o=>JSON.parse(JSON.stringify(o)), wait=(f,ms)=>{ const e=EP; return setTimeout(()=>{ if(e===EP) f(); },ms); };
const PREFIX="batalhanaval-estevao-v2-", SAVE="bn2-partida";
const store={ get(k,d){ try{ const v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(e){ return d; } }, set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }, del(k){ try{ localStorage.removeItem(k); }catch(e){} } };
let G=null, EP=0;                                 // EP muda a cada partida e cancela temporizadores antigos
const CFG=Object.assign({mode:"rapida",pw:false},store.get("bn2-cfg",{}));
const M=()=>MODES[G.mode], foe=()=>G.op.name, per=who=>G.kind==="solo"&&who==="op"?BOTS[G.lvl].shots:3;
const sea=new Board($("c-sea"),"sea"), mine=new Board($("c-mine"),"fleet"), plc=new Board($("c-place"),"fleet"); let AIM=null, TOOL="shot", swapped=false;

/* ---------- fila de cenas ---------- */
let Q=[], busy=false;
function enq(f){ Q.push(f); if(!busy) step(); }
function step(){ const f=Q.shift(); if(!f){ busy=false; idle(); return; } busy=true; wait(step,f()||0); }
function wipe(){ EP++; Q=[]; busy=false; sea.fx=[]; sea.parts=[]; mine.fx=[]; mine.parts=[]; plc.fx=[]; plc.parts=[]; }
function save(){ if(G&&G.phase!=="end"||G&&G.kind==="net") { G.at=Date.now(); store.set(SAVE,G); } else store.del(SAVE); }

/* ---------- telas ---------- */
let SCREEN="s-home";
function music(){ // a trilha acompanha a tela e o rumo da partida
  if(SCREEN==="s-home"||SCREEN==="s-lobby"){ MUS.cut(); MUS.scene("menu"); return; } if(!G) return; if(SCREEN==="s-place"){ MUS.cut(); MUS.get&&MUS.scene("posicionar"); return; }
  if(G.phase!=="battle") return; const n=G.me.ships.length, lost=mine.snap?mine.snap.ships.filter(s=>s.hits>=TYPES[s.t].s).length:0, sunk=sea.snap?sea.snap.found.length:0, m=Math.max(lost,sunk); MUS.scene("batalha",n-m<=2||m/n>=.6?2:G.rounds>=3||m>0?1:0); }
function show(id){ SCREEN=id; music(); document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("on",s.id===id)); layout(); }
function layout(){
  const W=innerWidth,H=innerHeight; document.body.classList.toggle("wide",W/H>1.12&&W>=560); document.body.classList.toggle("short",H<470); const wide=document.body.classList.contains("wide");
  if(!G) return; const m=M(), B=$("s-battle");
  if(SCREEN==="s-place"){ plc.cv.style.width=plc.cv.style.height="0"; const q=$("w-place"); plc.resize(m,q.clientWidth,q.clientHeight); }
  if(SCREEN==="s-battle"){ if(wide) swapped=false; const big=swapped?mine:sea, small=swapped?sea:mine;
    if($("w-big").firstElementChild!==big.cv) $("w-big").prepend(big.cv); if($("w-mine").firstElementChild!==small.cv) $("w-mine").prepend(small.cv);
    $("mine-t").textContent=swapped?tr("Mar inimigo","Enemy waters"):tr("Sua frota","Your fleet");
    if(wide){ const q=$("w-big"); sea.cv.style.width=sea.cv.style.height=mine.cv.style.width=mine.cv.style.height="0"; sea.resize(m,q.clientWidth,q.clientHeight); mine.resize(m,q.clientWidth,q.clientHeight); }
    else { const s=Math.min(W*.30,H*.19*m.cols/m.rows*1.12); small.resize(m,s,H*.24,false); big.cv.style.width=big.cv.style.height="0"; const q=$("w-big"); big.resize(m,q.clientWidth,q.clientHeight); } }
}
const relayout=()=>{ clearTimeout(layout.t); layout.t=setTimeout(layout,60); };
addEventListener("resize",relayout);
// quando o painel de baixo cresce (poderes, lista da frota), o mar se ajusta ao espaço que sobrou
if(window.ResizeObserver){ const ro=new ResizeObserver(es=>{ if(es.some(e=>{ const k=Math.round(e.contentRect.width)+"x"+Math.round(e.contentRect.height), n=e.target._k!==k; e.target._k=k; return n&&e.contentRect.height>0; })) relayout(); }); ro.observe($("w-big")); ro.observe($("w-place")); }
const ICON={};
function shipIcon(t,u){ const id=t+u; if(ICON[id]) return ICON[id]; if(!IMG[t+"0"]) return ""; const [h,w]=box(t,0), c=document.createElement("canvas"); c.width=(w*u+4)*2; c.height=(h*u+2)*2; const g=c.getContext("2d"); g.scale(2,2); drawShip(g,t,0,2,1,u,false); return ICON[id]=`<img src="${c.toDataURL()}" width="${w*u+4}" height="${h*u+2}" alt="${TYPES[t].n}">`; }
const IC_ON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/></svg>', IC_OFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="m17 9 5 6m0-6-5 6"/></svg>';
function soundSheet(){ SOM.wake(); const row=(k,t)=>`<label class="vol"><span>${t}</span><input type="range" min="0" max="100" step="5" value="${Math.round(SOM.vol[k]*100)}" data-k="${k}"><output>${Math.round(SOM.vol[k]*100)}</output></label>`;
  sheet_(tr(`<h2>Som</h2>${row("m","Música")}${row("e","Efeitos")}`,`<h2>Sound</h2>${row("m","Music")}${row("e","Effects")}`),[[tr("Fechar","Close"),"red"]]); $("sheet-in").querySelectorAll("input").forEach(i=>{ i.oninput=()=>{ SOM.setVol(i.dataset.k,i.value/100); i.nextElementSibling.textContent=i.value; muteUI(); }; i.onchange=()=>{ if(i.dataset.k==="e") SOM.water(0); }; }); }
let volOld=null; function muteAll(){ SOM.wake(); if(!SOM.mute){ volOld={...SOM.vol}; SOM.setVol("m",0); SOM.setVol("e",0); } else { const v=volOld||{m:.7,e:1}; SOM.setVol("m",v.m); SOM.setVol("e",v.e); } muteUI(); }
function muteUI(){ document.querySelectorAll(".snd,#h-snd").forEach(b=>{ b.innerHTML=SOM.mute?IC_OFF:IC_ON; b.setAttribute("aria-label",tr("Volume da música e dos efeitos","Music and effects volume")); }); }
function sheet_(html,btns){ const s=$("sheet-in"); s.innerHTML=html; btns.forEach(([t,cls,f])=>{ const b=document.createElement("button"); b.className="btn wide "+cls; b.textContent=t; b.onclick=()=>{ if(f&&f(b)===false) return; $("sheet").hidden=true; }; s.append(b); }); $("sheet").hidden=false; const b=s.querySelector(".btn"); b&&b.focus({preventScroll:true}); $("sheet").scrollTop=0; }
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const cleanName=(s,d)=>(String(s||"").trim()||d).slice(0,12);

/* ---------- começar ---------- */
function myName(){ const n=cleanName($("name").value,tr("Comandante","Commander")); store.set("bn2-nome",n); return n; }
function newGame(kind,o){ wipe(); G={v:2,kind,mode:CFG.mode,pw:CFG.pw,lvl:null,phase:"place",turn:null,left:0,first:"me",wins:0,losses:0,rounds:1,wait:null,...o}; G.me=newSide(o.n1,G.pw); G.op=newSide(o.n2,G.pw); G.local=kind==="local"?1:0; startPlace(); }
function startPlace(){
  G.phase="place"; if(!G.me.ships.length) G.me.ships=newFleet(M()); G.revealed=false; if(G.kind==="solo"&&!G.op.ready){ G.op.ships=randomFleet(M()); G.op.ready=true; }
  P.sel=-1; P.rot=0; P.last=-1; P.drag=null; plc.snap={ships:G.me.ships,rec:{}}; $("b-result").hidden=true; $("sheet").hidden=true; save(); show("s-place"); pickNext(); placeUI();
}
function again(){ // nova rodada com os mesmos jogadores; quem perdeu começa
  wipe(); const f=G.winner==="me"?"op":"me"; ["me","op"].forEach(k=>{ G[k]=newSide(G[k].name,G.pw); }); G.first=f; G.turn=null; G.wait=null; G.rounds=1; G.winner=null; G.done=false; G.local=G.kind==="local"?1:0; startPlace();
}
function swapSides(){ [G.me,G.op]=[G.op,G.me]; [G.wins,G.losses]=[G.losses,G.wins]; const o=x=>x==="me"?"op":x==="op"?"me":x; G.turn=o(G.turn); G.first=o(G.first); if(G.winner) G.winner=o(G.winner); }
function curtain(name,text,btn,f){ $("cur-n").textContent=name; $("cur-t").textContent=text; $("cur-ok").textContent=btn; $("curtain").hidden=false; $("cur-ok").onclick=()=>{ $("curtain").hidden=true; f(); }; $("cur-ok").focus(); }
function ready(){
  if(G.me.ships.some(s=>s.r==null)||G.me.ready) return; G.me.ready=true; SOM.wake(); SOM.put();
  if(G.kind==="local"){ if(!G.op.ready){ G.local=2; save(); curtain(G.op.name,tr(`${G.me.name} já escondeu a frota.\nAgora é a sua vez de posicionar os navios.`,`${G.me.name} has hidden their fleet.\nNow it is your turn to place your ships.`),tr(`Sou ${G.op.name}`,`I am ${G.op.name}`),()=>{ swapSides(); startPlace(); }); }
    else { G.local=0; startBattle(); } return; }
  if(G.kind==="net") send({t:"ready"}); save(); if(G.op.ready) startBattle(); else placeUI();
}
function startBattle(){ G.phase="battle"; G.turn=G.first; G.left=per(G.turn); G.t0=Date.now(); G.rounds=1; save();
  if(G.kind==="local"){ const go=()=>{ if(G.turn==="op") swapSides(); save(); openBattle(); }; const n=G.turn==="op"?G.op.name:G.me.name; curtain(n,tr("As duas frotas estão no mar. Você atira primeiro.","Both fleets are at sea. You fire first."),tr(`Sou ${n}`,`I am ${n}`),go); return; }
  openBattle(); }
function openBattle(){ lastTurn=null; swapped=false; AIM=null; TOOL="shot"; sea.last=mine.last=null; sea.snap=mine.snap=null; snapAll(); show("s-battle"); if(!busy) idle(); }
function snapAll(){ snapSea(); snapMine(); }
function snapSea(){ const m=G.me; sea.snap=clone({shots:m.shots,seen:m.seen,marks:m.marks,found:m.found}); if(G.phase==="end") revealShips(); }
function snapMine(){ const m=G.me, dead={}; m.ships.forEach(s=>{ if(s.hits>=TYPES[s.t].s) cellsOf(s).forEach(([r,c])=>dead[key(r,c)]=1); }); mine.snap=clone({ships:m.ships,rec:m.rec}); mine.snap.dead=dead; }
function revealShips(){ if(sea.snap) sea.snap.reveal=G.op.ships.filter(s=>s.r!=null&&!G.me.found.some(f=>f.r===s.r&&f.c===s.c&&f.t===s.t)); }

/* ---------- posicionar ---------- */
const P={sel:-1,rot:0,last:-1,drag:null};
function pickNext(t){ const S=G.me.ships; let i=S.findIndex(s=>s.r==null&&s.t===t); if(i<0) i=S.findIndex(s=>s.r==null); P.sel=i; }
function placeUI(){
  const S=G.me.ships, left=S.filter(s=>s.r==null).length, rd=G.me.ready;
  $("p-title").textContent=rd?tr(`Esperando ${foe()}`,`Waiting for ${foe()}`):G.kind==="local"?tr(`Frota de ${G.me.name}`,`${G.me.name}'s fleet`):tr("Posicione sua frota","Place your fleet");
  $("p-sub").textContent=rd?tr("A batalha começa quando os dois estiverem prontos.","The battle starts when both of you are ready."):left?tr("Arraste os navios para o mar. Toque num navio para girar.","Drag your ships into the sea. Tap a ship to rotate it."):G.kind==="net"&&G.op.ready?tr(`${foe()} já está pronto.`,`${foe()} is ready.`):tr("Tudo no lugar. Arraste para ajustar ou toque em Pronto.","All set. Drag to adjust, or tap Ready.");
  const T=$("tray"); T.innerHTML=""; const sel=P.sel>=0?S[P.sel].t:null;
  ORDER.forEach(t=>{ const n=S.filter(s=>s.t===t&&s.r==null).length; if(!n) return; const b=document.createElement("button"); b.className=t===sel?"on":""; b.innerHTML=shipIcon(t,t==="su"?24:t==="pa"||t==="hi"?13:15)+`<span>${n}×</span>`; b.setAttribute("aria-label",tr(`${TYPES[t].n}, faltam ${n}`,`${TYPES[t].n}, ${n} left`)); b.onpointerdown=e=>trayDown(e,t); T.append(b); });
  if(!left) T.innerHTML=`<p>${rd?tr("Frota no mar.","Fleet at sea."):tr("Nenhum navio encosta em outro, nem na diagonal.","Ships can never touch, not even diagonally.")}</p>`;
  $("b-ready").disabled=!!left||rd; ["b-rot","b-rand","b-clear"].forEach(i=>$(i).disabled=rd); $("b-rot").disabled=rd||(P.sel<0&&P.last<0); plc.snap.pick=rd?null:P.last;
}
const midOff=(t,rot)=>{ const [h,w]=box(t,rot); return [(h-1)/2,(w-1)/2]; };
function trayDown(e,t){ if(G.me.ready) return; e.preventDefault(); SOM.wake(); const i=G.me.ships.findIndex(s=>s.r==null&&s.t===t); P.sel=i; P.last=-1; P.drag={i,rot:P.rot,from:null,off:midOff(t,P.rot),lift:e.pointerType==="touch"?1.3:0,x0:e.clientX,y0:e.clientY,ev:e,mv:false}; placeUI(); }
$("c-place").addEventListener("pointerdown",e=>{ if(!G||G.me.ready) return; e.preventDefault(); SOM.wake(); $("c-place").focus({preventScroll:true}); const q=plc.cellAt(e); if(!q.in) return; const S=G.me.ships, i=occ(S)[key(q.r,q.c)];
  if(i!=null){ const s=S[i]; P.last=i; P.sel=-1; P.drag={i,rot:s.rot,from:{r:s.r,c:s.c,rot:s.rot},off:[q.r-s.r,q.c-s.c],lift:0,x0:e.clientX,y0:e.clientY,ev:e,mv:false,tap:q}; }
  else if(P.sel>=0){ const s=S[P.sel], o=midOff(s.t,P.rot); dropAt(P.sel,Math.round(q.y-.5-o[0]),Math.round(q.x-.5-o[1]),P.rot); }
  placeUI(); });
function dropAt(i,r,c,rot,quiet){ const s=G.me.ships[i],[h,w]=box(s.t,rot); r=Math.max(0,Math.min(M().rows-h,r)); c=Math.max(0,Math.min(M().cols-w,c));
  if(!fits(M(),G.me.ships,i,r,c,rot)){ if(!quiet) say(tr("Não cabe aí: um navio não pode encostar em outro.","It doesn't fit there: ships can't touch each other.")); return false; }
  Object.assign(s,{r,c,rot}); P.last=i; SOM.put(); pickNext(s.t); save(); return true; }
function say(t){ $("p-sub").textContent=t; navigator.vibrate&&navigator.vibrate(30); }
function ghostAt(e,d=P.drag){ const s=G.me.ships[d.i], q=plc.cellAt(e), [h,w]=box(s.t,d.rot); let r=Math.round(q.y-.5-d.lift-d.off[0]), c=Math.round(q.x-.5-d.off[1]); const near=q.x>-1&&q.y-d.lift>-1&&q.x<M().cols+1&&q.y-d.lift<M().rows+.6; r=Math.max(0,Math.min(M().rows-h,r)); c=Math.max(0,Math.min(M().cols-w,c)); return near?{t:s.t,r,c,rot:d.rot,ok:fits(M(),G.me.ships,d.i,r,c,d.rot)}:null; }
addEventListener("pointermove",e=>{ const d=P.drag; if(!d||!G) return; if(!d.mv&&Math.hypot(e.clientX-d.x0,e.clientY-d.y0)<7) return; d.mv=true; d.ev=e; const g=ghostAt(e); plc.snap.ghost=g; plc.snap.skip=d.from?d.i:null;
  const F=$("ghost"); F.hidden=!!g; if(!g){ const t=G.me.ships[d.i].t,u=plc.u,[h,w]=box(t,d.rot),id=t+d.rot+u; if(F.dataset.id!==id){ F.dataset.id=id; F.width=(w+1)*u*2; F.height=(h+1)*u*2; F.style.width=(w+1)*u+"px"; F.style.height=(h+1)*u+"px"; const c=F.getContext("2d"); c.scale(2,2); drawShip(c,t,d.rot,u/2,u/2,u,false,.9); } F.style.transform=`translate(${e.clientX-(d.off[1]+1)*u}px,${e.clientY-(d.off[0]+1+d.lift)*u}px)`; } });
function endDrag(e){ const d=P.drag; if(!d||!G) return; P.drag=null; $("ghost").hidden=true; const s=G.me.ships[d.i], g=d.mv&&e.type==="pointerup"?ghostAt(e,d):null; plc.snap.ghost=null; plc.snap.skip=null;
  if(!d.mv){ if(d.from) rotateShip(d.i,d.tap); placeUI(); return; }
  if(g&&g.ok){ dropAt(d.i,g.r,g.c,g.rot); placeUI(); }
  else if(!g&&d.from&&e.type==="pointerup"){ s.r=s.c=null; P.last=-1; P.sel=d.i; P.rot=d.rot; save(); placeUI(); }
  else { placeUI(); if(g) say(tr("Não cabe aí: um navio não pode encostar em outro.","It doesn't fit there: ships can't touch each other.")); } }
addEventListener("pointerup",endDrag); addEventListener("pointercancel",endDrag);
function rotateShip(i,at){ const s=G.me.ships[i], n=TYPES[s.t].k==="y"?4:4, [h0,w0]=box(s.t,s.rot), cy=s.r+(h0-1)/2, cx=s.c+(w0-1)/2;
  for(let k=1;k<n;k++){ const rot=(s.rot+k)%4,[h,w]=box(s.t,rot), r0=Math.round(cy-(h-1)/2), c0=Math.round(cx-(w-1)/2);
    for(const [a,b] of[[0,0],[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,-1],[0,2],[0,-2],[2,0],[-2,0]]){ if((k===2)&&TYPES[s.t].k==="line"&&(a||b)) continue; if(fits(M(),G.me.ships,i,r0+a,c0+b,rot)){ Object.assign(s,{r:r0+a,c:c0+b,rot}); SOM.tick(); save(); return true; } } }
  say(tr("Sem espaço para girar aqui.","No room to rotate here.")); return false; }
function rotate(){ if(!G||G.phase!=="place"||G.me.ready) return; const d=P.drag; if(d){ d.rot=(d.rot+1)%4; d.off=midOff(G.me.ships[d.i].t,d.rot); P.rot=d.rot; plc.snap.ghost=ghostAt(d.ev); return; }
  if(P.last>=0){ if(rotateShip(P.last)) placeUI(); return; } P.rot=(P.rot+1)%4; SOM.tick(); $("p-sub").textContent=P.rot%2?tr("Próximo navio: em pé.","Next ship: vertical."):tr("Próximo navio: deitado.","Next ship: horizontal."); }

/* ---------- jogar ---------- */
let lastTurn=null;
const pan=c=>(c/(M().cols-1)-.5)*1.3;
function fire(){
  if(!G||G.phase!=="battle"||G.turn!=="me"||G.wait||busy||!AIM||!netUp()) return; const {r,c}=AIM, a=TOOL==="shot"?{a:"shot",r,c}:TOOL==="torp"?{a:"torp",c}:TOOL==="plane"?{a:"plane",r}:{a:"sonar",r,c};
  if(TOOL==="shot"&&G.me.shots[key(r,c)]){ sub(G.me.shots[key(r,c)]==="auto"?tr(`${coord(r,c)} é água com certeza.`,`${coord(r,c)} is definitely water.`):tr(`Você já atirou em ${coord(r,c)}.`,`You already fired at ${coord(r,c)}.`)); return; }
  if(TOOL!=="shot"&&!G.me.pw[TOOL]) return;
  if(swapped){ swapped=false; layout(); }
  G.wait=a; SOM.wake(); shells(G.left-1); sea.last=null; AIM=null; sea.aim=null; TOOL="shot"; sea.tool="shot"; fireUI();
  enq(()=>launch(sea,a,false));
  if(G.kind==="net") send({t:"act",a}); else onRes(resolve(M(),G.op,a));
}
// a partida do tiro: devolve quanto dura até o impacto
function launch(b,a,far){
  if(a.a==="shot"){ SOM.play(far?"canhao_longe":"canhao",{pan:pan(a.c)*.4,gain:far?.8:.85}); SOM.play("projetil",{pan:pan(a.c),gain:.5,delay:.1}); b.shell(a.r,a.c,850); if(!far) navigator.vibrate&&navigator.vibrate(25); return 850; }
  if(a.a==="sonar"){ SOM.play("sonar",{pan:pan(a.c),gain:.9}); b.add("sonar",1400,{r:a.r+.5,c:a.c+.5}); return 1200; }
  if(a.a==="plane"){ SOM.play("aviao",{gain:.8}); b.add("plane",2500,{r:a.r+.5,c:0}); return 2100; }
  SOM.play("torpedo",{pan:pan(a.c),gain:.9}); return 250;
}
function impact(b,h,far){ // acerto, água ou navio no fundo
  const p=pan(h.c); if(h.res==="miss"){ SOM.water(p,far); b.splash(h.r,h.c); b.last=[h.r,h.c]; return 620; }
  if(h.ship){ SOM.play("afunda",{pan:p,gain:1}); b.sink(h.ship); b.last=null; navigator.vibrate&&navigator.vibrate([90,60,260]); return 2300; }
  SOM.boom(p,far); b.boom(h.r,h.c); b.last=[h.r,h.c]; navigator.vibrate&&navigator.vibrate(far?120:60); return 850; }
function after(who,over){ if(over){ G.phase="end"; G.winner=who; if(who==="me") G.wins++; else G.losses++; G.t1=Date.now(); }
  else if(--G.left<=0){ G[who].st.round=0; G.turn=who==="me"?"op":"me"; G.left=per(G.turn); if(G.turn===G.first) G.rounds++; } }
function onRes(x){
  if(!G||!G.wait||G.phase!=="battle") return; G.wait=null; learn(M(),G.me,x); const over=resOver(x); after("me",over); if(over&&G.kind==="net") send({t:"fleet",ships:G.me.ships}); log(x,G.me.name); save();
  scene(sea,x,false,()=>{ snapSea(); fleetUI(); },t=>sub(t));
}
function onAct(a){ // o outro jogou no meu mar
  if(!G||G.phase!=="battle"||G.turn!=="op") return; const x=resolve(M(),G.me,a); if(G.kind==="solo") learn(M(),G.op,x); const over=resOver(x), left=G.left-1; after("op",over); if(G.kind==="net") send({t:"res",x}); save();
  enq(()=>{ shells(left); mine.last=null; return launch(mine,a,true); });
  scene(mine,x,true,()=>{ snapMine(); fleetUI(); },t=>sub(t,x));
}
// cenas depois do lançamento, iguais para os dois lados
function scene(b,x,far,snap,tell){
  if(x.a==="torp"){ const end=x.hit?x.hit.r:-1, d=350+(M().rows-1-end)*95; enq(()=>{ b.add("torp",d,{c:x.c+.5,r:0,r1:end}); return d; }); }
  const h=x.a==="shot"?x:x.a==="torp"?x.hit:null;
  enq(()=>{ snap(); if(h&&h.ship&&b===sea){ /* o navio aparece ao afundar */ } tell(text(x,far)); if(!h){ SOM.tick(); return x.a==="torp"?700:1500; } return impact(b,h,far); });
}
function text(x,far){ const n=h=>TYPES[h.ship.t].n, bot=G.kind==="solo"?BOTS[G.lvl]:null, h=x.a==="torp"?x.hit:x;
  if(x.a==="sonar") return far?tr(`${foe()} usou o sonar perto de ${coord(x.r,x.c)}.`,`${foe()} used sonar near ${coord(x.r,x.c)}.`):x.n?tr(`Sonar: ${x.n} ${x.n>1?"casas":"casa"} de navio em volta de ${coord(x.r,x.c)}.`,`Sonar: ${x.n} ship ${x.n>1?"squares":"square"} around ${coord(x.r,x.c)}.`):tr(`Sonar: só água em volta de ${coord(x.r,x.c)}.`,`Sonar: only water around ${coord(x.r,x.c)}.`);
  if(x.a==="plane") return far?tr(`O avião de ${foe()} sobrevoou a linha ${x.r+1}.`,`${foe()}'s plane flew over row ${x.r+1}.`):x.cs.length?tr(`O avião viu navio em ${x.cs.map(c=>coord(x.r,c)).join(", ")}.`,`The plane spotted ships at ${x.cs.map(c=>coord(x.r,c)).join(", ")}.`):tr(`O avião não viu nada na linha ${x.r+1}.`,`The plane saw nothing on row ${x.r+1}.`);
  if(!h) return far?tr(`O torpedo de ${foe()} passou direto pela coluna ${LET[x.c]}.`,`${foe()}'s torpedo ran straight through column ${LET[x.c]}.`):tr(`O torpedo passou direto pela coluna ${LET[x.c]}.`,`The torpedo ran straight through column ${LET[x.c]}.`);
  const at=coord(h.r,h.c), q=(l)=>bot&&Math.random()<.6?` “${pick(l)}”`:"";
  if(far) return h.ship?tr(`Afundaram seu ${n(h)}!`,`Your ${n(h)} was sunk!`)+(bot?` “${pick(bot.sunk)}”`:""):h.res==="hit"?tr(`Acertaram você em ${at}!`,`You were hit at ${at}!`)+q(bot?bot.hit:[]):tr(`Água em ${at}.`,`Miss at ${at}.`)+q(bot?bot.miss:[]);
  return h.ship?tr(`Você afundou o ${n(h)}!`,`You sank the ${n(h)}!`)+(bot?` “${pick(bot.lost)}”`:""):h.res==="hit"?tr(`Acertou em ${at}!`,`Hit at ${at}!`)+q(bot?bot.hurt:[]):tr(`Água em ${at}.`,`Miss at ${at}.`); }
function log(x,name){ if(G.kind!=="local") return; if(!G.log||G.log.by!==name||G.log.n>=3) G.log={by:name,n:0,t:[]}; G.log.n++; const h=x.a==="torp"?x.hit:x; G.log.t.push(x.a==="sonar"||x.a==="plane"?POWERS[x.a].n:!h?tr("torpedo na água","torpedo missed"):coord(h.r,h.c)+": "+(h.ship?tr("afundou ","sank ")+TYPES[h.ship.t].n:h.res==="hit"?tr("acertou","hit"):tr("água","miss"))); }
function idle(){
  if(!G||SCREEN!=="s-battle") return; music(); if(G.phase==="end"){ if(!G.done) finish(); return; } if(G.phase!=="battle") return;
  const me=G.turn==="me"; $("turn").className="msg"+(me?" me":""); shells(G.left); fireUI(); fleetUI(); powersUI();
  $("t-title").textContent=me?(G.kind==="local"?tr(`Sua vez, ${G.me.name}`,`Your turn, ${G.me.name}`):tr("Sua vez","Your turn")):tr(`Vez ${G.kind==="solo"?"do":"de"} ${foe()}`,`${foe()}'s turn`);
  if(lastTurn!==G.turn){ const f=lastTurn===null; lastTurn=G.turn; if(me){ if(f) sub(G.kind==="solo"||G.kind==="net"?tr("Toque no mar para mirar e depois em Fogo.","Tap the sea to aim, then tap Fire."):G.log&&G.log.by!==G.me.name?tr("Toque no mar para mirar.","Tap the sea to aim."):tr("Toque no mar para mirar e depois em Fogo.","Tap the sea to aim, then tap Fire.")); if(!f||G.kind==="local") SOM.play("sonar",{gain:.35}); } else if(f) sub(tr("Espere os tiros dele.","Brace for incoming fire.")); }
  if(me) return;
  if(G.kind==="solo"){ clearTimeout(idle.t); idle.t=wait(()=>{ if(!busy&&G&&G.phase==="battle"&&G.turn==="op") onAct(botChoose(M(),G.lvl,G.op)); },per("op")===G.left?900:350); }
  if(G.kind==="local"){ clearTimeout(idle.t); idle.t=wait(()=>{ const n=G.op.name; curtain(n,tr(`Tiros de ${G.me.name}:\n${G.log?G.log.t.join("\n"):""}`,`Shots by ${G.me.name}:\n${G.log?G.log.t.join("\n"):""}`),tr(`Sou ${n}`,`I am ${n}`),()=>{ swapSides(); save(); openBattle(); }); },1100); }
}
const sub=t=>{ $("t-sub").textContent=t; };
function shells(n){ const k=G.turn||"me", tot=Math.max(n,3); $("shells").innerHTML=Array.from({length:G.kind==="solo"&&G.turn==="op"&&BOTS[G.lvl].shots===1&&n<2?1:tot},(_,i)=>`<i class="${i<n?"":"off"}"></i>`).join(""); }
const canAim=()=>G&&G.phase==="battle"&&G.turn==="me"&&!G.wait&&!busy;
function fireUI(){ const ok=canAim(), b=$("b-fire"); b.disabled=!ok||!AIM; b.firstElementChild.textContent=TOOL==="shot"?tr("Fogo!","Fire!"):TOOL==="torp"?tr("Lançar!","Launch!"):TOOL==="plane"?tr("Decolar!","Take off!"):tr("Escutar!","Listen!");
  $("aim-t").textContent=!ok?tr("Aguarde","Wait"):!AIM?tr("Escolha a mira","Pick a target"):TOOL==="torp"?tr("Coluna ","Column ")+LET[AIM.c]:TOOL==="plane"?tr("Linha ","Row ")+(AIM.r+1):coord(AIM.r,AIM.c); sea.aim=ok?AIM:null; sea.tool=TOOL; }
function powersUI(){ const h=$("pws"); h.innerHTML=""; if(!G.pw) return; for(const p in POWERS){ const b=document.createElement("button"); b.textContent=POWERS[p].n; b.className=TOOL===p?"on":""; b.disabled=!G.me.pw[p]||G.phase!=="battle"; b.setAttribute("aria-pressed",TOOL===p); b.onclick=()=>setTool(p); h.append(b); } }
function setTool(p){ if(!canAim()||!G.me.pw[p]) return; TOOL=TOOL===p?"shot":p; if(TOOL!=="shot") sub(POWERS[p].d+""+tr(" Vale um tiro."," Costs one shot.")); if(TOOL==="sonar"&&AIM) AIM=clampAim(AIM); SOM.tick(); fireUI(); powersUI(); }
const clampAim=a=>TOOL==="sonar"?{r:Math.max(1,Math.min(M().rows-2,a.r)),c:Math.max(1,Math.min(M().cols-2,a.c))}:a;
function fleetUI(){ const wide=document.body.classList.contains("wide"), u=innerWidth>=700?14:G.mode==="rapida"?12:8.5, left={}; $("foe-t").textContent=tr("Frota inimiga","Enemy fleet"); const f=sea.snap?sea.snap.found:[]; ORDER.forEach(t=>left[t]=f.filter(s=>s.t===t).length);
  let h=""; ORDER.forEach(t=>{ for(let i=0;i<(M().fleet[t]||0);i++) h+=`<span class="${i<left[t]?"x":""}">${shipIcon(t,t==="su"?u*1.5:u)}</span>`; }); if($("foe")._h!==h) $("foe").innerHTML=$("foe")._h=h;
  h=""; const S=mine.snap?mine.snap.ships:G.me.ships; S.forEach(s=>h+=`<span class="${s.hits>=TYPES[s.t].s?"x":""}">${shipIcon(s.t,s.t==="su"?u*1.5:u)}</span>`); if($("own")._h!==h) $("own").innerHTML=$("own")._h=h; }

/* mira: arrastar com lupa, tocar, mouse ou teclado */
let aiming=false;
function setAim(a,snd){ a=clampAim(a); if(!AIM||AIM.r!==a.r||AIM.c!==a.c){ AIM=a; if(snd) SOM.tick(); } fireUI(); }
$("c-sea").addEventListener("pointerdown",e=>{ if(swapped) return; SOM.wake(); if(!canAim()) return; e.preventDefault(); $("c-sea").focus({preventScroll:true}); const q=sea.cellAt(e,true), same=AIM&&TOOL==="shot"&&AIM.r===q.r&&AIM.c===q.c; aiming={same,x:e.clientX,y:e.clientY,mv:false,touch:e.pointerType!=="mouse"}; try{ $("c-sea").setPointerCapture(e.pointerId); }catch(_){} setAim({r:q.r,c:q.c},true); if(aiming.touch) aiming.t=setTimeout(()=>loupe(e),130); });
$("c-sea").addEventListener("pointermove",e=>{ if(!aiming) return; if(Math.hypot(e.clientX-aiming.x,e.clientY-aiming.y)>8) aiming.mv=true; const q=sea.cellAt(e,true); if(canAim()){ setAim({r:q.r,c:q.c},true); if(aiming.touch&&aiming.mv) loupe(e); } });
const upAim=e=>{ if(!aiming) return; const a=aiming; aiming=false; clearTimeout(a.t); $("loupe").hidden=true; loupe.e=null; if(e.type==="pointerup"&&a.same&&!a.mv) fire(); };
$("c-sea").addEventListener("pointerup",upAim); $("c-sea").addEventListener("pointercancel",upAim);
function loupe(e){ loupe.e={x:e.clientX,y:e.clientY}; $("loupe").hidden=false; drawLoupe(); }
function drawLoupe(){ const e=loupe.e; if(!e||!AIM) return; const L=$("loupe"), S=124, z=2, g=L.getContext("2d"); if(L.width!==S*2){ L.width=L.height=S*2; L.style.width=L.style.height=S+"px"; }
  let y=e.y-S-46; const x=Math.max(4,Math.min(innerWidth-S-10,e.x-S/2)); if(y<2) y=e.y+40; L.style.left=x+"px"; L.style.top=y+"px"; const cx=(sea.pad+(AIM.c+.5)*sea.u)*sea.d, cy=(sea.pad+(AIM.r+.5)*sea.u)*sea.d, w=Math.min(S*2,3.6*sea.u*sea.d); g.fillStyle="#fbf5e4"; g.fillRect(0,0,S*2,S*2); g.drawImage(sea.cv,cx-w/2,cy-w/2,w,w,0,0,S*2,S*2);
  g.fillStyle="#14324a"; g.fillRect(0,S*2-56,S*2,56); g.fillStyle="#fff"; g.font="700 38px Barlow, sans-serif"; g.textAlign="center"; g.textBaseline="middle"; g.fillText($("aim-t").textContent,S,S*2-32); }
$("w-mine").onclick=()=>{ if(document.body.classList.contains("wide")||SCREEN!=="s-battle") return; swapped=!swapped; layout(); };
addEventListener("keydown",e=>{ if(!G||e.ctrlKey||e.metaKey||e.altKey||/INPUT/.test(e.target.tagName)||!$("sheet").hidden||!$("curtain").hidden) return; const K=e.key; if(K==="m"||K==="M"){ muteAll(); return; }
  if(SCREEN==="s-place"){ if(K==="r"||K==="R") rotate(); return; } if(SCREEN!=="s-battle"||!canAim()) return; const m=M(), v={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[K];
  if(v){ e.preventDefault(); const a=AIM||{r:m.rows>>1,c:m.cols>>1}; setAim(AIM?{r:(a.r+v[0]+m.rows)%m.rows,c:(a.c+v[1]+m.cols)%m.cols}:a,true); }
  else if((K==="Enter"||K===" ")&&e.target.tagName!=="BUTTON"){ e.preventDefault(); fire(); } else if(G.pw&&"123".includes(K)) setTool(Object.keys(POWERS)[K-1]); });

/* ---------- fim, recordes e medalhas ---------- */
const MEDALS=[
  ["primeira","⚓",tr("Primeira vitória","First victory"),tr("Vença uma partida.","Win a match."),(g,w)=>w],
  ["trinca","🎯",tr("Trinca","Hat-trick"),tr("Acerte 3 tiros na mesma rodada.","Hit 3 shots in the same round."),(g)=>g.me.st.bestRound>=3],
  ["olho","🦅",tr("Olho de águia","Eagle eye"),tr("Vença acertando 35% dos tiros ou mais.","Win with 35% accuracy or better."),(g,w)=>w&&g.me.st.hits/g.me.st.shots>=.35],
  ["muralha","🛡️",tr("Muralha","Iron wall"),tr("Vença perdendo no máximo 2 navios.","Win losing no more than 2 ships."),(g,w)=>w&&lostShips(g)<=2],
  ["virada","🌊",tr("Por um fio","By a thread"),tr("Vença com um único navio boiando.","Win with a single ship afloat."),(g,w)=>w&&g.me.ships.length-lostShips(g)===1],
  ["relampago","⚡",tr("Relâmpago","Lightning"),tr("Vença a Rápida com até 40 tiros.","Win a Quick match in 40 shots or fewer."),(g,w)=>w&&g.mode==="rapida"&&g.me.st.shots<=40],
  ["longa","🗺️",tr("Grande guerra","Great war"),tr("Vença uma partida Clássica.","Win a Classic match."),(g,w)=>w&&g.mode==="classica"],
  ["arsenal","📡",tr("Arsenal completo","Full arsenal"),tr("Vença usando os três poderes.","Win using all three powers."),(g,w)=>w&&g.pw&&!g.me.pw.sonar&&!g.me.pw.torp&&!g.me.pw.plane],
  ["almirante","🏅",tr("Xeque no Almirante","Admiral down"),tr("Vença o robô mais difícil.","Beat the toughest opponent."),(g,w)=>w&&g.lvl==="dificil"],
  ["serie","🔥",tr("Mar dominado","Ruler of the seas"),tr("Vença 3 seguidas contra o computador.","Win 3 in a row against the computer."),(g,w,r)=>r.run>=3],
  ["amigos","🤝",tr("Duelo de amigos","Friendly duel"),tr("Termine uma partida contra outra pessoa.","Finish a match against another person."),(g)=>g.kind!=="solo"],
];
const lostShips=g=>g.me.ships.filter(s=>s.hits>=TYPES[s.t].s).length;
const recs=()=>store.get("bn2-recordes",{run:0,games:0,wins:0,best:{},medals:[]});
const sideStats=(st)=>({shots:st.shots,hits:st.hits,acc:st.shots?Math.round(st.hits/st.shots*100):0,best:st.best});
function finish(){
  G.done=true; const won=G.winner==="me", R=recs(), got=[]; let rec=""; R.games++; if(won||G.kind==="local") R.wins+=won?1:0;
  if(G.kind==="solo"){ R.run=won?R.run+1:0; if(won){ const k=[G.mode,G.pw?"p":"",G.lvl].join("|"), b=R.best[k]; if(!b||G.me.st.shots<b){ R.best[k]=G.me.st.shots; rec=b?tr(`Novo recorde: ${G.me.st.shots} tiros (era ${b}).`,`New record: ${G.me.st.shots} shots (was ${b}).`):tr(`Seu primeiro recorde aqui: ${G.me.st.shots} tiros.`,`Your first record here: ${G.me.st.shots} shots.`); } else rec=tr(`Seu recorde é de ${b} tiros.`,`Your record is ${b} shots.`); } }
  MEDALS.forEach(m=>{ if(G.kind==="local"&&m[0]!=="amigos") return; if(!R.medals.includes(m[0])&&m[4](G,won,R)){ R.medals.push(m[0]); got.push(m); } }); store.set("bn2-recordes",R); save(); APP.fimDePartida();
  $("turn").className="msg"; $("t-title").textContent=tr("Fim da batalha","Battle over"); sub(won?tr("A frota inimiga está no fundo.","The enemy fleet is on the seabed."):tr("Os navios em amarelo sobraram.","The ships in yellow survived.")); shells(0); fireUI(); powersUI(); revealShips(); sea.last=mine.last=null; MUS.end(won||G.kind==="local"); G.fim={rec,got:got.map(m=>m[0])}; wait(result,won?900:2600); $("b-result").onclick=result;
}
function result(){
  if(!G||G.phase!=="end") return; const won=G.winner==="me", a=sideStats(G.me.st), b=G.kind==="net"&&!G.op.st.shots?null:sideStats(G.op.st), bot=G.kind==="solo"?BOTS[G.lvl]:null, sec=Math.max(1,Math.round((G.t1-G.t0)/1000));
  const o=G.kind==="net"?(()=>{ const v=Object.values(G.me.rec), h=v.filter(x=>x==="hit").length; return {hits:h,shots:null}; })():b;
  const row=(t,x,y)=>`<tr><td>${t}</td><td>${x}</td><td>${y}</td></tr>`;
  sheet_(`<h2>${G.kind==="local"?esc(won?G.me.name:foe())+tr(" venceu!"," wins!"):won?tr("Vitória!","Victory!"):tr("Sua frota afundou","Your fleet was sunk")}</h2>${bot?`<p>${bot.f} “${won?bot.lose:bot.win}”</p>`:`<p>${won?"":tr("Boa batalha. ","Good battle. ")}${tr("Placar","Score")}: ${G.wins} × ${G.losses}</p>`}
   <table><tr><th></th><th>${esc(G.me.name)}</th><th>${esc(foe())}</th></tr>${row(tr("Tiros","Shots"),a.shots,o.shots==null?"–":o.shots)}${row(tr("Acertos","Hits"),a.hits,o.hits)}${row(tr("Pontaria","Accuracy"),a.acc+"%",o.shots==null?"–":o.acc+"%")}${row(tr("Navios afundados","Ships sunk"),G.me.found.length,lostShips(G))}</table>
   <p>${G.rounds} ${G.rounds>1?tr("rodadas","rounds"):tr("rodada","round")} ${tr("em","in")} ${sec>=60?Math.floor(sec/60)+" min ":""}${sec%60} s. ${G.fim?G.fim.rec:""}</p>
   ${G.fim&&G.fim.got.length?`<div class="medals">${G.fim.got.map(id=>medalHTML(MEDALS.find(m=>m[0]===id),true)).join("")}</div>`:""}`,
   [[G.me.again?tr(`Esperando ${foe()}…`,`Waiting for ${foe()}…`):G.op.again?tr(`${foe()} quer revanche. Jogar!`,`${foe()} wants a rematch. Play!`):tr("Jogar de novo","Play again"),"red",()=>{ if(G.kind==="net"){ if(G.me.again) return false; G.me.again=true; send({t:"again"}); if(G.op.again){ again(); return false; } result(); return false; } APP.anuncio(again); return false; }],
    [tr("Ver os mares","View the seas"),"line",()=>{ $("b-result").hidden=false; }],[tr("Voltar ao início","Back to menu"),"line",()=>{ APP.anuncio(leave); }]]);
}
const medalHTML=(m,on)=>`<div class="medal ${on?"":"no"}"><i>${m[1]}</i><div><b>${m[2]}</b><span>${m[3]}</span></div></div>`;
function medals(){ const R=recs(); let t=""; for(const m in MODES) for(const p of["","p"]) for(const l in BOTS){ const b=R.best[[m,p,l].join("|")]; if(b) t+=`<tr><td>${MODES[m].n}${p?tr(" com poderes"," with powers"):""}, ${BOTS[l].n}</td><td>${b} ${tr("tiros","shots")}</td></tr>`; }
  sheet_(`<h2>${tr("Medalhas","Medals")}</h2><p>${tr(`${R.medals.length} de ${MEDALS.length}. Partidas: ${R.games}, vitórias: ${R.wins}.`,`${R.medals.length} of ${MEDALS.length}. Matches: ${R.games}, wins: ${R.wins}.`)}</p><div class="medals">${MEDALS.map(m=>medalHTML(m,R.medals.includes(m[0]))).join("")}</div>${t?`<h3>${tr("Vitórias com menos tiros","Wins with the fewest shots")}</h3><table>${t}</table>`:""}`,[[tr("Fechar","Close"),"line"]]); }
function help(){ const p=POWERS; sheet_(tr(`<h2>Como jogar</h2><p>Esconda sua frota e afunde a do outro. Cada jogador dá <b>3 tiros por rodada</b>, acertando ou não.</p>
  <h3>Mirar</h3><p>Toque no mar ou arraste o dedo para mirar com a lupa. Aperte <b>Fogo!</b> ou toque de novo na mira para atirar.</p>
  <h3>Navios</h3><p>Nenhum navio encosta em outro, nem na diagonal. Por isso, quando um afunda, a água em volta dele aparece marcada.</p>
  <h3>Poderes</h3><p>Um de cada por partida, e cada uso vale um tiro.<br><b>Sonar:</b> ${p.sonar.d}<br><b>Torpedo:</b> ${p.torp.d}<br><b>Avião:</b> ${p.plane.d}</p>`,
  `<h2>How to play</h2><p>Hide your fleet and sink the other one. Each player fires <b>3 shots per round</b>, hit or miss.</p>
  <h3>Aiming</h3><p>Tap the sea, or drag your finger to aim with the magnifier. Press <b>Fire!</b> or tap the target again to shoot.</p>
  <h3>Ships</h3><p>Ships never touch, not even diagonally. So when one sinks, the water around it gets marked.</p>
  <h3>Powers</h3><p>One of each per match, and each use costs one shot.<br><b>Sonar:</b> ${p.sonar.d}<br><b>Torpedo:</b> ${p.torp.d}<br><b>Plane:</b> ${p.plane.d}</p>`),[[tr("Entendi","Got it"),"red"]]); }

/* ---------- sair e voltar ---------- */
function leave(){ if(G&&G.kind==="net"||NET.room){ raw({t:"bye"}); } wipe(); NET.close(); G=null; store.del(SAVE); $("curtain").hidden=$("recon").hidden=$("b-result").hidden=$("sheet").hidden=true; try{ history.replaceState(null,"",location.pathname); }catch(e){} show("s-home"); home(); }
function quit(){ if(!G||G.phase==="end"){ leave(); return; } const net=G.kind==="net";
  sheet_(`<h2>${tr("Sair da partida?","Leave the match?")}</h2><p>${net?tr(`A partida com ${esc(foe())} acaba para os dois.`,`The match with ${esc(foe())} ends for both of you.`):tr("Você pode guardar esta partida e continuar depois.","You can save this match and continue later.")}</p>`,net?[[tr("Continuar jogando","Keep playing"),"red"],[tr("Sair","Leave"),"line",()=>leave()]]:[[tr("Continuar jogando","Keep playing"),"red"],[tr("Guardar e sair","Save and exit"),"line",()=>pause()],[tr("Desistir da partida","Give up the match"),"line",()=>leave()]]); }
function pause(){ save(); wipe(); NET.close(); G=null; $("curtain").hidden=$("b-result").hidden=true; show("s-home"); home(); }
function resume(){ const s=store.get(SAVE); if(!s||s.v!==2) return; SOM.wake(); wipe(); G=s; if(G.kind==="net") NET.resume();
  if(G.kind==="local"){ const n=G.local===2&&G.phase==="place"?G.op.name:G.me.name; if(G.phase==="place"&&G.local===2&&G.me.ready){ swapSides(); } curtain(G.phase==="battle"&&G.turn==="op"?G.op.name:n,tr("Partida retomada.","Match resumed."),tr("Continuar","Continue"),()=>{ if(G.phase==="battle"&&G.turn==="op") swapSides(); G.phase==="place"?startPlace():openBattle(); }); return; }
  if(G.phase==="place"){ startPlace(); } else { G.done=G.done&&G.phase==="end"; openBattle(); if(G.phase==="end"&&G.done) result(); } }
function home(){ const s=store.get(SAVE), ok=s&&s.v===2&&Date.now()-s.at<(s.kind==="net"?36e5:6048e5); $("resume").hidden=!ok; if(ok) $("resume-t").textContent=`${s.me.name} ${tr("contra","vs")} ${s.op.name}, ${MODES[s.mode].n}${s.pw?tr(" com poderes"," with powers"):""}`; else if(s) store.del(SAVE); cfgUI(); }
function cfgUI(){ document.querySelectorAll("#seg-mode button").forEach(b=>{ b.classList.toggle("on",b.dataset.m===CFG.mode); b.setAttribute("aria-pressed",b.dataset.m===CFG.mode); }); $("pw").setAttribute("aria-checked",CFG.pw); store.set("bn2-cfg",CFG); }

/* ---------- dois aparelhos ----------
   Cada mensagem de jogo leva número (n) e a confirmação do que já chegou (k). Se a conexão cai,
   o convidado religa sozinho e cada lado reenvia só o que o outro não recebeu. */
const NET={ peer:null, conn:null, room:null, up:false, seen:0, trying:0, timer:0,
  ice:{debug:0,config:{iceServers:[{urls:"stun:stun.l.google.com:19302"},{urls:"stun:stun1.l.google.com:19302"},{urls:["turn:eu-0.turn.peerjs.com:3478","turn:us-0.turn.peerjs.com:3478"],username:"peerjs",credential:"peerjsp"}]}},
  close(){ clearInterval(this.timer); const {peer,conn}=this; this.peer=this.conn=this.room=null; this.up=false; this.trying=0; setTimeout(()=>{ try{ conn&&conn.close(); }catch(e){} try{ peer&&peer.destroy(); }catch(e){} },250); },
  start(room){ if(typeof Peer==="undefined"){ fail(tr("Não deu para carregar a conexão","Couldn't load the connection"),tr("Verifique a internet e abra a página de novo.","Check your internet and open the game again.")); return; } this.close(); this.room=room; this.timer=setInterval(()=>this.beat(),2000); this.mk(); },
  resume(){ this.start({...G.net.room,old:true}); recon(true); },
  mk(){ const R=this.room; if(!R) return; const p=this.peer=R.host?new Peer(PREFIX+R.code,this.ice):new Peer(this.ice); this.born=Date.now(); const mine=()=>p===this.peer&&R===this.room;
    p.on("open",()=>{ if(!mine()) return; if(R.host){ if(!R.old&&!G){ $("room").textContent=R.code; show("s-lobby"); } R.old=true; } else this.dial(); });
    p.on("connection",c=>{ if(mine()) this.attach(c); });
    p.on("disconnected",()=>{ if(mine()) setTimeout(()=>{ if(mine()&&!p.destroyed&&p.disconnected) try{ p.reconnect(); }catch(e){} },1000); });
    p.on("error",e=>{ if(!mine()) return; const y=e.type; this.trying=0;
      if(y==="unavailable-id"&&!R.old){ R.code=newCode(); this.kill(p); this.mk(); return; }
      if(y==="peer-unavailable"){ if(!R.old) fail(tr("Sala não encontrada","Room not found"),tr(`Confira o código ${R.code} ou peça uma sala nova.`,`Check the code ${R.code} or ask for a new room.`)); return; }
      if(!R.old){ fail(tr("Sem conexão","No connection"),tr("Não deu para falar com o servidor. Verifique a internet e tente de novo.","Couldn't reach the server. Check your internet and try again.")); return; } if(y!=="webrtc") this.kill(p); }); },
  kill(p){ if(p===this.peer) this.peer=null; try{ p.destroy(); }catch(e){} },
  dial(){ if(this.up||!this.peer||this.peer.destroyed||this.peer.disconnected||Date.now()-this.trying<9000) return; this.trying=Date.now(); const c=this.peer.connect(PREFIX+this.room.code,{reliable:true}); if(c) this.attach(c); },
  attach(c){ const R=this.room; c.on("open",()=>{ if(R!==this.room){ c.close(); return; } if(!R.host){ this.conn=c; this.seen=Date.now(); this.hello(c); } });
    c.on("data",d=>{ if(R===this.room&&d&&typeof d==="object") this.recv(c,d); }); c.on("close",()=>{ if(R===this.room&&c===this.conn) this.drop(); }); c.on("error",()=>{}); },
  hello(c){ const R=this.room; c.send({t:"hello",v:2,gid:R.gid,name:G?G.me.name:R.name,got:G?G.net.got:0,cfg:R.host?{mode:G?G.mode:R.mode,pw:G?G.pw:R.pw}:null}); },
  recv(c,d){
    if(d.t==="full"){ fail(tr("Sala cheia","Room full"),tr("Essa sala já tem dois jogadores.","This room already has two players.")); return; }
    if(d.t==="hello"){ const R=this.room, pid=String(d.gid).slice(0,20);
      if(R.host&&G&&G.net.pid!==pid){ c.send({t:"full"}); setTimeout(()=>c.close(),400); return; }
      if(!G){ if(!R.host&&!(d.cfg&&MODES[d.cfg.mode])) return; const cf=R.host?R:d.cfg; R.old=true; newGame("net",{mode:cf.mode,pw:!!cf.pw,n1:R.name,n2:cleanName(d.name,tr("Adversário","Opponent")),first:R.host?"me":"op",net:{room:{code:R.code,host:R.host,gid:R.gid,name:R.name},pid,out:[],n:0,got:0}}); $("p-sub").textContent=tr(`${foe()} entrou na partida.`,`${foe()} joined the match.`); SOM.play("sonar",{gain:.6}); }
      if(this.conn&&this.conn!==c) try{ this.conn.close(); }catch(e){} this.conn=c; this.up=true; this.seen=Date.now(); this.trying=0; recon(false);
      if(R.host) this.hello(c); G.net.out=G.net.out.filter(m=>m.n>(d.got|0)); G.net.out.forEach(m=>raw(m)); save(); return; }
    if(c!==this.conn||!G) return; this.seen=Date.now(); if(d.k) G.net.out=G.net.out.filter(m=>m.n>d.k);
    if(d.t==="bye"){ const n=foe(), end=G.phase==="end"; if(end){ this.close(); G.gone=true; sheet_(`<h2>${esc(n)} ${tr("saiu","left")}</h2><p>${tr("Placar final","Final score")}: ${G.wins} × ${G.losses}</p>`,[[tr("Voltar ao início","Back to menu"),"red",()=>leave()]]); return; } fail(tr(`${n} saiu da partida`,`${n} left the match`),tr("A batalha terminou sem vencedor.","The battle ended with no winner.")); return; }
    if(!d.n||d.n!==G.net.got+1) return; G.net.got=d.n; onMsg(d); if(G) save(); },
  drop(){ const c=this.conn; this.conn=null; this.up=false; this.trying=0; try{ c&&c.close(); }catch(e){} if(G) recon(true); },
  beat(){ const R=this.room; if(!R) return; if(this.conn){ raw({t:"ping"}); if(Date.now()-this.seen>9000) this.drop(); return; }
    if(!R.old&&!R.host){ if(Date.now()-this.born>20000) fail(tr("Sala não encontrada","Room not found"),tr("O outro aparelho não respondeu. Confira o código e a internet dos dois.","The other device didn't answer. Check the code and both connections.")); else if(this.trying===0) this.dial(); return; }
    if(!this.peer||this.peer.destroyed) this.mk(); else if(this.peer.disconnected){ try{ this.peer.reconnect(); }catch(e){} } else if(!R.host) this.dial(); },
};
document.addEventListener("visibilitychange",()=>{ if(!document.hidden){ if(NET.room) NET.beat(); if(SOM.ac) SOM.ac.resume(); } else if(SOM.ac) SOM.ac.suspend(); });
const netUp=()=>!G||G.kind!=="net"||NET.up;
function raw(m){ const c=NET.conn; if(c&&c.open) try{ c.send({...m,k:G&&G.net?G.net.got:0}); }catch(e){} }
function send(m){ m.n=++G.net.n; G.net.out.push(m); save(); raw(m); }
function recon(on){ $("recon").hidden=!on; if(on) $("recon-t").textContent=tr(`A conexão com ${foe()} caiu. A partida está guardada e continua de onde parou assim que os dois voltarem.`,`The connection with ${foe()} dropped. The match is saved and continues as soon as you are both back.`); }
function onMsg(d){
  if(d.t==="ready"){ G.op.ready=true; if(G.me.ready&&G.phase==="place") startBattle(); else if(SCREEN==="s-place"){ placeUI(); SOM.play("sonar",{gain:.4}); } }
  else if(d.t==="act"){ const a=d.a||{}, m=M(), ok=(v,n)=>Number.isInteger(v)&&v>=0&&v<n; if(!(a.a==="shot"||POWERS[a.a])||(a.a!=="torp"&&!ok(a.r,m.rows))||(a.a!=="plane"&&!ok(a.c,m.cols))) return; onAct({a:a.a,r:a.r,c:a.c}); }
  else if(d.t==="res"&&d.x) onRes(d.x);
  else if(d.t==="fleet"){ G.op.ships=d.ships; if(G.done){ revealShips(); } }
  else if(d.t==="again"){ G.op.again=true; if(G.me.again) again(); else if(!$("sheet").hidden&&G.done) result(); } }
function fail(t,p){ leave(); sheet_(`<h2>${esc(t)}</h2><p>${esc(p)}</p>`,[["OK","red"]]); }
const newCode=()=>Array.from({length:4},()=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random()*32)]).join("");
const gid=()=>Math.random().toString(36).slice(2,12);

/* ---------- botões ---------- */
document.querySelectorAll("[data-quit]").forEach(b=>b.onclick=quit); document.querySelectorAll(".snd,#h-snd").forEach(b=>b.onclick=soundSheet);
$("name").value=store.get("bn2-nome","")||(()=>{ try{ return localStorage.getItem("bn-name")||""; }catch(e){ return ""; } })(); $("name2").value=store.get("bn2-nome2","");
$("seg-mode").onclick=e=>{ const b=e.target.closest("button"); if(b){ CFG.mode=b.dataset.m; cfgUI(); } }; $("pw").onclick=()=>{ CFG.pw=!CFG.pw; cfgUI(); };
$("bots").innerHTML=Object.entries(BOTS).map(([k,b])=>`<button class="bot" data-l="${k}"><em>${b.f}</em><b>${b.n} <span>${b.tag}</span></b><p>${b.d}</p></button>`).join("");
$("bots").onclick=e=>{ const b=e.target.closest(".bot"); if(b){ SOM.wake(); newGame("solo",{lvl:b.dataset.l,n1:myName(),n2:BOTS[b.dataset.l].n}); } };
$("b-local").onclick=()=>{ SOM.wake(); const a=myName(); let b=cleanName($("name2").value,tr("Jogador 2","Player 2")); store.set("bn2-nome2",$("name2").value.trim()); if(b===a) b=a.slice(0,10)+" 2"; newGame("local",{n1:a,n2:b}); };
$("b-create").onclick=()=>{ SOM.wake(); NET.start({host:true,code:newCode(),gid:gid(),name:myName(),mode:CFG.mode,pw:CFG.pw}); if(NET.room) busyBtn($("b-create"),tr("Criando a sala…","Creating room…")); };
$("b-join").onclick=()=>{ SOM.wake(); const c=$("code").value.toUpperCase().trim(); if(!/^[A-Z0-9]{4}$/.test(c)){ $("code").focus(); sheet_(tr("<h2>Falta o código</h2><p>O código da sala tem 4 letras ou números.</p>","<h2>Missing code</h2><p>The room code has 4 letters or numbers.</p>"),[["OK","red"]]); return; } NET.start({host:false,code:c,gid:gid(),name:myName()}); if(NET.room) busyBtn($("b-join"),tr("Entrando…","Joining…")); };
function busyBtn(b,t){ const o=b.dataset.o||b.textContent; b.dataset.o=o; b.textContent=t; b.disabled=true; const i=setInterval(()=>{ if(SCREEN!=="s-home"||!NET.room){ b.textContent=o; b.disabled=false; clearInterval(i); } },200); }
$("code").onkeydown=e=>{ if(e.key==="Enter") $("b-join").click(); }; $("b-cancel").onclick=leave; $("resume").onclick=resume; $("b-help").onclick=help; $("b-medals").onclick=medals; $("b-cfg").onclick=()=>APP.ajustes();
const link=()=>"https://estevaolutz.github.io/batalha-naval/?sala="+NET.room.code;
$("b-copy").onclick=async()=>{ try{ await navigator.clipboard.writeText(link()); $("lobby-t").textContent=tr("Link copiado. Mande para o outro jogador.","Link copied. Send it to the other player."); }catch(e){ $("lobby-t").textContent=link(); } };
$("b-share").onclick=async()=>{ const o={title:tr("Batalha Naval","Navy Battle"),text:tr(`Bora jogar Batalha Naval? Código da sala: ${NET.room.code}`,`Fancy a game of Navy Battle? Room code: ${NET.room.code}`),url:link()}; if(APP.share||navigator.share){ try{ await (APP.share?APP.share(o):navigator.share(o)); }catch(e){} } else $("b-copy").click(); };
$("b-rot").onclick=rotate; $("b-ready").onclick=ready; $("b-rand").onclick=()=>{ G.me.ships=randomFleet(M()); plc.snap.ships=G.me.ships; P.sel=P.last=-1; SOM.wake(); SOM.put(); save(); placeUI(); }; $("b-clear").onclick=()=>{ G.me.ships=newFleet(M()); plc.snap.ships=G.me.ships; P.last=-1; P.rot=0; pickNext(); save(); placeUI(); };
$("b-fire").onclick=fire;

/* ---------- quadro a quadro ---------- */
const hero=$("hero"), HERO=[["pa",0,.10,.30,1.9],["de",0,-.35,.62,2.6],["en",0,-.05,.80,2.2],["de",0,.55,.80,2.4],["su",0,.62,.52,1.6]];
const hb=new Board(document.createElement("canvas"),"fleet"); let hNext=1500;
function drawHero(t,dt){ const w=hero.clientWidth,h=hero.clientHeight,d=Math.min(2,devicePixelRatio||1); if(!w) return; if(hero.width!==Math.round(w*d)||hero.height!==Math.round(h*d)){ hero.width=Math.round(w*d); hero.height=Math.round(h*d); } const g=hero.getContext("2d"), u=Math.max(46,Math.min(92,w/11)); g.setTransform(d,0,0,d,0,0); drawSea(g,0,0,w,h,u*4.2,t); drawChart(g,0,0,w,h,0,.62);
  const L=w+u*7; HERO.forEach(([ty,r,x,y,v],i)=>{ const X=((x*w+(CALM?0:t/1000*v*u*.05)+u*6)%L+L)%L-u*6, Y=y*h, n=TYPES[ty].s; for(let k=0;k<7;k++){ g.globalAlpha=.30*(1-k/7); const s=u*(.5+k*.12); g.drawImage(SPR.foam,X-k*u*.34-s*.4,Y+u*.5-s/2+Math.sin(t/500+k)*2,s,s); } g.globalAlpha=1; drawShip(g,ty,0,X,Y+hb.bob(i,t,u),u,false); });
  if(!CALM&&t>hNext&&IMG_READY){ hNext=t+2600+Math.random()*2500; hb.splash(Math.random()*h/u*.8,Math.random()*w/u,false); } hb.drawFx(g,u,t,dt,false);
  const q=g.createLinearGradient(0,h*.35,0,h); q.addColorStop(0,"rgba(6,34,50,0)"); q.addColorStop(1,"rgba(6,34,50,.62)"); g.fillStyle=q; g.fillRect(0,0,w,h); }
let T0=0;
function frame(t){ requestAnimationFrame(frame); if(t-T0<22) return; const dt=Math.min(60,t-T0); T0=t; if(SCREEN==="s-home") drawHero(t,dt); else if(SCREEN==="s-place") plc.draw(t,dt); else if(SCREEN==="s-battle"&&$("curtain").hidden){ sea.draw(t,dt); mine.draw(t,dt); if(loupe.e) drawLoupe(); } }
["pointerdown","keydown"].forEach(k=>addEventListener(k,()=>SOM.wake(),{once:true,capture:true}));  // o navegador só libera som depois do primeiro toque
music(); muteUI(); home(); loadArt().then(()=>{ if(G){ $("foe")._h=$("own")._h=null; SCREEN==="s-place"?placeUI():SCREEN==="s-battle"&&fleetUI(); } }); requestAnimationFrame(frame);
