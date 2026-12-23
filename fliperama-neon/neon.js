"use strict"; // sem isto as funções internas vazariam para a página do jogo
/* Fliperama Neon: base comum dos jogos (desenho, entrada, som, menus, recordes).
   Uso: Neon.jogo({...}). Ver CLAUDE.md nesta pasta. */
{
const N=window.Neon={W:1600,H:900,t:0,estado:'menu',op:{jogadores:1,nivel:1,modo:0},energia:.4,def:null};
const $=i=>document.getElementById(i),TAU=Math.PI*2;
N.rnd=(a=1,b)=>b==null?Math.random()*a:a+Math.random()*(b-a);
N.lim=(v,a,b)=>v<a?a:v>b?b:v;N.mix=(a,b,k)=>a+(b-a)*k;N.esc=l=>l[Math.random()*l.length|0];
const lerLS=(k,d)=>{try{const v=localStorage.getItem('fn_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const grLS=(k,v)=>{try{localStorage.setItem('fn_'+k,JSON.stringify(v))}catch(e){}};
N.ler=(k,d)=>lerLS(N.def.id+'_'+k,d);N.gravar=(k,v)=>grLS(N.def.id+'_'+k,v);

/* ---------- desenho ---------- */
let cv,g,bA,gA,bB,gB,S=1,ox=0,oy=0,dpr=1;const cfg=lerLS('cfg',{leve:false,mus:.7,fx:.9});
function tam(){const d=N.def,w=innerWidth,h=innerHeight;dpr=Math.min(cfg.leve?1:1.5,devicePixelRatio||1);
  cv.width=Math.max(1,w*dpr|0);cv.height=Math.max(1,h*dpr|0);
  if(d.mundo){[N.W,N.H]=d.mundo;S=Math.min(cv.width/N.W,cv.height/N.H)}
  else if(w>=h){N.H=900;S=cv.height/900;N.W=cv.width/S}else{N.W=900;S=cv.width/900;N.H=cv.height/S}
  ox=(cv.width-N.W*S)/2;oy=(cv.height-N.H*S)/2;
  bA.width=cv.width>>2||1;bA.height=cv.height>>2||1;bB.width=cv.width>>4||1;bB.height=cv.height>>4||1;
  d.redimensionar&&d.redimensionar()}
N.margem=()=>({x:ox/S,y:oy/S}); // sobra fora do mundo fixo, em unidades do mundo
N.praMundo=(px,py)=>({x:(px*dpr-ox)/S,y:(py*dpr-oy)/S});
/* traço neon: halo colorido + traço + miolo branco. O bloom geral vem depois, na tela toda. */
N.traco=(cor,l=3,a=1)=>{g.lineJoin=g.lineCap='round';g.strokeStyle=cor;
  g.globalAlpha=.22*a;g.lineWidth=l*3.2;g.stroke();g.globalAlpha=a;g.lineWidth=l;g.stroke();
  g.strokeStyle='#fff';g.globalAlpha=.75*a;g.lineWidth=l*.36;g.stroke();g.globalAlpha=1};
N.linha=(x1,y1,x2,y2,cor,l,a)=>{g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);N.traco(cor,l,a)};
N.poli=(pts,cor,l,a,fecha=true)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));if(fecha)g.closePath();N.traco(cor,l,a)};
N.circ=(x,y,r,cor,l,a,i=0,f=TAU)=>{g.beginPath();g.arc(x,y,Math.max(0,r),i,f);N.traco(cor,l,a)};
/* forma = lista de polilinhas em coordenadas unitárias [[ [x,y],... ],...]; preto=true apaga o que está atrás */
N.pts=(forma,x,y,r,ang=0)=>{const c=Math.cos(ang)*r,s=Math.sin(ang)*r;return forma.map(l=>l.map(p=>[x+p[0]*c-p[1]*s,y+p[0]*s+p[1]*c]))};
N.forma=(forma,x,y,r,ang,cor,l=3,a=1,preto)=>{g.beginPath();for(const li of N.pts(forma,x,y,r,ang))li.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));if(preto){g.fillStyle='#000';g.fill()}N.traco(cor,l,a)};
N.texto=(s,x,y,tam=30,cor='#fff',al='center',a=1,fonte='Audiowide')=>{g.font=`${tam}px ${fonte},"Chakra Petch",sans-serif`;g.textAlign=al;g.textBaseline='middle';g.globalAlpha=a;g.fillStyle=cor;g.fillText(s,x,y);g.globalAlpha=1};
function bloom(){if(cfg.leve)return;gA.globalCompositeOperation='copy';gA.drawImage(cv,0,0,bA.width,bA.height);gB.globalCompositeOperation='copy';gB.drawImage(bA,0,0,bB.width,bB.height);
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='lighter';g.imageSmoothingQuality='high';g.globalAlpha=.45;g.drawImage(bA,0,0,cv.width,cv.height);g.globalAlpha=.55;g.drawImage(bB,0,0,cv.width,cv.height);g.globalAlpha=1;g.globalCompositeOperation='source-over'}

