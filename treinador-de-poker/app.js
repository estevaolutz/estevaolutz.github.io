'use strict';
const App=(()=>{
const CH='treinador-poker-v1';
let mem={feitas:{},quiz:{},decisoes:[],treinos:{},banca:[],reserva:0};
try{mem=Object.assign(mem,JSON.parse(localStorage.getItem(CH)||'{}'))}catch(e){}
const salvar=()=>{if(mem.decisoes.length>3000)mem.decisoes=mem.decisoes.slice(-3000);try{localStorage.setItem(CH,JSON.stringify(mem))}catch(e){}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=u=>/^https?:\/\//i.test(u||'')?u:'';
const lk=(u,t)=>url(u)?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`:esc(t);
const num=(n,d=0)=>n==null||!isFinite(n)?'–':Number(Math.abs(n)<.5*10**-d?0:n).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const NS={s:'espadas',h:'copas',d:'ouros',c:'paus'};
const PIP={h:'M0 9C-13 0-11-9-5.5-9C-2.5-9 0-7 0-4.500C0-7 2.500-9 5.500-9C11-9 13 0 0 9Z',d:'M0-10.500L8 0L0 10.500L-8 0Z',s:'M0-10C12-1 10.500 6 5.500 6C3.500 6 1.800 5 1.200 3.500L3.500 10H-3.500L-1.200 3.500C-1.800 5-3.500 6-5.500 6C-10.500 6-12-1 0-10Z',c:'M0-10A4.700 4.700 0 0 1 4.200-3.200A4.700 4.700 0 1 1 1.200 3.500L3.500 10H-3.500L-1.200 3.500A4.700 4.700 0 1 1-4.200-3.200A4.700 4.700 0 0 1 0-10Z'};
const NR={A:'Ás',K:'Rei',Q:'Dama',J:'Valete',T:'10'};
/* m: 1 = pequena, 't' = no meio do texto */
const carta=(c,m)=>{const k=m==='t'?'t':m?'m':'';return c?`<span class="carta ${c[1]} ${k}" role="img" aria-label="${NR[c[0]]||c[0]} de ${NS[c[1]]}"><svg viewBox="0 0 60 84" aria-hidden="true"><rect x="1.500" y="1.500" width="57" height="81" rx="7"/><text x="${c[0]==='T'?25:22}" y="37" text-anchor="middle" ${c[0]==='T'?'textLength="38" lengthAdjust="spacingAndGlyphs"':''}>${c[0]==='T'?'10':c[0]}</text><path transform="translate(38 61) scale(1.600)" d="${PIP[c[1]]}"/></svg></span>`:`<span class="carta v ${k}" role="img" aria-label="carta fechada"></span>`};
const paras=t=>Array.isArray(t)?t.map(paras).join(''):String(t||'').split(/\n\s*\n/).map(p=>`<p>${esc(p).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>')}</p>`).join('');
/* no texto, "A♠" vira a imagem da carta; um naipe sozinho ganha a cor dele */
const NC={'♠':'s','♥':'h','♦':'d','♣':'c'};
function pintar(raiz){const w=document.createTreeWalker(raiz,NodeFilter.SHOW_TEXT,{acceptNode:n=>/[♠♥♦♣]/.test(n.data)&&!n.parentElement.closest('.np,textarea,option,script')?1:2}),ns=[];while(w.nextNode())ns.push(w.currentNode);
 ns.forEach(n=>{const f=document.createElement('template');f.innerHTML=esc(n.data).replace(/(10|[2-9TJQKA])?([♠♥♦♣])[\uFE0E\uFE0F]?/g,(m,r,s)=>r?carta((r==='10'?'T':r)+NC[s],'t'):`<span class="np ${NC[s]}">${s}\uFE0E</span>`);n.replaceWith(f.content)})}
const tela=()=>document.getElementById('tela');
const secoes={};let atual='';
const registrar=(id,nome,f)=>secoes[id]={nome,f};
function abrir(id,arg){if(!secoes[id])id='mesa';if(atual&&secoes[atual].sair)secoes[atual].sair();atual=id;
 document.querySelectorAll('#nav button').forEach(b=>b.dataset.s===id?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 try{history.replaceState(null,'','#'+id)}catch(e){}
 tela().innerHTML='';secoes[id].f(tela(),arg);scrollTo(0,0)}
function iniciar(){const ordem=['mesa','treinos','curso','analise','torneios','banca','plano'];
 const nav=document.getElementById('nav');nav.innerHTML=ordem.filter(i=>secoes[i]).map(i=>`<button data-s="${i}">${secoes[i].nome}</button>`).join('');
 nav.onclick=e=>{const b=e.target.closest('button');if(b)abrir(b.dataset.s)};new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1)pintar(n);else if(n.nodeType===3&&n.parentElement)pintar(n.parentElement)}).observe(tela(),{childList:true,subtree:true});abrir(location.hash.slice(1)||'mesa')}

/* Curso */
registrar('curso','Curso',(el,ini)=>{const C=window.POKER_COURSE;const ls=C.modules.flatMap(m=>m.lessons);
 el.innerHTML=`<div class="curso"><aside class="indice"></aside><article class="licao"></article></div>`;const ind=el.querySelector('.indice'),art=el.querySelector('.licao');let at=ini||ls.find(l=>!mem.feitas[l.id])?.id||ls[0].id;
 const extras={_livros:'Livros',_jogadores:'Jogadores e professores',_glossario:'Glossário'};
 function indice(){ind.innerHTML=C.modules.map(m=>`<h3 style="margin:.9rem .5rem .2rem">${esc(m.title)}</h3>`+m.lessons.map(l=>`<button data-l="${esc(l.id)}" class="${l.id===at?'at':''} ${mem.feitas[l.id]?'ok':''}">${esc(l.title)}</button>`).join('')).join('')+'<h3 style="margin:.9rem .5rem .2rem">Consulta</h3>'+Object.entries(extras).map(([k,v])=>`<button data-l="${k}" class="${k===at?'at':''}">${v}</button>`).join('')}
 function licao(){indice();
  if(at==='_livros'){art.innerHTML='<h1>Livros</h1><p class="sub">O treinador ensina as ideias pelas quais cada livro é conhecido, com outras palavras. Não substitui a leitura.</p>'+C.books.map(b=>`<h3>${lk(b.url,b.title)}</h3><p><span class="sub">${esc(b.author)}${b.year?', '+esc(b.year):''}</span><br>${esc(b.whatItTeaches)}<br>${esc(b.whenToRead)}</p>`).join('');return}
  if(at==='_jogadores'){art.innerHTML='<h1>Jogadores e professores</h1>'+C.players.map(p=>`<h3>${lk(p.url,p.name)}</h3><p>${esc(p.knownFor)}<br>${esc(p.whatToLearn)}${p.channelOrSite?`<br><span class="sub">${esc(p.channelOrSite)}</span>`:''}</p>`).join('');return}
  if(at==='_glossario'){art.innerHTML='<h1>Glossário</h1>'+C.glossary.map(g=>`<p><b>${esc(g.term)}</b><br>${esc(g.definition)}</p>`).join('');return}
  const l=ls.find(x=>x.id===at);const src=(l.sources||[]).map(s=>typeof s==='string'?(url(s)?lk(s,s):esc(s)):lk(s.url,s.title||s.url||'')).join('<br>');
  art.innerHTML=`<h1>${esc(l.title)}</h1>${paras(l.body)}<h2>Para guardar</h2><ul>${(l.keyPoints||[]).map(k=>`<li>${esc(k)}</li>`).join('')}</ul><h2>Exemplo</h2>${paras(l.example)}<h2>Erro comum</h2>${paras(l.commonMistake)}<h2>Teste</h2><div class="qz"></div>${src?`<h3>Fontes</h3><p class="peq">${src}</p>`:''}<div class="lin"><button class="bt p" data-prox>Concluir e ir para a próxima</button></div>`;
  const qz=art.querySelector('.qz');(l.quiz||[]).forEach(q=>{const d=document.createElement('div');d.innerHTML=`<p><b>${esc(q.q)}</b></p>${q.options.map((o,i)=>`<button class="bt op" data-i="${i}">${esc(o)}</button>`).join('')}<p class="pq" hidden></p>`;const ok=typeof q.answer==='number'?q.answer:q.options.indexOf(q.answer);
   d.onclick=e=>{const b=e.target.closest('.op');if(!b||b.disabled)return;d.querySelectorAll('.op').forEach((x,i)=>{x.disabled=true;if(i===ok)x.classList.add('certo')});if(+b.dataset.i!==ok)b.classList.add('errado');const w=d.querySelector('.pq');w.hidden=false;w.textContent=q.why};qz.append(d)});
  art.querySelector('[data-prox]').onclick=()=>{mem.feitas[l.id]=1;salvar();const n=ls[ls.indexOf(l)+1];if(n)at=n.id;licao();scrollTo(0,0)}}
 ind.onclick=e=>{const b=e.target.closest('button');if(b){at=b.dataset.l;licao();scrollTo(0,0)}};licao()});

/* Torneios */
registrar('torneios','Torneios',el=>{const T=window.POKER_TOURNAMENTS,ev=T.events;const op=k=>[...new Set(ev.map(e=>e[k]).filter(x=>x!=null))].sort((a,b)=>k==='year'?b-a:String(a).localeCompare(b));
 el.innerHTML=`<h1>Torneios pelo mundo</h1><p class="sub">${ev.length} resultados de campeonatos, cada um com a fonte. Campos sem informação confirmada ficam com um traço.</p><div class="lin" style="margin-bottom:1rem"><input id="tb" type="search" placeholder="Buscar jogador, evento ou país" aria-label="Buscar"><select id="ts" aria-label="Série"><option value="">Todas as séries</option>${op('series').map(s=>`<option>${esc(s)}</option>`).join('')}</select><select id="ta" aria-label="Ano"><option value="">Todos os anos</option>${op('year').map(s=>`<option>${esc(s)}</option>`).join('')}</select><span id="tn" class="sub"></span></div><div class="tab"><table><thead><tr><th>Ano</th><th>Evento</th><th>Local</th><th class="n">Buy-in</th><th class="n">Inscritos</th><th>Campeão</th><th class="n">1º prêmio</th><th>Fonte</th></tr></thead><tbody></tbody></table></div><h2 style="margin-top:1.5rem">Limites desta base</h2><ul>${(T.notes||[]).map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`;
 const q=s=>el.querySelector(s);const din=(v,c)=>v==null?'–':`${esc(c||'')} ${num(v)}`;
 const des=()=>{const b=q('#tb').value.toLowerCase(),s=q('#ts').value,a=q('#ta').value;const r=ev.filter(e=>(!s||e.series===s)&&(!a||String(e.year)===a)&&(!b||[e.series,e.event,e.location,e.country,e.winner,e.winnerCountry].join(' ').toLowerCase().includes(b))).sort((x,y)=>y.year-x.year);q('#tn').textContent=r.length+' resultados';
 q('tbody').innerHTML=r.map(e=>`<tr><td>${esc(e.year)}</td><td><b>${esc(e.series)}</b><br>${esc(e.event)}</td><td>${e.online===true?'Online':esc([e.location,e.country].filter(Boolean).join(', ')||'–')}</td><td class="n">${din(e.buyIn,e.buyInCurrency||e.currency)}</td><td class="n">${num(e.entrants)}</td><td>${esc(e.winner||'–')}${e.winnerCountry?`<br><span class="sub">${esc(e.winnerCountry)}</span>`:''}</td><td class="n">${din(e.firstPrize,e.currency)}</td><td>${lk(e.sourceUrl,'Ver')}</td></tr>`).join('')||'<tr><td colspan="8">Nenhum resultado. Tente outro nome ou limpe os filtros.</td></tr>'};
 ['#tb','#ts','#ta'].forEach(s=>q(s).oninput=des);des()});

/* Banca */
registrar('banca','Banca',el=>{const b=mem.banca;el.innerHTML=`<h1>Banca e sessões</h1><p>Anote toda sessão, inclusive as ruins. É esse histórico que diz se dá para subir de limite.</p>
<form class="lin" id="bf"><label class="campo">Data<input name="data" type="date" required></label><label class="campo">Jogo<input name="jogo" placeholder="Ex.: NL2 ou torneio de US$ 1" required></label><label class="campo">Entrada total<input name="ent" type="number" step="0.01" min="0" required></label><label class="campo">Saída total<input name="sai" type="number" step="0.01" min="0" required></label><label class="campo">Minutos<input name="min" type="number" min="1" required></label><button class="bt p">Salvar sessão</button></form>
<h2 style="margin-top:1.6rem">Resultado</h2><div id="br"></div><h2 style="margin-top:1.6rem">Risco de quebrar</h2><p>Simula mil caminhos com a sua taxa de ganho e a sua variância. Uma taxa de zero ou negativa leva a banca ao fim com o tempo, em qualquer tamanho.</p><form class="lin" id="rf"><label class="campo">Banca em buy-ins de 100 bb<input name="bi" type="number" value="40" min="1"></label><label class="campo">Ganho em bb/100<input name="wr" type="number" value="2" step="0.5"></label><label class="campo">Desvio em bb/100<input name="dp" type="number" value="90" min="10"></label><label class="campo">Mãos<input name="mn" type="number" value="50000" min="1000" max="300000" step="1000"></label><button class="bt">Simular</button></form><div id="rr"></div>`;
 const br=el.querySelector('#br');const des=()=>{let ac=0;const r=b.map((x,i)=>({...x,i,res:x.sai-x.ent})).sort((a,c)=>a.data.localeCompare(c.data)).map(x=>({...x,ac:ac+=x.res}));if(!r.length){br.innerHTML='<p class="vazio">Nenhuma sessão anotada. Salve a primeira no formulário acima.</p>';return}
  const vs=[0,...r.map(x=>x.ac)],mx=Math.max(...vs),mn=Math.min(...vs),W=800,H=180,X=i=>i/(vs.length-1)*W,Y=v=>H-10-(v-mn)/((mx-mn)||1)*(H-20);const h=r.reduce((s,x)=>s+x.min,0)/60;
  br.innerHTML=`<p>Saldo de <b class="${ac>=0?'bom':'mau'}">${num(ac,2)}</b> em ${r.length} sessões e ${num(h,1)} horas.</p><svg viewBox="0 0 ${W} ${H}" style="width:100%;background:#fff;border:1px solid var(--linha)" role="img" aria-label="Saldo acumulado por sessão"><line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="#93a0b8"/><polyline fill="none" stroke="#1f5fc0" stroke-width="3" points="${vs.map((v,i)=>X(i)+','+Y(v)).join(' ')}"/></svg><div class="tab"><table><tr><th>Data</th><th>Jogo</th><th class="n">Minutos</th><th class="n">Resultado</th><th class="n">Acumulado</th><th></th></tr>${r.slice().reverse().map(x=>`<tr><td>${esc(x.data)}</td><td>${esc(x.jogo)}</td><td class="n">${num(x.min)}</td><td class="n ${x.res>=0?'bom':'mau'}">${num(x.res,2)}</td><td class="n">${num(x.ac,2)}</td><td><button class="bt peq" data-x="${x.i}">Apagar</button></td></tr>`).join('')}</table></div>`};
 br.onclick=e=>{const x=e.target.closest('[data-x]');if(x){b.splice(+x.dataset.x,1);salvar();des()}};
 el.querySelector('#bf').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);b.push({data:f.get('data'),jogo:f.get('jogo'),ent:+f.get('ent'),sai:+f.get('sai'),min:+f.get('min')});salvar();e.target.reset();des()};
 el.querySelector('#rf').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),n=Math.min(3000,Math.round(+f.get('mn')/100));let q=0;const fin=[];for(let k=0;k<1000;k++){let s=+f.get('bi')*100;for(let i=0;i<n;i++){s+=+f.get('wr')+ +f.get('dp')*Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.283185*Math.random());if(s<=0){q++;s=0;break}}fin.push(s)}fin.sort((a,c)=>a-c);el.querySelector('#rr').innerHTML=`<p style="margin-top:1rem"><b>${num(q/10,1)}%</b> dos caminhos quebraram. No caminho do meio, a banca terminou em ${num(fin[500]/100,1)} buy-ins. Nos 5% piores, em ${num(fin[50]/100,1)} ou menos.</p>`};des()});

