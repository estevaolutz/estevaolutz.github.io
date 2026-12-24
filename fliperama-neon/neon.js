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
let cv,g,E,S=1,ox=0,oy=0,dpr=1,qi=0;const cfg=lerLS('cfg',{leve:false,mus:.7,fx:.9}),QS=[1,.82,.66,.52];
function tam(){const d=N.def,w=innerWidth,h=innerHeight;dpr=Math.min(cfg.leve?1:1.5,devicePixelRatio||1)*QS[qi]*(cfg.leve?.75:1);E.leve=cfg.leve;
  cv.width=Math.max(1,w*dpr|0);cv.height=Math.max(1,h*dpr|0);
  if(d.mundo){[N.W,N.H]=d.mundo;S=Math.min(cv.width/N.W,cv.height/N.H)}
  else if(w>=h){N.H=900;S=cv.height/900;N.W=cv.width/S}else{N.W=900;S=cv.width/900;N.H=cv.height/S}
  ox=(cv.width-N.W*S)/2;oy=(cv.height-N.H*S)/2;d.redimensionar&&d.redimensionar()}
N.margem=()=>({x:ox/S,y:oy/S}); // sobra fora do mundo fixo, em unidades do mundo
N.praMundo=(px,py)=>({x:(px*dpr-ox)/S,y:(py*dpr-oy)/S});
N.leve=()=>cfg.leve;
/* ---- linhas de luz ---- caminho montado em g; ganho>1 = mais quente (acende o bloom); miolo = quanto o centro fica branco (0 a 1) */
N.traco=(cor,l=3,a=1,ganho=1,miolo=.85)=>E.neon(cor,l,a,ganho,miolo);
N.linha=(x1,y1,x2,y2,cor,l=3,a=1,ganho=1)=>E.risco(x1,y1,x2,y2,l,l,cor,a,a,ganho,.85);
/* risco que afina e some: de (x1,y1) com espessura l1 e brilho a1 até (x2,y2) com l2 e a2. Bom para tiros, chamas, rastros */
N.risco=(x1,y1,x2,y2,cor,l1,l2=0,a1=1,a2=0,ganho=1.2,miolo=.85)=>E.risco(x1,y1,x2,y2,l1,l2,cor,a1,a2,ganho,miolo);
/* fita: rastro por uma lista [[x,y],...] (a primeira é a cabeça), afinando até o fim */
N.fita=(pts,cor,l=6,a=1,ganho=1.1)=>{const n=pts.length;for(let i=1;i<n;i++){const k=1-(i-1)/n,q=1-i/n;E.risco(pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],l*k,l*q,cor,a*k*k,a*q*q,ganho,.85*k)}};
N.poli=(pts,cor,l,a,fecha=true)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));if(fecha)g.closePath();N.traco(cor,l,a)};
N.circ=(x,y,r,cor,l,a,i=0,f=TAU)=>{g.beginPath();g.arc(x,y,Math.max(0,r),i,f);N.traco(cor,l,a)};
/* ---- superfícies ---- */
/* vidro: preenche o caminho atual; escuro = quanto tapa o que está atrás; cima/baixo = brilho da cor no alto e embaixo */
N.vidro=(cor,cima=.28,baixo=.05,escuro=.8)=>{if(escuro)E.vidro('#02030a',escuro,1,1,0);E.vidro(cor,1,cima,baixo,1)};
N.vidroPoli=(pts,cor,cima,baixo,escuro)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();N.vidro(cor,cima,baixo,escuro)};
/* face: triângulo [x1,y1,x2,y2,x3,y3] com brilho por vértice — sombreamento de sólidos 3D, feixes, cones. soma=true só acrescenta luz */
N.face=(p,cor,a=1,i=1,j=i,k=i,soma=false)=>E.face(p[0],p[1],p[2],p[3],p[4],p[5],cor,a,i,j,k,soma?1:0);
/* luz: clarão redondo e macio (soma luz). Use atrás de tudo que emite: motores, tiros, lâmpadas, sol. a pode passar de 1 */
N.luz=(x,y,r,cor,a=.6,cheia=0)=>E.luz(x,y,r,cor,a,cheia);
/* ---- grade elástica ---- desenha uma malha que afunda e ondula com N.onda/N.corpo. o={x,y,w,h,passo,cor,cor2,a,l} */
let ondas=[],corpos=[];const evs=()=>[...corpos,...ondas].slice(0,16);
N.onda=(x,y,f=60,r=140)=>{if(ondas.length>9)ondas.shift();ondas.push({x,y,f,r,t:0})}; // f>0 empurra, <0 puxa
N.corpo=(x,y,r=90,f=22)=>{if(corpos.length<6)corpos.push({x,y,r,f,t:0,c:1})}; // chame a cada quadro no desenhar, antes da grade
N.grade=(o={})=>{const m=N.margem();E.grade({x:-m.x,y:-m.y,w:N.W+2*m.x,h:N.H+2*m.y,passo:50,cor:N.def.cor,cor2:N.def.cor2,a:.16,l:1.4,...o,ev:evs()})};
/* a mesma deformação em JS, para malhas em perspectiva desenhadas pelo jogo: devolve [dx,dy] */
N.deforma=(x,y)=>{let X=0,Y=0;for(const e of evs()){const dx=x-e.x,dy=y-e.y,r=Math.hypot(dx,dy)||.01;let q;if(e.c){const k=r/e.r;if(k>2.2)continue;q=e.f*Math.exp(-k*k)*Math.min(1,k*2)}else{const z=e.t-r/1100;if(z<=0)continue;const sp=e.r*(1+e.t*1.6);q=e.f*Math.exp(-r*r/(sp*sp)-z*3.2)*Math.sin(z*10)*1.6*Math.min(1,r/(e.r*.35))}X+=dx/r*q;Y+=dy/r*q}const L=Math.hypot(X,Y);if(L<.01)return[0,0];const k=70*Math.tanh(L/70)/L;return[X*k,Y*k]};
/* ---- lente ---- efeitos de tela inteira, tratados depois do bloom */
let chq=[],flash=[0,0,0,0],abr=0,golpe=0;N.fixo=(chave,fn)=>E.fixo(chave,fn); // grava cenário parado: N.fixo('mesa'+setor,()=>{...}) — veja CLAUDE.md
N.lente={bloom:.85,vinheta:.5,aberra:.0012,cinza:0}; // o jogo pode mudar
N.choque=(x,y,f=16,vel=1100)=>{if(chq.length>5)chq.shift();chq.push({x,y,f,vel,t:0})}; // anel que entorta a imagem
N.clarao=(cor='#fff',a=.25)=>{const c=E.cor(cor);if(a>flash[3])flash=[c[0],c[1],c[2],a]}; // pisca a tela; não abuse
N.aberra=v=>{abr=Math.max(abr,v)}; // separação de cores momentânea: .004 leve, .012 forte
N.golpe=(z=.02)=>{golpe=Math.max(golpe,z)}; // soco de zoom
const Pu=new Float32Array(64);N.P=(i,a=0,b=0,c=0,d=0)=>Pu.set([a,b,c,d],i*4); // valores para o shader de fundo: P[i]
N.trocaFundo=src=>E.fundo(src);
/* forma = lista de polilinhas em coordenadas unitárias [[ [x,y],... ],...]; vidro=true dá corpo de vidro e tapa o que está atrás */
N.pts=(forma,x,y,r,ang=0)=>{const c=Math.cos(ang)*r,s=Math.sin(ang)*r;return forma.map(l=>l.map(p=>[x+p[0]*c-p[1]*s,y+p[0]*s+p[1]*c]))};
N.forma=(forma,x,y,r,ang,cor,l=3,a=1,vidro)=>{const P=N.pts(forma,x,y,r,ang),cam=f=>{g.beginPath();for(const li of f)li.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]))};if(vidro){cam(P.slice(0,1));N.vidro(cor,.3*a,.06*a,.85*a)}cam(P);N.traco(cor,l,a)};
N.texto=(s,x,y,tam=30,cor='#fff',al='center',a=1,fonte='Audiowide')=>{g.font=`${tam}px ${fonte},"Chakra Petch",sans-serif`;g.textAlign=al;g.textBaseline='middle';g.globalAlpha=a;g.fillStyle=cor;g.fillText(s,x,y);g.globalAlpha=1};
/* letreiro: letras de tubo de neon, só contorno aceso com halo */
N.letreiro=(s,x,y,tam=80,cor=N.def.cor,al='center',a=1,fonte='Audiowide')=>{g.font=`${tam}px ${fonte},"Chakra Petch",sans-serif`;g.textAlign=al;g.textBaseline='middle';g.globalAlpha=a;g.strokeStyle=cor;g.strokeText(s,x,y);g.globalAlpha=1};
/* tecla: desenha o botão certo (joystick, teclado ou nada no toque), para um lembrete curto dentro do jogo no lugar de instruções. b = X O Q T LB RB … */
const NT={X:'Espaço',O:'Shift',Q:'E',T:'Q',LB:'Q',RB:'E'};
N.tecla=(b,x,y,r=22,a=1,nome)=>{if(N.ultimo=='toque')return false;const c={X:'#6fb6ff',O:'#ff6b6b',Q:'#ff8ad8',T:'#5df0b0'}[b]||'#dfe9ff';if(N.ultimo=='joystick'){N.circ(x,y,r,'#dfe9ff',2.5,.7*a);const q=r*.45;g.beginPath();if(b=='X'){g.moveTo(x-q,y-q);g.lineTo(x+q,y+q);g.moveTo(x+q,y-q);g.lineTo(x-q,y+q)}else if(b=='O')g.arc(x,y,q,0,TAU);else if(b=='Q')g.rect(x-q,y-q,q*2,q*2);else if(b=='T'){g.moveTo(x,y-q);g.lineTo(x+q,y+q*.8);g.lineTo(x-q,y+q*.8);g.closePath()}else{N.texto(b,x,y,r*.75,'#fff','center',a);return true}N.traco(c,3,a)}
  else{const s=nome||NT[b]||b;g.font=`${r*.8}px "Chakra Petch",sans-serif`;const w=Math.max(r*2,g.measureText(s).width+r);g.beginPath();g.rect(x-w/2,y-r,w,r*2);N.vidro('#dfe9ff',.12*a,.03*a,.6*a);N.traco('#dfe9ff',2,.7*a);N.texto(s,x,y,r*.8,'#fff','center',a,'"Chakra Petch"')}return true};

