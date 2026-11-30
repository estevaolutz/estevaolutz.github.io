/* Formações — biblioteca de algoritmos, compartilhada por formacoes/ (P&B) e formacoes-cor/ (cor).
   Cada obra define makeEnv(canvas, seed) e carrega obra.js. Um gerador recebe o ambiente e
   devolve {step(deadline) -> pronto?, forcar?()}; tudo é calculado escondido e mostrado pronto.
   Ambiente: c, W, H, S, R (aleatório), N (ruído), P (paleta: bg, cols, ord, ramp, nome, escuro), mono,
   paper, ink, cols (css), pick(), at(t) (rampa), lut (256 cores, fundo -> tinta). */

const TAU=Math.PI*2;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
function makeRng(seed){const r=mulberry32((Math.imul(seed,2654435761)^0x9e3779b9)>>>0);r.range=(a,b)=>a+(b-a)*r();r.int=(a,b)=>Math.floor(a+(b-a+1)*r());r.pick=a=>a[Math.floor(r()*a.length)];r.chance=p=>r()<p;return r;}
const smooth=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);};
const fract=x=>x-Math.floor(x);
function h2(i,j,s){let h=(Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(s,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296;}
function makeNoise(R){
  const perm=[];for(let i=0;i<256;i++)perm[i]=i;
  for(let i=255;i>0;i--){const j=Math.floor(R()*(i+1));const t=perm[i];perm[i]=perm[j];perm[j]=t;}
  const p=new Uint8Array(512);for(let i=0;i<512;i++)p[i]=perm[i&255];
  const gx=[1,-1,1,-1,1,-1,0,0],gy=[1,1,-1,-1,0,0,1,-1];
  function n(x,y){
    const X=Math.floor(x),Y=Math.floor(y),xf=x-X,yf=y-Y,xi=X&255,yi=Y&255;
    const aa=p[p[xi]+yi]&7,ab=p[p[xi]+yi+1]&7,ba=p[p[xi+1]+yi]&7,bb=p[p[xi+1]+yi+1]&7;
    const u=xf*xf*xf*(xf*(xf*6-15)+10),v=yf*yf*yf*(yf*(yf*6-15)+10);
    const d1=gx[aa]*xf+gy[aa]*yf,d2=gx[ba]*(xf-1)+gy[ba]*yf,d3=gx[ab]*xf+gy[ab]*(yf-1),d4=gx[bb]*(xf-1)+gy[bb]*(yf-1);
    const x1=d1+u*(d2-d1),x2=d3+u*(d4-d3);return x1+v*(x2-x1);
  }
  n.fbm=(x,y,o)=>{let s=0,a=.5,f=1,t=0;for(let i=0;i<o;i++){s+=a*n(x*f+i*17.3,y*f-i*9.1);t+=a;a*=.5;f*=2.03;}return s/t;};
  return n;
}
const hex=h=>{h=h.replace('#','');return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];};
const css=c=>'rgb('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+')';
const lum=c=>(.2126*c[0]+.7152*c[1]+.0722*c[2])/255;
function hsl(h,s,l){h=(((h%360)+360)%360)/360;s/=100;l/=100;const f=n=>{const k=(n+h*12)%12,a=s*Math.min(l,1-l);return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)));};return[f(0),f(8),f(4)];}
function mistura(stops,t){t=t<0?0:t>1?1:t;const n=stops.length-1;if(n<1)return stops[0];const x=t*n,k=Math.min(n-1,Math.floor(x)),f=x-k,a=stops[k],b=stops[k+1];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];}
function lutDe(stops){const L=new Uint32Array(256);for(let i=0;i<256;i++){const c=mistura(stops,i/255);L[i]=(0xff000000|((c[2]|0)<<16)|((c[1]|0)<<8)|(c[0]|0))>>>0;}return L;}
function hatch(c,x,y,w,h,ang,sp){const cx=x+w/2,cy=y+h/2,L=Math.hypot(w,h)/2+sp,dx=Math.cos(ang),dy=Math.sin(ang),nx=-dy,ny=dx;c.beginPath();for(let t=-L;t<=L;t+=sp){const px=cx+nx*t,py=cy+ny*t;c.moveTo(px-dx*L,py-dy*L);c.lineTo(px+dx*L,py+dy*L);}c.stroke();}
const once=fn=>({step(){fn();return true;}});
const modoMistura=e=>e.P.escuro?'screen':'multiply';

/* campo de pixels: calculado em fatias, colorido pela lut e ampliado para a tela (nitido = pixel a pixel) */
function campo(e,fn,opt){
  opt=opt||{};const {c,W,H}=e;const maxPx=opt.nitido?2000000:(opt.maxPx||700000);
  const k=Math.min(1,Math.sqrt(maxPx/(W*H))),w=Math.ceil(W*k),h=Math.ceil(H*k),iv=1/k;
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const cx=cv.getContext('2d'),img=cx.createImageData(w,h),d32=new Uint32Array(img.data.buffer),L=e.lut;let y=0;
  d32.fill(L[0]);
  const fim=()=>{cx.putImageData(img,0,0);c.imageSmoothingEnabled=!opt.nitido;c.imageSmoothingQuality='high';c.drawImage(cv,0,0,W,H);c.imageSmoothingEnabled=true;};
  return {step(dl){
    while(y<h&&performance.now()<dl){
      for(let r=0;r<4&&y<h;r++,y++){const Y=(y+.5)*iv;
        for(let x=0;x<w;x++){let v=fn((x+.5)*iv,Y,x,y);v=v<0?0:v>1?1:v;d32[y*w+x]=L[(v*255)|0];}}
    }
    if(y>=h){fim();return true;}return false;},forcar:fim};
}

/* ajusta pontos (com NaN = levantar a caneta) à tela */
function ajusta(pts,W,H,marg){let mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9;
  for(let i=0;i<pts.length;i+=2){const x=pts[i],y=pts[i+1];if(x!==x)continue;if(x<mnx)mnx=x;if(x>mxx)mxx=x;if(y<mny)mny=y;if(y>mxy)mxy=y;}
  if(mnx>mxx){mnx=mny=-1;mxx=mxy=1;}
  const sw=Math.max(1e-9,mxx-mnx),sh=Math.max(1e-9,mxy-mny),s=Math.min(W*marg/sw,H*marg/sh),ox=W/2-(mnx+mxx)/2*s,oy=H/2-(mny+mxy)/2*s;
  for(let i=0;i<pts.length;i+=2){if(pts[i]!==pts[i])continue;pts[i]=pts[i]*s+ox;pts[i+1]=pts[i+1]*s+oy;}return s;}
function tracoGrad(c,e,pts,partes){const n=pts.length/2;if(n<2)return;partes=Math.max(1,Math.min(partes,n-1));const per=Math.ceil((n-1)/partes);
  for(let p=0;p<partes;p++){const a=p*per,b=Math.min(n-1,a+per);if(a>=b)break;c.strokeStyle=e.at(partes>1?p/(partes-1):.5);c.beginPath();let pen=false;
    for(let i=a;i<=b;i++){const x=pts[2*i],y=pts[2*i+1];if(x!==x){pen=false;continue;}if(!pen){c.moveTo(x,y);pen=true;}else c.lineTo(x,y);}c.stroke();}}

/* densidade: atratores, IFS, chamas e jogos do caos (contagem por pixel em log; na cor, a cor média de cada pixel) */
function amostra(passo,st,n){const xs=new Float32Array(n),ys=new Float32Array(n);for(let i=0;i<120;i++)passo(st);
  for(let i=0;i<n;i++){passo(st);if(!isFinite(st.x)||!isFinite(st.y))return null;xs[i]=st.x;ys[i]=st.y;}
  const sx=Float32Array.from(xs).sort(),sy=Float32Array.from(ys).sort(),q=Math.floor(n*.006);
  const bb=[sx[q],sx[n-1-q],sy[q],sy[n-1-q]];if(!(bb[1]-bb[0]>1e-6&&bb[3]-bb[2]>1e-6))return null;
  const set=new Set();for(let i=0;i<n;i++){const a=Math.floor((xs[i]-bb[0])/(bb[1]-bb[0])*50),b=Math.floor((ys[i]-bb[2])/(bb[3]-bb[2])*50);if(a>=0&&a<50&&b>=0&&b<50)set.add(a*64+b);}
  return {bb,cel:set.size};}
function gerDensidade(e,passo,st,bb,mult){
  const {c,W,H,R}=e;const bw=bb[1]-bb[0]||1,bh=bb[3]-bb[2]||1,swap=((bw>bh)!==(W>H))&&R.chance(.7),sw=swap?bh:bw,sh=swap?bw:bh;
  const sc=Math.min(W/sw,H/sh)*R.range(.86,1.08),mx=(bb[0]+bb[1])/2,my=(bb[2]+bb[3])/2,fl=R.chance(.5)?-1:1;
  const n=W*H,cnt=new Uint32Array(n),cs=e.mono?null:new Float32Array(n);
  const total=n*(mult||R.range(1.6,3.2));let feito=0;
  const img=c.createImageData(W,H),d32=new Uint32Array(img.data.buffer),L=e.lut,gam=R.range(.45,.8),ord=e.P.ord,bg=e.P.bg;
  const render=()=>{let m=1;for(let i=0;i<n;i++)if(cnt[i]>m)m=cnt[i];const lm=1/Math.log(1+m*.5);
    for(let i=0;i<n;i++){const k=cnt[i];if(!k){d32[i]=L[0];continue;}let v=Math.min(1,Math.log(1+k)*lm);v=Math.pow(v,gam);
      if(cs){const col=mistura(ord,cs[i]/k);d32[i]=(0xff000000|(((bg[2]+(col[2]-bg[2])*v)|0)<<16)|(((bg[1]+(col[1]-bg[1])*v)|0)<<8)|((bg[0]+(col[0]-bg[0])*v)|0))>>>0;}
      else d32[i]=L[(v*255)|0];}
    c.putImageData(img,0,0);};
  return {step(dl){while(feito<total&&performance.now()<dl){for(let i=0;i<20000;i++){passo(st);let u=(st.x-mx)*fl,v=st.y-my;if(swap){const t=u;u=v;v=t;}
        const px=Math.floor(W/2+u*sc),py=Math.floor(H/2+v*sc);if(px>=0&&py>=0&&px<W&&py<H){const q=py*W+px;cnt[q]++;if(cs)cs[q]+=st.c;}}feito+=20000;}
      if(feito>=total){render();return true;}return false;},forcar:render};
}

/* ===================== CATÁLOGO ===================== */
const G=[];
const def=(nome,fn,fam,base)=>G.push({nome,fn,fam:fam||'traços',base:base||nome});

/* ---------- campos matemáticos × maneiras de desenhar × transformações do plano ---------- */
const TRANSF=[
 R=>(u,v,o)=>{o[0]=Math.abs(u);o[1]=v;},
 R=>(u,v,o)=>{o[0]=Math.abs(u);o[1]=Math.abs(v);},
 R=>{const n=R.int(3,12),a=TAU/n,rot=R()*TAU;return(u,v,o)=>{const r=Math.hypot(u,v);let t=Math.atan2(v,u)+rot;t=((t%a)+a)%a;if(t>a/2)t=a-t;o[0]=r*Math.cos(t);o[1]=r*Math.sin(t);};},
 R=>{const k=R.int(1,4);return(u,v,o)=>{o[0]=Math.atan2(v,u)/Math.PI*k;o[1]=Math.hypot(u,v)*1.5-.4;};},
 R=>{const tw=R.range(-6,6);return(u,v,o)=>{const r=Math.hypot(u,v),t=Math.atan2(v,u)+tw*r;o[0]=r*Math.cos(t);o[1]=r*Math.sin(t);};},
 R=>{const n=R.int(2,6),esp=R.chance(.5);return(u,v,o)=>{let a=u*n,b=v*n;const i=Math.floor(a),j=Math.floor(b);a=a-i-.5;b=b-j-.5;if(esp){if(i&1)a=-a;if(j&1)b=-b;}o[0]=a*1.6;o[1]=b*1.6;};},
 R=>{const p=R.range(.4,2.2);return(u,v,o)=>{const r=Math.hypot(u,v)+1e-9,q=Math.pow(r,p)/r;o[0]=u*q;o[1]=v*q;};},
 R=>{const k=R.int(1,3);return(u,v,o)=>{o[0]=Math.log(Math.hypot(u,v)+1e-6)*.5;o[1]=Math.atan2(v,u)/Math.PI*k*.5;};},
 R=>{const n=R.int(10,50);return(u,v,o)=>{o[0]=(Math.floor(u*n)+.5)/n;o[1]=(Math.floor(v*n)+.5)/n;};},
 R=>{const a=R.range(.03,.15),f=R.range(4,25);return(u,v,o)=>{o[0]=u+a*Math.sin(v*f);o[1]=v+a*Math.sin(u*f*.9);};}
];
function worleyF(R,modo){const sc=R.range(3,14),jit=R.range(.6,1),JX=new Float32Array(65536),JY=new Float32Array(65536);for(let i=0;i<65536;i++){JX[i]=.5+(R()-.5)*jit;JY[i]=.5+(R()-.5)*jit;}
  return(u,v)=>{const gx=u*sc,gy=v*sc,ix=Math.floor(gx),iy=Math.floor(gy);let f1=9,f2=9;
  for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){const q=((j&255)<<8)|(i&255),dx=i+JX[q]-gx,dy=j+JY[q]-gy,d=dx*dx+dy*dy;if(d<f1){f2=f1;f1=d;}else if(d<f2)f2=d;}
  f1=Math.sqrt(f1);f2=Math.sqrt(f2);return modo?f2-f1:f1;};}
const MPTS=[[-0.743643887037151,0.13182590420533,.004],[-0.7453,0.1127,.01],[-0.16,1.0405,.03],[-1.25066,0.02012,.005],[0.285,0.01,.03],[-0.8,0.156,.06],[-1.768778833,-0.001738996,.004],[-0.1011,0.9563,.03],[-0.722,0.246,.03],[-0.75,0,1.3],[-0.5,0,1.4],[-1.4011,0,.06],[0.3245,0.04855,.005],[-0.088,0.654,.012],[-1.62917,-0.0203,.01]];
const JPTS=[[-0.8,0.156],[0.285,0.01],[-0.4,0.6],[-0.70176,-0.3842],[-0.835,-0.2321],[0.355,0.355],[-0.54,0.54],[0.37,0.1],[-0.123,0.745],[-0.7269,0.1889],[0,-0.8]];
const fuga=(a,b,it,ship)=>{let x=0,y=0,i=0,x2=0,y2=0;while(i<it&&x2+y2<64){y=ship?2*Math.abs(x*y)+b:2*x*y+b;x=x2-y2+a;x2=x*x;y2=y*y;i++;}return i>=it?0:Math.sqrt(i+1-Math.log2(Math.log(x2+y2)/2));};
function hexd(x,y){const ax=fract(x)-.5,ay=fract(y/1.7320508)*1.7320508-.8660254,bx=fract(x-.5)-.5,by=fract((y-.8660254)/1.7320508)*1.7320508-.8660254;
  const usa=ax*ax+ay*ay<bx*bx+by*by,gx=Math.abs(usa?ax:bx),gy=Math.abs(usa?ay:by);return Math.max(gx*.5+gy*.8660254,gx);}
