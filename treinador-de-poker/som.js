'use strict';
/* Sons sintetizados na hora (Web Audio), sem arquivos. Panorama segue o lugar do jogador na mesa. */
(()=>{const {mem,salvar}=App;let c=null,bus,rev,ru;const r=(a,b)=>a+Math.random()*(b-a);
const vol=()=>mem.som==null?.7:mem.som;
function montar(ctx){const o=ctx.createGain(),cp=ctx.createDynamicsCompressor(),cv=ctx.createConvolver(),rg=ctx.createGain(),n=ctx.sampleRate;cp.threshold.value=-14;cp.ratio.value=4;cp.attack.value=.002;cp.release.value=.12;
 const ir=ctx.createBuffer(2,n*.45,n);for(let k=0;k<2;k++){const d=ir.getChannelData(k);let y=0;for(let i=0;i<d.length;i++){y+=.35*((Math.random()*2-1)-y);d[i]=y*Math.exp(-i/n/.085)}}cv.buffer=ir;rg.gain.value=.22;
 o.connect(cp);cv.connect(rg);rg.connect(o);cp.connect(ctx.destination);const b=ctx.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return{o,cv,b}}
function voz(x,pan,g,s){const p=x.ctx.createStereoPanner(),v=x.ctx.createGain();p.pan.value=pan;v.gain.value=g;v.connect(p);p.connect(x.o);const e=x.ctx.createGain();e.gain.value=s;p.connect(e);e.connect(x.cv);return v}
function ruido(x,t,d,tipo,f0,f1,q,g,out,at=.004){const s=x.ctx.createBufferSource(),f=x.ctx.createBiquadFilter(),e=x.ctx.createGain();s.buffer=x.b;f.type=tipo;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(g,t+at);e.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(e);e.connect(out);s.start(t,r(0,.6),d+.02)}
function tom(x,t,d,f0,f1,g,out,tipo='sine',at=.0015){const s=x.ctx.createOscillator(),e=x.ctx.createGain();s.type=tipo;s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(f1,t+Math.min(d,.06));e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(g,t+at);e.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(e);e.connect(out);s.start(t);s.stop(t+d+.02)}
/* fichas de argila: parciais inarmônicos curtos mais o estalo do contato */
const ficha=(x,t,g,o)=>{const f=r(2500,3300);[[1,.5,.045],[1.47,.38,.034],[2.09,.24,.024],[2.76,.12,.016]].forEach(([k,a,d])=>tom(x,t,d*r(.85,1.25),f*k,f*k*.995,a*g,o,'sine',.0008));ruido(x,t,.012,'highpass',3800,3800,.7,.55*g,o,.0008);tom(x,t,.03,r(420,560),300,.25*g,o)};
const S={
 carta(x,t,o){ruido(x,t,.085,'bandpass',r(1500,1900),r(4200,5200),.9,.75,o,.03);ruido(x,t+.075,.03,'lowpass',2600,900,.8,.85,o,.001);tom(x,t+.075,.04,210,120,.3,o)},
 fichas(x,t,o,n=4){for(let i=0;i<n;i++)ficha(x,t+i*r(.028,.05),r(.55,.95),o)},
 passar(x,t,o){[0,.115].forEach((d,i)=>{tom(x,t+d,.085,r(200,220),95,.95-i*.2,o);tom(x,t+d,.04,r(520,580),380,.3,o);ruido(x,t+d,.018,'lowpass',2400,900,.7,.5,o,.001)})},
 desistir(x,t,o){ruido(x,t,.19,'bandpass',3300,1100,.8,.6,o,.05);ruido(x,t+.16,.04,'lowpass',1500,500,.7,.4,o,.002)},
 vez(x,t,o){[[659.3,0],[987.8,.1]].forEach(([f,d])=>{tom(x,t+d,.42,f,f,.32,o,'sine',.006);tom(x,t+d,.16,f*3,f*3,.05,o)})},
 ganhar(x,t,o){for(let i=0;i<13;i++)ficha(x,t+i*r(.034,.046)+i*i*.0012,r(.45,.9),o)},
 meu(x,t,o){S.ganhar(x,t,o);[523.3,659.3,784,1046.5].forEach((f,i)=>{tom(x,t+.12+i*.085,.55,f,f,.22,o,'sine',.006);tom(x,t+.12+i*.085,.2,f*2,f*2,.05,o)})},
 certo(x,t,o){[[659.3,0],[880,.085]].forEach(([f,d])=>tom(x,t+d,.3,f,f,.3,o,'sine',.005))},
 errado(x,t,o){[[233,0],[185,.13]].forEach(([f,d])=>tom(x,t+d,.24,f,f,.34,o,'triangle',.006))}};
const G={carta:.68,fichas:.5,passar:.5,desistir:.75,vez:.5,ganhar:.5,meu:.55,certo:.5,errado:.5};
function tocar(nome,{pan=0,em=0,g=1,n}={}){const v=vol();if(!v||document.hidden)return;if(!c){const K=window.AudioContext||window.webkitAudioContext;if(!K)return;c=new K();ru={ctx:c,...montar(c)}}
 if(c.state!=='running'){c.resume();if(!navigator.userActivation?.hasBeenActive)return}
 S[nome](ru,c.currentTime+.015+em,voz(ru,Math.max(-1,Math.min(1,pan)),G[nome]*v*v*g*1.6,1),n)}
App.som=tocar;App.volume=v=>{if(v!=null){mem.som=v;salvar()}return vol()};
/* para conferência: renderiza um som fora do tempo real */
App.somTeste=async(nome,s=1.6)=>{const o=new OfflineAudioContext(2,44100*s,44100),x={ctx:o,...montar(o)};S[nome](x,.02,voz(x,0,G[nome]*1.6,1));return(await o.startRendering()).getChannelData(0)};
})();
