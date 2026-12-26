'use strict';
/* Flops resolvidos com antecedência: carregamento, consulta e resumo. Mesa de 6, 100 bb, taxa de 5%. */
(()=>{const {esc,num,carta}=App,E=window.PokerEngine,F=window.FLOPS6;if(!F)return;const R='23456789TJQKA',N='cdhs';
const tx=i=>R[i>>2]+N[i&3],mesaDe=f=>f.split('-').map(x=>tx(+x)),un=(b,T)=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new T(u.buffer)};
App.flopsDe=k=>Object.keys(F[k]||{});App.mesaFlop=mesaDe;const guard=new Map();
/* abre um flop; com troca de naipes, o mesmo flop aparece em quatro cores diferentes */
App.abrirFlop=async(k,f,troca)=>{const u=`flops/${k}_${f}.json`;let j=guard.get(u);if(!j){const x=await fetch(u);if(!x.ok)throw Error('Não consegui abrir este flop. Confira a internet e tente de novo.');j=await x.json();guard.set(u,j);if(guard.size>12)guard.delete(guard.keys().next().value)}
 const p=[...N];if(troca)for(let i=3;i;i--){const z=Math.floor(Math.random()*(i+1));[p[i],p[z]]=[p[z],p[i]]}const tr=c=>c[0]+p[N.indexOf(c[1])],maos=j.m.map(s=>{const l=[];for(let i=0;i<s.length;i+=4)l.push([tr(s.slice(i,i+2)),tr(s.slice(i+2,i+4))]);return l}),nos={};
 for(const[h,v,a,s,e,q,w,nw]of j.n)nos[h]={h,v,a:a.split('/'),b:[s,e,q,w,nw]};
 const no=h=>{const n=nos[h.join('/')];if(!n)return null;if(!n.r){const c=maos[n.v].length,na=n.a.length,s=un(n.b[0],Uint8Array),es=Array(na*c);for(let i=0;i<c;i++){let r=1;for(let a=0;a<na-1;a++){es[a*c+i]=s[a*c+i]/250;r-=es[a*c+i]}es[(na-1)*c+i]=r<.004?0:r}
   n.r={vez:n.v,acoes:n.a,maos:maos[n.v],w:Array.from(un(n.b[4],Uint16Array)),peso:Array.from(un(n.b[3],Uint16Array),x=>x/60000),estr:es,ev:Array.from(un(n.b[1],Int16Array),x=>x/10),eq:Array.from(un(n.b[2],Uint8Array),x=>x/250)}}return n.r};
 /* mãos que cada um ainda tem depois das ações do flop */
 const chegada=h=>[0,1].map(l=>{const w=maos[l].map(()=>null);let ini=null;for(let i=0;i<h.length;i++){const n=no(h.slice(0,i));if(n.vez!==l)continue;const a=n.acoes.indexOf(h[i]),c=n.maos.length;ini=n.peso.map((x,z)=>x*n.estr[a*c+z])}if(!ini){const n=Object.values(nos).find(x=>x.v===l);ini=no(n.h?n.h.split('/'):[]).peso}
   const mx=Math.max(...ini);return maos[l].map((m,z)=>[m[0],m[1],Math.round(ini[z]/mx*1000)/1000]).filter(m=>m[2]>.004)});
 return{mesa:mesaDe(f).map(tr),pote:j.p,stack:j.st,erro:j.erro,no,chegada}};
/* tipos de flop, para o resumo */
const TIPOS=[['Com ás',r=>r.a&&!r.par&&!r.mono],['Rei ou dama no alto',r=>r.r>=10&&!r.a&&!r.par&&!r.mono],['Valete ou dez no alto',r=>r.r>=8&&r.r<10&&!r.par&&!r.mono],['Cartas baixas',r=>r.r<8&&!r.par&&!r.mono],['Com par',r=>r.par],['Três do mesmo naipe',r=>r.mono]];
const tex=f=>{const c=f.split('-').map(Number),r=c.map(x=>x>>2),m=Math.max(...r);return{r:m,a:m===12,par:new Set(r).size<3,mono:new Set(c.map(x=>x&3)).size===1}};
const ap=x=>x?100-x[1][x[0].split('/').findIndex(a=>a==='check:0')]:0;
const barra=(x,p)=>{const a=x[0].split('/');return`<i class="fb">${a.map((y,i)=>i&&x[1][i]>0?`<u style="width:${x[1][i]}%;background:${App.coresSolver(a)[i]}"></u>`:'').join('')}</i>`};
/* consulta */
App.consultaFlops=el=>{const SP=App.situacoesFlop.filter(s=>App.flopsDe(s.k).length);let s=SP[0],ab=null,h=[],L=null,m=null,seq=0;
 const quem=v=>v?s.ip:s.oop,ix=()=>['fffrfc','ffrffc'].includes(s.k)?3:2; /* quem aumentou por último antes do flop */
 function lista(){const l=App.flopsDe(s.k),d=F[s.k],it=l.map(f=>({f,t:tex(f),d:d[f],b:ap(d[f][ix()])})).sort((a,b)=>b.b-a.b),med=q=>q.reduce((a,x)=>a+x.b,0)/q.length;
  const tam=(q,i)=>q.reduce((a,x)=>a+(x.d[ix()][1][i]||0),0)/q.length;
  el.innerHTML=`<p>Como jogar os flops mais importantes, já calculados. Cada situação tem ${num(l.length)} flops, escolhidos para representar todos.</p><div class="lin"><label class="campo">Situação<select id="fs">${SP.map((x,i)=>`<option value="${i}" ${x===s?'selected':''}>${x.n}</option>`).join('')}</select></label></div>
  <h3>${ix()===3?`Quando o ${esc(s.oop.toLowerCase())} passa, quanto o ${esc(s.ip.toLowerCase())} aposta`:`Quanto o ${esc(s.oop.toLowerCase())} aposta ao falar primeiro`}</h3><table class="ft"><thead><tr><th>Flop</th><th>Aposta</th><th>Pequena</th><th>Grande</th></tr></thead><tbody>${[['Todos os flops',()=>true],...TIPOS].map(([n,fn])=>{const q=it.filter(x=>fn(x.t));return q.length?`<tr><td>${n}</td><td><b>${num(med(q))}%</b></td><td>${num(tam(q,1))}%</td><td>${num(tam(q,2))}%</td></tr>`:''}).join('')}</tbody></table>
  <p class="sub peq">Pequena: um terço do pote. Grande: ${s.pote>150?'dois terços':'três quartos'} do pote.</p>
  <h3>Flop a flop</h3><p class="sub peq">Do mais apostado ao menos apostado. Toque num flop para abrir.</p><div class="fl">${it.map(x=>`<button class="bt" data-f="${x.f}"><span class="fc">${mesaDe(x.f).map(c=>carta(c)).join('')}</span>${barra(x.d[ix()])}<b>${num(x.b)}%</b></button>`).join('')}</div>`;
  el.querySelector('#fs').onchange=e=>{s=SP[+e.target.value];lista()}}
 async function abre(f){const eu=++seq;ab=f;h=[];m=null;try{L=await App.abrirFlop(s.k,f);if(eu===seq)flop()}catch(e){if(eu===seq)el.insertAdjacentHTML('afterbegin',`<p class="mau">${esc(e.message)}</p>`)}}
 function flop(){App.emBB(true);const no=L.no(h),d=F[s.k][ab],rot=App.rotulo,k=no.maos.length,W=no.w.reduce((a,b)=>a+b,0),fx=no.acoes.map((_,j)=>no.w.reduce((a,w,i)=>a+w*no.estr[j*k+i],0)/W*100),c=App.coresSolver(no.acoes);let v=[];h.forEach((a,i)=>v.push(L.no(h.slice(0,i)).vez));
  el.innerHTML=`<p><button class="bt" data-v="l">Todos os flops</button></p><div class="trilha"><span class="fc">${L.mesa.map(x=>carta(x)).join('')}</span>${h.map((a,i)=>`<button class="bt" data-v="${i}" title="Voltar para esta decisão"><b>${esc(quem(v[i]))}</b> ${esc(rot(a).toLowerCase())}</button>`).join('')}<span class="vez">${esc(quem(no.vez))} decide</span></div>
  <div class="gm c6"><div>${App.gradeSolver(no)}</div><div><h3>${esc(quem(no.vez))}</h3><p class="leg6">${no.acoes.map((a,j)=>`<span><i class="cor" style="background:${c[j]}"></i>${esc(rot(a))} <b>${num(fx[j],1)}%</b></span>`).join('')}</p>${h.length?'':`<p>Neste flop, de um pote de ${num(L.pote/10,1)} bb, ${esc(s.oop.toLowerCase())} fica em média com ${num(d[0][0],1)} bb e ${esc(s.ip.toLowerCase())} com ${num(d[0][1],1)} bb. O resto é a taxa.</p>`}<div id="m6">${m?det(no):'<p class="sub">Toque numa mão para ver os números dela.</p>'}</div><div class="lin">${no.acoes.map(a=>L.no([...h,a])?`<button class="bt" data-a="${a}">${esc(rot(a))} e seguir</button>`:'').join('')}</div><p class="sub peq">Margem de erro de ${num(L.erro,1)}% do pote.</p></div></div>`}
 function det(no){const k=no.maos.length,ix=no.maos.map((x,i)=>App.classe(...x)===m&&no.w[i]>0?i:-1).filter(i=>i>=0);if(!ix.length)return`<h3>${m}</h3><p class="sub">Esta mão não chega até aqui.</p>`;const W=ix.reduce((a,i)=>a+no.w[i],0),c=App.coresSolver(no.acoes),md=f=>ix.reduce((a,i)=>a+no.w[i]*f(i),0)/W;
  return`<h3>${m}</h3><div class="sbar">${no.acoes.map((a,j)=>`<div><span>${esc(App.rotulo(a))}</span><i><u style="width:${md(i=>no.estr[j*k+i])*100}%;background:${c[j]}"></u></i><b>${num(md(i=>no.estr[j*k+i])*100)}%</b><span class="n">${num(md(i=>no.ev[j*k+i])/10,2)} bb</span></div>`).join('')}</div><p class="peq">Chance contra as mãos do outro: ${num(md(i=>no.eq[i])*100)}%. Média de ${num(ix.length)} combinações de naipe.</p>`}
 el.onclick=e=>{const b=e.target.closest('button'),c=e.target.closest('[data-m]');if(c&&L){m=c.dataset.m;el.querySelectorAll('.alvo').forEach(x=>x.classList.remove('alvo'));c.classList.add('alvo');el.querySelector('#m6').innerHTML=det(L.no(h))}else if(!b)return;else if(b.dataset.f)abre(b.dataset.f);else if(b.dataset.v==='l'){L=null;lista()}else if('v'in b.dataset){h=h.slice(0,+b.dataset.v);flop()}else if(b.dataset.a){h.push(b.dataset.a);flop()}};
 lista()};
})();