/* ---------- partículas, estilhaços, textos, tremor ---------- */
let P=[],trem=0;const MAXP=1800;
N.faisca=(x,y,cor,n=12,v=320,vida=.5,o={})=>{n=cfg.leve?Math.ceil(n/2):n;for(let i=0;i<n&&P.length<MAXP;i++){const a=o.ang==null?N.rnd(TAU):o.ang+N.rnd(-1,1)*(o.leque??.5),q=v*N.rnd(.25,1);P.push({k:0,x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q,t:0,d:vida*N.rnd(.5,1.2),cor,l:o.l||2.5,g:o.g||0})}};
/* quebra uma forma (resultado de N.pts) em segmentos que voam a partir de x,y */
N.estilhaca=(linhas,x,y,cor,v=220,vida=.9,l=3)=>{for(const li of linhas)for(let i=1;i<li.length&&P.length<MAXP;i++){const a=li[i-1],b=li[i],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,an=Math.atan2(my-y,mx-x)+N.rnd(-.5,.5),q=v*N.rnd(.4,1.1);P.push({k:1,x:mx,y:my,vx:Math.cos(an)*q,vy:Math.sin(an)*q,ang:Math.atan2(b[1]-a[1],b[0]-a[0]),va:N.rnd(-6,6),c:Math.hypot(b[0]-a[0],b[1]-a[1])/2,t:0,d:vida*N.rnd(.6,1.2),cor,l,g:0})}};
/* clarão de luz que apaga; brasas que flutuam; e a explosão completa (k = tamanho: .4 pequena, 1 normal, 3 chefe) */
N.pisca=(x,y,cor,r=160,vida=.35,a=1)=>{P.push({k:4,x,y,vx:0,vy:0,t:0,d:vida,cor,r,l:a,g:0})};
N.brasas=(x,y,cor,n=16,v=90,vida=1.6)=>{n=cfg.leve?n>>1:n;for(let i=0;i<n&&P.length<MAXP;i++){const a=N.rnd(TAU),q=v*N.rnd(.2,1.2);P.push({k:5,x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q,t:0,d:vida*N.rnd(.4,1.2),cor,l:N.rnd(1.5,4),g:0,f:N.rnd(9)})}};
N.explosao=(x,y,cor,k=1,cor2='#fff')=>{N.pisca(x,y,cor,230*k,.4,.7);N.pisca(x,y,'#fff',70*k,.12,.8);N.anel(x,y,cor,150*k,.5,5);N.anel(x,y,cor2,95*k,.34,3);N.faisca(x,y,cor,22*Math.min(3,k+.4),560*Math.sqrt(k),.6,{l:3});N.faisca(x,y,'#fff',9*Math.min(3,k+.4),780*Math.sqrt(k),.35);N.brasas(x,y,cor2=='#fff'?cor:cor2,14*Math.min(3,k),120*Math.sqrt(k));N.onda(x,y,70*Math.min(2,k),130*k+30);if(k>=.8)N.choque(x,y,9*Math.min(3,k));if(k>=1.5){N.aberra(.005*k);N.golpe(.012*k)}N.treme(4*k)};
N.anel=(x,y,cor,r=120,vida=.5,l=4)=>{P.push({k:2,x,y,vx:0,vy:0,t:0,d:vida,cor,r,l,g:0})};
N.aviso=(s,x,y,cor='#fff',tam=30,vida=1)=>{P.push({k:3,x,y,vx:0,vy:-50,t:0,d:vida,cor,s,l:tam,g:0})};
N.treme=f=>{trem=Math.min(30,Math.max(trem,f))};N.limpaFx=()=>{P=[];trem=0;ondas=[];chq=[];flash[3]=0;abr=golpe=0};
function fxA(dt){trem*=Math.pow(.002,dt);flash[3]*=Math.pow(.004,dt);abr*=Math.pow(.01,dt);golpe*=Math.pow(.003,dt);for(const o of ondas)o.t+=dt;ondas=ondas.filter(o=>o.t<1.5);for(const c of chq)c.t+=dt;chq=chq.filter(c=>c.t<.75);
  let j=0;for(const p of P){p.t+=dt;if(p.t>=p.d)continue;const f=Math.pow(p.k==3?.4:p.k==5?.5:.12,dt);p.vx*=f;p.vy=p.vy*f+p.g*dt;if(p.k==5){p.vx+=Math.sin(p.f+p.t*3)*60*dt;p.vy+=Math.cos(p.f*2+p.t*2.3)*60*dt}p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.k==1)p.ang+=p.va*dt;P[j++]=p}P.length=j}