const CAMPOS=[
 ['ruído',(R,N)=>{const s=R.range(1.5,6),o=R.int(2,6);return(u,v)=>N.fbm(u*s,v*s,o);}],
 ['ruído rugoso',(R,N)=>{const s=R.range(1.5,5);return(u,v)=>{let a=1,f=s,t=0;for(let i=0;i<5;i++){const q=1-Math.abs(N(u*f+i*7,v*f));t+=a*q*q;a*=.5;f*=2;}return t;};}],
 ['ruído dobrado',(R,N)=>{const s=R.range(1,3.5),w=R.range(1,4);return(u,v)=>{const qx=N.fbm(u*s,v*s,3),qy=N.fbm(u*s+5.2,v*s+1.3,3),rx=N.fbm(u*s+w*qx+1.7,v*s+w*qy+9.2,3),ry=N.fbm(u*s+w*qx+8.3,v*s+w*qy+2.8,3);return N.fbm(u*s+w*rx,v*s+w*ry,4);};}],
 ['turbulência',(R,N)=>{const s=R.range(1.5,5);return(u,v)=>{let a=1,f=s,t=0;for(let i=0;i<5;i++){t+=a*Math.abs(N(u*f-i*3,v*f+i*5));a*=.5;f*=2;}return t;};}],
 ['ruído esticado',(R,N)=>{const a=R()*Math.PI,ca=Math.cos(a),sa=Math.sin(a),sx=R.range(.5,2),sy=R.range(8,30);return(u,v)=>N.fbm((u*ca+v*sa)*sx,(-u*sa+v*ca)*sy,4);}],
 ['plasma',R=>{const n=R.int(3,7),A=[];for(let i=0;i<n;i++)A.push([R()*TAU,R.range(3,22),R()*TAU]);const fr=R.range(4,20);return(u,v)=>{let s=0;for(const q of A)s+=Math.sin((u*Math.cos(q[0])+v*Math.sin(q[0]))*q[1]+q[2]);return s+Math.sin(Math.hypot(u,v)*fr);};}],
 ['quasicristal',R=>{const n=R.int(5,13),f=R.range(25,90),rot=R()*TAU,D=[];for(let k=0;k<n;k++){const a=rot+k*Math.PI/n;D.push(Math.cos(a),Math.sin(a));}return(u,v)=>{let s=0;for(let k=0;k<D.length;k+=2)s+=Math.cos((u*D[k]+v*D[k+1])*f);return s/n;};}],
 ['interferência',R=>{const n=R.int(2,6),S=[];for(let i=0;i<n;i++)S.push([R.range(-1.2,1.2),R.range(-.8,.8),R.range(30,120)]);return(u,v)=>{let s=0;for(const q of S)s+=Math.sin(Math.hypot(u-q[0],v-q[1])*q[2]);return s;};}],
 ['chladni',R=>{const n=R.int(1,9),m=R.int(1,9)+1,a=R.chance(.5)?1:-1,sc=R.range(1,2.6);return(u,v)=>{const x=u*sc*Math.PI,y=v*sc*Math.PI;return -Math.abs(Math.cos(n*x)*Math.cos(m*y)+a*Math.cos(m*x)*Math.cos(n*y));};}],
 ['células',R=>worleyF(R,0)],
 ['rachaduras',R=>worleyF(R,1)],
 ['mandelbrot',R=>{const p=R.pick(MPTS),z=p[2]*R.range(.6,1.3),it=R.int(120,240),rot=R()*TAU,cr=Math.cos(rot),sr=Math.sin(rot);return(u,v)=>fuga((u*cr-v*sr)*z+p[0],(u*sr+v*cr)*z+p[1],it,false);}],
 ['julia',R=>{let c=R.chance(.6)?R.pick(JPTS):(()=>{const a=R()*TAU;return[.7885*Math.cos(a),.7885*Math.sin(a)];})();const z=R.range(.8,1.6),it=R.int(100,220),rot=R()*TAU,cr=Math.cos(rot),sr=Math.sin(rot);
   return(u,v)=>{let x=(u*cr-v*sr)*z,y=(u*sr+v*cr)*z,i=0,x2=x*x,y2=y*y;while(i<it&&x2+y2<64){y=2*x*y+c[1];x=x2-y2+c[0];x2=x*x;y2=y*y;i++;}return i>=it?0:Math.sqrt(i+1-Math.log2(Math.log(x2+y2)/2));};}],
 ['newton',R=>{const n=R.int(3,7),z0=R.range(.8,2);return(u,v)=>{let x=u*z0,y=v*z0,i=0;for(;i<30;i++){let px=1,py=0;for(let k=0;k<n-1;k++){const t=px*x-py*y;py=px*y+py*x;px=t;}const fx=px*x-py*y-1,fy=px*y+py*x,dx=n*px,dy=n*py,dd=dx*dx+dy*dy+1e-12;
     x-=(fx*dx+fy*dy)/dd;y-=(fy*dx-fx*dy)/dd;if(fx*fx+fy*fy<1e-8)break;}const k=Math.round(Math.atan2(y,x)/(TAU/n));return(((k%n)+n)%n)/n+i*.008;};}],
 ['navio em chamas',R=>{const full=R.chance(.4),z=full?1.6:R.range(.03,.09),cx=full?-.4:-1.762,cy=full?-.5:-.028,it=R.int(100,200);return(u,v)=>fuga(u*z+cx,v*z+cy,it,true);}],
 ['lyapunov',R=>{let sq='';const L=R.int(2,9);for(let i=0;i<L;i++)sq+=R.chance(.5)?'A':'B';if(!sq.includes('A'))sq='A'+sq;if(!sq.includes('B'))sq+='B';const a0=R.range(2.4,3.5),b0=R.range(2.4,3.5),w=R.range(.25,.9);
   return(u,v)=>{const a=a0+(u+1)*.5*w,b=b0+(v+1)*.5*w;if(a>4||b>4)return -2;let x=.5,l=0;for(let i=0;i<90;i++){const r=sq[i%sq.length]==='A'?a:b;x=r*x*(1-x);if(i>=20)l+=Math.log(Math.abs(r*(1-2*x))+1e-12);}return Math.max(-2,l/70);};}],
 ['potencial',R=>{const n=R.int(2,7),Q=[];for(let i=0;i<n;i++)Q.push([R.range(-1.4,1.4),R.range(-.9,.9),R.chance(.5)?1:-1]);const k=R.int(2,10);return(u,v)=>{let s=0;for(const q of Q)s+=q[2]*Math.log(Math.hypot(u-q[0],v-q[1])+1e-4);return Math.sin(s*k);};}],
 ['linhas de força',R=>{const n=R.int(2,7),Q=[];for(let i=0;i<n;i++)Q.push([R.range(-1.4,1.4),R.range(-.9,.9),R.chance(.5)?1:-1]);const k=R.int(3,14);return(u,v)=>{let s=0;for(const q of Q)s+=q[2]*Math.atan2(v-q[1],u-q[0]);return Math.sin(s*k);};}],
 ['metabolas',R=>{const n=R.int(4,16),B=[];for(let i=0;i<n;i++)B.push([R.range(-1.5,1.5),R.range(-1,1),R.range(.05,.3)]);return(u,v)=>{let s=0;for(const b of B){const dx=u-b[0],dy=v-b[1];s+=b[2]*b[2]/(dx*dx+dy*dy+1e-4);}return Math.log(s+1e-6);};}],
 ['superforma',R=>{const m=R.int(2,12),n1=R.range(.3,6),n2=R.range(.3,6),n3=R.range(.3,6);return(u,v)=>{const t=Math.atan2(v,u),r=Math.hypot(u,v)+1e-6;const rr=Math.pow(Math.pow(Math.abs(Math.cos(m*t/4)),n2)+Math.pow(Math.abs(Math.sin(m*t/4)),n3),-1/n1);return Math.log(r/(rr+1e-6));};}],
 ['rosácea',R=>{const k=R.pick([2,3,4,5,6,7,8,1.5,2.5,3.5,1.25]),s=R.range(.4,1.4);return(u,v)=>Math.abs(Math.cos(k*Math.atan2(v,u)))-Math.hypot(u,v)*s;}],
 ['espiral',R=>{const arms=R.int(1,12)*(R.chance(.5)?1:-1),k=R.range(1,8);return(u,v)=>Math.sin(Math.atan2(v,u)*arms+Math.log(Math.hypot(u,v)+1e-4)*k*TAU/2);}],
 ['raios',(R,N)=>{const n=R.int(12,90),a=R.range(0,4);return(u,v)=>Math.sin(Math.atan2(v,u)*n+N.fbm(u*2,v*2,3)*a*TAU);}],
 ['xadrez torto',(R,N)=>{const k=R.range(10,40),w=R.range(.05,.4);return(u,v)=>Math.sin((u+w*N(u*2,v*2))*k)*Math.sin((v+w*N(u*2+7,v*2))*k);}],
 ['colmeia',(R,N)=>{const s=R.range(4,20),w=R.chance(.5)?R.range(.05,.3):0;return(u,v)=>hexd(u*s+w*N(u*3,v*3)*s,v*s+w*N(u*3+9,v*3)*s);}],
 ['tecido',(R,N)=>{const k=R.range(8,35),w=R.chance(.5)?R.range(.02,.12):0;return(u,v)=>{const a=(u+w*N(u*2,v*2))*k,b=(v+w*N(u*2+5,v*2))*k,i=Math.floor(a),j=Math.floor(b),th=1-Math.abs(fract(b)-.5)*2,tv=1-Math.abs(fract(a)-.5)*2;return((i+j)&1)?(th>.25?th:tv*.4):(tv>.25?tv:th*.4);};}],
 ['gabor',R=>{const n=R.int(8,30),K=[];for(let i=0;i<n;i++){const a=R()*TAU;K.push([R.range(-1.6,1.6),R.range(-1,1),Math.cos(a),Math.sin(a),R.range(15,60),R.range(.15,.5),R()*TAU]);}return(u,v)=>{let s=0;for(const k of K){const dx=u-k[0],dy=v-k[1];s+=Math.exp(-(dx*dx+dy*dy)/(k[5]*k[5]))*Math.cos((dx*k[2]+dy*k[3])*k[4]+k[6]);}return s;};}],
 ['segmentos',R=>{const n=R.int(5,40),S=[];for(let i=0;i<n;i++){const x=R.range(-1.6,1.6),y=R.range(-1,1),a=R()*TAU,l=R.range(.1,1);S.push([x,y,x+Math.cos(a)*l,y+Math.sin(a)*l]);}
   return(u,v)=>{let m=9;for(const s of S){const dx=s[2]-s[0],dy=s[3]-s[1];let t=((u-s[0])*dx+(v-s[1])*dy)/(dx*dx+dy*dy);t=t<0?0:t>1?1:t;const d=Math.hypot(u-s[0]-t*dx,v-s[1]-t*dy);if(d<m)m=d;}return Math.sqrt(m);};}],
 ['anéis',(R,N)=>{const k=R.range(6,30),a=R.range(.5,4),cx=R.range(-.6,.6),cy=R.range(-.4,.4);return(u,v)=>Math.sin((Math.hypot(u-cx,v-cy)*k+N.fbm(u*2,v*2,3)*a)*TAU);}],
 ['mármore',(R,N)=>{const k=R.range(3,15),a=R.range(3,12),s=R.range(1,4),an=R()*Math.PI;return(u,v)=>Math.sin((u*Math.cos(an)+v*Math.sin(an))*k+N.fbm(u*s,v*s,5)*a);}],
 ['dunas',(R,N)=>{const k=R.range(5,20),a=R.range(.5,3),an=R()*Math.PI,p=R.range(1,4);return(u,v)=>Math.pow(fract((u*Math.cos(an)+v*Math.sin(an))*k+N.fbm(u*1.5,v*1.5,4)*a),p);}],
 ['relevo',(R,N)=>{const s=R.range(1.5,4),o=R.int(4,6),la=R()*TAU,h=R.range(.5,3),ex=.003,lx=Math.cos(la),ly=Math.sin(la);return(u,v)=>{const gx=(N.fbm((u+ex)*s,v*s,o)-N.fbm((u-ex)*s,v*s,o))/(2*ex)*h*.1,gy=(N.fbm(u*s,(v+ex)*s,o)-N.fbm(u*s,(v-ex)*s,o))/(2*ex)*h*.1;return(-gx*lx-gy*ly+.6)/Math.sqrt(gx*gx+gy*gy+1);};}],
 ['cáusticas',R=>{const k=R.range(2,7),t=R()*100,ph=R()*TAU;return(u,v)=>{const px=u*k+ph,py=v*k;let ix=px,iy=py,c=1;for(let n=0;n<5;n++){const tt=t*(1-3.5/(n+1)),nx=px+Math.cos(tt-ix)+Math.sin(tt+iy),ny=py+Math.sin(tt-iy)+Math.cos(tt+ix);ix=nx;iy=ny;c+=1/Math.hypot(px/(Math.sin(ix+tt)/.005),py/(Math.cos(iy+tt)/.005));}c/=5;c=1.17-Math.pow(c,1.4);return Math.pow(Math.abs(c),8);};}],
 ['bits',R=>{const op=R.int(0,5),m=R.int(3,17),sc=R.range(20,160);return(u,v)=>{const X=Math.floor((u+3)*sc),Y=Math.floor((v+3)*sc);let z;
   if(op===0)z=(X^Y)%m;else if(op===1)z=(X&Y)%m;else if(op===2)z=(X|Y)%m;else if(op===3)z=(X*Y)%m;else if(op===4)z=(X*X+Y*Y)%m;else z=((X^Y)*(X+Y))%m;return z/m;};}],
 ['placa zonal',R=>{const k=R.range(60,600),cx=R.range(-.8,.8),cy=R.range(-.5,.5),n=R.int(1,3),C=[[cx,cy]];for(let i=1;i<n;i++)C.push([R.range(-1,1),R.range(-.7,.7)]);return(u,v)=>{let s=0;for(const q of C){const dx=u-q[0],dy=v-q[1];s+=Math.cos(k*(dx*dx+dy*dy));}return s;};}],
 ['seno aninhado',R=>{const a=R.range(2,12),b=R.range(2,12),c=R.range(2,12),d=R.range(-6,6),g=R.range(1,3);return(u,v)=>Math.sin(u*a+g*Math.sin(v*b+g*Math.sin(u*c+v*d)));}],
 ['grade distorcida',(R,N)=>{const k=R.range(6,30),w=R.range(.05,.4),s=R.range(1,3);return(u,v)=>{const a=(u+w*N.fbm(u*s,v*s,3))*k,b=(v+w*N.fbm(u*s+4,v*s-3,3))*k;return Math.hypot(fract(a)-.5,fract(b)-.5);};}]
];
const BAYER=[0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
const MAPAS=[
 ['contínuo',(R)=>{const g=R.range(.5,2),inv=R.chance(.5);return{f:v=>{v=Math.pow(v,g);return inv?1-v:v;}};}],
 ['limiar',(R)=>{const t=R.range(.3,.7),w=R.range(.003,.02),inv=R.chance(.5);return{f:v=>{const r=smooth(t-w,t+w,v);return inv?1-r:r;}};}],
 ['faixas',(R)=>{const n=R.int(3,16),w=R.range(.03,.08);return{f:v=>smooth(.5-w,.5+w,Math.abs(fract(v*n/2)*2-1))};}],
 ['contornos',(R)=>{const n=R.int(6,30),w=R.range(.04,.14);return{f:v=>{const a=fract(v*n),d=Math.min(a,1-a);return 1-smooth(w*.5,w,d);}};}],
 ['posterizar',(R,e)=>{const k=e.mono?2:R.int(3,7),inv=R.chance(.5);return{f:v=>{const q=Math.min(k-1,Math.floor(v*k))/(k-1);return inv?1-q:q;}};}],
 ['pontilhado',(R)=>{const s=R.int(1,3),g=R.range(.7,1.4);return{nitido:1,f:(v,X,Y,px,py)=>Math.pow(v,g)*64>BAYER[((py/s|0)&7)*8+((px/s|0)&7)]?1:0};}],
 ['grão',(R)=>{const sd=R.int(1,1e6),g=R.range(.6,1.6);return{nitido:1,f:(v,X,Y,px,py)=>h2(px,py,sd)<Math.pow(v,g)?1:0};}],
 ['retícula',(R,e)=>{const g=e.S*R.range(.006,.02),a=R()*Math.PI,ca=Math.cos(a),sa=Math.sin(a);return{nitido:1,f:(v,X,Y)=>{const p=(X*ca+Y*sa)/g,q=(-X*sa+Y*ca)/g,dx=(fract(p)-.5)*g,dy=(fract(q)-.5)*g,r=g*.56*Math.sqrt(v);return 1-smooth(r-.7,r+.7,Math.hypot(dx,dy));}};}],
 ['hachura',(R,e)=>{const g=e.S*R.range(.005,.014),a=R()*Math.PI,ca=Math.cos(a),sa=Math.sin(a);return{nitido:1,f:(v,X,Y)=>{const t=Math.abs(fract((X*ca+Y*sa)/g)-.5)*2;return 1-smooth(v-.08,v+.08,t);}};}],
 ['hachura cruzada',(R,e)=>{const g=e.S*R.range(.006,.015),a=R()*Math.PI,D=[0,Math.PI/2,Math.PI/4,-Math.PI/4].map(b=>[Math.cos(a+b),Math.sin(a+b)]),w=.18;return{nitido:1,f:(v,X,Y)=>{let k=0;for(let i=0;i<4;i++){if(v<=(i+.5)/4.5)break;const t=Math.abs(fract((X*D[i][0]+Y*D[i][1])/g)-.5)*2;if(t<w)k=1;}return k;}};}],
 ['listras moduladas',(R,e)=>{const k=TAU/(e.S*R.range(.006,.02)),a=R()*Math.PI,ca=Math.cos(a),sa=Math.sin(a),amp=R.range(3,14);return{nitido:1,f:(v,X,Y)=>smooth(-.25,.25,Math.sin((X*ca+Y*sa)*k+v*amp))};}],
 ['gravura',(R,e)=>{const g=e.S*R.range(.005,.012),a=R()*Math.PI,ca=Math.cos(a),sa=Math.sin(a),amp=R.range(2,8);return{nitido:1,f:(v,X,Y)=>{const t=Math.abs(fract((X*ca+Y*sa)/g+v*amp)-.5)*2;return 1-smooth(v*.9-.06,v*.9+.06,t);}};}]
];
function gerCampo(e,cf,mf){
  const {W,H,S,R,N}=e;const tr=R.chance(.4)?null:R.pick(TRANSF)(R),f=cf(R,N,e),mm=mf(R,e),m=mm.f,o=[0,0],zoom=R.range(.8,1.3),cx=W/2,cy=H/2;
  const raw=(x,y)=>{let u=(x-cx)/S*2*zoom,v=(y-cy)/S*2*zoom;if(tr){tr(u,v,o);u=o[0];v=o[1];}return f(u,v);};
  const smp=[];for(let i=0;i<2500;i++){const z=raw(R()*W,R()*H);if(isFinite(z))smp.push(z);}smp.sort((a,b)=>a-b);
  let lo=smp.length?smp[Math.floor(smp.length*.02)]:0,hi=smp.length?smp[Math.floor(smp.length*.98)]:1;if(!(hi-lo>1e-9))hi=lo+1;const sc=1/(hi-lo);
  return campo(e,(x,y,px,py)=>{let z=raw(x,y);z=isFinite(z)?(z-lo)*sc:0;z=z<0?0:z>1?1:z;return m(z,x,y,px,py);},{nitido:!!mm.nitido});
}
CAMPOS.forEach(cp=>MAPAS.forEach(mp=>def(cp[0]+' · '+mp[0],e=>gerCampo(e,cp[1],mp[1]),'campos',cp[0])));

/* ---------- fractais de chama (cada variação principal é um algoritmo) ---------- */
const VARS=[
 ['senoidal',(x,y,o)=>{o[0]=Math.sin(x);o[1]=Math.sin(y);}],
 ['esférica',(x,y,o)=>{const r=x*x+y*y+1e-9;o[0]=x/r;o[1]=y/r;}],
 ['redemoinho',(x,y,o)=>{const r=x*x+y*y,s=Math.sin(r),c=Math.cos(r);o[0]=x*s-y*c;o[1]=x*c+y*s;}],
 ['ferradura',(x,y,o)=>{const r=Math.hypot(x,y)+1e-9;o[0]=(x-y)*(x+y)/r;o[1]=2*x*y/r;}],
 ['polar',(x,y,o)=>{o[0]=Math.atan2(x,y)/Math.PI;o[1]=Math.hypot(x,y)-1;}],
 ['lenço',(x,y,o)=>{const r=Math.hypot(x,y),t=Math.atan2(x,y);o[0]=r*Math.sin(t+r);o[1]=r*Math.cos(t-r);}],
 ['coração',(x,y,o)=>{const r=Math.hypot(x,y),t=Math.atan2(x,y);o[0]=r*Math.sin(t*r);o[1]=-r*Math.cos(t*r);}],
 ['disco',(x,y,o)=>{const r=Math.hypot(x,y)*Math.PI,t=Math.atan2(x,y)/Math.PI;o[0]=t*Math.sin(r);o[1]=t*Math.cos(r);}],
 ['espiral',(x,y,o)=>{const r=Math.hypot(x,y)+1e-9,t=Math.atan2(x,y);o[0]=(Math.cos(t)+Math.sin(r))/r;o[1]=(Math.sin(t)-Math.cos(r))/r;}],
 ['hiperbólica',(x,y,o)=>{const r=Math.hypot(x,y)+1e-9,t=Math.atan2(x,y);o[0]=Math.sin(t)/r;o[1]=r*Math.cos(t);}],
 ['diamante',(x,y,o)=>{const r=Math.hypot(x,y),t=Math.atan2(x,y);o[0]=Math.sin(t)*Math.cos(r);o[1]=Math.cos(t)*Math.sin(r);}],
 ['ex',(x,y,o)=>{const r=Math.hypot(x,y),t=Math.atan2(x,y),a=Math.sin(t+r),b=Math.cos(t-r),a3=a*a*a,b3=b*b*b;o[0]=r*(a3+b3);o[1]=r*(a3-b3);}],
 ['julia',(x,y,o)=>{const r=Math.sqrt(Math.hypot(x,y)),t=Math.atan2(x,y)/2+(Math.random()<.5?0:Math.PI);o[0]=r*Math.cos(t);o[1]=r*Math.sin(t);}],
 ['dobra',(x,y,o)=>{o[0]=x<0?2*x:x;o[1]=y<0?y/2:y;}],
 ['olho de peixe',(x,y,o)=>{const r=2/(Math.hypot(x,y)+1);o[0]=r*y;o[1]=r*x;}],
 ['exponencial',(x,y,o)=>{const d=Math.exp(x-1);o[0]=d*Math.cos(Math.PI*y);o[1]=d*Math.sin(Math.PI*y);}],
 ['potência',(x,y,o)=>{const r=Math.hypot(x,y),t=Math.atan2(x,y),p=Math.pow(r,Math.sin(t));o[0]=p*Math.cos(t);o[1]=p*Math.sin(t);}],
 ['cosseno',(x,y,o)=>{o[0]=Math.cos(Math.PI*x)*Math.cosh(y);o[1]=-Math.sin(Math.PI*x)*Math.sinh(y);}],
 ['bolha',(x,y,o)=>{const r=4/(x*x+y*y+4);o[0]=r*x;o[1]=r*y;}],
 ['cilindro',(x,y,o)=>{o[0]=Math.sin(x);o[1]=y;}],
 ['tangente',(x,y,o)=>{o[0]=Math.sin(x)/Math.cos(y);o[1]=Math.tan(y);}],
 ['cruz',(x,y,o)=>{const s=Math.sqrt(1/((x*x-y*y)*(x*x-y*y)+1e-9));o[0]=s*x;o[1]=s*y;}],
 ['olho',(x,y,o)=>{const r=2/(Math.hypot(x,y)+1);o[0]=r*x;o[1]=r*y;}],
 ['linear',(x,y,o)=>{o[0]=x;o[1]=y;}]
];
function chama(e,vp){
  const R=e.R,o=[0,0],o2=[0,0];let T,st,bb=null;
  const passo=s=>{const t=T[(R()*T.length)|0];const x=t.a*s.x+t.b*s.y+t.e,y=t.c*s.x+t.d*s.y+t.f;vp(x,y,o);let nx=o[0]*t.w,ny=o[1]*t.w;if(t.v2){t.v2(x,y,o2);nx+=t.w2*o2[0];ny+=t.w2*o2[1];}
    if(!(Math.abs(nx)<1e5&&Math.abs(ny)<1e5)){nx=R()*2-1;ny=R()*2-1;}s.x=nx;s.y=ny;s.c=(s.c+t.cor)*.5;};
  for(let tt=0;tt<30&&!bb;tt++){const n=R.int(2,4);T=[];
    for(let i=0;i<n;i++)T.push({a:R.range(-1.1,1.1),b:R.range(-1.1,1.1),c:R.range(-1.1,1.1),d:R.range(-1.1,1.1),e:R.range(-1,1),f:R.range(-1,1),w:R.range(.6,1),v2:R.chance(.5)?R.pick(VARS)[1]:null,w2:R.range(.1,.5),cor:n>1?i/(n-1):.5});
    st={x:R.range(-1,1),y:R.range(-1,1),c:.5};const a=amostra(passo,st,4000);if(a&&a.cel>380)bb=a.bb;}
  if(!bb){T=[{a:.5,b:0,c:0,d:.5,e:0,f:0,w:1,cor:0},{a:.5,b:0,c:0,d:.5,e:.5,f:0,w:1,cor:.5},{a:.5,b:0,c:0,d:.5,e:.25,f:.43,w:1,cor:1}];vp=VARS[VARS.length-1][1];st={x:.1,y:.1,c:.5};bb=amostra(passo,st,4000).bb;}
  return gerDensidade(e,passo,st,bb);
}
VARS.forEach(v=>def('chama · '+v[0],e=>chama(e,v[1]),'fractais','chama '+v[0]));

/* ---------- jogos do caos ---------- */
const REGRAS=['livre','sem repetir','sem vizinho','sem o seguinte','regra dupla'];
const FATOR={3:.5,4:.667,5:.618,6:.667,7:.692,8:.707};
function caos(e,n,rg){
  const R=e.R,rot=R()*TAU,centro=R.chance(.25),nv=n+(centro?1:0),V=[];
  for(let i=0;i<n;i++)V.push([Math.cos(rot+i*TAU/n),Math.sin(rot+i*TAU/n)]);if(centro)V.push([0,0]);
  let f=rg===0?FATOR[n]*R.range(.97,1.02):(R.chance(.6)?.5:R.range(.42,.62));
  const passo=s=>{let k=0;for(let t=0;t<30;t++){k=(R()*nv)|0;if(k>=n||s.l1<0||s.l1>=n)break;const d=(k-s.l1+n)%n;let ok=true;
      if(rg===1)ok=d!==0;else if(rg===2)ok=d!==1&&d!==n-1;else if(rg===3)ok=d!==1;else if(rg===4)ok=!(s.l1===s.l2&&(d===1||d===n-1));if(ok)break;}
    s.x+=(V[k][0]-s.x)*f;s.y+=(V[k][1]-s.y)*f;s.l2=s.l1;s.l1=k;s.c=nv>1?k/(nv-1):.5;};
  let st={x:.1,y:.1,c:.5,l1:-1,l2:-1},a=amostra(passo,st,3000);
  for(let t=0;t<12&&!(a&&a.cel>260);t++){if(t>3)rg=(rg+1)%REGRAS.length;f=t>6?FATOR[n]:R.range(.4,.7);st={x:.1,y:.1,c:.5,l1:-1,l2:-1};a=amostra(passo,st,3000);}
  return gerDensidade(e,passo,st,a?a.bb:[-1,1,-1,1],R.range(1.2,2.4));
}
for(let n=3;n<=8;n++)REGRAS.forEach((r,i)=>def('caos · '+n+' vértices · '+r,e=>caos(e,n,i),'fractais','caos '+n));

/* ---------- IFS ---------- */
function ifs(e,fixo){
  const R=e.R;let M,st,bb=null;const passo=s=>{let r=R(),m=M[M.length-1];for(const q of M){if(r<q.p){m=q;break;}r-=q.p;}const x=m.a*s.x+m.b*s.y+m.e,y=m.c*s.x+m.d*s.y+m.f;s.x=x;s.y=y;s.c=(s.c+m.cor)*.5;};
  for(let t=0;t<40&&!bb;t++){
    if(fixo){M=[[0,0,0,.16,0,0,.01],[.85,.04,-.04,.85,0,1.6,.85],[.2,-.26,.23,.22,0,1.6,.07],[-.15,.28,.26,.24,0,.44,.07]].map((q,i)=>({a:q[0]*R.range(.97,1.03),b:q[1]+R.range(-.03,.03),c:q[2]+R.range(-.03,.03),d:q[3],e:q[4],f:q[5],p:q[6],cor:i/3}));}
    else{const n=R.int(2,5);M=[];let tot=0;for(let i=0;i<n;i++){let a=R.range(-1,1),b=R.range(-1,1),c=R.range(-1,1),d=R.range(-1,1);const det=Math.abs(a*d-b*c),nr=Math.sqrt(a*a+b*b+c*c+d*d);if(nr>1.2){const k=1.2/nr;a*=k;b*=k;c*=k;d*=k;}
      const p=Math.abs(a*d-b*c)+.03;tot+=p;M.push({a,b,c,d,e:R.range(-1,1),f:R.range(-1,1),p,cor:n>1?i/(n-1):.5});}M.forEach(q=>q.p/=tot);}
    st={x:0,y:0,c:.5};const a=amostra(passo,st,4000);if(a&&(fixo||a.cel>420))bb=a.bb;}
  if(!bb)bb=[-1,1,-1,1];return gerDensidade(e,passo,st,bb);
}
def('IFS aleatório',e=>ifs(e,false),'fractais','ifs');
def('IFS · samambaia',e=>ifs(e,true),'fractais','samambaia');

/* ---------- L-sistemas ---------- */
const LSIS=[
 ['planta',{ax:'X',r:{X:'F+[[X]-X]-F[-FX]+X',F:'FF'},a:25,it:[5,6]}],
 ['arbusto',{ax:'F',r:{F:'FF+[+F-F-F]-[-F+F+F]'},a:22.5,it:[4,4]}],
 ['erva',{ax:'F',r:{F:'F[+F]F[-F][F]'},a:20,it:[5,5]}],
 ['alga',{ax:'X',r:{X:'F[+X][-X]FX',F:'FF'},a:25.7,it:[6,7]}],
 ['dragão',{ax:'FX',r:{X:'X+YF+',Y:'-FX-Y'},a:90,it:[11,14]}],
 ['floco de Koch',{ax:'F--F--F',r:{F:'F+F--F+F'},a:60,it:[4,5]}],
 ['ilha quadrática',{ax:'F+F+F+F',r:{F:'F+F-F-FF+F+F-F'},a:90,it:[3,3]}],
 ['sierpinski',{ax:'A',r:{A:'B-A-B',B:'A+B+A'},a:60,it:[6,8]}],
 ['hilbert',{ax:'A',r:{A:'+BF-AFA-FB+',B:'-AF+BFB+FA-'},a:90,it:[5,7]}],
 ['gosper',{ax:'A',r:{A:'A-B--B+A++AA+B-',B:'+A-BB--B-A++A+B'},a:60,it:[4,4]}],
 ['peano',{ax:'X',r:{X:'XFYFX+F+YFXFY-F-XFYFX',Y:'YFXFY-F-XFYFX+F+YFXFY'},a:90,it:[3,4]}],
 ['cristal',{ax:'F+F+F+F',r:{F:'FF+F++F+F'},a:90,it:[4,4]}],
 ['tapete',{ax:'F+F+F+F',r:{F:'F+F-F-FFF+F+F-F'},a:90,it:[3,3]}],
 ['lévy',{ax:'F',r:{F:'+F--F+'},a:45,it:[11,14]}],
 ['pentaplexidade',{ax:'F++F++F++F++F',r:{F:'F++F++F|F-F++F'},a:36,it:[3,4]}],
 ['mosaico de Koch',{ax:'F+F+F+F',r:{F:'F+f-FF+F+FF+Ff+FF-f+FF-F-FF-Ff-FFF',f:'ffffff'},a:90,it:[2,2]}]
];
function lsys(e,g){
  const {c,W,H,S,R}=e;let s=g.ax;const it=R.int(g.it[0],g.it[1]);
  for(let i=0;i<it;i++){let t='';for(let k=0;k<s.length;k++){const ch=s[k],r=g.r[ch];t+=r!==undefined?r:ch;}s=t;if(s.length>250000)break;}
  if(s.length>400000)s=s.slice(0,400000);
  const ang=(g.a+(R.chance(.3)?R.range(-3,3):0))*Math.PI/180,jit=R.chance(.25)?R.range(.02,.15):0;
  let x=0,y=0,a=-Math.PI/2;const pil=[],pts=[];let pen=false;
  for(let k=0;k<s.length;k++){const ch=s[k];
    if(ch==='F'||ch==='A'||ch==='B'||ch==='G'){const aa=a+(jit?R.range(-jit,jit):0),nx=x+Math.cos(aa),ny=y+Math.sin(aa);if(!pen){pts.push(NaN,NaN,x,y);pen=true;}pts.push(nx,ny);x=nx;y=ny;}
    else if(ch==='f'){x+=Math.cos(a);y+=Math.sin(a);pen=false;}
    else if(ch==='+')a+=ang;else if(ch==='-')a-=ang;else if(ch==='|')a+=Math.PI;
    else if(ch==='[')pil.push(x,y,a);else if(ch===']'){a=pil.pop();y=pil.pop();x=pil.pop();pen=false;}}
  const P=Float32Array.from(pts);const esc=ajusta(P,W,H,R.range(.85,1.05));
  return once(()=>{c.lineCap='round';c.lineJoin='round';c.lineWidth=Math.max(.7,Math.min(S*.006,esc*R.range(.15,.45)));tracoGrad(c,e,P,40);});
}
LSIS.forEach(l=>def('L-sistema · '+l[0],e=>lsys(e,l[1]),'fractais','L '+l[0]));
def('L-sistema · gramática aleatória',e=>{const R=e.R;let rule='',dep=0;const L=R.int(5,14);
  for(let i=0;i<L;i++){const r=R();if(r<.45)rule+='F';else if(r<.65)rule+='+';else if(r<.85)rule+='-';else if(r<.93&&dep<3){rule+='[';dep++;}else if(dep>0){rule+=']';dep--;}else rule+='F';}
  while(dep-->0)rule+=']';if((rule.match(/F/g)||[]).length<2)rule+='F+F';
  return lsys(e,{ax:R.pick(['F','F+F+F+F','F++F++F','F-F-F']),r:{F:rule},a:R.pick([15,20,22.5,25,30,36,45,60,72,90,120]),it:[3,9]});},'fractais','L aleatório');

/* ===================== GERADORES DE TRAÇO E FORMA ===================== */
def('fluxo',e=>{
  const {c,W,H,S,R,N}=e;
  const f=R.range(.7,3.2)/S,curl=R.range(.8,3.5),mode=R.int(0,2),q=R.pick([4,6,8,12]);
  const count=Math.floor(R.range(900,3000)*(W*H)/(S*S));
  const sl=S*R.range(.0015,.0035),maxSteps=R.int(70,260),nc=e.cols.length,porRegiao=R.chance(.6),fr=f*R.range(.2,.5);
  const px=new Float32Array(count),py=new Float32Array(count),alive=new Uint8Array(count).fill(1),grupos=e.cols.map(()=>[]);
  for(let i=0;i<count;i++){px[i]=R()*W;py[i]=R()*H;let ci=porRegiao?Math.floor((N(px[i]*fr+31,py[i]*fr-17)*.7+.5)*nc):R.int(0,nc-1);ci=ci<0?0:ci>=nc?nc-1:ci;grupos[ci].push(i);}
  const lw=Math.max(1,S*R.range(.0006,.0022));let s=0;
  return {step(dl){
    c.lineWidth=lw;c.lineCap='round';
    while(s<maxSteps&&performance.now()<dl){
      for(let g=0;g<nc;g++){c.strokeStyle=e.cols[g];c.beginPath();
        for(const i of grupos[g]){if(!alive[i])continue;const x=px[i],y=py[i];
          let a=(mode===2?N.fbm(x*f,y*f,3)*1.6:N(x*f,y*f))*Math.PI*curl;
          if(mode===1){const k=TAU/q;a=Math.round(a/k)*k;}
          const nx=x+Math.cos(a)*sl,ny=y+Math.sin(a)*sl;c.moveTo(x,y);c.lineTo(nx,ny);px[i]=nx;py[i]=ny;
          if(nx<-20||ny<-20||nx>W+20||ny>H+20)alive[i]=0;}
        c.stroke();}
      s++;}
    return s>=maxSteps;}};
});

def('atrator',e=>{
  const R=e.R;let type=R.int(0,2),a,b,cc,d;
  const passo=s=>{let x,y;const X=s.x,Y=s.y;if(type===0){x=Math.sin(a*Y)+cc*Math.cos(a*X);y=Math.sin(b*X)+d*Math.cos(b*Y);}else if(type===1){x=Math.sin(a*Y)-Math.cos(b*X);y=Math.sin(cc*X)-Math.cos(d*Y);}else{x=d*Math.sin(a*X)-Math.sin(b*Y);y=cc*Math.cos(a*X)+Math.cos(b*Y);}s.c=(s.c*.9+.1*(Math.atan2(y-Y,x-X)/TAU+.5));s.x=x;s.y=y;};
  let st,bb=null;
  for(let t=0;t<80&&!bb;t++){a=R.range(-3,3);b=R.range(-3,3);cc=R.range(-2,2);d=R.range(-2,2);st={x:R.range(-.5,.5),y:R.range(-.5,.5),c:.5};const q=amostra(passo,st,4000);if(q&&q.cel>520)bb=q.bb;}
  if(!bb){type=0;a=-1.4;b=1.6;cc=1;d=.7;st={x:.1,y:.1,c:.5};bb=amostra(passo,st,4000).bb;}
  return gerDensidade(e,passo,st,bb);
},'fractais','atrator');

def('reação',e=>{
  const {c,W,H,S,R}=e;const cs=S/R.range(105,160),gw=Math.ceil(W/cs),gh=Math.ceil(H/cs),n=gw*gh;
  let A=new Float32Array(n).fill(1),B=new Float32Array(n),A2=new Float32Array(n),B2=new Float32Array(n);
  const P=R.pick([[.0545,.062],[.0367,.0649],[.029,.057],[.078,.061],[.039,.058],[.026,.051],[.042,.059]]),f=P[0],k=P[1];
  const ns=R.int(18,70);
  for(let s=0;s<ns;s++){const cx=R.int(0,gw-1),cy=R.int(0,gh-1),r=R.int(2,6),sq=R.chance(.5);
    for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){if(!sq&&x*x+y*y>r*r)continue;const i=((cy+y+gh)%gh)*gw+((cx+x+gw)%gw);B[i]=1;A[i]=.5;}}
  for(let i=0;i<n;i++)if(R()<.003)B[i]=1;
  const cv=document.createElement('canvas');cv.width=gw;cv.height=gh;const cx2=cv.getContext('2d'),img=cx2.createImageData(gw,gh),d32=new Uint32Array(img.data.buffer);
  const L=e.lut,maxIt=R.int(5000,8000),suave=!e.mono&&R.chance(.5);let it=0;
  const iter=()=>{
    for(let y=0;y<gh;y++){const ym=((y-1+gh)%gh)*gw,y0=y*gw,yp=((y+1)%gh)*gw;
      for(let x=0;x<gw;x++){const xm=x===0?gw-1:x-1,xp=x===gw-1?0:x+1,i=y0+x,a=A[i],b=B[i];
        const la=.2*(A[y0+xm]+A[y0+xp]+A[ym+x]+A[yp+x])+.05*(A[ym+xm]+A[ym+xp]+A[yp+xm]+A[yp+xp])-a;
        const lb=.2*(B[y0+xm]+B[y0+xp]+B[ym+x]+B[yp+x])+.05*(B[ym+xm]+B[ym+xp]+B[yp+xm]+B[yp+xp])-b;
        const abb=a*b*b;A2[i]=a+la-abb+f*(1-a);B2[i]=b+.5*lb+abb-(k+f)*b;}}
    let t=A;A=A2;A2=t;t=B;B=B2;B2=t;it++;};
  const render=()=>{for(let i=0;i<n;i++){const t=A[i]-B[i];const v=suave?1-smooth(-.05,.95,t):1-smooth(.2,.6,t);d32[i]=L[(v*255)|0];}
    cx2.putImageData(img,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(cv,0,0,gw*cs,gh*cs);};
  return {step(dl){do{iter();}while(it<maxIt&&performance.now()<dl);if(it>=maxIt){render();return true;}return false;},forcar:render};
},'campos','reação-difusão');

def('truchet',e=>{
  const {c,W,H,S,R,N}=e;const t=S/R.int(5,26),mode=R.int(0,3),lw=t*R.range(.07,.32),nc=e.cols.length,porRegiao=R.chance(.5),fr=R.range(.6,2)/S;
  return once(()=>{
    c.lineWidth=lw;c.lineCap=mode===1?'square':'butt';
    const cols=Math.ceil(W/t)+1,rows=Math.ceil(H/t)+1,ox=(W-cols*t)/2,oy=(H-rows*t)/2,hh=t/2,P=e.cols.map(()=>new Path2D());
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=ox+i*t,y=oy+j*t,r=R()<.5;
      let ci=porRegiao?Math.floor((N(x*fr,y*fr)*.7+.5)*nc):R.int(0,nc-1);ci=ci<0?0:ci>=nc?nc-1:ci;const p=P[ci];
      if(mode===0){if(r){p.moveTo(x+hh,y);p.arc(x,y,hh,0,Math.PI/2);p.moveTo(x+hh,y+t);p.arc(x+t,y+t,hh,Math.PI,Math.PI*1.5);}
        else{p.moveTo(x+t,y+hh);p.arc(x+t,y,hh,Math.PI/2,Math.PI);p.moveTo(x,y+hh);p.arc(x,y+t,hh,-Math.PI/2,0);}}
      else if(mode===1){if(r){p.moveTo(x,y);p.lineTo(x+t,y+t);}else{p.moveTo(x+t,y);p.lineTo(x,y+t);}}
      else{const q=R.int(0,3),Q=[[x,y],[x+t,y],[x+t,y+t],[x,y+t]];
        if(mode===2){p.moveTo(Q[q][0],Q[q][1]);p.lineTo(Q[(q+1)%4][0],Q[(q+1)%4][1]);p.lineTo(Q[(q+3)%4][0],Q[(q+3)%4][1]);p.closePath();}
        else{p.moveTo(Q[q][0],Q[q][1]);p.arc(Q[q][0],Q[q][1],t,q*Math.PI/2,q*Math.PI/2+Math.PI/2);p.closePath();}}
    }
    P.forEach((p,i)=>{if(mode<2){c.strokeStyle=e.cols[i];c.stroke(p);}else{c.fillStyle=e.cols[i];c.fill(p);}});
  });
},'traços','ladrilhos');