/* ---------- partículas, estilhaços, textos, tremor ---------- */
let P=[],trem=0;const MAXP=700;
N.faisca=(x,y,cor,n=12,v=320,vida=.5,o={})=>{n=cfg.leve?Math.ceil(n/2):n;for(let i=0;i<n&&P.length<MAXP;i++){const a=o.ang==null?N.rnd(TAU):o.ang+N.rnd(-1,1)*(o.leque??.5),q=v*N.rnd(.25,1);P.push({k:0,x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q,t:0,d:vida*N.rnd(.5,1.2),cor,l:o.l||2.5,g:o.g||0})}};
/* quebra uma forma (resultado de N.pts) em segmentos que voam a partir de x,y */
N.estilhaca=(linhas,x,y,cor,v=220,vida=.9,l=3)=>{for(const li of linhas)for(let i=1;i<li.length&&P.length<MAXP;i++){const a=li[i-1],b=li[i],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,an=Math.atan2(my-y,mx-x)+N.rnd(-.5,.5),q=v*N.rnd(.4,1.1);P.push({k:1,x:mx,y:my,vx:Math.cos(an)*q,vy:Math.sin(an)*q,ang:Math.atan2(b[1]-a[1],b[0]-a[0]),va:N.rnd(-6,6),c:Math.hypot(b[0]-a[0],b[1]-a[1])/2,t:0,d:vida*N.rnd(.6,1.2),cor,l,g:0})}};
N.anel=(x,y,cor,r=120,vida=.5,l=4)=>{P.push({k:2,x,y,vx:0,vy:0,t:0,d:vida,cor,r,l,g:0})};
N.aviso=(s,x,y,cor='#fff',tam=30,vida=1)=>{P.push({k:3,x,y,vx:0,vy:-50,t:0,d:vida,cor,s,l:tam,g:0})};
N.treme=f=>{trem=Math.min(30,Math.max(trem,f))};N.limpaFx=()=>{P=[];trem=0};
function fxA(dt){trem*=Math.pow(.002,dt);let j=0;for(const p of P){p.t+=dt;if(p.t>=p.d)continue;const f=Math.pow(p.k==3?.4:.12,dt);p.vx*=f;p.vy=p.vy*f+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.k==1)p.ang+=p.va*dt;P[j++]=p}P.length=j}
function fxD(){g.lineCap='round';for(const p of P){const k=1-p.t/p.d;if(p.k==0){g.globalAlpha=k;g.strokeStyle=p.cor;g.lineWidth=p.l;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx*.035,p.y-p.vy*.035);g.stroke()}
  else if(p.k==1){const c=Math.cos(p.ang)*p.c,s=Math.sin(p.ang)*p.c;N.linha(p.x-c,p.y-s,p.x+c,p.y+s,p.cor,p.l,k)}
  else if(p.k==2)N.circ(p.x,p.y,p.r*(1-k*k),p.cor,p.l*k+.5,k);else N.texto(p.s,p.x,p.y,p.l,p.cor,'center',Math.min(1,k*2))}g.globalAlpha=1}
/* céu de estrelas em 3 camadas; vx,vy = rolagem em unidades/s */
const est=Array.from({length:130},(_,i)=>({x:Math.random(),y:Math.random(),z:.2+.8*Math.random()}));let ex=0,ey=0,eu=0;
N.estrelas=(vx=0,vy=0,a=.6)=>{const d=N.t-eu;eu=N.t;if(d>0&&d<.2){ex+=vx*d;ey+=vy*d}const m=N.margem();const w=N.W+2*m.x,h=N.H+2*m.y;g.fillStyle='#bcd4ff';for(const e of est){const x=(((e.x*w+ex*e.z)%w)+w)%w-m.x,y=(((e.y*h+ey*e.z)%h)+h)%h-m.y,r=e.z*2.2;g.globalAlpha=a*e.z*(.7+.3*Math.sin(N.t*2+e.x*99));g.fillRect(x,y,r,r)}g.globalAlpha=1};

