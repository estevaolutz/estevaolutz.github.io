// Trabalhador do solver (AGPL-3.0-or-later): guarda um jogo resolvido e responde consultas.
let S=null,jogo=null,nucleos=1;const R='23456789TJQKA',N='cdhs';
const id=c=>R.indexOf(c[0])*4+N.indexOf(c[1]),tx=i=>R[i>>2]+N[i&3];
const bruto=l=>{const w=new Float32Array(1326);for(const [a,b,p=1] of l){let x=id(a),y=id(b);if(x>y)[x,y]=[y,x];w[x*(101-x)/2+y-1]=p}return w};
async function ligar(leve){if(S)return;const mt=self.crossOriginIsolated&&typeof SharedArrayBuffer!=='undefined';
 if(mt)try{const m=await import('./mt/solver_poker.js');await m.default();nucleos=Math.max(2,Math.min(leve?6:16,(navigator.hardwareConcurrency||4)-1));await m.initThreadPool(nucleos);S=m;return}catch(e){console.warn('solver: uma thread',e);nucleos=1}
 const m=await import('./st/solver_poker.js');await m.default();S=m}
function achar(a,x){let i=a.indexOf(x);if(i>=0)return i;const[t,v]=x.split(':');if(t==='check'||t==='call'||t==='fold')return a.findIndex(y=>y.startsWith(t));let m=-1,d=1e9;a.forEach((y,k)=>{const[u,z]=y.split(':');if(+z>0&&Math.abs(z-v)<d){d=Math.abs(z-v);m=k}});return m}
function ir(h){const p=[];for(const x of h){jogo.historico(new Uint32Array(p));if(x.startsWith('carta:')){p.push(id(x.slice(6)));continue}const i=achar(jogo.acoes().split('/'),x);if(i<0)throw Error('jogada fora da árvore: '+x);p.push(i)}jogo.historico(new Uint32Array(p))}
async function resolver(c,av){await ligar(c.leve);const lim=c.leve?6e8:1.8e9,teto=c.leve?1.1e9:3e9;if(jogo){jogo.free();jogo=null}
 const ini=c.mesa.length-3,b=['33%,75%','66%','66%'],k=[2,1,1];if(ini===1){b[1]='33%,75%';b[2]='66%';k[1]=2;k[2]=2}if(ini===2){b[2]='33%,75%,a';k[2]=3}
 const nova=()=>{if(jogo)jogo.free();jogo=null;jogo=new S.Jogo(bruto(c.oop),bruto(c.ip),new Uint8Array(c.mesa.map(id)),c.pote,c.stack,b[0],b[1],b[2],'3x',k[0],k[1],k[2],(c.linha||[]).join('/'),c.taxa||0,c.teto||0)};
 nova();let simples=false;if(jogo.memoria(false)>lim){simples=true;b[0]=ini===0?'50%':b[0];b[1]='66%';k[1]=1;k[2]=1;nova()}
 const cheia=jogo.memoria(false),comp=jogo.memoria(true);if(comp>teto)throw Error('Esta situação precisa de mais memória do que este aparelho permite. Tente com menos fichas ou no computador.');
 jogo.alocar(cheia>lim);const t0=performance.now(),alvo=ini?(c.livre?c.alvo:Math.min(.3,c.alvo||1)):Math.max(c.leve?2:0,c.alvo||1),min=[20,60,150][ini];let i=0,e=100;
 while(i<400){jogo.passo();i++;const ver=i>=min&&i%10===0;if(ver)e=jogo.explorabilidade()/c.pote*100;if(ini<2||ver)av({it:i,e,s:(performance.now()-t0)/1000});if(e<=alvo)break}
 jogo.finalizar();return{it:i,e,s:(performance.now()-t0)/1000,nucleos,simples,mb:Math.min(cheia>lim?comp:cheia)/1e6,ok:e<=alvo}}
function no(h){ir(h);const v=jogo.vez(),r={vez:v};if(v<0)return r;r.acoes=jogo.acoes().split('/');const m=jogo.maos(v),l=[];for(const x of m)l.push([tx(x>>8),tx(x&255)]);
 return Object.assign(r,{maos:l,w:Array.from(jogo.normalizados(v)),estr:Array.from(jogo.estrategia()),ev:Array.from(jogo.ev_acoes()),eq:Array.from(jogo.equidade(v))})}
onmessage=async({data:d})=>{try{const r=d.t==='resolver'?await resolver(d.c,p=>postMessage({id:d.id,p})):no(d.h);postMessage({id:d.id,r})}catch(e){postMessage({id:d.id,erro:e&&e.message||String(e)})}};