def('subdivisão',e=>{
  const {c,W,H,S,R}=e;const minS=S*R.range(.03,.09),maxD=R.int(5,12),bw=Math.max(1,S*R.range(.002,.01)),sp=Math.max(3,S*R.range(.005,.014));
  const L=[];
  const split=(x,y,w,h,d)=>{
    if(d>=maxD||(w<minS*2&&h<minS*2)||(d>1&&R()<.15)){L.push([x,y,w,h]);return;}
    let v=w>h?R()<.85:R()<.15;if(w<minS*2)v=false;if(h<minS*2)v=true;
    if(v){const r=w*R.range(.25,.75);split(x,y,r,h,d+1);split(x+r,y,w-r,h,d+1);}
    else{const r=h*R.range(.25,.75);split(x,y,w,r,d+1);split(x,y+r,w,h-r,d+1);}};
  split(0,0,W,H,0);
  const angs=[0,Math.PI/4,Math.PI/2,-Math.PI/4];
  return once(()=>{
    c.lineWidth=Math.max(1,sp*.35);
    for(const [x,y,w,h] of L){
      c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
      const k=R.int(0,10),col=e.pick(),col2=e.mono?e.paper:e.pick();c.fillStyle=col;c.strokeStyle=col;
      if(k===0||k===9||k===10)c.fillRect(x,y,w,h);
      else if(k===2||k===3){if(!e.mono&&R.chance(.4)){c.fillStyle=col2;c.fillRect(x,y,w,h);}hatch(c,x,y,w,h,R.pick(angs),sp);}
      else if(k===4){const a=R.pick(angs);hatch(c,x,y,w,h,a,sp*1.3);if(!e.mono)c.strokeStyle=col2;hatch(c,x,y,w,h,a+Math.PI/2,sp*1.3);}
      else if(k===5){const g=sp*1.7,r=g*.28;c.beginPath();for(let yy=y+g/2;yy<y+h;yy+=g)for(let xx=x+g/2;xx<x+w;xx+=g){c.moveTo(xx+r,yy);c.arc(xx,yy,r,0,TAU);}c.fill();}
      else if(k===6){c.beginPath();for(let i=sp;i<Math.min(w,h)/2;i+=sp*1.2)c.rect(x+i,y+i,w-2*i,h-2*i);c.stroke();}
      else if(k===7){c.fillStyle=col2;c.fillRect(x,y,w,h);c.fillStyle=col;c.beginPath();c.arc(x+w/2,y+h/2,Math.min(w,h)*.42,0,TAU);c.fill();}
      else if(k===8){c.fillStyle=col2;c.fillRect(x,y,w,h);c.fillStyle=col;c.beginPath();if(R()<.5){c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x,y+h);}else{c.moveTo(x+w,y);c.lineTo(x+w,y+h);c.lineTo(x,y+h);}c.fill();}
      c.restore();}
    c.strokeStyle=e.ink;c.lineWidth=bw;c.beginPath();for(const [x,y,w,h] of L)c.rect(x,y,w,h);c.stroke();
  });
},'traços','subdivisão');

