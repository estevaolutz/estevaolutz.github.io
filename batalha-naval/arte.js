/* Batalha Naval — desenho dos mares. Navios, explosão, fogo, jorro e mar são imagens
   calculadas antes (fontes/): relevo iluminado, fumaça volumétrica e espectro de ondas. */
"use strict";
const IMG={}; let IMG_READY=false;
const PADS=26/128;                         // sobra em volta de cada navio, em casas
const SHEET={explosao:[192,8,40],fogo:[128,8,24],jorro:[160,6,30]};
const SEA=[];
function loadArt(){
  const names=["explosao","fogo","jorro","mar","carta_linhas"]; for(const t in TYPES) for(let r=0;r<4;r++) names.push(t+r,t+r+"x");
  return Promise.all(names.map(n=>new Promise(ok=>{ const i=new Image(); i.onload=()=>{ IMG[n]=i; ok(); }; i.onerror=()=>ok(); i.src="img/"+n+".webp"; })))
    .then(()=>{ if(IMG.mar) for(let f=0;f<32;f++){ const c=document.createElement("canvas"); c.width=c.height=224; c.getContext("2d").drawImage(IMG.mar,f%8*224,(f>>3)*224,224,224,0,0,224,224); SEA.push(c); } IMG_READY=true; });
}
const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
function glow(col){ const c=document.createElement("canvas"); c.width=c.height=64; const g=c.getContext("2d"), q=g.createRadialGradient(32,32,0,32,32,32);
  col.forEach(([p,s])=>q.addColorStop(p,s)); g.fillStyle=q; g.fillRect(0,0,64,64); return c; }
const SPR={ flash:glow([[0,"rgba(255,250,225,1)"],[.25,"rgba(255,205,110,.75)"],[1,"rgba(255,120,20,0)"]]),
  soot:glow([[0,"rgba(12,10,9,.85)"],[.55,"rgba(16,13,11,.5)"],[1,"rgba(16,13,11,0)"]]),
  foam:glow([[0,"rgba(255,255,255,.9)"],[.5,"rgba(230,245,250,.35)"],[1,"rgba(230,245,250,0)"]]) };
function drawSea(g,x,y,w,h,tile,t){
  if(!SEA.length){ g.fillStyle="#1b5b70"; g.fillRect(x,y,w,h); return; }
  const ft=CALM?0:t/1000*32/5, a=Math.floor(ft)%32, m=ft%1;
  for(let p=0;p<(CALM?1:2);p++){ g.globalAlpha=p?m:1; const s=SEA[(a+p)%32];
    for(let j=0;j*tile<h;j++) for(let i=0;i*tile<w;i++) g.drawImage(s,x+i*tile,y+j*tile,tile+.6,tile+.6); }
  g.globalAlpha=1;
}
// linhas da carta (profundidade, rumos, rosa dos ventos) pousadas sobre o mar vivo
function drawChart(g,x,y,w,h,off,a){ const im=IMG.carta_linhas; if(!im) return; const k=Math.min(1,Math.max(.62,h/900)), sw=Math.min(im.width,im.width*k*Math.min(1,w/h)), sh=Math.min(im.height,sw*h/w), sx=Math.max(0,Math.min(im.width-sw,im.width*(off?.27:.525)-sw/2)), sy=Math.max(0,Math.min(im.height-sh,im.height*(off?.70:.515)-sh/2)); g.globalAlpha=a; g.drawImage(im,sx,sy,sw,sh,x,y,w,h); g.globalAlpha=1; }
function drawShip(g,t,rot,x,y,u,wreck,alpha=1,k=1){
  const im=IMG[t+(rot%4)+(wreck?"x":"")]; if(!im) return; const [h,w]=box(t,rot), W=(w+2*PADS)*u*k, H=(h+2*PADS)*u*k;
  g.globalAlpha=alpha; g.drawImage(im,x+w*u/2-W/2,y+h*u/2-H/2,W,H); g.globalAlpha=1;
}
function sheet(g,n,f,x,y,s){ const im=IMG[n]; if(!im) return; const [N,c]=SHEET[n]; g.drawImage(im,f%c*N+.5,Math.floor(f/c)*N+.5,N-1,N-1,x,y,s,s); }
const hash=(r,c)=>{ const v=Math.sin(r*127.1+c*311.7)*43758.5; return v-Math.floor(v); };