/* Plano */
registrar('plano','Plano 2027',el=>{const R=window.POKER_REALITY;const sel={confirmado:'Confirmado','parcial':'Confirmado em parte','nao confirmado':'Não confirmado'};
 el.innerHTML=`<h1>Plano para 2027</h1><p class="nota">Nenhum treinador garante lucro no poker. O plano define quando avançar, quando voltar e quando parar.</p><div>${R.plan2027.map(p=>`<section class="bloco" style="margin-bottom:1.6rem"><h2>${esc(p.phase)}</h2><p>${esc(p.goal)}</p><h3>Para avançar</h3><ul>${(p.criteria||[]).map(c=>`<li>${esc(c)}</li>`).join('')}</ul><p><b>Risco:</b> ${esc(p.risk)}</p></section>`).join('')}</div><h1>Poker online no Brasil</h1><p class="sub">Pesquisa de ${esc(R.updated.split('-').reverse().join('/'))}. Regras e impostos mudam; confirme com um contador.</p>${R.sections.map(s=>`<section style="margin-bottom:1.6rem"><h2>${esc(s.title)}</h2><p>${esc(s.summary)}</p><ul>${s.points.map(p=>`<li>${esc(p.text)} <span class="sub peq">${sel[p.confidence]||esc(p.confidence)}${url(p.sourceUrl)?'. '+lk(p.sourceUrl,'Fonte'):''}</span></li>`).join('')}</ul></section>`).join('')}`});

return{iniciar,abrir,registrar,secoes,mem,salvar,esc,num,carta,paras,lk}})();