/* ---------- entrada ---------- */
/* botões com os nomes do Estevão: X O(Círculo) Q(Quadrado) T(Triângulo) LB RB LT RT SEL START L3 R3 cima baixo esq dir HOME */
const BT=['X','O','Q','T','LB','RB','LT','RT','SEL','START','L3','R3','cima','baixo','esq','dir','HOME'];
const tec={},apT={},J=[0,1,2,3].map(()=>({x:0,y:0,x2:0,y2:0,s:{},ap:{},so:{},v:{}})),virt={x:0,y:0,b:{}};
const T1={KeyA:'esq',KeyD:'dir',KeyW:'cima',KeyS:'baixo',ArrowLeft:'esq',ArrowRight:'dir',ArrowUp:'cima',ArrowDown:'baixo',Space:'X',Enter:'X',ShiftLeft:'O',ShiftRight:'O',KeyE:'Q',KeyQ:'T'};
const T2=[{KeyA:'esq',KeyD:'dir',KeyW:'cima',KeyS:'baixo',Space:'X',ShiftLeft:'O',KeyE:'Q',KeyQ:'T'},{ArrowLeft:'esq',ArrowRight:'dir',ArrowUp:'cima',ArrowDown:'baixo',Enter:'X',ShiftRight:'O',Period:'Q',Comma:'T'}];
N.pads=()=>{try{return[...navigator.getGamepads()].filter(p=>p&&p.connected)}catch(e){return[]}};
N.ultimo='teclado';N.toques=[]; // toques/mouse em curso: {id,x,y,x0,y0} em unidades do mundo
/* N.j(i): x,y (−1..1, analógico esq + direcional + teclas), x2,y2 (analógico dir), s[b] segurando (0..1), ap[b] acabou de apertar, so[b] acabou de soltar */
N.j=i=>J[i];
N.vibra=(i,f=.5,ms=120)=>{const p=N.pads()[i];try{p?.vibrationActuator?.playEffect('dual-rumble',{duration:ms,strongMagnitude:f,weakMagnitude:f}).catch(()=>{})}catch(e){}};
function lePad(p){const s={},z=v=>Math.abs(v||0)<.18?0:v;p.buttons.forEach((b,i)=>{if(BT[i]&&(b.pressed||b.value>.15))s[BT[i]]=b.value||1});
  return{s,x:z(p.axes[0]),y:z(p.axes[1]),x2:z(p.axes[2]),y2:z(p.axes[3])}}
function entrada(){const ps=N.pads(),n=N.op.jogadores,d=N.def;
  const mapas=n<2?[d.teclas||T1]:(d.teclas2||T2);
  for(let i=0;i<4;i++){const j=J[i],s={};let x=0,y=0,x2=0,y2=0;
    const m=mapas[i];if(m)for(const k in m)if(tec[k])s[m[k]]=1;
    if(i==0){for(const b in virt.b)if(virt.b[b])s[b]=1;x+=virt.x;y+=virt.y}
    const fila=n<2&&i==0?ps:ps[i]?[ps[i]]:[];for(const p of fila){const q=lePad(p);if(Object.keys(q.s).length||q.x||q.y)N.ultimo='joystick';Object.assign(s,q.s);x+=q.x;y+=q.y;x2+=q.x2;y2+=q.y2}
    if(j.bot){Object.assign(s,j.bot.s||{});x+=j.bot.x||0;y+=j.bot.y||0;x2+=j.bot.x2||0;y2+=j.bot.y2||0} // para testes e IA
    x+=(s.dir?1:0)-(s.esq?1:0);y+=(s.baixo?1:0)-(s.cima?1:0);
    j.x=N.lim(x,-1,1);j.y=N.lim(y,-1,1);j.x2=N.lim(x2,-1,1);j.y2=N.lim(y2,-1,1);
    j.ap={};j.so={};for(const b in s)if(!j.v[b])j.ap[b]=1;for(const b in j.v)if(!s[b])j.so[b]=1;j.v=s;j.s=s}}