function fxD(){for(const p of P)if(p.k==4||p.k==5){const k=1-p.t/p.d;if(p.k==4)E.luz(p.x,p.y,p.r*(1.15-k*.3),p.cor,p.l*k*k,0);else E.luz(p.x,p.y,p.l*5,p.cor,k*(.55+.45*Math.sin(p.t*17+p.f*9))*.8,0)} // luzes juntas = um lote só
  for(const p of P){const k=1-p.t/p.d;if(p.k==0)E.risco(p.x,p.y,p.x-p.vx*.05,p.y-p.vy*.05,p.l*1.25,.3,p.cor,k,0,1.5,.8*k);
  else if(p.k==1){const c=Math.cos(p.ang)*p.c,s=Math.sin(p.ang)*p.c;N.linha(p.x-c,p.y-s,p.x+c,p.y+s,p.cor,p.l,k,1+k*.6)}
  else if(p.k==2)N.circ(p.x,p.y,p.r*(1-k*k),p.cor,p.l*k+.5,k);
  else if(p.k==4)continue;
  else if(p.k==5){const c=k*(.55+.45*Math.sin(p.t*17+p.f*9));E.risco(p.x,p.y,p.x+.1,p.y,p.l*.8,p.l*.8,p.cor,c,c,1.5,.8)}
  else N.texto(p.s,p.x,p.y,p.l,p.cor,'center',Math.min(1,k*2))}g.globalAlpha=1}