def('moiré',e=>{
  const {c,W,H,S,R}=e;const mode=R.int(0,2),d=Math.max(3,S*R.range(.004,.011)),lw=d*R.range(.3,.55),D=Math.hypot(W,H);
  const circles=(cx,cy)=>{c.strokeStyle=e.pick();c.beginPath();for(let r=d;r<D*1.2;r+=d){c.moveTo(cx+r,cy);c.arc(cx,cy,r,0,TAU);}c.stroke();};
  const linhas=a=>{c.strokeStyle=e.pick();hatch(c,0,0,W,H,a,d*R.range(.95,1.05));};
  return once(()=>{c.lineWidth=lw;c.globalCompositeOperation=modoMistura(e);
    if(mode===0){const n=R.int(2,3);for(let i=0;i<n;i++)circles(W/2+R.range(-.18,.18)*S,H/2+R.range(-.18,.18)*S);}
    else if(mode===1){const a=R()*Math.PI,n=R.int(2,3);for(let i=0;i<n;i++)linhas(a+R.range(-.1,.1));}
    else{circles(W*R.range(.2,.8),H*R.range(.2,.8));linhas(R()*Math.PI);}
    c.globalCompositeOperation='source-over';});
},'traços','moiré');

def('topografia',e=>{
  const {c,W,H,S,R,N}=e;const st=S/R.range(110,190),f=R.range(1.2,3.6)/S,wp=R.chance(.5)?R.range(.4,1.5):0;
  const gw=Math.ceil(W/st)+1,gh=Math.ceil(H/st)+1,V=new Float32Array(gw*gh);let mn=1e9,mx=-1e9;
  for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const x=i*st*f,y=j*st*f;let v;
    if(wp){const qx=N.fbm(x,y,3),qy=N.fbm(x+5.2,y+1.3,3);v=N.fbm(x+wp*qx,y+wp*qy,4);}else v=N.fbm(x,y,5);
    V[j*gw+i]=v;if(v<mn)mn=v;if(v>mx)mx=v;}
  for(let i=0;i<V.length;i++)V[i]=(V[i]-mn)/(mx-mn||1);
  const lv=R.int(14,48),lw=Math.max(1,S*R.range(.0008,.0022)),every=R.pick([4,5,0]);let l=0;
  const T={1:[[3,2]],2:[[2,1]],3:[[3,1]],4:[[0,1]],5:[[0,1],[3,2]],6:[[0,2]],7:[[0,3]],8:[[0,3]],9:[[0,2]],10:[[0,3],[2,1]],11:[[0,1]],12:[[3,1]],13:[[2,1]],14:[[3,2]]};
  return {step(dl){
    c.lineCap='round';
    while(l<lv&&performance.now()<dl){const t=(l+.5)/lv;c.strokeStyle=e.at(t);c.lineWidth=(every&&l%every===0)?lw*2.6:lw;c.beginPath();
      for(let j=0;j<gh-1;j++)for(let i=0;i<gw-1;i++){
        const a=V[j*gw+i],b=V[j*gw+i+1],cc=V[(j+1)*gw+i+1],d=V[(j+1)*gw+i];
        const k=(a>t?8:0)|(b>t?4:0)|(cc>t?2:0)|(d>t?1:0);if(k===0||k===15)continue;const x0=i*st,y0=j*st;
        const pt=ed=>ed===0?[x0+st*(t-a)/(b-a),y0]:ed===1?[x0+st,y0+st*(t-b)/(cc-b)]:ed===2?[x0+st*(t-d)/(cc-d),y0+st]:[x0,y0+st*(t-a)/(d-a)];
        for(const pr of T[k]){const P=pt(pr[0]),Q=pt(pr[1]);c.moveTo(P[0],P[1]);c.lineTo(Q[0],Q[1]);}}
      c.stroke();l++;}
    return l>=lv;}};
},'traços','topografia');