/* menus pelo joystick: qualquer controle; direcional/analógico anda, X confirma, Círculo volta */
let mv={},mrep=0;function menuPad(dt){const s={};for(const p of N.pads()){const q=lePad(p);Object.assign(s,q.s);if(q.y<-.5)s.cima=1;if(q.y>.5)s.baixo=1;if(q.x<-.5)s.esq=1;if(q.x>.5)s.dir=1}
  const ap=b=>s[b]&&!mv[b];mrep-=dt;for(const[b,dx,dy]of[['cima',0,-1],['baixo',0,1],['esq',-1,0],['dir',1,0]])if(ap(b)||(s[b]&&mrep<0)){mrep=ap(b)?.4:.14;foca(dx,dy)}
  if(ap('X')||ap('START')){som();if(N.estado=='pausa'&&ap('START'))N.continua();else(document.querySelector('.tela.on .foco')||document.querySelector('.tela.on .pri'))?.click()}
  if(ap('O')){if(N.estado=='pausa')N.continua();else if(N.estado=='menu')sair();else N.menu()}mv=s}
function foca(dx,dy){const bs=[...document.querySelectorAll('.tela.on button')].filter(b=>b.offsetParent);if(!bs.length)return;const a=document.querySelector('.tela.on .foco')||document.querySelector('.tela.on .pri')||bs[0],r=a.getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2;let m=null,mb=1e9;
  for(const b of bs){if(b==a)continue;const q=b.getBoundingClientRect(),x=q.x+q.width/2-cx,y=q.y+q.height/2-cy,f=x*dx+y*dy;if(f<8)continue;const l=Math.abs(x*dy)+Math.abs(y*dx),c=f+l*2.2;if(c<mb){mb=c;m=b}}
  bs.forEach(b=>b.classList.remove('foco'));(m||a).classList.add('foco');N.som('mover')}
function telaCheia(){try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}}

/* ---------- som ---------- */
let A=null,mst,bus,mB,fB,dl;
function som(){if(A){if(A.state!='running')A.resume();return A}try{A=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return null}
  mst=A.createDynamicsCompressor();mst.threshold.value=-14;mst.ratio.value=5;mst.connect(A.destination);
  mB=A.createGain();fB=A.createGain();mB.gain.value=cfg.mus*.5;fB.gain.value=cfg.fx*.6;mB.connect(mst);fB.connect(mst);
  dl=A.createDelay(1);dl.delayTime.value=.31;const r=A.createGain(),lp=A.createBiquadFilter();r.gain.value=.38;lp.type='lowpass';lp.frequency.value=2600;dl.connect(lp);lp.connect(r);r.connect(dl);bus=A.createGain();bus.gain.value=.5;lp.connect(bus);bus.connect(mst);
  const b=A.createBuffer(1,A.sampleRate,A.sampleRate),c=b.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1;N._ru=b;N.audio=A;N.busMusica=mB;N.busFx=fB;N.busEco=dl;return A}
N.ligaSom=som;
const hz=m=>440*Math.pow(2,(m-69)/12);N.hz=hz;
/* um timbre: {f,f2,t,tipo,vol,ataque,filtro,filtro2,q,ruido,pan,eco,det,quando,bus} — f em Hz; ruido=true usa ruído filtrado */
N.toca=o=>{if(!A||A.state!='running')return;const t=Math.max(A.currentTime,o.quando||0),d=o.t||.2,out=A.createGain(),v=o.vol??.3;
  out.gain.setValueAtTime(.0001,t);out.gain.linearRampToValueAtTime(v,t+(o.ataque||.003));out.gain.exponentialRampToValueAtTime(.0001,t+d);
  const fl=A.createBiquadFilter();fl.type=o.passa||(o.ruido?'bandpass':'lowpass');fl.Q.value=o.q||(o.ruido?1:.7);const f0=o.filtro||(o.ruido?1500:9000);fl.frequency.setValueAtTime(f0,t);if(o.filtro2)fl.frequency.exponentialRampToValueAtTime(o.filtro2,t+d);
  const src=[];if(o.ruido){const n=A.createBufferSource();n.buffer=N._ru;n.loop=true;src.push(n);n.start(t,Math.random()*.9)}else for(const dt of o.det?[-o.det,o.det]:[0]){const n=A.createOscillator();n.type=o.tipo||'sawtooth';n.frequency.setValueAtTime(o.f||440,t);if(o.f2)n.frequency.exponentialRampToValueAtTime(o.f2,t+d);n.detune.value=dt;src.push(n);n.start(t)}
  for(const n of src){n.connect(fl);n.stop(t+d+.05)}fl.connect(out);let fim=out;if(o.pan!=null&&A.createStereoPanner){const p=A.createStereoPanner();p.pan.value=N.lim(o.pan,-1,1);out.connect(p);fim=p}
  fim.connect(o.bus||fB);if(o.eco){const e=A.createGain();e.gain.value=o.eco;fim.connect(e);e.connect(dl)}};