/* céu de estrelas em 3 camadas; vx,vy = rolagem em unidades/s */
const est=Array.from({length:190},(_,i)=>({x:Math.random(),y:Math.random(),z:.15+.85*Math.pow(Math.random(),1.8),c:['#bcd4ff','#ffffff','#ffd9b8','#c8b6ff'][i%4]}));let ex=0,ey=0,eu=0;
N.estrelas=(vx=0,vy=0,a=.8)=>{const d=N.t-eu;eu=N.t;if(d>0&&d<.2){ex+=vx*d;ey+=vy*d}const m=N.margem(),w=N.W+2*m.x,h=N.H+2*m.y,v=Math.hypot(vx,vy);for(const e of est){const x=(((e.x*w+ex*e.z)%w)+w)%w-m.x,y=(((e.y*h+ey*e.z)%h)+h)%h-m.y,q=a*e.z*(.65+.35*Math.sin(N.t*(1+e.x*3)+e.y*99));E.risco(x,y,x-vx*.03*e.z,y-vy*.03*e.z,e.z*2,v>60?.3:e.z*2,e.c,q,v>60?0:q,1,.5);if(e.z>.86)E.luz(x,y,13,e.c,q*.35,0)}};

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
  if(ap('O')){if($('ajustes').classList.contains('on'))N.fechaAjustes();else if(N.estado=='pausa')N.continua();else if(N.estado=='menu')sair();else N.menu()}mv=s}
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
  const b=A.createBuffer(1,A.sampleRate,A.sampleRate),c=b.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1;N._ru=b;N.audio=A;N.mestre=mst;N.busMusica=mB;N.busFx=fB;N.busEco=dl;return A}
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
const rkHtml=n=>{const r=rank().slice(0,n);return r.length?'<ol>'+r.map((e,i)=>`<li>${i+1} <b>${seguro(e.n)}</b> ${fmt(e.p)}</li>`).join('')+'</ol>':''};
N.recorde=()=>rank()[0]?.p||0;
const gente=n=>`<span class="gente" aria-hidden="true">${'<i></i>'.repeat(n)}</span>`;
function escolhas(){const d=N.def,o=N.op,l=(k,ns,vs)=>ns.length>1?`<div class="lin gr">${ns.map((n,i)=>`<button data-k="${k}" data-v="${vs?vs[i]:i}" ${k=='jogadores'?`aria-label="${vs[i]} jogador${vs[i]>1?'es':''}"`:''} class="${o[k]==(vs?vs[i]:i)?'on':''}">${n}</button>`).join('')}</div>`:'';
  const js=d.jogadores||[1];$('esc').innerHTML=l('jogadores',js.map(gente),js)+l('modo',d.modos||[])+l('nivel',d.niveis||['Fácil','Normal','Difícil']);const r=rank()[0];$('rk').innerHTML=r?`Recorde <b>${fmt(r.p)}</b> ${seguro(r.n)}`:''}
