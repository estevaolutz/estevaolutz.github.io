"use strict";
/* Motor gráfico do Fliperama Neon (WebGL2, sem bibliotecas).
   Imita o contexto 2D (g.beginPath, moveTo, arc, stroke, fill, save, clip, fillText…) mas tudo vira
   malha na placa de vídeo, em HDR: linhas de luz com miolo quente, luzes, faces de vidro, grade elástica,
   fundo em shader, bloom de vários níveis, ondas de choque e aberração cromática.
   Quem usa é o neon.js; os jogos usam as funções Neon.* (ver CLAUDE.md). */
window.NeonGL=function(cv,o){
const gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:true,powerPreference:'high-performance',preserveDrawingBuffer:!!o.guarda});if(!gl)return null;
const E={g:null,qual:1};let hdr=false;
const VQ=`#version 300 es
out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const H=`#version 300 es
precision highp float;precision highp int;
`;
const VI=H+`layout(location=0) in vec4 A;layout(location=1) in vec4 B;layout(location=2) in vec4 C;layout(location=3) in vec4 D;
uniform vec2 R;out vec2 p;flat out vec4 a;flat out vec4 b;flat out vec4 c;flat out vec4 d;out vec3 m;
void main(){int v=gl_VertexID;a=A;b=B;c=C;d=D;m=vec3(1);vec2 q;float k=B.w;vec2 e=vec2(v==1||v==2||v==4?1.:0.,v==2||v==4||v==5?1.:0.);
if(k<1.5){vec2 t=A.zw-A.xy;float L=length(t);t=L>1e-4?t/L:vec2(1,0);float w=max(B.z,D.x);float x=k<.5?w*4.5+2.:w+1.5;vec2 n=vec2(-t.y,t.x);q=A.xy-t*x+t*(L+2.*x)*e.x+n*x*(e.y*2.-1.);p=q;}
else if(k<2.5){int i=v>2?2:v;q=i==0?A.xy:i==1?A.zw:B.xy;m=i==0?vec3(D.x):i==1?vec3(D.y):vec3(D.z);p=q;}
else if(k<3.5){q=A.xy+(e*2.-1.)*B.z;p=(e*2.-1.);}
else{q=A.xy+A.zw*e.x+B.xy*e.y;p=mix(D.xy,D.zw,e);}
vec2 z=q/R*2.-1.;gl_Position=vec4(z.x,-z.y,0,1);}`;
const FI=H+`in vec2 p;flat in vec4 a;flat in vec4 b;flat in vec4 c;flat in vec4 d;in vec3 m;uniform sampler2D T;out vec4 o;
void main(){float k=b.w;
if(k<1.5){vec2 ba=a.zw-a.xy,pa=p-a.xy;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);float r=length(pa-ba*h);float w=max(mix(b.z,d.x,h),.35);float al=c.a*mix(1.,d.y,h);float s=1.-smoothstep(w-.75,w+.75,r);
if(k<.5){float x=r/w;float co=exp(-x*x*2.4);float f=1.-smoothstep(w*3.,w*4.5+1.5,r);float ha=exp(-max(r-w*.6,0.)/(w*1.15))*f;o=vec4((c.rgb*(s*1.15+ha*.42)+vec3(co*d.w))*al*d.z,al);}
else o=vec4(c.rgb*s*al*d.z,s*al);}
else if(k<2.5)o=vec4(c.rgb*m*c.a,c.a*(1.-d.w));
else if(k<3.5){float r=length(p);float f=max(1.-r,0.);f=mix(f*f*f,exp(-r*r*5.)*smoothstep(1.,.7,r),d.x);o=vec4(c.rgb*c.a*f,0);}
else{vec3 t=texture(T,p).rgb;if(b.z<.5)o=vec4(c.rgb*t.r*c.a,t.r*c.a);else{float cor=smoothstep(.55,1.,t.g);o=vec4((c.rgb*(t.g*1.05+t.b*.16)+vec3(cor*.55))*c.a,min(1.,t.g*.8+t.r*.5)*c.a);}}
}`;
/* funções prontas para os fundos: h21, ruido, fbm (4), fbm6, estrelas(p,dens), rot(a), pal(t,a,b,c,d) */
const LIB=`uniform float t,energia,batida,leve;uniform vec2 M;uniform vec4 P[16];
float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ruido(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),u.x),mix(h21(i+vec2(0,1)),h21(i+1.),u.x),u.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ruido(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
float fbm6(vec2 p){float s=0.,a=.5;int n=leve>.5?3:6;for(int i=0;i<n;i++){s+=a*ruido(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 pal(float x,vec3 a,vec3 b,vec3 c,vec3 d){return a+b*cos(6.28318*(c*x+d));}
float estrelas(vec2 p,float dens){vec2 i=floor(p),f=fract(p)-.5;float h=h21(i);if(h>dens)return 0.;vec2 o=vec2(h21(i+7.1),h21(i+3.7))-.5;float r=length(f-o*.7);return exp(-r*r*260.)*(.4+.6*sin(t*(1.+3.*h21(i+1.3))+h*900.))*(.3+h21(i+9.));}
`;
const FBP='vec3 fundo(vec2 p,vec2 uv){return vec3(0);}';
const FDN=H+`in vec2 uv;uniform sampler2D T;uniform vec2 px;uniform float pr;out vec4 o;
vec3 s(vec2 d){return texture(T,uv+d*px).rgb;}
void main(){vec3 c=s(vec2(0))*4.+s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1));c/=8.;if(pr>.5){float m=max(c.r,max(c.g,c.b));c=min(c*smoothstep(.12,.75,m),vec3(6));}o=vec4(c,1);}`;
const FUP=H+`in vec2 uv;uniform sampler2D T;uniform vec2 px;uniform float k;out vec4 o;
vec3 s(vec2 d){return texture(T,uv+d*px).rgb;}
void main(){vec3 c=(s(vec2(-1,0))+s(vec2(1,0))+s(vec2(0,-1))+s(vec2(0,1)))*2.+s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1));o=vec4(c/12.*k,1);}`;
const FFI=H+`in vec2 uv;uniform sampler2D T,U;uniform vec2 R;uniform vec4 W[6];uniform float ab,bl,t,vi,cz;uniform vec4 fl;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 q=uv*R,of=vec2(0);float an=0.;for(int i=0;i<6;i++){vec4 w=W[i];if(w.w==0.)continue;vec2 d=q-vec2(w.x,R.y-w.y);float L=length(d);float x=(L-w.z)/(R.y*.055);if(abs(x)<1.){float f=sin(x*3.14159)*(1.-x*x);of+=d/max(L,.01)*f*w.w;an+=abs(f*w.w);}}
vec2 u=uv-of/R;vec2 c=u-.5;vec2 e=c*ab+normalize(c+1e-5)*an/R.y*.4;
vec3 k=vec3(texture(T,u+e).r,texture(T,u).g,texture(T,u-e).b)+vec3(texture(U,u+e).r,texture(U,u).g,texture(U,u-e).b)*bl;
k+=fl.rgb*fl.a;float g=dot(k,vec3(.3,.6,.1));k=mix(k,vec3(g)*.8,cz);
vec2 v=(uv-.5)*vec2(R.x/R.y,1);k*=1.-vi*smoothstep(.45,1.15,length(v)*1.05);
float m=max(k.r,max(k.g,k.b));float y=1.-exp(-m*1.25);k*=y/max(m,1e-4);k+=min(max(m-1.2,0.)*.13,.4); // satura para branco como luz de verdade
k+=(h(q+t)-.5)/200.;o=vec4(k,1);}`;
const VG=H+`uniform vec4 G,X;uniform vec2 R;uniform mat3 Z;uniform vec4 ea[16],eb[16];uniform int ne;uniform float w,sub;out float s;out float q;out vec2 wp;
vec2 df(vec2 p){vec2 D=vec2(0);for(int i=0;i<16;i++){if(i>=ne)break;vec4 a=ea[i],b=eb[i];vec2 d=p-a.xy;float r=length(d);
if(b.y>.5){float x=r/a.w;if(x<2.2)D+=d/max(r,.01)*a.z*exp(-x*x)*smoothstep(0.,.5,x);continue;}
float z=b.x-r/1100.;if(z<=0.)continue;float sp=a.w*(1.+b.x*1.6);float f=exp(-r*r/(sp*sp));D+=d/max(r,.01)*a.z*f*exp(-z*3.2)*sin(z*10.)*1.6*smoothstep(0.,a.w*.35,r);}
float L=length(D);return D*(70.*tanh(L/70.)/max(L,1e-4));}
void main(){int nx=int(X.x)+1,ny=int(X.y)+1,su=int(sub);int i=gl_InstanceID;bool hz=i<ny*nx*su;vec2 a,b,cel=G.zw/X.xy;
if(hz){int l=i/(nx*su),k=i-l*nx*su;a=vec2(float(k)/sub*cel.x,float(l)*cel.y);b=a+vec2(cel.x/sub,0);}else{i-=ny*nx*su;int l=i/(ny*su),k=i-l*ny*su;a=vec2(float(l)*cel.x,float(k)/sub*cel.y);b=a+vec2(0,cel.y/sub);}
a=min(a,G.zw);b=min(b,G.zw);a+=G.xy;b+=G.xy;vec2 da=df(a),db=df(b);a+=da;b+=db;int v=gl_VertexID;vec2 e=vec2(v==1||v==2||v==4?1.:0.,v==2||v==4||v==5?1.:-1.);
vec2 A=(Z*vec3(a,1)).xy,B=(Z*vec3(b,1)).xy,T=B-A;T/=max(length(T),1e-4);vec2 P=mix(A,B,e.x)+vec2(-T.y,T.x)*e.y*(w+1.);s=e.y*(w+1.);wp=mix(a,b,e.x);q=clamp(length(mix(da,db,e.x))/30.,0.,1.);vec2 z=P/R*2.-1.;gl_Position=vec4(z.x,-z.y,0,1);}`;
const FG=H+`in float s;in float q;in vec2 wp;uniform vec3 c1,c2;uniform float al,w;uniform vec4 G;out vec4 o;
void main(){float l=1.-smoothstep(w-.6,w+.8,abs(s));float a=al*(1.+q*3.)+q*q*1.4;o=vec4((mix(c1,c2,smoothstep(.1,.85,q))+q*q*q*.5)*a*l,1);}`;
function pr(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost()){const e=gl.getShaderInfoLog(h);console.error('shader: '+e+'\n'+s.split('\n').map((l,i)=>i+1+': '+l).slice(0,120).join('\n'));throw Error(e)}gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(gl.getProgramInfoLog(p));
  const u={};return{p,u:n=>n in u?u[n]:u[n]=gl.getUniformLocation(p,n)}}
let PI,PD,PU,PF,PG,PB,vao,vazio,buf,atl,sampOk;const cap=60000,F=new Float32Array(cap*16);let n=0,cmd=[],bl=-1,ini=0;
const alvos={};function alvo(nome,w,h,st){let a=alvos[nome];if(a&&a.w==w&&a.h==h)return a;if(a){gl.deleteTexture(a.t);gl.deleteFramebuffer(a.f);a.r&&gl.deleteRenderbuffer(a.r)}
  a=alvos[nome]={w,h,t:gl.createTexture(),f:gl.createFramebuffer()};gl.bindTexture(gl.TEXTURE_2D,a.t);hdr?gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null):gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,a.t,0);if(st){a.r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,a.r);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH24_STENCIL8,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.RENDERBUFFER,a.r)}
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!=gl.FRAMEBUFFER_COMPLETE&&hdr){hdr=false;delete alvos[nome];return alvo(nome,w,h,st)}return a}
let fundoSrc='';function liga(){hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));for(const k in alvos)delete alvos[k];
  PI=pr(VI,FI);PD=pr(VQ,FDN);PU=pr(VQ,FUP);PF=pr(VQ,FFI);PG=pr(VG,FG);vazio=gl.createVertexArray();vao=gl.createVertexArray();buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}
  atl=gl.createTexture();sujoA=true;E.fundo(fundoSrc)}
E.fundo=src=>{fundoSrc=src||'';const mk=s=>pr(VQ,H+LIB+(s||FBP)+`
in vec2 uv;uniform vec4 V;out vec4 o;void main(){vec2 u=vec2(uv.x,1.-uv.y);vec2 p=u*V.xy+V.zw;o=vec4(max(fundo(p,u),0.),1);}`);try{PB=mk(fundoSrc)}catch(e){PB=mk('')}};
/* ---------- letras: atlas de glifos (vermelho = cheio, verde = tubo, azul = halo) ---------- */
const ac=document.createElement('canvas');ac.width=ac.height=2048;const A2=ac.getContext('2d',{willReadFrequently:false});let gx=0,gy=0,gh=0,sujoA=true,glifos=new Map();
E.vg=0;function limpaA(){E.vg++;A2.globalCompositeOperation='source-over';A2.fillStyle='#000';A2.fillRect(0,0,2048,2048);gx=gy=2;gh=0;glifos=new Map();sujoA=true}limpaA();E.fontesProntas=limpaA;
function glifo(f,ch,tam){const b=tam<=20?24:tam<=44?48:tam<=96?96:176,k=f+b+ch;let q=glifos.get(k);if(q)return q;const m=b*.42|0;A2.font=`${b}px ${f}`;const av=A2.measureText(ch).width,w=Math.ceil(av+m*2),h=Math.ceil(b*1.25+m*2);if(gx+w>2046){gx=2;gy+=gh+2;gh=0}if(gy+h>2046){limpaA();return glifo(f,ch,tam)}
  A2.save();A2.beginPath();A2.rect(gx,gy,w,h);A2.clip();A2.globalCompositeOperation='lighter';A2.textBaseline='middle';A2.textAlign='left';A2.lineJoin='round';const x=gx+m,y=gy+h/2;A2.fillStyle='#f00';A2.fillText(ch,x,y);A2.strokeStyle='#0f0';A2.lineWidth=Math.max(2,b*.034);A2.strokeText(ch,x,y);
  A2.shadowColor='#00f';A2.shadowBlur=b*.3;A2.shadowOffsetX=5000;A2.strokeStyle='#fff';A2.lineWidth=b*.07;A2.strokeText(ch,x-5000,y);A2.strokeText(ch,x-5000,y);A2.restore();
  q={b,av,m,w,h,u:[gx/2048,gy/2048,(gx+w)/2048,(gy+h)/2048]};glifos.set(k,q);gx+=w+2;gh=Math.max(gh,h);sujoA=true;return q}
/* ---------- cores ---------- */
const cores=new Map(),c1=document.createElement('canvas').getContext('2d',{willReadFrequently:true});c1.canvas.width=c1.canvas.height=1;
const cor=E.cor=s=>{if(Array.isArray(s))return s;let c=cores.get(s);if(c)return c;if(/^#[0-9a-f]{3}$/i.test(s))c=[1,2,3].map(i=>parseInt(s[i]+s[i],16)/255).concat(1);else if(/^#[0-9a-f]{6}$/i.test(s))c=[1,3,5].map(i=>parseInt(s.substr(i,2),16)/255).concat(1);else{c1.clearRect(0,0,1,1);c1.fillStyle='#000';c1.fillStyle=String(s);c1.fillRect(0,0,1,1);const d=c1.getImageData(0,0,1,1).data,a=d[3]/255;c=[d[0]/255,d[1]/255,d[2]/255,a]}if(cores.size>4000)cores.clear();cores.set(s,c);return c};
/* ---------- fila de desenho ---------- */
function lote(b){if(b!=bl){fecha();bl=b}}function fecha(){if(n>ini)cmd.push([bl,ini,n-ini]);ini=n}
function pos(a,b,c,d,e,f,w,k,C,al,x,y,z,q){if(n>=cap)return;const i=n++*16;F[i]=a;F[i+1]=b;F[i+2]=c;F[i+3]=d;F[i+4]=e;F[i+5]=f;F[i+6]=w;F[i+7]=k;F[i+8]=C[0];F[i+9]=C[1];F[i+10]=C[2];F[i+11]=al*C[3];F[i+12]=x;F[i+13]=y;F[i+14]=z;F[i+15]=q}
const seg=(a,b,c,d,w,C,al,neon,w2,a2,gn,mi)=>{let k=1;if(w<.6){k=w/.6;w2=w2/w*.6;w=.6}lote(1);pos(a,b,c,d,0,0,w,neon?0:1,C,al*k,w2,a2,gn,mi)};
const tri=(a,b,c,d,e,f,C,al,i,j,k,ad)=>{lote(0);pos(a,b,c,d,e,f,0,2,C,al,i,j,k,ad)};
/* ---------- contexto 2D imitado ---------- */
let m=[1,0,0,1,0,0],pil=[],sub=[],at=null,cl=0;const st={globalAlpha:1,strokeStyle:'#fff',fillStyle:'#fff',lineWidth:1,font:'20px sans-serif',textAlign:'left',textBaseline:'alphabetic',lineDashOffset:0,dash:[],lineCap:'',lineJoin:'',globalCompositeOperation:'source-over'};
const esc=()=>Math.sqrt(Math.abs(m[0]*m[3]-m[1]*m[2])),TX=(x,y)=>m[0]*x+m[2]*y+m[4],TY=(x,y)=>m[1]*x+m[3]*y+m[5];
let cx=0,cy=0;function ponto(x,y){cx=x;cy=y;const X=TX(x,y),Y=TY(x,y);if(X!==X||Y!==Y)return;if(!at){at=[X,Y];sub.push(at)}else at.push(X,Y)}
function mul(a,b,c,d,e,f){const q=m;m=[q[0]*a+q[2]*b,q[1]*a+q[3]*b,q[0]*c+q[2]*d,q[1]*c+q[3]*d,q[0]*e+q[2]*f+q[4],q[1]*e+q[3]*f+q[5]]}
const g=E.g={beginPath(){sub=[];at=null},moveTo(x,y){at=null;ponto(x,y)},lineTo(x,y){ponto(x,y)},closePath(){if(at&&at.length>2){at.push(at[0],at[1]);at.f=1;const x=at[0],y=at[1];at=null;g._r=[x,y]}},
 arc(x,y,r,a=0,b=Math.PI*2,anti){g.ellipse(x,y,r,r,0,a,b,anti)},
 ellipse(x,y,rx,ry,ro,a=0,b=Math.PI*2,anti){const T=Math.PI*2;let d=b-a;if(anti){if(d>0)d=d%T-T;if(d<-T)d=-T}else{if(d<0)d=d%T+T;if(d>T)d=T}const k=Math.max(3,Math.min(72,Math.ceil(Math.abs(d)*Math.sqrt(Math.max(rx,ry)*esc())*.62+2))),c=Math.cos(ro),s=Math.sin(ro);for(let i=0;i<=k;i++){const q=a+d*i/k,u=Math.cos(q)*rx,v=Math.sin(q)*ry;ponto(x+u*c-v*s,y+u*s+v*c)}},
 quadraticCurveTo(a,b,x,y){const X=cx,Y=cy;for(let i=1;i<=14;i++){const t=i/14,q=1-t;ponto(q*q*X+2*q*t*a+t*t*x,q*q*Y+2*q*t*b+t*t*y)}},
 bezierCurveTo(a,b,c,d,x,y){const X=cx,Y=cy;for(let i=1;i<=20;i++){const t=i/20,q=1-t;ponto(q*q*q*X+3*q*q*t*a+3*q*t*t*c+t*t*t*x,q*q*q*Y+3*q*q*t*b+3*q*t*t*d+t*t*t*y)}},
 rect(x,y,w,h){at=null;ponto(x,y);ponto(x+w,y);ponto(x+w,y+h);ponto(x,y+h);g.closePath()},
 save(){pil.push([m.slice(),{...st,dash:st.dash},cl])},restore(){const p=pil.pop();if(!p)return;m=p[0];Object.assign(st,p[1]);if(cl!=p[2]){cl=p[2];fecha();cmd.push(['fim',cl])}},
 translate(x,y){mul(1,0,0,1,x,y)},rotate(a){const c=Math.cos(a),s=Math.sin(a);mul(c,s,-s,c,0,0)},scale(x,y=x){mul(x,0,0,y,0,0)},transform:mul,setTransform(a,b,c,d,e,f){m=typeof a=='object'?[a.a,a.b,a.c,a.d,a.e,a.f]:[a,b,c,d,e,f]},getTransform(){return{a:m[0],b:m[1],c:m[2],d:m[3],e:m[4],f:m[5]}},resetTransform(){m=[1,0,0,1,0,0]},
 setLineDash(d){st.dash=d.length%2?d.concat(d):d},getLineDash:()=>st.dash,
 stroke(){traca(cor(st.strokeStyle),st.lineWidth,st.globalAlpha,false,1,0)},
 fill(){const C=cor(st.fillStyle);for(const s of sub)enche(s,C,st.globalAlpha,1,1,0)},
 fillRect(x,y,w,h){const a=TX(x,y),b=TY(x,y),c=TX(x+w,y),d=TY(x+w,y),e=TX(x+w,y+h),f=TY(x+w,y+h),i=TX(x,y+h),j=TY(x,y+h),C=cor(st.fillStyle);tri(a,b,c,d,e,f,C,st.globalAlpha,1,1,1,0);tri(a,b,e,f,i,j,C,st.globalAlpha,1,1,1,0)},
 strokeRect(x,y,w,h){const s=sub,a=at;g.beginPath();g.rect(x,y,w,h);g.stroke();sub=s;at=a},clearRect(){},
 clip(){fecha();const i=n;for(const s of sub)enche(s,[0,0,0,0],0,1,1,0);cl++;cmd.push(['clip',cl,i,n-i]);ini=n},
 measureText(s){const{f,t}=fonte();return{width:larg(String(s),f,t)}},fillText(s,x,y){letras(String(s),x,y,0,cor(st.fillStyle),st.globalAlpha)},strokeText(s,x,y){letras(String(s),x,y,1,cor(st.strokeStyle),st.globalAlpha)},createLinearGradient(){return{addColorStop(p,c){this.c??=c},toString(){return this.c||'#fff'}}}};
g.createRadialGradient=g.createLinearGradient;for(const k of Object.keys(st))if(k!='dash')Object.defineProperty(g,k,{get:()=>st[k],set:v=>{st[k]=v}});g.canvas=cv;
function traca(C,l,a,neon,gn,mi){const w=l*esc()/2,D=st.dash;if(a<=.003||w<=0)return;for(const s of sub){if(s.length==2){seg(s[0],s[1],s[0],s[1],w,C,a,neon,w,1,gn,mi);continue}
  if(D.length){const e=esc(),T=D.reduce((x,y)=>x+y,0)*e;if(T>.5){let q=((st.lineDashOffset*e)%T+T)%T,i=0;while(q>=D[i]*e){q-=D[i]*e;i=(i+1)%D.length}for(let k=2;k<s.length;k+=2){let x=s[k-2],y=s[k-1];const L=Math.hypot(s[k]-x,s[k+1]-y);if(!L)continue;const ux=(s[k]-x)/L,uy=(s[k+1]-y)/L;let r=0,lim=0;while(r<L&&lim++<500){const p=Math.min(D[i]*e-q,L-r);if(!(i%2)&&p>0)seg(x+ux*r,y+uy*r,x+ux*(r+p),y+uy*(r+p),w,C,a,neon,w,1,gn,mi);r+=p;q+=p;if(q>=D[i]*e-1e-6){q=0;i=(i+1)%D.length}}}continue}}
  for(let k=2;k<s.length;k+=2)seg(s[k-2],s[k-1],s[k],s[k+1],w,C,a,neon,w,1,gn,mi)}}
/* polígono em triângulos (corte de orelhas); i0/i1 = brilho em cima/embaixo, para vidro em degradê */
function enche(s,C,a,i0,i1,ad){let L=s.length>>1;if(L>2&&s[0]==s[L*2-2]&&s[1]==s[L*2-1])L--;if(L<3||L>400)return;let y0=1e9,y1=-1e9;for(let i=0;i<L;i++){y0=Math.min(y0,s[i*2+1]);y1=Math.max(y1,s[i*2+1])}const br=i=>i0==i1?i0:i0+(i1-i0)*(s[i*2+1]-y0)/Math.max(1,y1-y0);
  const cr=(a,b,c)=>(s[b*2]-s[a*2])*(s[c*2+1]-s[a*2+1])-(s[b*2+1]-s[a*2+1])*(s[c*2]-s[a*2]),T=(a1,b,c)=>tri(s[a1*2],s[a1*2+1],s[b*2],s[b*2+1],s[c*2],s[c*2+1],C,a,br(a1),br(b),br(c),ad);
  let ar=0,cv=true,sg=0;for(let i=0;i<L;i++){const j=(i+1)%L,k=(i+2)%L;ar+=s[i*2]*s[j*2+1]-s[j*2]*s[i*2+1];const c=cr(i,j,k);if(Math.abs(c)>1e-3){if(!sg)sg=Math.sign(c);else if(Math.sign(c)!=sg)cv=false}}
  if(cv){for(let i=2;i<L;i++)T(0,i-1,i);return}const I=[...Array(L).keys()];if(ar<0)I.reverse();let lim=L*L;while(I.length>3&&lim-->0){let ok=false;for(let i=0;i<I.length;i++){const a1=I[(i+I.length-1)%I.length],b=I[i],c=I[(i+1)%I.length];if(cr(a1,b,c)<=0)continue;let d=false;for(const p of I){if(p==a1||p==b||p==c)continue;if(cr(a1,b,p)>=0&&cr(b,c,p)>=0&&cr(c,a1,p)>=0){d=true;break}}if(d)continue;T(a1,b,c);I.splice(i,1);ok=true;break}if(!ok)break}if(I.length>=3)for(let i=2;i<I.length;i++)T(I[0],I[i-1],I[i])}
function fonte(){const q=/^\s*(?:(\w+)\s+)?([\d.]+)px\s+(.*)$/.exec(st.font)||[0,'',20,'sans-serif'];return{f:q[3],t:+q[2]}}
function larg(s,f,t){let w=0;const T=t*esc();for(const c of s){const q=glifo(f,c,T);w+=q.av*t/q.b}return w}
function letras(s,x,y,modo,C,a){const{f,t}=fonte(),T=t*esc();if(a<=.003)return;let X=x;const al=st.textAlign;if(al=='center')X-=larg(s,f,t)/2;else if(al=='right'||al=='end')X-=larg(s,f,t);if(st.textBaseline=='alphabetic')y-=t*.35;else if(st.textBaseline=='top')y+=t*.55;else if(st.textBaseline=='bottom')y-=t*.55;
  lote(0);for(const c of s){const q=glifo(f,c,T),k=t/q.b,w=q.w*k,h=q.h*k,x0=X-q.m*k,y0=y-h/2;if(c!=' ')pos(TX(x0,y0),TY(x0,y0),m[0]*w,m[1]*w,m[2]*h,m[3]*h,modo,4,C,a,...q.u);X+=q.av*k}}
E.neon=(c,l,a,gn=1,mi=.85)=>traca(cor(c),l,a,true,gn,mi);
E.vidro=(c,a,i0,i1,ad)=>{const C=cor(c);for(const s of sub)enche(s,C,a,i0,i1,ad)};
E.face=(x1,y1,x2,y2,x3,y3,c,a,i,j,k,ad)=>tri(TX(x1,y1),TY(x1,y1),TX(x2,y2),TY(x2,y2),TX(x3,y3),TY(x3,y3),cor(c),a,i,j,k,ad);
E.luz=(x,y,r,c,a=.6,du=0)=>{lote(0);pos(TX(x,y),TY(x,y),0,0,0,0,r*esc(),3,cor(c),a,du,0,0,0)};
E.risco=(x1,y1,x2,y2,l1,l2,c,a1,a2,gn,mi)=>{const e=esc()/2;seg(TX(x1,y1),TY(x1,y1),TX(x2,y2),TY(x2,y2),Math.max(.3,l1*e),C0(c),a1,true,Math.max(.1,l2*e),a1?a2/a1:0,gn,mi)};const C0=cor;
/* fixo: grava o desenho de fn na 1ª vez e depois só copia (muito mais barato). Troque a chave quando algo mudar. Não vale com clip nem grade dentro */
const fixos=new Map();E.fixo=(chave,fn)=>{let q=fixos.get(chave);const M=m;if(q&&q.L==E.vg&&q.w==cv.width&&Math.abs(q.m[0]-M[0])+Math.abs(q.m[1]-M[1])+Math.abs(q.m[2]-M[2])+Math.abs(q.m[3]-M[3])<1e-6){const dx=M[4]-q.m[4],dy=M[5]-q.m[5];for(const[b,i,k]of q.r){if(n+k>cap)return;lote(b);const o=n*16;F.set(q.d.subarray(i*16,(i+k)*16),o);if(dx||dy)for(let j=o;j<o+k*16;j+=16){F[j]+=dx;F[j+1]+=dy;const t=F[j+7];if(t<2.5){F[j+2]+=dx;F[j+3]+=dy;if(t>1.5){F[j+4]+=dx;F[j+5]+=dy}}}n+=k}return}
  fecha();const c0=cmd.length,n0=n,m0=m.slice();fn();fecha();const r=cmd.slice(c0);if(r.some(c=>typeof c[0]!='number'))return;if(fixos.size>90)fixos.delete(fixos.keys().next().value);fixos.set(chave,{m:m0,w:cv.width,L:E.vg,d:F.slice(n0*16,n*16),r:r.map(c=>[c[0],c[1]-n0,c[2]])})};E.limpaFixos=()=>fixos.clear();
E.grade=o=>{fecha();cmd.push(['grade',o,m.slice()])};
/* ---------- quadro ---------- */
function executa(w,h){fecha();if(n){gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,F.subarray(0,n*16),gl.STREAM_DRAW)}
  if(sujoA){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atl);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ac);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);sujoA=false}
  const usa=()=>{gl.useProgram(PI.p);gl.uniform2f(PI.u('R'),w,h);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atl);gl.uniform1i(PI.u('T'),0);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf)},des=(i,q)=>{for(let k=0;k<4;k++)gl.vertexAttribPointer(k,4,gl.FLOAT,false,64,i*64+k*16);gl.drawArraysInstanced(gl.TRIANGLES,0,6,q)},mis=b=>{b?(gl.blendEquation(gl.MAX),gl.blendFunc(gl.ONE,gl.ONE)):(gl.blendEquation(gl.FUNC_ADD),gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA))};
  gl.enable(gl.BLEND);gl.viewport(0,0,w,h);let us=false;for(const c of cmd){if(c[0]=='grade'){const q=c[1],z=c[2];gl.useProgram(PG.p);gl.bindVertexArray(vazio);const U=PG.u;gl.uniform4f(U('G'),q.x,q.y,q.w,q.h);const X=Math.round(q.w/q.passo),Y=Math.round(q.h/q.passo),s=E.leve?1:2;gl.uniform4f(U('X'),X,Y,0,0);gl.uniform1f(U('sub'),s);gl.uniform2f(U('R'),w,h);gl.uniformMatrix3fv(U('Z'),false,[z[0],z[1],0,z[2],z[3],0,z[4],z[5],1]);gl.uniform1i(U('ne'),q.ev.length);if(q.ev.length){gl.uniform4fv(U('ea[0]'),q.ev.flatMap(e=>[e.x,e.y,e.f,e.r]));gl.uniform4fv(U('eb[0]'),q.ev.flatMap(e=>[e.t,e.c?1:0,0,0]))}gl.uniform1f(U('w'),Math.max(.5,q.l*Math.sqrt(Math.abs(z[0]*z[3]-z[1]*z[2]))/2));gl.uniform1f(U('al'),q.a);gl.uniform3fv(U('c1'),cor(q.cor).slice(0,3));gl.uniform3fv(U('c2'),cor(q.cor2).slice(0,3));mis(1);gl.drawArraysInstanced(gl.TRIANGLES,0,6,((X+1)*(Y+1)*2)*s);us=false;continue}
    if(!us){usa();us=true}
    if(c[0]=='clip'){gl.enable(gl.STENCIL_TEST);gl.colorMask(false,false,false,false);gl.stencilFunc(gl.EQUAL,c[1]-1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);des(c[2],c[3]);gl.colorMask(true,true,true,true);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);gl.stencilFunc(gl.EQUAL,c[1],255)}
    else if(c[0]=='fim'){gl.disable(gl.SCISSOR_TEST);if(!c[1]){gl.clearStencil(0);gl.clear(gl.STENCIL_BUFFER_BIT);gl.disable(gl.STENCIL_TEST)}else{gl.stencilFunc(gl.LESS,c[1],255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);gl.colorMask(false,false,false,false);gl.useProgram(PD.p);gl.bindVertexArray(vazio);gl.drawArrays(gl.TRIANGLES,0,3);gl.colorMask(true,true,true,true);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);gl.stencilFunc(gl.EQUAL,c[1],255);us=false}}
    else{mis(c[0]);des(c[1],c[2])}}
  gl.disable(gl.STENCIL_TEST);gl.disable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);E.tracos+=n;E.lotes+=cmd.length;n=ini=0;cmd=[];bl=-1;pil=[];cl=0;sub=[];at=null}
E.comeca=()=>{E.tracos=E.lotes=0;n=ini=0;cmd=[];bl=-1;pil=[];cl=0;Object.assign(st,{globalAlpha:1,dash:[],lineDashOffset:0});m=[1,0,0,1,0,0]};
const passe=(p,a)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,a?a.f:null);gl.viewport(0,0,a?a.w:cv.width,a?a.h:cv.height);gl.useProgram(p.p);gl.bindVertexArray(vazio);gl.disable(gl.BLEND)},tex=(p,nome,u,t)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(p.u(nome),u)};
/* q: {t,energia,batida,P(Float32Array 64),V:[w,h,x,y do mundo visível],choques,ab,bloom,vinheta,flash,cinza} */
E.cena=q=>{const w=cv.width,h=cv.height,L=E.leve;
  if(fundoSrc){const d=L?5:2.5,b=alvo('fundo',Math.max(8,w/d|0),Math.max(8,h/d|0));passe(PB,b);const U=PB.u;gl.uniform1f(U('t'),q.t%3600);gl.uniform1f(U('energia'),q.energia);gl.uniform1f(U('batida'),q.batida);gl.uniform1f(U('leve'),L?1:0);gl.uniform2f(U('M'),q.V[0]+2*q.V[2],q.V[1]+2*q.V[3]);gl.uniform4fv(U('P[0]'),q.P);gl.uniform4f(U('V'),...q.V);gl.drawArrays(gl.TRIANGLES,0,3)}
  const c=alvo('cena',w,h,true);gl.bindFramebuffer(gl.FRAMEBUFFER,c.f);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,1);gl.clearStencil(0);gl.clear(gl.COLOR_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
  if(fundoSrc){const p=PU;passe(p,c);tex(p,'T',0,alvos.fundo.t);gl.uniform2f(p.u('px'),.35/alvos.fundo.w,.35/alvos.fundo.h);gl.uniform1f(p.u('k'),1);gl.drawArrays(gl.TRIANGLES,0,3)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,c.f);executa(w,h);
  const N=L?4:6;let a=c;const B=[];for(let i=0;i<N;i++){const d=2<<i,b=alvo('b'+i,Math.max(2,w/d|0),Math.max(2,h/d|0));passe(PD,b);tex(PD,'T',0,a.t);gl.uniform2f(PD.u('px'),1/a.w,1/a.h);gl.uniform1f(PD.u('pr'),i?0:1);gl.drawArrays(gl.TRIANGLES,0,3);B.push(b);a=b}
  for(let i=N-1;i>0;i--){passe(PU,B[i-1]);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);tex(PU,'T',0,B[i].t);gl.uniform2f(PU.u('px'),1/B[i].w,1/B[i].h);gl.uniform1f(PU.u('k'),[0,.9,.85,.8,.75,.7][i]);gl.drawArrays(gl.TRIANGLES,0,3)}
  passe(PF,null);tex(PF,'T',0,c.t);tex(PF,'U',1,B[0].t);const U=PF.u;gl.uniform2f(U('R'),w,h);const Wv=new Float32Array(24);q.choques.slice(0,6).forEach((s,i)=>Wv.set(s,i*4));gl.uniform4fv(U('W[0]'),Wv);gl.uniform1f(U('ab'),q.ab);gl.uniform1f(U('bl'),q.bloom);gl.uniform1f(U('t'),q.t%7);gl.uniform1f(U('vi'),q.vinheta);gl.uniform1f(U('cz'),q.cinza||0);gl.uniform4f(U('fl'),...q.flash);gl.drawArrays(gl.TRIANGLES,0,3)};
E.hud=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);executa(cv.width,cv.height)};
cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',liga);liga();return E};