N.SONS={mover:()=>N.toca({f:660,t:.05,tipo:'square',vol:.06}),ok:()=>{N.toca({f:440,f2:880,t:.14,tipo:'square',vol:.1,eco:.3})},
 tiro:p=>N.toca({f:1500,f2:180,t:.14,vol:.13,filtro:6000,filtro2:700,pan:p}),bate:p=>N.toca({f:240,f2:90,t:.1,tipo:'triangle',vol:.35,pan:p}),
 explode:p=>{N.toca({ruido:1,t:.5,vol:.55,filtro:1800,filtro2:120,passa:'lowpass',pan:p});N.toca({f:130,f2:34,t:.45,tipo:'sine',vol:.6,pan:p})},
 explodao:()=>{N.toca({ruido:1,t:1.5,vol:.7,filtro:2600,filtro2:60,passa:'lowpass',eco:.3});N.toca({f:95,f2:22,t:1.3,tipo:'sine',vol:.8})},
 bonus:()=>[0,7,12,19].forEach((n,i)=>N.toca({f:hz(64+n),t:.22,tipo:'square',vol:.1,filtro:3500,eco:.4,quando:A.currentTime+i*.055})),
 perde:()=>{N.toca({f:420,f2:50,t:.9,vol:.28,filtro:2500,filtro2:200,det:12,eco:.4})}};
N.som=(n,...a)=>{if(A&&A.state=='running')N.SONS[n]?.(...a)};
/* nota da escala do jogo: grau pode passar de 7 (sobe oitava). Boa para fazer o jogo "tocar" a música */
N.grau=(k,oit=5)=>{const e=mus().escala,n=e.length,o=Math.floor(k/n);return 12*(oit+o)+mus().raiz+e[((k%n)+n)%n]};
N.nota=(k,o={})=>N.toca({f:hz(N.grau(k,o.oit||5)),t:.35,tipo:'triangle',vol:.22,filtro:5000,eco:.35,...o});
/* trilha: def.musica={bpm,raiz(0-11),escala,prog:[graus],timbre} ; N.energia 0..1 vai somando camadas; N.batida = tempos desde o início */
const mus=()=>({bpm:112,raiz:9,escala:[0,2,3,5,7,8,10],prog:[0,5,2,6],...(N.def.musica||{})});let prox=0,passo=0,t0=0;
N.batida=0;function agenda(){if(!A||A.state!='running'||N.def.musica===null)return;const m=mus(),d=60/m.bpm/4;N.batida=(A.currentTime-t0)/(d*4);if(prox<A.currentTime-.3){prox=A.currentTime+.05;passo=0;t0=prox}
  while(prox<A.currentTime+.18){const t=prox,s=passo%16,c=m.prog[(passo>>4)%m.prog.length],E=N.estado=='menu'?.3:N.estado=='pausa'?.1:N.energia,b=mB,n=(k,o)=>hz(N.grau(k,o));
    if(m.passo)m.passo({t,s,passo,acorde:c,E,bus:b,n});else{
    if(s==0)for(const k of[0,2,4])N.toca({f:n(c+k,4),t:d*17,vol:.055,ataque:.25,filtro:700+1600*E,det:9,bus:b,quando:t});
    if(s%4==2||(E>.5&&s%2==0&&s%4))N.toca({f:n(c,2),t:d*1.8,vol:.3,filtro:300+900*E,filtro2:140,bus:b,quando:t});
    if(E>.25&&(s%2==0||E>.75))N.toca({f:n(c+[0,2,4,7,4,2,9,4][(passo>>0)%8],5),t:d*1.5,tipo:'square',vol:.035+.03*E,filtro:1200+3000*E,bus:b,eco:.35,quando:t,pan:s%4<2?-.35:.35});
    if(E>.35&&s%4==0)N.toca({f:140,f2:40,t:.2,tipo:'sine',vol:.75,bus:b,quando:t});
    if(E>.5&&s%8==4){N.toca({ruido:1,t:.16,vol:.32,filtro:1900,bus:b,quando:t});N.toca({f:210,f2:130,t:.1,tipo:'triangle',vol:.25,bus:b,quando:t})}
    if(E>.45&&s%2==0)N.toca({ruido:1,t:s%4==2?.08:.03,vol:.13,filtro:9000,passa:'highpass',bus:b,quando:t})}
    prox+=d;passo++}}