def('ondas',e=>{
  const {c,W,H,S,R,N}=e;const rows=R.int(36,110),sp=H/rows,A=sp*R.range(2.5,9),xs=Math.max(2,W/R.int(140,320));
  const cx=W*R.range(.25,.75),sg=W*R.range(.12,.4),base=R.range(.02,.25),f=R.range(1.5,5)/W,pw=R.range(1.2,3.5),fy=R.range(.08,.4);
  const lw=Math.max(1,S*R.range(.0012,.003)),cheio=R.chance(.35);
  return once(()=>{c.lineWidth=lw;c.lineJoin='round';
    for(let j=0;j<rows+3;j++){const y0=(j+.5)*sp,pts=[],cor=e.at(j/(rows+2));
      for(let x=-xs;x<=W+xs;x+=xs){const en=base+(1-base)*Math.exp(-(((x-cx)/sg)**2));let v=N.fbm(x*f,j*fy,4)*.5+.5;v=Math.pow(Math.max(0,v),pw)*2;pts.push(x,y0-A*en*v);}
      c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
      c.lineTo(W+xs,H+50);c.lineTo(-xs,H+50);c.closePath();c.fillStyle=cheio?cor:e.paper;c.fill();
      c.strokeStyle=cheio?e.paper:cor;c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.stroke();}});
},'traços','ondas');

def('círculos',e=>{
  const {c,W,H,S,R}=e;const maxR=S*R.range(.05,.22),minR=Math.max(1.5,S*R.range(.003,.008)),gap=S*R.range(.001,.006);
  const style=R.int(0,4),lw=Math.max(1,S*R.range(.0015,.004)),MX=5000;
  const xs=new Float32Array(MX),ys=new Float32Array(MX),rs=new Float32Array(MX);let n=0,fails=0;
  const draw=(x,y,r)=>{const s=style===4?R.int(0,3):style,col=e.pick();c.fillStyle=col;c.strokeStyle=col;c.lineWidth=lw;
    if(s===0){c.beginPath();c.arc(x,y,r,0,TAU);c.fill();}
    else if(s===1){c.beginPath();c.arc(x,y,Math.max(.5,r-lw/2),0,TAU);c.stroke();}
    else if(s===2){const st=Math.max(lw*2.2,r/R.int(2,7));let alt=0;for(let q=r-lw/2;q>0;q-=st){c.strokeStyle=alt++%2?col:e.pick();c.beginPath();c.arc(x,y,q,0,TAU);c.stroke();}}
    else{const a=R()*TAU;c.beginPath();c.arc(x,y,r,a,a+Math.PI);c.closePath();c.fill();c.strokeStyle=e.pick();c.beginPath();c.arc(x,y,Math.max(.5,r-lw/2),0,TAU);c.stroke();}};
  return {step(dl){
    while(fails<2500&&n<MX&&performance.now()<dl){
      for(let k=0;k<50&&n<MX;k++){const x=R()*W,y=R()*H;let d=1e9;
        for(let i=0;i<n;i++){const dx=x-xs[i],dy=y-ys[i],dd=Math.sqrt(dx*dx+dy*dy)-rs[i];if(dd<d){d=dd;if(d<minR+gap)break;}}
        const r=Math.min(d-gap,maxR*(.12+.88*Math.pow(R(),1.6)));
        if(r<minR){fails++;continue;}fails=0;xs[n]=x;ys[n]=y;rs[n]=r;n++;draw(x,y,r);}}
    return fails>=2500||n>=MX;}};
},'traços','círculos');

def('autômato',e=>{
  const {c,W,H,S,R}=e;const RULES=[30,45,73,75,86,89,90,101,105,110,124,126,135,137,149,150,169,182,193,225];
  const cs=Math.max(2,Math.round(S*R.range(.0025,.009))),cols=Math.ceil(W/cs),rows=Math.ceil(H/cs);
  let rule,row,nxt=new Uint8Array(cols);
  for(let t=0;t<30;t++){rule=R.pick(RULES);row=new Uint8Array(cols);
    if(2*rows>=cols&&R.chance(.35))row[cols>>1]=1;else{const p=R.range(.15,.6);for(let i=0;i<cols;i++)row[i]=R()<p?1:0;}
    let a=Uint8Array.from(row),b=new Uint8Array(cols),on=0,tot=0;
    for(let r=0;r<rows;r++){for(let i=0;i<cols;i++){on+=a[i];b[i]=(rule>>((a[i===0?cols-1:i-1]<<2)|(a[i]<<1)|a[i===cols-1?0:i+1]))&1;}tot+=cols;const q=a;a=b;b=q;}
    const fr=on/tot;if(fr>.12&&fr<.88)break;}
  const porRun=R.chance(.45);
  return once(()=>{
    for(let r=0;r<rows;r++){
      if(!porRun){c.fillStyle=e.at(r/rows);c.beginPath();}
      let i=0;while(i<cols){if(row[i]){let j=i;while(j<cols&&row[j])j++;
        if(porRun){c.fillStyle=e.cols[(j-i)%e.cols.length];c.fillRect(i*cs,r*cs,(j-i)*cs,cs);}else c.rect(i*cs,r*cs,(j-i)*cs,cs);i=j;}else i++;}
      if(!porRun)c.fill();
      for(let i=0;i<cols;i++){const l=row[i===0?cols-1:i-1],m=row[i],rr=row[i===cols-1?0:i+1];nxt[i]=(rule>>((l<<2)|(m<<1)|rr))&1;}
      const t=row;row=nxt;nxt=t;}});
},'traços','autômato');

def('mancha',e=>{
  const {W,H,S,R,N}=e;const f=R.range(2.2,5.5)/S,cx=W/2,cy=H/2,sym4=R.chance(.25),th=R.range(-.08,.1),ed=R.range(.006,.03),wp=R.range(1.5,3.5);
  const sx=W*R.range(.38,.52),sy=H*R.range(.38,.52),camadas=!e.mono&&R.chance(.6);
  return campo(e,(x,y)=>{const u=Math.abs(x-cx)*f,v=(sym4?Math.abs(y-cy):y-cy)*f;
    const qx=N.fbm(u,v,3),qy=N.fbm(u+5.2,v+1.3,3),n=N.fbm(u+wp*qx,v+wp*qy,4);
    const dx=(x-cx)/sx,dy=(y-cy)/sy,fall=Math.sqrt(dx*dx+dy*dy),val=n+.38-fall*.5-th;
    if(camadas){const k=Math.floor((val+.1)*7);return k<=0?smooth(-ed,ed,val)*.25:Math.min(1,.25+k*.15);}
    return smooth(-ed,ed,val);});
},'campos','mancha');

def('vitral',e=>{
  const {W,H,S,R}=e;const cs=S/R.range(4,28),mode=R.int(0,3),w=R.range(.02,.1),jit=R.range(.65,1),rings=R.int(3,9);
  const gc=Math.ceil(W/cs)+3,gr=Math.ceil(H/cs)+3,FX=new Float32Array(gc*gr),FY=new Float32Array(gc*gr),ID=new Float32Array(gc*gr);
  for(let j=0;j<gr;j++)for(let i=0;i<gc;i++){const q=j*gc+i;FX[q]=i-1+.5+(R()-.5)*jit;FY[q]=j-1+.5+(R()-.5)*jit;ID[q]=R();}
  return campo(e,(x,y)=>{const gx=x/cs,gy=y/cs,ix=Math.floor(gx)+1,iy=Math.floor(gy)+1;let f1=9,f2=9,id=0;
    for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){const q=j*gc+i,dx=FX[q]-gx,dy=FY[q]-gy,d=dx*dx+dy*dy;if(d<f1){f2=f1;f1=d;id=ID[q];}else if(d<f2)f2=d;}
    f1=Math.sqrt(f1);f2=Math.sqrt(f2);const cr=1-smooth(0,w,f2-f1);
    if(mode===0)return e.mono?cr:Math.max(cr,id*.55);
    if(mode===1)return e.mono?(id<.45?1-cr:cr):(cr>.5?0:.15+id*.85);
    if(mode===2)return id<.45?1-cr:cr;
    return Math.max(cr,smooth(-.25,.25,Math.sin(f1*TAU*rings*.5))*(e.mono?1:.35+id*.65));});
},'campos','vitral');

def('op-art',e=>{
  const {W,H,S,R,N}=e;const mode=R.int(0,3),per=S*R.range(.012,.04),k=TAU/per,th=R()*Math.PI,ct=Math.cos(th),st=Math.sin(th);
  const nb=R.int(1,4),bx=[],by=[],br=[],ba=[];for(let i=0;i<nb;i++){bx.push(R()*W);by.push(R()*H);br.push(S*R.range(.15,.5));ba.push(R.range(-1,1)*R.range(4,14));}
  const f=R.range(.5,2)/S,amp=R.range(2,9),cx=W*R.range(.3,.7),cy=H*R.range(.3,.7),rays=R.int(24,120),tw=R.range(-6,6),fc=R.range(.3,1.2)/S;
  const bump=(x,y)=>{let s=0;for(let i=0;i<nb;i++){const dx=x-bx[i],dy=y-by[i];s+=ba[i]*Math.exp(-(dx*dx+dy*dy)/(br[i]*br[i]));}return s;};
  return campo(e,(x,y)=>{let v;
    if(mode===0)v=Math.sin((x*ct+y*st)*k+bump(x,y));
    else if(mode===1){const dx=x-cx,dy=y-cy;v=Math.sin(Math.sqrt(dx*dx+dy*dy)*k+N.fbm(x*f,y*f,3)*amp);}
    else if(mode===2){let X=x,Y=y;for(let i=0;i<nb;i++){const dx=x-bx[i],dy=y-by[i],g=Math.exp(-(dx*dx+dy*dy)/(br[i]*br[i]))*ba[i]*.04;X-=dx*g;Y-=dy*g;}v=Math.sin(X*k*.5)*Math.sin(Y*k*.5);}
    else{const dx=x-cx,dy=y-cy;v=Math.sin(Math.atan2(dy,dx)*rays+N.fbm(x*f,y*f,3)*amp*.6+Math.log(1+Math.sqrt(dx*dx+dy*dy)/S*8)*tw);}
    const tom=e.mono?1:Math.min(1,Math.max(.2,.35+.65*(N(x*fc+40,y*fc-12)*.7+.5)));
    return smooth(-.22,.22,v)*tom;},{maxPx:900000});
},'campos','op-art');

def('pontos',e=>{
  const {c,W,H,S,R,N}=e;const f=R.range(.8,3)/S,g=R.range(.8,2.2),mode=R.int(0,1),ord=e.P.ord.map(css),no=ord.length;
  const D=(x,y)=>{const v=N.fbm(x*f,y*f,4)*1.5+.5;return Math.pow(v<0?0:v>1?1:v,g);};
  const idx=d=>Math.min(no-1,Math.floor(d*no));
  if(mode===1){const gs=S/R.range(35,110),a=R()*Math.PI,ca=Math.cos(a),sa=Math.sin(a),Lh=Math.hypot(W,H)/2+gs;
    return once(()=>{const P=ord.map(()=>new Path2D());
      for(let v=-Lh;v<=Lh;v+=gs)for(let u=-Lh;u<=Lh;u+=gs){const x=W/2+u*ca-v*sa,y=H/2+u*sa+v*ca;if(x<-gs||y<-gs||x>W+gs||y>H+gs)continue;const d=D(x,y),r=gs*.56*Math.sqrt(d);if(r<.3)continue;const p=P[idx(d)];p.moveTo(x+r,y);p.arc(x,y,r,0,TAU);}
      P.forEach((p,i)=>{c.fillStyle=ord[i];c.fill(p);});});}
  const r=Math.max(.8,S*R.range(.0012,.0035)),total=Math.min(500000,W*H/(r*r)*R.range(.1,.3));let n=0;
  return {step(dl){
    while(n<total&&performance.now()<dl){const P=ord.map(()=>new Path2D());for(let k=0;k<3000;k++){const x=R()*W,y=R()*H;n++;const d=D(x,y);if(R()>d)continue;const p=P[idx(d)];p.moveTo(x+r,y);p.arc(x,y,r,0,TAU);}P.forEach((p,i)=>{c.fillStyle=ord[i];c.fill(p);});}
    return n>=total;}};
},'traços','pontos');

def('fios',e=>{
  const {c,W,H,S,R}=e;const P=R.int(160,520),per=2*(W+H),mode=R.int(0,2);
  const pt=i=>{let t=(((i%P)+P)%P)/P*per;if(t<W)return[t,0];t-=W;if(t<H)return[W,t];t-=H;if(t<W)return[W-t,H];t-=W;return[0,H-t];};
  const m=R.range(1.5,40),o=R.int(0,P),lw=Math.max(.7,S*R.range(.0004,.0012)),al=R.range(.45,.85),sh=R.range(.15,.85),sh2=R.range(.15,.85),voltas=R.range(1,3);
  return once(()=>{c.lineWidth=lw;c.globalAlpha=al;c.globalCompositeOperation=modoMistura(e);
    for(let i=0;i<P;i++){const s=i/P;c.strokeStyle=e.at((s*voltas)%1);c.beginPath();
      if(mode===0){const a=pt(i),b=pt(Math.floor(i*m)+o);c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);}
      else if(mode===1){c.moveTo(s*W,0);c.lineTo(0,(1-s)*H);c.moveTo(W-s*W,0);c.lineTo(W,(1-s)*H);c.moveTo(s*W,H);c.lineTo(0,s*H);c.moveTo(W-s*W,H);c.lineTo(W,s*H);}
      else{c.moveTo(s*W,0);c.lineTo(((s+sh)%1)*W,H);c.moveTo(0,s*H);c.lineTo(W,((s+sh2)%1)*H);}
      c.stroke();}
    c.globalAlpha=1;c.globalCompositeOperation='source-over';});
},'traços','fios');

def('ramos',e=>{
  const {c,W,H,S,R}=e;const mode=R.int(0,2),sl=Math.max(W,H)*R.range(.004,.009),wig=R.range(.08,.4),bp=R.range(.02,.08),w0=S*R.range(.008,.028),decay=R.range(.988,.997);
  const B=[],add=(x,y,a,w,col)=>B.push({x,y,a,w,col});
  if(mode===0){const n=R.int(1,6);for(let i=0;i<n;i++)add(W*(i+.5)/n+R.range(-.1,.1)*W/n,H+5,-Math.PI/2+R.range(-.2,.2),w0,e.pick());}
  else if(mode===1){const n=R.int(3,10);for(let i=0;i<n;i++)add(W/2,H/2,i/n*TAU+R.range(-.3,.3),w0,e.pick());}
  else{const n=R.int(2,5);for(let i=0;i<n;i++)add(W*R.range(.15,.85),-5,Math.PI/2+R.range(-.4,.4),w0,e.pick());}
  const tw=mode===2?R.range(.3,.9):wig*.5,MAX=30000,minW=Math.max(.6,S*.0006),troca=R.range(.15,.5);let total=0;
  return {step(dl){c.lineCap='round';
    while(B.length&&performance.now()<dl){
      for(let k=B.length-1;k>=0;k--){const b=B[k],a=b.a+R.range(-tw,tw);
        const nx=b.x+Math.cos(a)*sl,ny=b.y+Math.sin(a)*sl;c.strokeStyle=b.col;c.lineWidth=b.w;c.beginPath();c.moveTo(b.x,b.y);c.lineTo(nx,ny);c.stroke();
        b.x=nx;b.y=ny;if(mode===2)b.a+=R.range(-.05,.05);else b.a=a;b.w*=decay;total++;
        if(R()<bp&&total<MAX&&b.w>minW*1.5){const s=R()<.5?1:-1;add(nx,ny,b.a+s*R.range(.25,.9),b.w*R.range(.55,.8),R()<troca?e.pick():b.col);b.w*=.85;}
        if(b.w<minW||nx<-50||ny<-50||nx>W+50||ny>H+50)B.splice(k,1);}}
    return B.length===0;}};
},'traços','ramos');