N.menu=()=>{N.estado='menu';N.limpaFx();N.op={...N.op,...N.ler('op',{})};if(!(N.def.jogadores||[1]).includes(N.op.jogadores))N.op.jogadores=(N.def.jogadores||[1])[0];escolhas();mostra('menu');N.def.aoMenu?.()};
N.comeca=()=>{som();N.gravar('op',N.op);N.limpaFx();N.estado='jogo';mostra(null);N.toques.length=0;for(const j of J)j.v={X:1,START:1};N.def.iniciar({...N.op});N.som('ok')};
N.pausa=()=>{if(N.estado!='jogo')return;N.estado='pausa';mostra('pausa')};N.continua=()=>{som();for(const j of J)j.v={X:1,O:1,START:1};N.estado='jogo';mostra(null)};
/* fim de jogo: {titulo, texto, pontos} — pontos entra nos recordes (omita em disputas entre jogadores) */
let fimP=null;N.fim=(o={})=>{if(N.estado!='jogo')return;N.estado='fim';fimP=o.pontos;$('fimT').textContent=o.titulo||'Fim de jogo';$('fimP').textContent=(o.pontos!=null?fmt(o.pontos)+(N.def.formato?'':' pontos'):'')+(o.texto?(o.pontos!=null?' · ':'')+o.texto:'');
  const r=rank(),m=N.def.menorMelhor,bom=o.pontos!=null&&o.pontos>0&&(r.length<10||(m?o.pontos<r[9].p:o.pontos>r[9].p));$('nomeL').style.display=bom?'':'none';$('nome').value=lerLS('nome','AAA');fimP=bom?o.pontos:null;$('rk2').innerHTML=rkHtml(6);setTimeout(()=>{if(N.estado=='fim')mostra('fim')},N.def.esperaFim??900)};