/* ---------- telas e ciclo ---------- */
function mostra(id){document.querySelectorAll('.tela').forEach(e=>e.classList.toggle('on',e.id==id));document.querySelectorAll('.foco').forEach(e=>e.classList.remove('foco'));document.activeElement?.blur?.();document.body.classList.toggle('jogando',!id)}
const chave=()=>'rk_'+N.op.modo+'_'+N.op.nivel;const rank=()=>N.ler(chave(),[]);
const fmt=v=>N.def.formato?N.def.formato(v):Math.round(v).toLocaleString('pt-BR');
const seguro=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rkHtml=()=>{const r=rank().slice(0,6);return r.length?'<ol>'+r.map((e,i)=>`<li>${i+1}. <b>${seguro(e.n)}</b> ${fmt(e.p)}</li>`).join('')+'</ol>':''};
N.recorde=()=>rank()[0]?.p||0;
function escolhas(){const d=N.def,o=N.op,l=(k,ns,vs)=>ns.length>1?`<div class="lin">${ns.map((n,i)=>`<button data-k="${k}" data-v="${vs?vs[i]:i}" class="${o[k]==(vs?vs[i]:i)?'on':''}">${n}</button>`).join('')}</div>`:'';
  const js=d.jogadores||[1];$('esc').innerHTML=l('jogadores',js.map(n=>n+(n>1?' jogadores':' jogador')),js)+l('modo',d.modos||[])+l('nivel',d.niveis||['Fácil','Normal','Difícil']);$('rk').innerHTML=rkHtml()}
N.menu=()=>{N.estado='menu';N.limpaFx();N.op={...N.op,...N.ler('op',{})};if(!(N.def.jogadores||[1]).includes(N.op.jogadores))N.op.jogadores=(N.def.jogadores||[1])[0];escolhas();mostra('menu');N.def.aoMenu?.()};
N.comeca=()=>{som();N.gravar('op',N.op);N.limpaFx();N.estado='jogo';mostra(null);N.toques.length=0;for(const j of J)j.v={X:1,START:1};N.def.iniciar({...N.op});N.som('ok')};
N.pausa=()=>{if(N.estado!='jogo')return;N.estado='pausa';mostra('pausa')};N.continua=()=>{som();for(const j of J)j.v={X:1,O:1,START:1};N.estado='jogo';mostra(null)};
/* fim de jogo: {titulo, texto, pontos} — pontos entra nos recordes (omita em disputas entre jogadores) */
let fimP=null;N.fim=(o={})=>{if(N.estado!='jogo')return;N.estado='fim';fimP=o.pontos;$('fimT').textContent=o.titulo||'Fim de jogo';$('fimP').textContent=(o.pontos!=null?fmt(o.pontos)+(N.def.formato?'':' pontos'):'')+(o.texto?(o.pontos!=null?' · ':'')+o.texto:'');
  const r=rank(),m=N.def.menorMelhor,bom=o.pontos!=null&&o.pontos>0&&(r.length<10||(m?o.pontos<r[9].p:o.pontos>r[9].p));$('nomeL').style.display=bom?'':'none';$('nome').value=lerLS('nome','AAA');fimP=bom?o.pontos:null;$('rk2').innerHTML=rkHtml();setTimeout(()=>{if(N.estado=='fim')mostra('fim')},N.def.esperaFim??900)};