/* ---------- novos traços ---------- */
def('harmonógrafo',e=>{const {c,W,H,S,R}=e;const n=R.int(2,4),P=[];for(let i=0;i<n;i++)P.push([R.range(.3,1),R.range(.3,1),R.int(1,6)+R.range(-.02,.02),R.int(1,6)+R.range(-.02,.02),R()*TAU,R()*TAU,R.range(.0008,.005)]);
  const T=R.range(150,600),M=60000,pts=new Float32Array(M*2);for(let k=0;k<M;k++){const t=k/M*T;let x=0,y=0;for(const p of P){const dd=Math.exp(-p[6]*t);x+=p[0]*Math.sin(p[2]*t+p[4])*dd;y+=p[1]*Math.sin(p[3]*t+p[5])*dd;}pts[2*k]=x;pts[2*k+1]=y;}
  ajusta(pts,W,H,R.range(.85,1.15));return once(()=>{c.lineWidth=Math.max(.6,S*R.range(.0004,.0014));c.globalAlpha=R.range(.5,.95);tracoGrad(c,e,pts,30);c.globalAlpha=1;});},'traços','harmonógrafo');

const mdc=(a,b)=>b?mdc(b,a%b):a;
def('espirógrafo',e=>{const {c,W,H,S,R}=e;const camadas=R.int(1,4),lw=Math.max(.6,S*R.range(.0005,.0018));const todas=[];
  for(let q=0;q<camadas;q++){const Rr=R.int(5,60),r=R.int(1,Rr-1),d=R.range(.3,1.6)*r,epi=R.chance(.35),T=TAU*r/mdc(Rr,r),M=Math.min(40000,Math.ceil(T*60)),pts=new Float32Array(M*2+2);
    for(let k=0;k<=M;k++){const t=k/M*T;let x,y;if(epi){x=(Rr+r)*Math.cos(t)-d*Math.cos((Rr+r)/r*t);y=(Rr+r)*Math.sin(t)-d*Math.sin((Rr+r)/r*t);}else{x=(Rr-r)*Math.cos(t)+d*Math.cos((Rr-r)/r*t);y=(Rr-r)*Math.sin(t)-d*Math.sin((Rr-r)/r*t);}const s=1/(Rr+r+d);pts[2*k]=x*s;pts[2*k+1]=y*s;}
    todas.push(pts);}
  const sc=Math.min(W,H)*.5*R.range(.85,1.5);
  return once(()=>{c.lineWidth=lw;c.globalCompositeOperation=modoMistura(e);todas.forEach((p,q)=>{for(let i=0;i<p.length;i+=2){p[i]=W/2+p[i]*sc;p[i+1]=H/2+p[i+1]*sc;}c.strokeStyle=e.mono?e.ink:e.cols[q%e.cols.length];if(e.mono)tracoGrad(c,e,p,1);else{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke();}});c.globalCompositeOperation='source-over';});},'traços','espirógrafo');

def('lissajous em grade',e=>{const {c,W,H,S,R}=e;const cols=R.int(3,12),cel=W/cols,rows=Math.ceil(H/cel),oy=(H-rows*cel)/2,amax=R.int(3,9),ph=R()*TAU,dec=R.chance(.3);
  return once(()=>{c.lineWidth=Math.max(.7,cel*R.range(.008,.02));for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=1+(i%amax),b=1+(j%amax),cx=(i+.5)*cel,cy=oy+(j+.5)*cel,r=cel*.42;c.strokeStyle=e.at(((i+j)/(cols+rows))%1);c.beginPath();
      for(let k=0;k<=600;k++){const t=k/600*TAU*(dec?6:1),d=dec?Math.exp(-t*.08):1,x=cx+r*Math.sin(a*t+ph)*d,y=cy+r*Math.sin(b*t)*d;k?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}});},'traços','lissajous');

def('filotaxia',e=>{const {c,W,H,S,R}=e;const ang=R.chance(.6)?137.50776*Math.PI/180:R.range(100,170)*Math.PI/180,sp=S*R.range(.008,.025),cx=W*R.range(.3,.7),cy=H*R.range(.3,.7),D=Math.hypot(W,H),M=Math.min(60000,Math.ceil((D/sp)**2)),forma=R.int(0,2),ds=R.range(.25,.6);
  return once(()=>{for(let n=0;n<M;n++){const r=sp*Math.sqrt(n),t=n*ang,x=cx+r*Math.cos(t),y=cy+r*Math.sin(t);if(x<-sp||y<-sp||x>W+sp||y>H+sp)continue;const s=sp*ds*(forma===2?(.3+.7*((n%13)/12)):1);c.fillStyle=c.strokeStyle=e.at(n/M);c.beginPath();
      if(forma===0)c.arc(x,y,s,0,TAU);else if(forma===1){c.moveTo(x+Math.cos(t)*s,y+Math.sin(t)*s);c.lineTo(x-Math.cos(t)*s,y-Math.sin(t)*s);c.lineWidth=s*.5;c.stroke();continue;}else c.rect(x-s/2,y-s/2,s,s);c.fill();}});},'traços','filotaxia');

def('labirinto',e=>{const {c,W,H,S,R}=e;const cs=S/R.range(12,70),cols=Math.ceil(W/cs),rows=Math.ceil(H/cs),n=cols*rows,vis=new Uint8Array(n),dist=new Int32Array(n),par=new Int32Array(n).fill(-1);
  const st=[R.int(0,n-1)];vis[st[0]]=1;let mx=1;
  while(st.length){const k=st[st.length-1],x=k%cols,y=(k/cols)|0,v=[];if(x>0&&!vis[k-1])v.push(k-1);if(x<cols-1&&!vis[k+1])v.push(k+1);if(y>0&&!vis[k-cols])v.push(k-cols);if(y<rows-1&&!vis[k+cols])v.push(k+cols);
    if(!v.length){st.pop();continue;}const q=R.pick(v);vis[q]=1;par[q]=k;dist[q]=dist[k]+1;if(dist[q]>mx)mx=dist[q];st.push(q);}
  const modo=R.int(0,1),lw=cs*R.range(.12,.5);
  return once(()=>{c.lineCap='square';c.lineWidth=lw;
    if(modo===0){for(let k=0;k<n;k++){if(par[k]<0)continue;const a=k,b=par[k];c.strokeStyle=e.at(dist[k]/mx);c.beginPath();c.moveTo((a%cols+.5)*cs,(((a/cols)|0)+.5)*cs);c.lineTo((b%cols+.5)*cs,(((b/cols)|0)+.5)*cs);c.stroke();}}
    else{c.strokeStyle=e.ink;c.lineWidth=Math.max(1,cs*R.range(.06,.2));c.beginPath();for(let k=0;k<n;k++){const x=k%cols,y=(k/cols)|0;
        if(x<cols-1&&par[k]!==k+1&&par[k+1]!==k){c.moveTo((x+1)*cs,y*cs);c.lineTo((x+1)*cs,(y+1)*cs);}
        if(y<rows-1&&par[k]!==k+cols&&par[k+cols]!==k){c.moveTo(x*cs,(y+1)*cs);c.lineTo((x+1)*cs,(y+1)*cs);}}c.stroke();}});},'traços','labirinto');

def('caminhadas',e=>{const {c,W,H,S,R}=e;const g=S*R.range(.004,.015),dirs=R.pick([4,6,8]),nw=R.int(20,300),steps=R.int(300,3000),turn=R.range(.05,.6),lw=Math.max(.8,g*R.range(.2,.6));
  return once(()=>{c.lineWidth=lw;c.lineCap='round';c.lineJoin='round';for(let w=0;w<nw;w++){let x=R()*W,y=R()*H,d=R.int(0,dirs-1);c.strokeStyle=e.pick();c.beginPath();c.moveTo(x,y);
      for(let s=0;s<steps;s++){if(R()<turn)d=(d+(R()<.5?1:dirs-1))%dirs;const a=d*TAU/dirs;x+=Math.cos(a)*g;y+=Math.sin(a)*g;if(x<0)x+=W;if(x>W)x-=W;if(y<0)y+=H;if(y>H)y-=H;if(Math.abs(x-(x-Math.cos(a)*g))>g*2)c.moveTo(x,y);c.lineTo(x,y);}c.stroke();}});},'traços','caminhadas');

def('substrato',e=>{const {c,W,H,S,R}=e;const q=2,gw=Math.ceil(W/q),gh=Math.ceil(H/q),G2=new Float32Array(gw*gh).fill(1e9),MAXC=R.int(300,1500),viva=R.int(20,80),lw=Math.max(.8,S*R.range(.0006,.002)),ortog=R.chance(.7),ret=R.chance(.3);
  const cr=[];let total=0;const nova=(x,y,a)=>{cr.push({x,y,a,col:e.pick()});total++;};
  for(let i=0;i<R.int(3,16);i++){const x=R()*W,y=R()*H,a=ortog?R.int(0,3)*Math.PI/2:R()*TAU;G2[((y/q)|0)*gw+((x/q)|0)]=a;nova(x,y,a);}
  const brota=()=>{for(let t=0;t<500;t++){const x=R()*W,y=R()*H,k=((y/q)|0)*gw+((x/q)|0);if(G2[k]<1e8){const a=G2[k]+(R()<.5?1:-1)*(Math.PI/2+(ortog?0:R.range(-.1,.1)));nova(x+Math.cos(a)*q*1.5,y+Math.sin(a)*q*1.5,a);return;}}};
  return {step(dl){c.lineWidth=lw;
    while((cr.length||total<MAXC)&&performance.now()<dl){while(cr.length<viva&&total<MAXC)brota();if(!cr.length)break;
      for(let i=cr.length-1;i>=0;i--){const k=cr[i];c.strokeStyle=k.col;c.beginPath();c.moveTo(k.x,k.y);let morre=false;
        for(let s=0;s<12;s++){k.x+=Math.cos(k.a)*.7;k.y+=Math.sin(k.a)*.7;if(ret&&R()<.02)k.a+=R.range(-.05,.05);const gx=(k.x/q)|0,gy=(k.y/q)|0;if(gx<0||gy<0||gx>=gw||gy>=gh){morre=true;break;}const p=gy*gw+gx,v=G2[p];
          if(v<1e8&&Math.abs(v-k.a)>.05){morre=true;break;}G2[p]=k.a;}
        c.lineTo(k.x,k.y);c.stroke();if(morre)cr.splice(i,1);}}
    return !cr.length&&total>=MAXC;}};},'traços','substrato');

def('agregação',e=>{const {c,W,H,S,R}=e;const cs=Math.max(2,S/R.range(140,240)),gw=Math.ceil(W/cs),gh=Math.ceil(H/cs),n=gw*gh,O=new Int32Array(n).fill(-1),modo=R.int(0,2);let cnt=0;
  const poe=(i)=>{O[i]=cnt++;};
  if(modo===0)poe(((gh/2)|0)*gw+((gw/2)|0));else if(modo===1){for(let x=0;x<gw;x++)poe((gh-1)*gw+x);}else{for(let i=0;i<R.int(3,9);i++)poe(R.int(0,n-1));}
  const alvo=Math.floor(n*R.range(.05,.12)),NW=1500,WX=new Int32Array(NW),WY=new Int32Array(NW);for(let i=0;i<NW;i++){WX[i]=R.int(0,gw-1);WY[i]=R.int(0,gh-1);}
  const viz=(x,y)=>{for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<gw&&Y<gh&&O[Y*gw+X]>=0)return true;}return false;};
  const desenha=()=>{const ord=e.P.ord.map(css);for(let i=0;i<n;i++){if(O[i]<0)continue;c.fillStyle=e.mono?e.ink:e.at(O[i]/cnt);c.fillRect((i%gw)*cs,((i/gw)|0)*cs,cs+.5,cs+.5);}};
  let it=0;return {step(dl){while(cnt<alvo&&it<4e6&&performance.now()<dl){for(let w=0;w<NW;w++){let x=WX[w]+(R()<.5?-1:1)*(R()<.5?1:0),y=WY[w]+(R()<.5?-1:1)*(R()<.5?1:0);if(modo===1&&R()<.08)y++;x=(x+gw)%gw;y=Math.min(gh-1,Math.max(0,y));
        if(O[y*gw+x]<0&&viz(x,y)){poe(y*gw+x);x=R.int(0,gw-1);y=modo===1?R.int(0,(gh*.5)|0):R.int(0,gh-1);}WX[w]=x;WY[w]=y;}it+=NW;}
    if(cnt>=alvo||it>=4e6){desenha();return true;}return false;},forcar:desenha};},'traços','agregação');

def('triangulação',e=>{const {c,W,H,S,R,N}=e;const g=S/R.range(6,30),j=R.range(.1,.45),f=R.range(.5,3)/S,cols=Math.ceil(W/g)+2,rows=Math.ceil(H/g)+2,P=[];
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)P.push([(x-.5+(y&1)*.5+R.range(-j,j))*g,(y-.5+R.range(-j,j))*g]);
  const modo=R.int(0,2),contorno=R.chance(.6);
  return once(()=>{c.lineJoin='round';c.lineWidth=Math.max(.7,g*.02);const tri=(a,b,d)=>{const cx=(a[0]+b[0]+d[0])/3,cy=(a[1]+b[1]+d[1])/3,v=N.fbm(cx*f,cy*f,3)*.8+.5;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(d[0],d[1]);c.closePath();
      if(e.mono){if(modo===0){if(v>.5){c.fillStyle=e.ink;c.fill();}}else if(modo===1){c.save();c.clip();c.strokeStyle=e.ink;hatch(c,cx-g,cy-g,2*g,2*g,v*Math.PI,Math.max(2,g*(.06+.3*(1-v))));c.restore();}else if(R()<.5){c.fillStyle=e.ink;c.fill();}}
      else{c.fillStyle=modo===2?e.pick():e.at(v);c.fill();}if(contorno){c.strokeStyle=e.mono?e.ink:e.paper;c.stroke();}};
    for(let y=0;y<rows-1;y++)for(let x=0;x<cols-1;x++){const a=P[y*cols+x],b=P[y*cols+x+1],d=P[(y+1)*cols+x],q=P[(y+1)*cols+x+1];if(y&1){tri(a,b,q);tri(a,q,d);}else{tri(a,b,d);tri(b,q,d);}}});},'traços','triangulação');

def('polígonos aninhados',e=>{const {c,W,H,S,R}=e;const cols=R.int(1,8),cel=W/cols,rows=Math.ceil(H/cel),lados=R.pick([3,4,4,5,6]),t=R.range(.03,.14),it=R.int(20,90),alterna=R.chance(.7);
  return once(()=>{c.lineWidth=Math.max(.6,cel*R.range(.002,.008));c.lineJoin='round';for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const cx=(i+.5)*cel,cy=(j+.5)*cel,r=cel*(lados===4?.7072:.62),rot=(lados===4?Math.PI/4:-Math.PI/2)+(alterna&&((i+j)&1)?Math.PI/lados:0);
      let V=[];for(let k=0;k<lados;k++)V.push([cx+r*Math.cos(rot+k*TAU/lados),cy+r*Math.sin(rot+k*TAU/lados)]);const inv=alterna&&((i+j)&1);c.save();c.beginPath();c.rect(i*cel,j*cel,cel,cel);c.clip();
      for(let q=0;q<it;q++){c.strokeStyle=e.at(q/it);c.beginPath();V.forEach((p,k)=>k?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.stroke();
        V=V.map((p,k)=>{const n=V[inv?(k+lados-1)%lados:(k+1)%lados];return[p[0]+(n[0]-p[0])*t,p[1]+(n[1]-p[1])*t];});}c.restore();}});},'traços','polígonos');