function salva(){if(fimP==null)return;const n=($('nome').value.trim()||'AAA').toUpperCase().slice(0,8);grLS('nome',n);const r=rank();r.push({n,p:fimP});r.sort((a,b)=>N.def.menorMelhor?a.p-b.p:b.p-a.p);N.gravar(chave(),r.slice(0,10));fimP=null}
const dentro=()=>window.parent!==window;function sair(){if(dentro())parent.postMessage({fliperama:'sair'},'*');else location.href='../../'}
function letra(d){const e=$('nome'),v=(e.value+'AAA').slice(0,3).split(''),i=e._i||0;v[i]=String.fromCharCode((v[i].charCodeAt(0)-65+d+26)%26+65);e.value=v.join('')}
const ENG='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.4"/><circle cx="8" cy="17" r="2.4"/></svg>',VOL='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5l-7 7 7 7"/></svg>';
/* def.extras=[{nome,acao}] = botões a mais no menu. Nada de instruções no menu: o jogo se explica jogando (use N.tecla) */
function monta(){const d=N.def;document.documentElement.style.setProperty('--c1',d.cor||'#22e6ff');document.documentElement.style.setProperty('--c2',d.cor2||'#ff3d9a');
  document.body.insertAdjacentHTML('beforeend',`<canvas id="cv" aria-label="${d.titulo}"></canvas><div id="toque"></div><button id="pausaB" class="ic" aria-label="Pausa"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg></button>
  <div class="tela" id="menu"><button id="bSair" class="ic" aria-label="Outros jogos">${VOL}</button><button class="ic aj" aria-label="Ajustes">${ENG}</button><div class="pe"><div class="rk" id="rk"></div><button class="pri" id="bJ">Jogar</button><div id="esc"></div><div class="lin" id="ext"></div></div></div>
  <div class="tela" id="pausa"><button class="ic aj" aria-label="Ajustes">${ENG}</button><div class="cx"><h2>Pausa</h2><button class="pri" id="bC">Continuar</button><div class="lin"><button id="bR">Recomeçar</button><button id="bM">Sair</button></div></div></div>
  <div class="tela" id="fim"><div class="cx"><h2 id="fimT"></h2><p id="fimP"></p><div class="lin" id="nomeL"><button data-l="-1" aria-label="Letra anterior">▼</button><input id="nome" maxlength="8" aria-label="Seu nome"><button data-l="1" aria-label="Próxima letra">▲</button><button data-l="0" aria-label="Letra seguinte">▸</button></div><button class="pri" id="bD">De novo</button><div class="rk" id="rk2"></div><button id="bM2">Menu</button></div></div>
  <div class="tela" id="ajustes"><div class="cx"><h2>Ajustes</h2><div class="col"><button data-vol="mus"></button><button data-vol="fx"></button><button id="bLv"></button><button id="bTc">Tela cheia</button><button class="pri" id="bAjOk">Pronto</button></div></div></div>`);
  cv=$('cv');E=N.motor=window.NeonGL(cv,{guarda:/[?&]teste/.test(location.search)});if(!E){document.body.insertAdjacentHTML('beforeend','<p style="position:fixed;inset:0;display:grid;place-items:center;margin:0;padding:24px;text-align:center">Este navegador não tem WebGL 2, que o jogo precisa para desenhar.</p>');throw Error('sem WebGL2')}g=N.g=E.g;if(d.fundo)E.fundo(d.fundo);
  let deOnde='menu';document.querySelectorAll('.aj').forEach(b=>b.onclick=()=>{deOnde=b.closest('.tela').id;mostra('ajustes')});$('bAjOk').onclick=N.fechaAjustes=()=>{mostra(deOnde)};
  for(const x of d.extras||[]){const b=document.createElement('button');b.textContent=x.nome;if(x.id)b.id=x.id;b.onclick=()=>x.acao(b);$('ext').append(b)}
  const rot=()=>{document.querySelectorAll('[data-vol]').forEach(b=>{const v=cfg[b.dataset.vol];b.textContent=(b.dataset.vol=='mus'?'Música ':'Efeitos ')+Math.round(v*10)});$('bLv').textContent=cfg.leve?'Gráfico leve':'Gráfico completo';if(A){mB.gain.value=cfg.mus*.5;fB.gain.value=cfg.fx*.6}grLS('cfg',cfg)};rot();
  document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;som();if(b.dataset.vol){const k=b.dataset.vol;cfg[k]=cfg[k]>=1?0:Math.round(cfg[k]*10+2)/10>1?1:Math.round(cfg[k]*10+2)/10;rot();N.som('ok')}
    else if(b.dataset.k){const k=b.dataset.k,v=b.dataset.v;N.op[k]=+b.dataset.v;N.gravar('op',N.op);const f=b.classList.contains('foco');escolhas();if(f)document.querySelector(`[data-k=${k}][data-v="${v}"]`)?.classList.add('foco');N.som('ok')}
    else if(b.dataset.l!=null){const q=+b.dataset.l;if(q)letra(q);else $('nome')._i=(($('nome')._i||0)+1)%3}});
  $('bJ').onclick=N.comeca;$('bC').onclick=N.continua;$('bR').onclick=N.comeca;$('bD').onclick=()=>{salva();N.comeca()};$('bM').onclick=N.menu;$('bM2').onclick=()=>{salva();N.menu()};$('pausaB').onclick=N.pausa;$('bTc').onclick=telaCheia;$('bSair').onclick=sair;$('bLv').onclick=()=>{cfg.leve=!cfg.leve;qi=0;rot();tam()};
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
    else{const D={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.code];if(D){foca(...D);e.preventDefault()}else if((e.code=='Enter'||e.code=='Space')&&!e.repeat){e.preventDefault();(document.querySelector('.tela.on .foco')||document.querySelector('.tela.on .pri'))?.click()}else if(e.code=='Escape'||e.code=='KeyP'){if($('ajustes').classList.contains('on'))N.fechaAjustes();else if(N.estado=='pausa')N.continua();else if(N.estado=='fim')N.menu()}}});
  addEventListener('keyup',e=>{tec[e.code]=0});addEventListener('blur',()=>{for(const k in tec)tec[k]=0;if(!N.teste)N.pausa()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&!N.teste)N.pausa()});
  addEventListener('resize',tam);tam()}