function salva(){if(fimP==null)return;const n=($('nome').value.trim()||'AAA').toUpperCase().slice(0,8);grLS('nome',n);const r=rank();r.push({n,p:fimP});r.sort((a,b)=>N.def.menorMelhor?a.p-b.p:b.p-a.p);N.gravar(chave(),r.slice(0,10));fimP=null}
const dentro=()=>window.parent!==window;function sair(){if(dentro())parent.postMessage({fliperama:'sair'},'*');else location.href='../../'}
function letra(d){const e=$('nome'),v=(e.value+'AAA').slice(0,3).split(''),i=e._i||0;v[i]=String.fromCharCode((v[i].charCodeAt(0)-65+d+26)%26+65);e.value=v.join('')}
function monta(){const d=N.def;document.documentElement.style.setProperty('--c1',d.cor||'#22e6ff');document.documentElement.style.setProperty('--c2',d.cor2||'#ff3d9a');
  document.body.insertAdjacentHTML('beforeend',`<canvas id="cv"></canvas><div id="toque"></div><button id="pausaB" aria-label="Pausa">II</button>
  <div class="tela" id="menu"><div class="cx"><h1>${d.titulo}</h1><p>${d.frase||''}</p><button class="pri" id="bJ">Jogar</button><div id="esc" class="cx" style="gap:8px"></div><div class="ctl">${(d.controles||[]).map(c=>`<b>${c[0]}</b><span>${c[1]}</span>`).join('')}</div><div class="rk" id="rk"></div><div class="lin"><button id="bTc">Tela cheia</button><button data-vol="mus"></button><button data-vol="fx"></button><button id="bLv"></button><button id="bSair">Outros jogos</button></div></div></div>
  <div class="tela" id="pausa"><div class="cx"><h2>Pausa</h2><button class="pri" id="bC">Continuar</button><div class="ctl">${(d.controles||[]).map(c=>`<b>${c[0]}</b><span>${c[1]}</span>`).join('')}</div><div class="lin"><button data-vol="mus"></button><button data-vol="fx"></button></div><div class="lin"><button id="bR">Recomeçar</button><button id="bM">Menu do jogo</button></div></div></div>
  <div class="tela" id="fim"><div class="cx"><h2 id="fimT"></h2><p id="fimP" style="font-size:22px"></p><div class="lin" id="nomeL"><button data-l="-1" aria-label="Letra anterior">▼</button><input id="nome" maxlength="8" aria-label="Seu nome"><button data-l="1" aria-label="Próxima letra">▲</button><button data-l="0">Letra ▸</button></div><button class="pri" id="bD">Jogar de novo</button><div class="rk" id="rk2"></div><button id="bM2">Menu do jogo</button></div></div>`);
  cv=$('cv');g=N.g=cv.getContext('2d',{alpha:false});bA=document.createElement('canvas');gA=bA.getContext('2d',{alpha:false});bB=document.createElement('canvas');gB=bB.getContext('2d',{alpha:false});
  const rot=()=>{document.querySelectorAll('[data-vol]').forEach(b=>{const v=cfg[b.dataset.vol];b.textContent=(b.dataset.vol=='mus'?'Música ':'Efeitos ')+Math.round(v*10)});$('bLv').textContent=cfg.leve?'Gráfico leve':'Gráfico completo';if(A){mB.gain.value=cfg.mus*.5;fB.gain.value=cfg.fx*.6}grLS('cfg',cfg)};rot();
  document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;som();if(b.dataset.vol){const k=b.dataset.vol;cfg[k]=cfg[k]>=1?0:Math.round(cfg[k]*10+2)/10>1?1:Math.round(cfg[k]*10+2)/10;rot();N.som('ok')}
    else if(b.dataset.k){const k=b.dataset.k,v=b.dataset.v;N.op[k]=+b.dataset.v;N.gravar('op',N.op);const f=b.classList.contains('foco');escolhas();if(f)document.querySelector(`[data-k=${k}][data-v="${v}"]`)?.classList.add('foco');N.som('ok')}
    else if(b.dataset.l!=null){const q=+b.dataset.l;if(q)letra(q);else $('nome')._i=(($('nome')._i||0)+1)%3}});
  $('bJ').onclick=N.comeca;$('bC').onclick=N.continua;$('bR').onclick=N.comeca;$('bD').onclick=()=>{salva();N.comeca()};$('bM').onclick=N.menu;$('bM2').onclick=()=>{salva();N.menu()};$('pausaB').onclick=N.pausa;$('bTc').onclick=telaCheia;$('bSair').onclick=sair;$('bLv').onclick=()=>{cfg.leve=!cfg.leve;rot();tam()};
  // toque
  const tq=$('toque');if(d.alavanca){tq.insertAdjacentHTML('beforeend','<div id="alav"><i></i></div>');const a=$('alav');let id=null;const mexe=e=>{const r=a.getBoundingClientRect();let x=(e.clientX-r.x-65)/50,y=(e.clientY-r.y-65)/50;const h=Math.hypot(x,y);if(h>1){x/=h;y/=h}virt.x=x;virt.y=y;a.firstChild.style.transform=`translate(${x*43}px,${y*43}px)`};a.onpointerdown=e=>{id=e.pointerId;a.setPointerCapture(id);mexe(e)};a.onpointermove=e=>{if(e.pointerId==id)mexe(e)};a.onpointerup=a.onpointercancel=()=>{id=null;virt.x=virt.y=0;a.firstChild.style.transform=''}}
  /* def.botoes=[{b:'X',nome:'Fogo',x:20,y:30,lado:'dir'}] x,y em px a partir do canto de baixo */
  for(const b of d.botoes||[]){const e=document.createElement('button');e.textContent=b.nome;e.style.cssText=`${b.lado=='esq'?'left':'right'}:${b.x}px;bottom:${b.y}px`;e.onpointerdown=v=>{v.preventDefault();e.setPointerCapture(v.pointerId);virt.b[b.b]=1;e.classList.add('at')};e.onpointerup=e.onpointercancel=()=>{virt.b[b.b]=0;e.classList.remove('at')};tq.append(e)}
  const pt=e=>N.praMundo(e.clientX,e.clientY);cv.addEventListener('pointerdown',e=>{som();const p=pt(e);N.toques.push({id:e.pointerId,x:p.x,y:p.y,x0:p.x,y0:p.y,novo:true})});
  addEventListener('pointermove',e=>{const t=N.toques.find(t=>t.id==e.pointerId&&!t.fim);if(t)Object.assign(t,pt(e));if(e.pointerType=='mouse')N.mouse=pt(e)});
  for(const v of['pointerup','pointercancel'])addEventListener(v,e=>{for(const t of N.toques)if(t.id==e.pointerId)t.fim=true;N.toques=N.toques.filter(t=>!t.fim||t.novo)});
  addEventListener('pointerdown',e=>{if(e.pointerType=='touch'){document.body.classList.add('toca');N.ultimo='toque'}},true);
  addEventListener('keydown',e=>{if(e.target.tagName=='INPUT'){if(e.code=='Enter')$('bD').click();return}if(e.ctrlKey||e.metaKey||e.altKey)return;som();if(e.code=='KeyF'&&!e.repeat){if(!window.__voltarF)telaCheia();return}
    if(N.estado=='jogo'){if(e.code=='Escape'||e.code=='KeyP')N.pausa();else{tec[e.code]=1;N.ultimo='teclado'}if(/Arrow|Space|Enter|Tab/.test(e.code))e.preventDefault()}
    else{const D={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.code];if(D){foca(...D);e.preventDefault()}else if((e.code=='Enter'||e.code=='Space')&&!e.repeat){e.preventDefault();(document.querySelector('.tela.on .foco')||document.querySelector('.tela.on .pri'))?.click()}else if(e.code=='Escape'||e.code=='KeyP'){if(N.estado=='pausa')N.continua();else if(N.estado=='fim')N.menu()}}});
  addEventListener('keyup',e=>{tec[e.code]=0});addEventListener('blur',()=>{for(const k in tec)tec[k]=0;if(!N.teste)N.pausa()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&!N.teste)N.pausa()});
  addEventListener('resize',tam);tam()}