def('constelações',e=>{const {c,W,H,S,R}=e;const n=R.int(60,900),k=R.int(1,4),P=[];for(let i=0;i<n;i++)P.push([R()*W,R()*H,Math.pow(R(),3)]);const lw=Math.max(.6,S*R.range(.0005,.0015));
  return once(()=>{c.lineWidth=lw;for(let i=0;i<n;i++){const d=P.map((q,j)=>[(q[0]-P[i][0])**2+(q[1]-P[i][1])**2,j]).sort((a,b)=>a[0]-b[0]);c.strokeStyle=e.at(P[i][2]);c.beginPath();for(let m=1;m<=k;m++){const q=P[d[m][1]];c.moveTo(P[i][0],P[i][1]);c.lineTo(q[0],q[1]);}c.stroke();}
    for(const p of P){c.fillStyle=e.pick();c.beginPath();c.arc(p[0],p[1],S*(.002+.012*p[2]),0,TAU);c.fill();if(p[2]>.7){c.strokeStyle=c.fillStyle;c.beginPath();c.arc(p[0],p[1],S*(.02+.03*p[2]),0,TAU);c.stroke();}}});},'traços','constelações');

def('escrita inventada',e=>{const {c,W,H,S,R}=e;const ng=R.int(18,40),glifos=[];const curva=R.chance(.5);
  for(let g=0;g<ng;g++){const tr=[];const nt=R.int(1,4);for(let t=0;t<nt;t++){const np=R.int(2,4),pts=[];for(let p=0;p<np;p++)pts.push([R.int(0,2)/2,R.int(0,3)/3]);tr.push(pts);}if(R.chance(.3))tr.push([[R.int(0,2)/2,R.chance(.5)?-.2:1.15]]);glifos.push(tr);}
  const lh=S/R.range(10,40),gw=lh*R.range(.35,.6),esp=lh*R.range(1.25,1.8),m=lh*R.range(.8,2),lw=Math.max(.8,lh*R.range(.05,.12));
  return once(()=>{c.lineWidth=lw;c.lineCap='round';c.lineJoin='round';for(let y=m;y<H-m+lh*.5;y+=esp){let x=m;c.strokeStyle=c.fillStyle=e.pick();while(x<W-m-gw){const pal=R.int(1,9);if(x+pal*gw*1.25>W-m)break;
      for(let p=0;p<pal;p++){const g=R.pick(glifos);for(const t of g){c.beginPath();if(t.length===1){c.arc(x+t[0][0]*gw,y-lh*.5+t[0][1]*lh*.5,lw*.8,0,TAU);c.fill();continue;}
          t.forEach((q,i)=>{const X=x+q[0]*gw,Y=y-lh*.5+q[1]*lh*.5;if(!i)c.moveTo(X,Y);else if(curva&&i===1&&t.length>2){const n=t[i+1];c.quadraticCurveTo(X,Y,x+n[0]*gw,y-lh*.5+n[1]*lh*.5);}else if(!(curva&&i===2&&t.length>2))c.lineTo(X,Y);});c.stroke();}x+=gw*1.25;}
      x+=gw*R.range(1,2);}}});},'traços','escrita');

def('truchet hexagonal',e=>{const {c,W,H,S,R}=e;const s=S/R.range(5,30),hw=s*Math.sqrt(3),lw=s*R.range(.1,.45),cheio=R.chance(.3);
  return once(()=>{c.lineWidth=lw;c.lineCap='butt';const rows=Math.ceil(H/(s*1.5))+2,cols=Math.ceil(W/hw)+2;for(let j=-1;j<rows;j++)for(let i=-1;i<cols;i++){const cx=i*hw+(j&1)*hw/2,cy=j*s*1.5,off=R()<.5?0:1;c.strokeStyle=e.pick();
      for(let k=0;k<3;k++){const v=(off+2*k),a=Math.PI/6+v*Math.PI/3-Math.PI/2,vx=cx+s*Math.cos(a+Math.PI/2),vy=cy+s*Math.sin(a+Math.PI/2),a0=Math.atan2(cy-vy,cx-vx);c.beginPath();c.arc(vx,vy,s/2,a0-Math.PI/3,a0+Math.PI/3);if(cheio){c.lineTo(vx,vy);c.closePath();c.fillStyle=c.strokeStyle;c.fill();}else c.stroke();}}});},'traços','ladrilhos');

def('isométrico',e=>{const {c,W,H,S,R,N}=e;const s=S/R.range(6,30),h=s*Math.sqrt(3)/2,f=R.range(.5,3)/S,sp=Math.max(2,s*R.range(.06,.15));
  const cores=e.mono?null:[e.pick(),e.pick(),e.pick()];
  return once(()=>{const rows=Math.ceil(H/(s*1.5))+2,cols=Math.ceil(W/(2*h))+2;for(let j=-1;j<rows;j++)for(let i=-1;i<cols;i++){const cx=i*2*h+(j&1)*h,cy=j*s*1.5;if(N(cx*f,cy*f)<-.25&&R()<.7)continue;const inv=R()<.15;
      const top=[[cx,cy-s],[cx+h,cy-s/2],[cx,cy],[cx-h,cy-s/2]],esq=[[cx-h,cy-s/2],[cx,cy],[cx,cy+s],[cx-h,cy+s/2]],dir=[[cx+h,cy-s/2],[cx,cy],[cx,cy+s],[cx+h,cy+s/2]];
      const face=(P,k)=>{c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();if(e.mono){if(k===0){c.fillStyle=e.paper;c.fill();}else if(k===1){c.fillStyle=e.ink;c.fill();}else{c.fillStyle=e.paper;c.fill();c.save();c.clip();c.strokeStyle=e.ink;c.lineWidth=sp*.4;hatch(c,cx-s,cy-s,2*s,2*s,Math.PI/3,sp);c.restore();}}else{c.fillStyle=cores[k];c.fill();}
        c.strokeStyle=e.ink;c.lineWidth=Math.max(.7,s*.02);c.stroke();};face(top,inv?1:0);face(esq,inv?2:1);face(dir,inv?0:2);}});},'traços','isométrico');

def('código de barras',e=>{const {c,W,H,S,R}=e;const rows=R.int(1,14),rh=H/rows,gap=rh*R.range(0,.25),u=Math.max(1,S*R.range(.0015,.006));
  return once(()=>{for(let r=0;r<rows;r++){let x=0;const y=r*rh+gap/2;while(x<W){const w=u*R.pick([1,1,1,2,2,3,4,6]);if(R()<.5){c.fillStyle=e.pick();c.fillRect(x,y,w,rh-gap);}x+=w;}}});},'traços','barras');

def('anéis de árvore',e=>{const {c,W,H,S,R,N}=e;const nc=R.int(1,5),C=[];for(let i=0;i<nc;i++)C.push([R.range(.1,.9)*W,R.range(.1,.9)*H]);const sp=S*R.range(.006,.02),a=R.range(.05,.4),f=R.range(1,4)/S,D=Math.hypot(W,H);
  return once(()=>{c.lineWidth=Math.max(.7,sp*R.range(.15,.4));const M=Math.ceil(D/sp);for(let k=1;k<M;k++){const r=k*sp;c.strokeStyle=e.at(k/M);c.beginPath();for(let q=0;q<=360;q++){const t=q/360*TAU;let best=null;
      const C0=C[0],x=C0[0]+Math.cos(t)*r*(1+a*N(Math.cos(t)*2+k*.02,Math.sin(t)*2)),y=C0[1]+Math.sin(t)*r*(1+a*N(Math.cos(t)*2+9,Math.sin(t)*2+k*.02));q?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}
    for(let i=1;i<nc;i++){const r0=S*R.range(.05,.2);c.fillStyle=e.paper;c.beginPath();c.arc(C[i][0],C[i][1],r0,0,TAU);c.fill();for(let r=sp;r<r0;r+=sp){c.strokeStyle=e.at(r/r0);c.beginPath();c.arc(C[i][0],C[i][1],r,0,TAU);c.stroke();}}});},'traços','anéis');

def('círculos recursivos',e=>{const {c,W,H,S,R}=e;const maxD=R.int(3,6),lw=Math.max(.7,S*R.range(.0008,.003)),cheio=R.chance(.4);
  const circ=(x,y,r,d)=>{c.strokeStyle=c.fillStyle=e.at(d/maxD);c.beginPath();c.arc(x,y,r,0,TAU);if(cheio&&d%2===1)c.fill();else c.stroke();if(d>=maxD||r<3)return;
    const n=R.int(2,8),rc=r*Math.sin(Math.PI/n)/(1+Math.sin(Math.PI/n)),rot=R()*TAU;for(let k=0;k<n;k++){const a=rot+k*TAU/n;circ(x+(r-rc)*Math.cos(a),y+(r-rc)*Math.sin(a),rc*.97,d+1);}const ri=r-2*rc;if(ri>2&&R()<.8)circ(x,y,ri*.95,d+1);};
  return once(()=>{c.lineWidth=lw;circ(W/2,H/2,Math.max(W,H)*R.range(.5,.65),0);});},'traços','círculos recursivos');

def('árvore fractal',e=>{const {c,W,H,S,R}=e;const ang=R.range(.15,.9),rz=R.range(.62,.8),D=R.int(9,13),ass=R.range(-.15,.15),n=R.int(1,5),radial=R.chance(.3),lw0=S*R.range(.008,.03);
  const ram=(x,y,a,l,d)=>{if(d>D)return;const nx=x+Math.cos(a)*l,ny=y+Math.sin(a)*l;c.strokeStyle=e.at(d/D);c.lineWidth=Math.max(.5,lw0*Math.pow(.72,d));c.beginPath();c.moveTo(x,y);c.lineTo(nx,ny);c.stroke();ram(nx,ny,a-ang+ass,l*rz,d+1);ram(nx,ny,a+ang+ass,l*rz,d+1);};
  return once(()=>{c.lineCap='round';if(radial){for(let i=0;i<n+2;i++)ram(W/2,H/2,i*TAU/(n+2),S*.12,0);}else for(let i=0;i<n;i++)ram(W*(i+.5)/n,H,-Math.PI/2+R.range(-.1,.1),H*R.range(.16,.28),0);});},'traços','árvore');

def('linhas de campo',e=>{const {c,W,H,S,R}=e;const n=R.int(2,8),Q=[];for(let i=0;i<n;i++)Q.push([R.range(.1,.9)*W,R.range(.1,.9)*H,R.chance(.5)?1:-1]);if(!Q.some(q=>q[2]>0))Q[0][2]=1;const nl=R.int(16,90),passo=S*.003,lw=Math.max(.7,S*R.range(.0006,.002));
  return once(()=>{c.lineWidth=lw;Q.forEach((q,qi)=>{if(q[2]<0)return;for(let k=0;k<nl;k++){let x=q[0]+Math.cos(k*TAU/nl)*passo*2,y=q[1]+Math.sin(k*TAU/nl)*passo*2;c.strokeStyle=e.at(k/nl);c.beginPath();c.moveTo(x,y);
      for(let s=0;s<3000;s++){let ex=0,ey=0;for(const p of Q){const dx=x-p[0],dy=y-p[1],r2=dx*dx+dy*dy+1;ex+=p[2]*dx/r2;ey+=p[2]*dy/r2;}const m=Math.hypot(ex,ey)+1e-12;x+=ex/m*passo;y+=ey/m*passo;c.lineTo(x,y);
        if(x<-W*.2||y<-H*.2||x>W*1.2||y>H*1.2)break;let fim=false;for(const p of Q)if(p[2]<0&&(x-p[0])**2+(y-p[1])**2<passo*passo*4)fim=true;if(fim)break;}c.stroke();}});
    for(const q of Q){c.fillStyle=q[2]>0?e.ink:e.paper;c.strokeStyle=e.ink;c.beginPath();c.arc(q[0],q[1],S*.012,0,TAU);c.fill();c.stroke();}});},'traços','linhas de campo');

def('epiciclos',e=>{const {c,W,H,S,R}=e;const nt=R.int(2,6),T=[];for(let i=0;i<nt;i++)T.push([R.int(-12,12)||1,1/Math.pow(i+1,R.range(.6,1.4)),R()*TAU]);const cop=R.int(1,40),M=4000,base=new Float32Array(M*2);
  for(let k=0;k<M;k++){const t=k/(M-1)*TAU;let x=0,y=0;for(const q of T){x+=q[1]*Math.cos(q[0]*t+q[2]);y+=q[1]*Math.sin(q[0]*t+q[2]);}base[2*k]=x;base[2*k+1]=y;}
  let mx=0;for(let i=0;i<base.length;i++)mx=Math.max(mx,Math.abs(base[i]));const sc=Math.min(W,H)*.5/mx*R.range(.85,1.6),rotc=R.range(-.3,.3);
  return once(()=>{c.lineWidth=Math.max(.6,S*R.range(.0005,.0015));c.globalCompositeOperation=modoMistura(e);for(let q=0;q<cop;q++){const k=cop>1?.15+.85*q/(cop-1):1,a=rotc*q,ca=Math.cos(a),sa=Math.sin(a);c.strokeStyle=e.at(q/Math.max(1,cop-1));c.beginPath();
      for(let i=0;i<M;i++){const x=base[2*i]*k,y=base[2*i+1]*k,X=W/2+(x*ca-y*sa)*sc,Y=H/2+(x*sa+y*ca)*sc;i?c.lineTo(X,Y):c.moveTo(X,Y);}c.closePath();c.stroke();}c.globalCompositeOperation='source-over';});},'traços','epiciclos');

def('rosa de Maurer',e=>{const {c,W,H,S,R}=e;const cols=R.int(1,5),cel=W/cols,rows=Math.max(1,Math.round(H/cel)),ch=H/rows;
  return once(()=>{c.lineWidth=Math.max(.6,Math.min(cel,ch)*R.range(.002,.006));c.lineJoin='round';for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const n=R.int(2,9),d=R.int(1,179),r=Math.min(cel,ch)*R.range(.42,.6),cx=(i+.5)*cel,cy=(j+.5)*ch;c.strokeStyle=e.pick();c.beginPath();
      for(let k=0;k<=360;k++){const t=k*d*Math.PI/180,rr=r*Math.sin(n*t);k?c.lineTo(cx+rr*Math.cos(t),cy+rr*Math.sin(t)):c.moveTo(cx+rr*Math.cos(t),cy+rr*Math.sin(t));}c.stroke();c.strokeStyle=e.ink;c.lineWidth*=2;c.beginPath();
      for(let k=0;k<=720;k++){const t=k/720*TAU,rr=r*Math.sin(n*t);k?c.lineTo(cx+rr*Math.cos(t),cy+rr*Math.sin(t)):c.moveTo(cx+rr*Math.cos(t),cy+rr*Math.sin(t));}c.stroke();c.lineWidth/=2;}});},'traços','rosa');

def('estratos',e=>{const {c,W,H,S,R,N}=e;const nl=R.int(6,30),f=R.range(.5,3)/S,a=H/nl*R.range(.5,3),sp=Math.max(2,S*R.range(.004,.012));
  return once(()=>{const ys=[];for(let k=0;k<=nl+1;k++){const L=[];for(let x=-10;x<=W+10;x+=W/200)L.push(x,(k-.5)*H/nl+N.fbm(x*f,k*.37,4)*a);ys.push(L);}
    for(let k=0;k<=nl;k++){const A=ys[k],B=ys[k+1];c.save();c.beginPath();for(let i=0;i<A.length;i+=2)i?c.lineTo(A[i],A[i+1]):c.moveTo(A[i],A[i+1]);for(let i=B.length-2;i>=0;i-=2)c.lineTo(B[i],B[i+1]);c.closePath();
      const t=R.int(0,4),col=e.pick();c.fillStyle=c.strokeStyle=col;if(t===0)c.fill();else if(t===1){c.clip();c.lineWidth=sp*.35;hatch(c,0,0,W,H,R.pick([0,Math.PI/4,-Math.PI/4,Math.PI/2]),sp);}else if(t===2){c.clip();const g=sp*1.6;c.beginPath();for(let y=0;y<H;y+=g)for(let x=(y/g&1)*g/2;x<W;x+=g){c.moveTo(x+g*.25,y);c.arc(x,y,g*.25,0,TAU);}c.fill();}else if(t===3&&!e.mono){c.fill();}
      c.restore();c.strokeStyle=e.ink;c.lineWidth=Math.max(1,S*.002);c.beginPath();for(let i=0;i<A.length;i+=2)i?c.lineTo(A[i],A[i+1]):c.moveTo(A[i],A[i+1]);c.stroke();}});},'traços','estratos');