/* um passo: atualiza (em fatias de no máx. 1/60 s) */
function passoJogo(dt){N.t+=dt;if(N.estado=='jogo'){entrada();if(J.some(j=>j.ap.START))return N.pausa();N.def.atualizar(dt)}else if(N.estado=='fim')N.def.depois?.(dt);else if(N.estado=='menu')N.def.demo?.(dt);if(N.estado!='pausa')fxA(dt);for(const t of N.toques)t.novo=false;if(N.toques.some(t=>t.fim))N.toques=N.toques.filter(t=>!t.fim)}
const pul=()=>{const m=mus();if(A&&A.state=='running'&&N.def.musica!==null)return 1-(N.batida%1);return 1-(N.t*m.bpm/60%1)}; // 1 no tempo forte, cai até 0
N.pulso=()=>Math.pow(pul(),2);
function desenha(){E.comeca();const a=trem>.4?trem:0,s=S*(1+golpe),X=ox-(s-S)*N.W/2+(a?N.rnd(-a,a)*S:0),Y=oy-(s-S)*N.H/2+(a?N.rnd(-a,a)*S:0);corpos=[];
  g.setTransform(s,0,0,s,X,Y);g.save();N.def.desenhar(g);g.restore();g.setTransform(s,0,0,s,X,Y);fxD();
  if(N.estado=='menu'){g.setTransform(S,0,0,S,ox,oy);if(N.def.logo)N.def.logo(g);else logoPadrao()}
  const L=N.lente;E.cena({t:N.t,energia:N.energia,batida:N.pulso(),P:Pu,V:[cv.width/S,cv.height/S,-ox/S,-oy/S],choques:chq.map(c=>[ox+c.x*S,oy+c.y*S,c.t*c.vel*S,c.f*S*Math.pow(1-c.t/.75,1.5)]),ab:L.aberra+abr,bloom:L.bloom,vinheta:L.vinheta,flash,cinza:L.cinza});
  g.setTransform(S,0,0,S,ox,oy);if(N.def.hud&&N.estado!='menu')N.def.hud(g);E.hud()}