/* um passo: atualiza (em fatias de no máx. 1/60 s) */
function passoJogo(dt){N.t+=dt;if(N.estado=='jogo'){entrada();if(J.some(j=>j.ap.START))return N.pausa();N.def.atualizar(dt)}else if(N.estado=='fim')N.def.depois?.(dt);else if(N.estado=='menu')N.def.demo?.(dt);if(N.estado!='pausa')fxA(dt);for(const t of N.toques)t.novo=false;if(N.toques.some(t=>t.fim))N.toques=N.toques.filter(t=>!t.fim)}
function desenha(){g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,cv.width,cv.height);const a=trem>.4?trem:0;g.setTransform(S,0,0,S,ox+(a?N.rnd(-a,a)*S:0),oy+(a?N.rnd(-a,a)*S:0));
  g.save();N.def.desenhar(g);g.restore();g.globalCompositeOperation='source-over';fxD();bloom();if(N.def.hud){g.setTransform(S,0,0,S,ox,oy);N.def.hud(g)}}
let ant=0,ac=0;function laco(t){requestAnimationFrame(laco);if(N.teste)return;const dt=Math.min(.1,(t-ant)/1000);ant=t;ac+=dt;const f=1/60;let n=0;if(N.estado!='jogo')menuPad(dt);while(ac>=f&&n++<5){ac-=f;passoJogo(f)}if(ac>f)ac=0;agenda();desenha()}
/* testes: Neon.teste=true para o relógio; Neon.passo(n) anda n quadros; Neon.quadro() desenha; Neon.j(0).bot={x:1,s:{X:1}} aperta */
N.passo=n=>{for(let i=0;i<n;i++)passoJogo(1/60)};N.quadro=desenha;
N.jogo=def=>{N.def=def;const vai=()=>{monta();N.menu();if(/[?&]teste/.test(location.search))N.teste=true;requestAnimationFrame(laco)};document.body?vai():addEventListener('DOMContentLoaded',vai)};
}