/* ---------- um tabuleiro numa tela ---------- */
class Board{
  constructor(cv,kind){ this.cv=cv; this.g=cv.getContext("2d"); this.kind=kind; this.fx=[]; this.parts=[]; this.M=MODES.rapida; this.u=20; this.pad=0; this.snap=null; this.aim=null; this.tool="shot"; this.last=null; this.active=true; this.shakeT=0; }
  resize(M,w,h,labels=true){
    this.M=M; const e=labels?Math.min(.68,34/Math.min(w/M.cols,h/M.rows)):0, u=Math.max(4,Math.floor(Math.min(w/(M.cols+e+(labels?.12:0)),h/(M.rows+e+(labels?.12:0)))*2)/2);
    this.u=u; this.pad=labels?Math.round(Math.min(34,u*.68)):0; this.rim=labels?Math.round(Math.min(6,u*.12)):0; this.W=this.pad+u*M.cols+this.rim; this.H=this.pad+u*M.rows+this.rim;
    const d=Math.min(2,window.devicePixelRatio||1); this.cv.width=Math.round(this.W*d); this.cv.height=Math.round(this.H*d); this.cv.style.width=this.W+"px"; this.cv.style.height=this.H+"px"; this.d=d;
  }
  cellAt(ev,clamp){ const q=this.cv.getBoundingClientRect(), k=this.W/q.width; const x=((ev.clientX-q.left)*k-this.pad)/this.u, y=((ev.clientY-q.top)*k-this.pad)/this.u;
    let r=Math.floor(y), c=Math.floor(x); if(clamp){ r=Math.max(0,Math.min(this.M.rows-1,r)); c=Math.max(0,Math.min(this.M.cols-1,c)); }
    return {r,c,x,y,in:r>=0&&c>=0&&r<this.M.rows&&c<this.M.cols}; }
  add(type,dur,o){ this.fx.push({type,dur,t0:performance.now(),...o}); }
  shake(n){ if(!CALM) { this.shakeT=performance.now()+n*30; this.shakeA=n; } }
  // efeitos
  shell(r,c,dur){ const up=this.kind==="sea"; this.add("shell",dur,{r:r+.5,c:c+.5,r0:up?this.M.rows+.6:-.6,c0:c+.5+(this.M.cols/2-c)*.55}); }
  boom(r,c,big){ this.add("boom",big?1900:1500,{r:r+.5,c:c+.5,s:big?4.6:3.3,a:Math.floor(hash(r,c)*4)}); this.shake(big?12:7);
    if(!CALM) for(let i=0;i<(big?26:14);i++){ const a=Math.random()*6.28,v=1.5+Math.random()*5; this.parts.push({x:c+.5,y:r+.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,z:0,vz:2+Math.random()*4,t:0,life:.5+Math.random()*.7,k:Math.random()<.6?"spark":"scrap"}); } }
  splash(r,c,hit=true){ this.add("splash",1700,{r:r+.5,c:c+.5}); if(hit) this.shake(5); if(!CALM) for(let i=0;i<10;i++){ const a=Math.random()*6.28,v=.6+Math.random()*1.7; this.parts.push({x:c+.5,y:r+.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,z:0,vz:2+Math.random()*3,t:0,life:.5+Math.random()*.5,k:"drop"}); } }
  sink(s){ this.add("sink",2600,{s}); cellsOf(s).forEach(([r,c],i)=>setTimeout(()=>this.boom(r,c,i===0),i*170)); }
  draw(t,dt){
    if(!this.active) return; const {g,u,M,pad,d}=this, w=M.cols*u, h=M.rows*u, mini=u<13; g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,this.W,this.H);
    if(pad){ // moldura de carta náutica
      g.fillStyle="#fbf5e4"; g.fillRect(0,0,this.W,this.H); g.fillStyle="#14324a"; g.font=`700 ${Math.max(9,Math.min(15,u*.42))}px Barlow, sans-serif`; g.textAlign="center"; g.textBaseline="middle";
      const A=this.aim; for(let c=0;c<M.cols;c++){ const on=A&&A.c===c&&this.tool!=="plane"; if(on){ g.fillStyle="#d1361f"; g.fillRect(pad+c*u,0,u,pad); g.fillStyle="#fff"; } g.fillText(LET[c],pad+c*u+u/2,pad*.46); g.fillStyle="#14324a"; if(c%2===0) g.fillRect(pad+c*u,pad-3,u,3); }
      for(let r=0;r<M.rows;r++){ const on=A&&A.r===r&&this.tool!=="torp"; if(on){ g.fillStyle="#d1361f"; g.fillRect(0,pad+r*u,pad,u); g.fillStyle="#fff"; } g.fillText(r+1,pad*.44,pad+r*u+u/2+.5); g.fillStyle="#14324a"; if(r%2===0) g.fillRect(pad-3,pad+r*u,3,u); }
      g.strokeStyle="#14324a"; g.lineWidth=1; g.strokeRect(pad-3.5,pad-3.5,w+4,h+4); }
    g.save(); let sx=0,sy=0; if(this.shakeT>t){ const a=(this.shakeT-t)/30*u*.012; sx=(Math.random()-.5)*a*2; sy=(Math.random()-.5)*a*2; }
    g.beginPath(); g.rect(pad,pad,w,h); g.clip(); g.translate(pad+sx,pad+sy);
    drawSea(g,-4,-4,w+8,h+8,Math.max(u*5.2,mini?60:110),t+(this.kind==="sea"?0:1700));
    g.fillStyle=this.kind==="sea"?"rgba(4,28,48,.20)":"rgba(20,90,100,.06)"; g.fillRect(-4,-4,w+8,h+8);
    // grade das casas: traço escuro por baixo e claro por cima, para não sumir nas ondas (as linhas da carta ficam fora do tabuleiro)
    if(!mini||u>8){ const grid=()=>{ g.beginPath(); for(let c=1;c<M.cols;c++){ g.moveTo(c*u,0); g.lineTo(c*u,h); } for(let r=1;r<M.rows;r++){ g.moveTo(0,r*u); g.lineTo(w,r*u); } g.stroke(); };
      if(!mini){ g.strokeStyle="rgba(3,28,44,.38)"; g.lineWidth=3; grid(); } g.strokeStyle=mini?"rgba(235,250,255,.22)":"rgba(236,250,255,.50)"; g.lineWidth=1; grid(); }
    const S=this.snap; if(S){ if(this.kind==="sea") this.drawEnemy(g,S,u,t,mini); else this.drawFleet(g,S,u,t,mini); }
    if(this.last&&!mini){ const [r,c]=this.last; g.strokeStyle="rgba(255,214,90,.9)"; g.lineWidth=2; g.strokeRect(c*u+2,r*u+2,u-4,u-4); }
    this.drawFx(g,u,t,dt,mini); if(this.aim) this.drawAim(g,u,t,w,h);
    g.restore();
  }
  bob(i,t,u){ return CALM?0:Math.sin(t/900+i*1.7)*u*.014; }
  drawFleet(g,S,u,t,mini){
    S.ships.forEach((s,i)=>{ if(s.r==null||S.skip===i) return; const dead=s.hits>=TYPES[s.t].s, k=this.fx.find(f=>f.type==="sink"&&f.s.r===s.r&&f.s.c===s.c);
      if(dead) this.wreck(g,s,u,t,k); else drawShip(g,s.t,s.rot,s.c*u,s.r*u+this.bob(i,t,u),u,false); });
    for(const k in S.rec){ const [r,c]=unkey(k); if(S.rec[k]==="miss") this.miss(g,r,c,u,mini); else this.fire(g,r,c,u,t,mini,S.dead&&S.dead[k]); }
    if(S.ghost){ const q=S.ghost, cs=offs(q.t,q.rot); cs.forEach(([a,b])=>{ g.fillStyle=q.ok?"rgba(70,220,130,.42)":"rgba(235,60,40,.5)"; g.fillRect((q.c+b)*u+1,(q.r+a)*u+1,u-2,u-2); }); drawShip(g,q.t,q.rot,q.c*u,q.r*u,u,false,.88); }
    if(S.pick!=null&&S.ships[S.pick]&&S.ships[S.pick].r!=null&&S.skip!==S.pick) cellsOf(S.ships[S.pick]).forEach(([r,c])=>{ g.strokeStyle="rgba(255,214,90,.95)"; g.lineWidth=2; g.strokeRect(c*u+1.5,r*u+1.5,u-3,u-3); });
  }
  wreck(g,s,u,t,k){ const p=k?Math.min(1,(t-k.t0)/k.dur):1; if(p<1) drawShip(g,s.t,s.rot,s.c*u,s.r*u,u,false,1-p); drawShip(g,s.t,s.rot,s.c*u,s.r*u,u,true,.35+.5*p,1-.05*p);
    cellsOf(s).forEach(([r,c])=>{ g.fillStyle=`rgba(8,52,70,${.30*p})`; g.fillRect(c*u,r*u,u,u); }); }
  drawEnemy(g,S,u,t,mini){
    if(S.reveal) S.reveal.forEach((s,i)=>{ drawShip(g,s.t,s.rot,s.c*u,s.r*u+this.bob(i,t,u),u,false,1); cellsOf(s).forEach(([r,c])=>{ g.fillStyle="rgba(255,205,70,.20)"; g.fillRect(c*u,r*u,u,u); }); });
    S.marks.forEach(m=>{ const x=(m.c-1)*u,y=(m.r-1)*u; g.setLineDash([u*.18,u*.12]); g.strokeStyle="rgba(140,255,200,.85)"; g.lineWidth=1.6; g.strokeRect(x+2,y+2,3*u-4,3*u-4); g.setLineDash([]); });
    S.found.forEach(s=>{ const k=this.fx.find(f=>f.type==="sink"&&f.s.r===s.r&&f.s.c===s.c); this.wreck(g,s,u,t,k); });
    for(const k in S.shots){ const v=S.shots[k],[r,c]=unkey(k); if(v==="miss") this.miss(g,r,c,u,mini); else if(v==="auto"){ g.fillStyle="rgba(230,246,250,.50)"; g.beginPath(); g.arc((c+.5)*u,(r+.5)*u,Math.max(1,u*.065),0,7); g.fill(); } else this.fire(g,r,c,u,t,mini,v==="sunk"); }
    for(const k in S.seen){ const [r,c]=unkey(k),x=(c+.5)*u,y=(r+.5)*u,q=u*(.26+.03*Math.sin(t/200)); g.fillStyle="#ffd65a"; g.strokeStyle="#4a3200"; g.lineWidth=1.5; g.beginPath(); g.moveTo(x,y-q); g.lineTo(x+q,y); g.lineTo(x,y+q); g.lineTo(x-q,y); g.closePath(); g.fill(); g.stroke(); }
    if(!mini) S.marks.forEach(m=>{ const q=u*.3,x=(m.c-1)*u+q+3,y=(m.r-1)*u+q+3; g.fillStyle="#0c5a44"; g.beginPath(); g.arc(x,y,q,0,7); g.fill(); g.fillStyle="#d9ffef"; g.font=`700 ${q*1.45}px Barlow, sans-serif`; g.textAlign="center"; g.textBaseline="middle"; g.fillText(m.n,x,y+1); });
  }
  miss(g,r,c,u,mini){ const x=(c+.5)*u,y=(r+.5)*u; if(mini){ g.fillStyle="#eaf7fb"; g.fillRect(x-1,y-1,2.4,2.4); return; }
    g.strokeStyle="rgba(5,40,58,.55)"; g.lineWidth=u*.13; g.beginPath(); g.arc(x,y+u*.02,u*.18,0,7); g.stroke(); g.strokeStyle="#f3fbfd"; g.lineWidth=u*.075; g.beginPath(); g.arc(x,y,u*.18,0,7); g.stroke(); }
  fire(g,r,c,u,t,mini,out){ const x=(c+.5)*u,y=(r+.5)*u;
    if(mini){ g.fillStyle=out?"#7c1509":"#ff4a22"; g.fillRect(c*u+.6,r*u+.6,u-1.2,u-1.2); return; }
    if(out){ g.strokeStyle="rgba(255,92,60,.9)"; g.lineWidth=Math.max(1.6,u*.07); const q=u*.17; g.beginPath(); g.moveTo(x-q,y-q); g.lineTo(x+q,y+q); g.moveTo(x+q,y-q); g.lineTo(x-q,y+q); g.stroke(); return; }
    g.drawImage(SPR.soot,x-u*.62,y-u*.62,u*1.24,u*1.24); g.strokeStyle="rgba(255,74,34,.95)"; g.lineWidth=Math.max(1.5,u*.06); g.strokeRect(c*u+2,r*u+2,u-4,u-4);
    g.globalCompositeOperation="lighter"; g.globalAlpha=.42+.12*Math.sin(t/70+r*3+c); g.drawImage(SPR.flash,x-u*.6,y-u*.6,u*1.2,u*1.2); g.globalAlpha=1; g.globalCompositeOperation="source-over";
    const f=CALM?4:Math.floor(t/1000*13+hash(r,c)*24)%24, s=u*2.15; sheet(g,"fogo",f,x-.25*s,y-.74*s,s); }
  drawFx(g,u,t,dt,mini){
    const D=dt/1000;
    this.fx=this.fx.filter(f=>t<f.t0+f.dur);
    for(const f of this.fx){ const p=Math.max(0,(t-f.t0)/f.dur), x=f.c*u, y=f.r*u;
      if(f.type==="shell"){ const X=(f.c0+(f.c-f.c0)*p)*u, Y=(f.r0+(f.r-f.r0)*p)*u, z=Math.sin(Math.PI*p), q=u*(.10+.12*z), H=z*u*1.3, a=Math.atan2(f.r-f.r0,f.c-f.c0);
        g.fillStyle="rgba(0,15,25,.35)"; g.beginPath(); g.ellipse(X+H*.5,Y+H*.62,q*1.5,q*.8,a,0,7); g.fill();
        for(let i=1;i<9;i++){ const pp=Math.max(0,p-i*.022), zz=Math.sin(Math.PI*pp)*u*1.3; g.globalAlpha=.20*(1-i/9); g.drawImage(SPR.foam,(f.c0+(f.c-f.c0)*pp)*u-q*2,(f.r0+(f.r-f.r0)*pp)*u-zz*.25-q*2,q*4,q*4); } g.globalAlpha=1;
        g.save(); g.translate(X,Y-H*.25); g.rotate(a); g.fillStyle="#23292d"; g.beginPath(); g.ellipse(0,0,q*1.9,q*.72,0,0,7); g.fill(); g.fillStyle="#c79a4a"; g.fillRect(-q*1.5,-q*.6,q*.5,q*1.2); g.fillStyle="rgba(255,255,255,.4)"; g.fillRect(-q,-q*.45,q*2,q*.2); g.restore(); }
      else if(f.type==="boom"){ const s=f.s*u; if(p<.16){ g.globalCompositeOperation="lighter"; g.globalAlpha=1-p/.16; const q=s*(1+p*3); g.drawImage(SPR.flash,x-q/2,y-q/2,q,q); g.globalAlpha=1; g.globalCompositeOperation="source-over"; }
        if(p<.35){ g.strokeStyle=`rgba(255,255,255,${.5*(1-p/.35)})`; g.lineWidth=u*.07; g.beginPath(); g.arc(x,y,s*.75*Math.sqrt(p/.35),0,7); g.stroke(); }
        g.save(); g.translate(x+p*p*u*.5,y-p*p*u*.5); g.rotate(f.a*Math.PI/2*0); if(f.a%2) g.scale(-1,1); sheet(g,"explosao",Math.min(39,Math.floor(p*40)),-s/2,-s/2,s); g.restore(); }
      else if(f.type==="splash"){ const s=3.2*u; g.strokeStyle=`rgba(255,255,255,${.45*(1-p)})`; g.lineWidth=u*.05; for(const k of[0,.18]) if(p>k){ g.beginPath(); g.arc(x,y,u*1.25*Math.sqrt(p-k),0,7); g.stroke(); } sheet(g,"jorro",Math.min(29,Math.floor(p*30)),x-s/2,y-s/2,s); }
      else if(f.type==="sonar"){ for(let i=0;i<3;i++){ const q=p*1.6-i*.22; if(q>0&&q<1){ g.strokeStyle=`rgba(140,255,200,${1-q})`; g.lineWidth=u*.09; g.beginPath(); g.arc(x,y,q*u*2.1,0,7); g.stroke(); } } }
      else if(f.type==="torp"){ const up=this.kind==="sea", R=this.M.rows, yy=(R+(f.r1+.5-R)*p)*u; 
        for(let i=0;i<16;i++){ const q=yy+i*u*.34; if(q>R*u) break; g.globalAlpha=.55*(1-i/16); const s=u*(.35+i*.035); g.drawImage(SPR.foam,x-s/2+Math.sin(i*2+t/90)*u*.05,q-s/2,s,s); } g.globalAlpha=1;
        g.fillStyle="#1c2a30"; g.beginPath(); g.ellipse(x,yy,u*.09,u*.36,0,0,7); g.fill(); g.fillStyle="#b9462c"; g.beginPath(); g.ellipse(x,yy-u*.26,u*.07,u*.1,0,0,7); g.fill(); }
      else if(f.type==="plane"){ const im=IMG.hi3||IMG.hi0, X=(-2+(this.M.cols+4)*p)*u; if(im){ const k=1.15, W=(2+2*PADS)*u*k, H=(3+2*PADS)*u*k; g.globalAlpha=.3; g.save(); g.translate(X+u*.9,y+u*1.1); g.filter="brightness(0)"; g.drawImage(im,-W/2,-H/2,W*.9,H*.9); g.restore(); g.filter="none"; g.globalAlpha=1; g.drawImage(im,X-W/2,y-H/2,W,H); } }
    }
    for(const q of this.parts){ q.t+=D; q.x+=q.vx*D; q.y+=q.vy*D; q.vz-=9*D; q.z=Math.max(0,q.z+q.vz*D); const a=1-q.t/q.life; if(a<=0) continue; const X=q.x*u,Y=(q.y-q.z*.35)*u;
      if(q.k==="spark"){ g.strokeStyle=`rgba(255,${150+90*a|0},70,${a})`; g.lineWidth=Math.max(1,u*.05); g.beginPath(); g.moveTo(X,Y); g.lineTo(X-q.vx*u*.05,Y-(q.vy-q.vz*.35)*u*.05); g.stroke(); }
      else if(q.k==="scrap"){ g.globalAlpha=a; g.fillStyle="#1d1a18"; g.fillRect(X,Y,u*.1,u*.07); g.globalAlpha=1; }
      else { g.fillStyle=`rgba(245,252,255,${a*.9})`; g.beginPath(); g.arc(X,Y,u*.045,0,7); g.fill(); } }
    this.parts=this.parts.filter(q=>q.t<q.life);
  }
  drawAim(g,u,t,w,h){ const {r,c}=this.aim, T=this.tool, col="255,214,90";
    g.fillStyle=`rgba(${col},.16)`; if(T!=="plane"&&T!=="sonar") g.fillRect(c*u,0,u,h); if(T==="shot"||T==="plane") g.fillRect(0,r*u,w,u);
    let x=c,y=r,W=1,H=1; if(T==="sonar"){ x--;y--;W=H=3; } else if(T==="torp"){ y=0;H=this.M.rows; } else if(T==="plane"){ x=0;W=this.M.cols; }
    const q=CALM?0:Math.sin(t/160)*u*.04, X=x*u-q,Y=y*u-q,A=W*u+2*q,B=H*u+2*q,k=u*.32; g.lineCap="square";
    for(const [lw,cl] of[[Math.max(4,u*.15),"rgba(20,30,40,.75)"],[Math.max(2,u*.08),`rgb(${col})`]]){ g.strokeStyle=cl; g.lineWidth=lw; g.beginPath();
      for(const [a,b,i,j] of[[X,Y,1,1],[X+A,Y,-1,1],[X,Y+B,1,-1],[X+A,Y+B,-1,-1]]){ g.moveTo(a+i*k,b); g.lineTo(a,b); g.lineTo(a,b+j*k); } g.stroke(); }
    if(T==="shot"){ g.fillStyle="#fff"; g.beginPath(); g.arc((c+.5)*u,(r+.5)*u,u*.06,0,7); g.fill(); } }
}
