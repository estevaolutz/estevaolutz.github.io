'use strict';
/* Adversários mais frequentes, só com mãos que o usuário jogou. O GGPoker fica fora: a sala não aceita rastreadores. */
(()=>{const {esc,num,carta,registrar,mem,salvar}=App,A=window.PokerAnalysis,E=window.PokerEngine;let cache=null,chave='';
const pct=x=>x&&x.den?x.num/x.den*100:null;
/* faixa provável do valor real (Wilson, 90%) */
const faixa=x=>{if(!x||!x.den)return null;const n=x.den,p=x.num/n,z=1.645,d=1+z*z/n,c=(p+z*z/2/n)/d,m=z*Math.sqrt(p*(1-p)/n+z*z/4/n/n)/d;return[Math.max(0,c-m)*100,Math.min(1,c+m)*100]};
const visto=(h,n)=>({...h,hero:n,heroCards:h.shown[n]||null,heroPosition:h.seats.find(s=>s.name===n).position,heroNet:h.results[n]?.net||0,heroNetBB:(h.results[n]?.net||0)/h.blinds.bb});
function tipo(s){const n=s.sampleSize,v=pct(s.vpip),p=pct(s.pfr),a=s.aggressionFactor.value;if(n<30)return{k:null,t:'Ainda sem perfil'};
 if(v<16)return{k:'nit',t:'Muito fechado'};if(v>=45)return p>=28?{k:'maniac',t:'Joga e aumenta demais'}:{k:'station',t:'Paga demais'};if(v>=28)return p/v>=.6?{k:'lag',t:'Solto e agressivo'}:(a!=null&&a<1.2?{k:'station',t:'Paga demais'}:{k:'recreativo',t:'Solto e passivo'});
 return p/v>=.65?{k:n>=200?'regular':'tag',t:'Sólido e agressivo'}:{k:'recreativo',t:'Fechado e passivo'}}
/* só vira conselho quando a faixa provável inteira está fora do comum */
const REG=[['foldToCbet',55,40,'Desiste muito diante da aposta de continuação. Aposte mais no flop, mesmo sem acertar.','Quase não desiste da aposta de continuação. Aposte por valor e corte os blefes.'],
['foldTo3Bet',65,45,'Desiste muito diante de 3-bet. Reaumente mais os roubos dele.','Paga ou reaumenta contra 3-bet. Reaumente só por valor.'],
['foldBBvsSteal',65,40,'Desiste muito do big blind. Roube os blinds dele com mais mãos.','Defende muito o big blind. Abra com mãos melhores contra ele.'],
['threeBet',11,3,'Reaumenta muito antes do flop. Abra mais fechado e pague ou suba com mãos fortes.','Quase nunca reaumenta. Quando fizer isso, respeite.'],
['cbetFlop',75,40,'Aposta quase sempre no flop. Pague mais e tome o pote quando ele parar no turn.','Só aposta no flop quando tem algo. Desista mais das mãos fracas.'],
['wtsd',34,20,'Vai muito ao showdown. Aposte por valor três ruas e não blefe.','Larga antes do showdown. Blefe mais no turn e no river.']];
function conselhos(s){const o=[];for(const[k,hi,lo,a,b]of REG){const f=faixa(s[k]);if(!f||s[k].den<8)continue;if(f[0]>hi)o.push(a);else if(f[1]<lo)o.push(b)}return o}
const L=[['vpip','Entra no pote'],['pfr','Aumenta antes do flop'],['threeBet','Reaumenta (3-bet)'],['foldTo3Bet','Desiste de 3-bet'],['foldBBvsSteal','Desiste do big blind contra roubo'],['cbetFlop','Aposta de continuação no flop'],['foldToCbet','Desiste da aposta de continuação'],['wtsd','Vai ao showdown'],['wsd','Ganha no showdown']];
async function montar(){const t=await App.textoMaos(),c=t.length+':'+t.slice(-40);if(cache&&c===chave)return cache;const hs=A.parse(t).hands.filter(h=>h.hero&&h.site==='PokerStars'),m=new Map();
 hs.forEach(h=>h.seats.forEach(s=>{if(s.inHand&&s.name!==h.hero){const l=m.get(s.name)||m.set(s.name,[]).get(s.name);l.push(h)}}));
 cache=[...m].sort((a,b)=>b[1].length-a[1].length).slice(0,100).map(([n,l])=>{const s=A.stats(l.map(h=>visto(h,n)));let eu=0;l.forEach(h=>{const r=h.results[n]?.net||0;if(r*h.heroNet<0&&h.showdownPlayers?.length!==undefined)eu+=Math.sign(h.heroNet)*Math.min(Math.abs(r),Math.abs(h.heroNet))/h.blinds.bb});
  return{n,q:l.length,s,t:tipo(s),c:conselhos(s),eu,ult:l.reduce((a,h)=>h.date>a?h.date:a,''),sh:l.filter(h=>h.shown[n]).map(h=>({c:h.shown[n]})).slice(-12)}});chave=c;
 if(!cache.length)return cache=mem.fichas?.l||[];
 /* resumo pequeno das fichas, para o outro aparelho também poder mostrar */
 const nf=cache.slice(0,60).map(r=>({...r,s:{sampleSize:r.s.sampleSize,...Object.fromEntries(L.map(([k])=>[k,{num:r.s[k].num,den:r.s[k].den}]))}})),q=hs.length;if(mem.fichas?.q!==q){mem.fichas={d:Date.now(),q,l:nf};salvar()}return cache}
registrar('rivais','Adversários',async(el,arg)=>{el.innerHTML='<h1>Adversários mais frequentes</h1><p class="nota">Estude com a sala fechada. Consultar estas fichas durante uma partida real pode violar as regras da sala.</p><div id="rl"><p class="sub">Lendo suas mãos.</p></div>';
 const R=await montar(),d=el.querySelector('#rl');if(!d.isConnected)return;mem.notas=mem.notas||{};
 if(!R.length){d.innerHTML='<p>Este banco usa as mãos do PokerStars que você jogou. Conecte a pasta ou abra um arquivo para começar.</p><button class="bt p" data-an>Conectar o PokerStars</button>';d.onclick=()=>App.abrir('analise');return}
 let busca='',sel=arg||null;
 d.innerHTML='<div class="lin"><input type="search" id="rb" placeholder="Buscar apelido" aria-label="Buscar apelido"><span class="sub" id="rq"></span></div><div id="rf2" style="margin-top:1rem"></div><div class="tab" id="rt" style="margin-top:1rem"></div>';
 const lista=()=>{const l=R.filter(r=>r.n.toLowerCase().includes(busca));d.querySelector('#rq').textContent=`${num(l.length)} adversários`;d.querySelector('#rt').innerHTML=`<table><thead><tr><th>Apelido</th><th class="n">Mãos</th><th>Estilo</th><th class="n">Entra no pote</th><th class="n">Aumenta</th><th></th></tr></thead><tbody>${l.map(r=>`<tr><td><b>${esc(r.n)}</b></td><td class="n">${num(r.q)}</td><td>${esc(r.t.t)}</td><td class="n">${num(pct(r.s.vpip))}%</td><td class="n">${num(pct(r.s.pfr))}%</td><td><button class="bt" data-r="${R.indexOf(r)}">Ver ficha</button></td></tr>`).join('')}</tbody></table>`};
 function ficha(r){const b=r.t.k&&E.BOT_PROFILES[r.t.k],f=d.querySelector('#rf2');f.innerHTML=`<section class="licao"><h2>${esc(r.n)}</h2><p>${num(r.q)} mãos juntos, a última em ${esc((r.ult||'').slice(0,10).split('-').reverse().join('/'))}. Estilo: <b>${esc(r.t.t)}</b>.${r.q<30?' Com menos de 30 mãos, ainda não dá para dizer como ele joga.':r.q<200?' Amostra pequena: trate como indício.':''}</p>
  ${b||r.c.length?`<h3>Como jogar contra</h3><ul>${b?`<li>${esc(b.counter)}</li>`:''}${r.c.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
  <h3>Comportamento</h3><div class="tab"><table>${L.map(([k,n])=>{const x=r.s[k],z=faixa(x);return`<tr><td>${n}</td><td class="n"><b>${x.den?num(pct(x))+'%':'–'}</b></td><td class="n sub">${num(x.num)} de ${num(x.den)}</td><td class="sub">${z?`provável entre ${num(z[0])}% e ${num(z[1])}%`:''}</td></tr>`}).join('')}</table></div>
  ${r.sh.length?`<h3 style="margin-top:1rem">Cartas que ele mostrou</h3><p>${r.sh.map(x=>`<span class="mos">${x.c.map(c=>carta(c,1)).join('')}</span>`).join(' ')}</p>`:''}
  <label class="campo" style="margin-top:1rem">Suas anotações<textarea id="rn" style="min-height:80px">${esc(mem.notas[r.n]?.t||'')}</textarea></label>${b?'<button class="bt p" data-tb style="margin-top:.8rem">Treinar contra este estilo</button>':''}</section>`;
  f.querySelector('#rn').onchange=e=>{const v=e.target.value.trim();mem.notas[r.n]={t:v,d:Date.now()};salvar()};const t=f.querySelector('[data-tb]');if(t)t.onclick=()=>App.novaPartida(r.t.k);f.scrollIntoView({block:'start'})}
 d.querySelector('#rb').oninput=e=>{busca=e.target.value.toLowerCase();lista()};d.querySelector('#rt').onclick=e=>{const b=e.target.closest('[data-r]');if(b)ficha(R[+b.dataset.r])};lista();if(sel){const r=R.find(x=>x.n===sel);if(r)ficha(r)}});
App.montarRivais=montar;App.perfilRival={tipo,conselhos,faixa};
})();