/* título de tubo de neon: encolhe para caber */
const logoPadrao=N.logoPadrao=()=>{const m=N.margem(),w=N.W+2*m.x,t=N.def.titulo;let q=Math.min(190,(N.H+2*m.y)*.2);g.font=q+'px Audiowide,sans-serif';q*=Math.min(1,w*.86/g.measureText(t).width);const y=-m.y+(N.H+2*m.y)*.24,f=Math.sin(N.t*31)*Math.sin(N.t*7.3)>.93?.55:1;N.luz(N.W/2,y,w*.42,N.def.cor,.16);N.letreiro(t,N.W/2,y,q,N.def.cor,'center',f)};
let ant=0,ac=0;let mq=0,cq=0;function laco(t){requestAnimationFrame(laco);if(N.teste)return;const dt=Math.min(.1,(t-ant)/1000);if(!document.hidden&&t-ant<400){mq+=t-ant;if(++cq>=80){if(mq/cq>24&&qi<QS.length-1){qi++;tam()}mq=cq=0}} // aparelho lento: baixa a resolução sozinho
  ant=t;ac+=dt;const f=1/60;let n=0;if(N.estado!='jogo')menuPad(dt);while(ac>=f&&n++<5){ac-=f;passoJogo(f)}if(ac>f)ac=0;agenda();desenha()}
/* testes: Neon.teste=true para o relógio; Neon.passo(n) anda n quadros; Neon.quadro() desenha; Neon.j(0).bot={x:1,s:{X:1}} aperta */
N.passo=n=>{for(let i=0;i<n;i++)passoJogo(1/60)};N.quadro=desenha;
N.jogo=def=>{N.def=def;const vai=async()=>{try{await Promise.race([Promise.all(['24px Audiowide','600 24px "Chakra Petch"','400 24px "Chakra Petch"'].map(f=>document.fonts.load(f,'Aã0'))),new Promise(r=>setTimeout(r,2500))])}catch(e){}monta();N.menu();if(/[?&]teste/.test(location.search))N.teste=true;requestAnimationFrame(laco)};document.body?vai():addEventListener('DOMContentLoaded',vai)};
}