def('linhas espaçadas',e=>{const {c,W,H,S,R,N}=e;const ds=S*R.range(.008,.03),f=R.range(.5,3)/S,cw=ds/2,gw=Math.ceil(W/cw),gh=Math.ceil(H/cw),G2=new Uint8Array(gw*gh),st=ds*.3,lw=Math.max(.7,ds*R.range(.1,.45)),tipo=R.int(0,2),Q=[];
  if(tipo===2)for(let i=0;i<R.int(2,5);i++)Q.push([R()*W,R()*H,R.chance(.5)?1:-1]);
  const ang=(x,y)=>{if(tipo===0)return N.fbm(x*f,y*f,3)*Math.PI*2;if(tipo===1){const a=N(x*f,y*f)*Math.PI*1.5;return a;}let ex=0,ey=0;for(const p of Q){const dx=x-p[0],dy=y-p[1],r2=dx*dx+dy*dy+1;ex+=p[2]*dx/r2;ey+=p[2]*dy/r2;}return Math.atan2(ey,ex)+Math.PI/2;};
  const livre=(x,y)=>{const gx=(x/cw)|0,gy=(y/cw)|0;if(gx<0||gy<0||gx>=gw||gy>=gh)return false;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const X=gx+i,Y=gy+j;if(X>=0&&Y>=0&&X<gw&&Y<gh&&G2[Y*gw+X])return false;}return true;};
  return once(()=>{c.lineWidth=lw;c.lineCap='round';let nl=0;for(let t=0;t<40000&&nl<3000;t++){const sx=R()*W,sy=R()*H;if(!livre(sx,sy))continue;const linha=[[sx,sy]];
      for(const dir of[1,-1]){let x=sx,y=sy;for(let s=0;s<800;s++){const a=ang(x,y);x+=Math.cos(a)*st*dir;y+=Math.sin(a)*st*dir;if(!livre(x,y))break;dir>0?linha.push([x,y]):linha.unshift([x,y]);}}
      if(linha.length<6)continue;nl++;for(const p of linha){const gx=(p[0]/cw)|0,gy=(p[1]/cw)|0;if(gx>=0&&gy>=0&&gx<gw&&gy<gh)G2[gy*gw+gx]=1;}c.strokeStyle=e.at(R());c.beginPath();linha.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();}});},'traços','linhas espaçadas');

def('céu estrelado',e=>{const {c,W,H,S,R,N}=e;const n=Math.floor(W*H/S/S*R.range(800,4000)),f=R.range(.6,2)/S,an=R()*Math.PI,ca=Math.cos(an),sa=Math.sin(an),fx=R.range(.2,.5)*S;
  return once(()=>{for(let i=0;i<n;i++){let x=R()*W,y=R()*H;const d=Math.abs((x-W/2)*sa-(y-H/2)*ca),via=Math.exp(-(d*d)/(fx*fx))*(N.fbm(x*f,y*f,4)*.8+.6);if(R()>.25+via*.9)continue;const m=Math.pow(R(),6),r=Math.max(.5,S*(.0008+.006*m));c.fillStyle=e.at(R());c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
      if(m>.35){c.strokeStyle=c.fillStyle;c.lineWidth=Math.max(.5,r*.25);c.beginPath();const l=r*R.range(4,12);c.moveTo(x-l,y);c.lineTo(x+l,y);c.moveTo(x,y-l);c.lineTo(x,y+l);c.stroke();}}});},'traços','céu');

def('quadtree',e=>{const {c,W,H,S,R,N}=e;const f=R.range(.5,3)/S,minS=S*R.range(.012,.04),lw=Math.max(1,S*R.range(.001,.004)),Ls=[];
  const div=(x,y,s,d)=>{const v=N.fbm((x+s/2)*f,(y+s/2)*f,3);if(s>minS&&(d<2||R()<.35+Math.abs(v)*1.2)){const h=s/2;div(x,y,h,d+1);div(x+h,y,h,d+1);div(x,y+h,h,d+1);div(x+h,y+h,h,d+1);}else Ls.push([x,y,s,v]);};
  const L=Math.max(W,H);div((W-L)/2,(H-L)/2,L,0);
  return once(()=>{c.lineWidth=lw;for(const [x,y,s,v] of Ls){const k=R.int(0,6),col=e.pick();c.fillStyle=c.strokeStyle=col;c.beginPath();
      if(k===0)c.rect(x,y,s,s);else if(k===1)c.arc(x+s/2,y+s/2,s*.42,0,TAU);else if(k===2){const q=R.int(0,3),P=[[x,y],[x+s,y],[x+s,y+s],[x,y+s]][q];c.moveTo(P[0],P[1]);c.arc(P[0],P[1],s,q*Math.PI/2,q*Math.PI/2+Math.PI/2);c.closePath();}
      else if(k===3){c.moveTo(x,y);c.lineTo(x+s,y+s);c.lineTo(x,y+s);c.closePath();}else if(k===4){c.arc(x+s/2,y+s/2,s*.42,0,Math.PI);c.closePath();}else if(k===5){c.rect(x+s*.25,y+s*.25,s*.5,s*.5);}
      if(k!==6)c.fill();c.strokeStyle=e.ink;c.strokeRect(x,y,s,s);}});},'traços','quadtree');

def('arcos radiais',e=>{const {c,W,H,S,R}=e;const cx=W*R.range(-.2,1.2),cy=H*R.range(-.2,1.2),D=Math.hypot(Math.max(cx,W-cx),Math.max(cy,H-cy)),bw=S*R.range(.006,.03),gap=bw*R.range(0,.6);
  return once(()=>{c.lineCap=R.chance(.5)?'round':'butt';for(let r=bw;r<D;r+=bw+gap){let a=R()*TAU;const fim=a+TAU;c.lineWidth=bw;while(a<fim){const l=R.range(.05,1.2)*(S/r)*.3+.02;if(R()<.65){c.strokeStyle=e.pick();c.beginPath();c.arc(cx,cy,r,a,Math.min(fim,a+l));c.stroke();}a+=l+R.range(0,.15);}}});},'traços','arcos');

def('tecelagem',e=>{const {c,W,H,S,R}=e;const g=S/R.range(8,40),w=g*R.range(.55,.9),padr=R.int(0,2),bx=Math.ceil(W/g)+1,by=Math.ceil(H/g)+1;const ch=[],cv=[];for(let i=0;i<by;i++)ch.push(e.pick());for(let i=0;i<bx;i++)cv.push(e.pick());
  const sobre=(i,j)=>padr===0?((i+j)&1):padr===1?(((i+j)%4)<2?1:0):(((i*2+j)%5)<2?1:0);
  return once(()=>{const lw=Math.max(1,S*.0015);c.lineWidth=lw;c.strokeStyle=e.mono?e.ink:e.paper;
    for(let j=0;j<by;j++){c.fillStyle=e.mono?e.paper:ch[j];c.fillRect(-1,j*g+(g-w)/2,W+2,w);c.strokeRect(-1,j*g+(g-w)/2,W+2,w);if(e.mono){c.save();c.beginPath();c.rect(0,j*g+(g-w)/2,W,w);c.clip();c.strokeStyle=e.ink;hatch(c,0,j*g,W,g,0,Math.max(2,w*.2));c.restore();}}
    for(let i=0;i<bx;i++)for(let j=0;j<by;j++){const x=i*g+(g-w)/2;const segY=j*g-(g-w)/2,segH=g-w;c.fillStyle=e.mono?e.ink:cv[i];c.fillRect(x,segY,w,segH);if(sobre(i,j)){c.fillRect(x,j*g+(g-w)/2,w,w);c.strokeRect(x,j*g+(g-w)/2-lw,w,w+2*lw);}
      c.beginPath();c.moveTo(x,segY);c.lineTo(x,segY+segH);c.moveTo(x+w,segY);c.lineTo(x+w,segY+segH);c.stroke();}});},'traços','tecelagem');

def('grade deformada',e=>{const {c,W,H,S,R,N}=e;const g=S/R.range(15,70),f=R.range(.5,3)/S,a=g*R.range(1,6),tipo=R.int(0,2),cx=W*R.range(.2,.8),cy=H*R.range(.2,.8),rr=S*R.range(.2,.6),str=R.range(-2,2);
  const def2=(x,y,o)=>{if(tipo===0){o[0]=x+N.fbm(x*f,y*f,3)*a;o[1]=y+N.fbm(x*f+7,y*f-3,3)*a;}else if(tipo===1){const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy),k=1+str*Math.exp(-(d*d)/(rr*rr));o[0]=cx+dx*k;o[1]=cy+dy*k;}else{const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy),t=str*1.5*Math.exp(-(d*d)/(rr*rr)),ct=Math.cos(t),st=Math.sin(t);o[0]=cx+dx*ct-dy*st;o[1]=cy+dx*st+dy*ct;}};
  return once(()=>{c.lineWidth=Math.max(.7,g*R.range(.04,.15));const o=[0,0],m=g*3;let k=0;for(let y=-m;y<=H+m;y+=g,k++){c.strokeStyle=e.at((y+m)/(H+2*m));c.beginPath();for(let x=-m;x<=W+m;x+=g/6){def2(x,y,o);x===-m?c.moveTo(o[0],o[1]):c.lineTo(o[0],o[1]);}c.stroke();}
    if(R.chance(.7))for(let x=-m;x<=W+m;x+=g){c.strokeStyle=e.at((x+m)/(W+2*m));c.beginPath();for(let y=-m;y<=H+m;y+=g/6){def2(x,y,o);y===-m?c.moveTo(o[0],o[1]):c.lineTo(o[0],o[1]);}c.stroke();}});},'traços','grade');

def('tracinhos',e=>{const {c,W,H,S,R,N}=e;const g=S/R.range(25,110),f=R.range(.5,3)/S,l=g*R.range(.5,1.3),lw=Math.max(.7,g*R.range(.08,.3)),tipo=R.int(0,2),Q=[];for(let i=0;i<5;i++)Q.push([R()*W,R()*H,R.chance(.5)?1:-1]);
  return once(()=>{c.lineWidth=lw;c.lineCap='round';for(let y=g/2;y<H+g;y+=g)for(let x=g/2;x<W+g;x+=g){let a;if(tipo===0)a=N.fbm(x*f,y*f,3)*TAU;else if(tipo===1)a=Math.atan2(y-H/2,x-W/2)+N(x*f,y*f)*2;else{let ex=0,ey=0;for(const p of Q){const dx=x-p[0],dy=y-p[1],r2=dx*dx+dy*dy+1;ex+=p[2]*dx/r2;ey+=p[2]*dy/r2;}a=Math.atan2(ey,ex);}
      c.strokeStyle=e.at(fract(a/TAU));c.beginPath();c.moveTo(x-Math.cos(a)*l/2,y-Math.sin(a)*l/2);c.lineTo(x+Math.cos(a)*l/2,y+Math.sin(a)*l/2);c.stroke();}});},'traços','tracinhos');

def('grade de formas',e=>{const {c,W,H,S,R,N}=e;const g=S/R.range(10,60),f=R.range(.5,3)/S,forma=R.int(0,3),cx=W*R.range(.2,.8),cy=H*R.range(.2,.8),modo=R.int(0,1);
  return once(()=>{for(let y=g/2;y<H+g;y+=g)for(let x=g/2;x<W+g;x+=g){let v=modo?(N.fbm(x*f,y*f,3)*.8+.5):(.5+.5*Math.cos(Math.hypot(x-cx,y-cy)/S*R.range(8,8.0001)));v=v<0?0:v>1?1:v;const s=g*.5*Math.sqrt(v);c.fillStyle=e.at(v);c.beginPath();
      if(forma===0)c.arc(x,y,s,0,TAU);else if(forma===1)c.rect(x-s,y-s,2*s,2*s);else if(forma===2){c.moveTo(x,y-s);c.lineTo(x+s,y);c.lineTo(x,y+s);c.lineTo(x-s,y);}else{c.save();c.translate(x,y);c.rotate(v*Math.PI);c.rect(-g*.45,-s*.4,g*.9,s*.8);c.restore();}c.fill();}});},'traços','grade de formas');

def('linhas senoidais',e=>{const {c,W,H,S,R,N}=e;const n=R.int(20,140),sp=H/n,amp=sp*R.range(.5,6),f1=R.range(1,20)/W*TAU,f2=R.range(.2,3),ph=R.range(0,.4),lw=Math.max(.7,sp*R.range(.08,.4)),fn=R.range(.3,2)/S;
  return once(()=>{c.lineWidth=lw;for(let j=0;j<=n;j++){const y0=j*sp;c.strokeStyle=e.at(j/n);c.beginPath();for(let x=0;x<=W;x+=2){const y=y0+amp*Math.sin(x*f1*(1+j*f2/n)+j*ph)*(N(x*fn,j*.1)*.8+.6);x?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}});},'traços','senoidais');

def('rabisco',e=>{const {c,W,H,S,R,N}=e;const M=R.int(4000,30000),v=S*R.range(.004,.012),tur=R.range(.1,.6),lw=Math.max(.6,S*R.range(.0005,.002)),pts=new Float32Array(M*2);let x=W/2,y=H/2,a=0,va=0;
  for(let k=0;k<M;k++){va=va*.9+R.range(-tur,tur);a+=va;const dx=W/2-x,dy=H/2-y,d=Math.hypot(dx,dy)/S;a+=Math.sin(Math.atan2(dy,dx)-a)*d*.08;x+=Math.cos(a)*v;y+=Math.sin(a)*v;pts[2*k]=x;pts[2*k+1]=y;}
  ajusta(pts,W,H,R.range(.85,1.1));return once(()=>{c.lineWidth=lw;c.lineJoin='round';tracoGrad(c,e,pts,40);});},'traços','rabisco');

def('sóis',e=>{const {c,W,H,S,R}=e;const n=R.int(1,6),lw=Math.max(.7,S*R.range(.0008,.003));
  return once(()=>{c.lineWidth=lw;c.globalCompositeOperation=modoMistura(e);for(let i=0;i<n;i++){const cx=R()*W,cy=R()*H,nr=R.int(40,400),D=Math.hypot(W,H),r0=S*R.range(0,.1);c.strokeStyle=e.pick();c.beginPath();for(let k=0;k<nr;k++){const a=k/nr*TAU,ca=Math.cos(a),sa=Math.sin(a);c.moveTo(cx+ca*r0,cy+sa*r0);c.lineTo(cx+ca*D,cy+sa*D);}c.stroke();}c.globalCompositeOperation='source-over';});},'traços','sóis');

def('cortes',e=>{const {c,W,H,S,R}=e;const n=R.int(3,25);
  return once(()=>{const pol=[[[0,0],[W,0],[W,H],[0,H]]];for(let k=0;k<n;k++){const a=R()*Math.PI,px=R()*W,py=R()*H,nx=Math.cos(a),ny=Math.sin(a),off=S*R.range(0,.03),nov=[];
      for(const P of pol){const A=[],B=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],dp=(p[0]-px)*nx+(p[1]-py)*ny,dq=(q[0]-px)*nx+(q[1]-py)*ny;(dp>=0?A:B).push(p);if((dp>=0)!==(dq>=0)){const t=dp/(dp-dq),m=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];A.push(m);B.push(m);}}
        if(A.length>2)nov.push(A.map(p=>[p[0]+nx*off,p[1]+ny*off]));if(B.length>2)nov.push(B.map(p=>[p[0]-nx*off,p[1]-ny*off]));}pol.length=0;pol.push(...nov);}
    c.lineWidth=Math.max(1,S*.002);for(const P of pol){c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();const k=R.int(0,3);if(e.mono){if(k===0){c.fillStyle=e.ink;c.fill();}else if(k===1){c.save();c.clip();c.strokeStyle=e.ink;c.lineWidth=Math.max(1,S*.0015);hatch(c,0,0,W,H,R()*Math.PI,Math.max(3,S*R.range(.006,.015)));c.restore();}}else{c.fillStyle=e.pick();c.fill();}c.strokeStyle=e.ink;c.stroke();}});},'traços','cortes');

/* ---------- escolha: família -> algoritmo, evitando repetir as bases recentes ---------- */
const FAMILIAS={};G.forEach((g,i)=>{(FAMILIAS[g.fam]=FAMILIAS[g.fam]||[]).push(i);});
const PESOS=[['campos',.36],['traços',.38],['fractais',.26]];
const genIndex=seed=>{const r=mulberry32(seed^0x5bd1e995);let u=r(),fam=PESOS[PESOS.length-1][0];for(const [f,p] of PESOS){if(u<p){fam=f;break;}u-=p;}const L=FAMILIAS[fam];return L[Math.floor(r()*L.length)];};
