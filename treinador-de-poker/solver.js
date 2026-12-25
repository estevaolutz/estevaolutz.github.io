'use strict';
(()=>{const {esc,num,carta,mem,salvar}=App,E=window.PokerEngine;
if(!window.AndroidVoz&&!window.crossOriginIsolated&&navigator.serviceWorker&&window===top&&isSecureContext)navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{try{if(sessionStorage.getItem('tp-sw'))return;sessionStorage.setItem('tp-sw','1')}catch(e){return}location.reload()}).catch(()=>{});
let w=null,n=0,pend=new Map();
const Solver={pedir(m,av){if(!w){w=new Worker('solver/trabalho.js',{type:'module'});w.onmessage=({data:d})=>{const p=pend.get(d.id);if(!p)return;if(d.p){p.av&&p.av(d.p);return}pend.delete(d.id);d.erro?p.nao(Error(d.erro)):p.sim(d.r)};w.onerror=e=>{const l=[...pend.values()];pend.clear();w=null;l.forEach(p=>p.nao(Error(e.message||'O solver parou. Tente de novo.')))}}
  return new Promise((sim,nao)=>{const id=++n;pend.set(id,{sim,nao,av});w.postMessage({...m,id})})},
 resolver:(c,av)=>Solver.pedir({t:'resolver',c:{...c,leve:document.body.classList.contains('cel')}},av),no:h=>Solver.pedir({t:'no',h}),
 parar(){if(w&&pend.size){w.terminate();w=null;const l=[...pend.values()];pend.clear();l.forEach(p=>p.nao(Error('parado')))}}};
App.Solver=Solver;
const NOME={fold:'Desistir',check:'Passar',call:'Pagar',bet:'Apostar',raise:'Aumentar para',allin:'All-in,'};
let emB=false; /* no treino os valores aparecem em bb; na mesa, em fichas */
const rot=a=>{const[t,v]=a.split(':');return NOME[t]+(+v?' '+(emB?num(v/10,1)+' bb':num(+v)):'')};App.rotulo=rot;
const cores=ac=>{let k=0;const q=['#e58a96','#c4243a','#8d1428','#6a1020'];return ac.map(a=>a.startsWith('fold')?'#5b6577':/^(check|call)/.test(a)?'#1c8a52':a.startsWith('allin')?'#7b4bd1':q[Math.min(k++,3)])};
const acha=(no,m)=>no.maos.findIndex(x=>(x[0]===m[0]&&x[1]===m[1])||(x[0]===m[1]&&x[1]===m[0]));
const indice=(ac,x)=>{const[t,v]=x.split(':'),i=ac.indexOf(x);if(i>=0)return i;if(['check','call','fold'].includes(t))return ac.findIndex(y=>y.startsWith(t));let m=-1,d=1e9;ac.forEach((y,k)=>{const z=+y.split(':')[1];if(z&&Math.abs(z-v)<d){d=Math.abs(z-v);m=k}});return m};
/* lê a resposta do solver para a mão do jogador */
function ler(no,mao,feita,bb){const i=acha(no,mao),k=no.maos.length,l=no.acoes.map((a,j)=>({a,f:no.estr[j*k+i],ev:no.ev[j*k+i]/bb}));const mx=Math.max(...l.map(x=>x.ev)),j=feita==null?-1:indice(no.acoes,feita);
 return{l,mx,j,perda:j<0?null:Math.max(0,mx-l[j].ev),eq:no.eq[i],exata:j<0||no.acoes[j]===feita}}
const nota=p=>p<.05?['Jogada do solver','bom']:p<.25?['Quase igual','bom']:p<1?['Imprecisão','']:p<3?['Erro','mau']:['Erro grave','mau'];App.notaSolver=nota;
function explicar(no,r){const c=cores(no.acoes),k=no.maos.length,W=no.w.reduce((a,b)=>a+b,0),faixa=no.acoes.map((a,j)=>no.w.reduce((s,w,i)=>s+w*no.estr[j*k+i],0)/W);
 const o=[...r.l].sort((x,y)=>y.ev-x.ev),dif=o[1]?o[0].ev-o[1].ev:0,mix=r.l.filter(x=>x.f>.1),b=rot(o[0].a).toLowerCase();let t=[];
 if(r.j>=0){const[n,cl]=nota(r.perda);t.push(`<p><b class="${cl}">${n}</b>. Você escolheu ${esc(rot(r.l[r.j].a).toLowerCase())}${r.perda>=.05?` e deixou ${num(r.perda,2)} bb na mesa em média`:''}.${r.exata?'':' Usei o tamanho mais próximo que o solver calculou.'}</p>`)}
 const pref=r.l.reduce((a,x)=>x.f>a.f?x:a),lista=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l.at(-1);
 t.push(`<p>${mix.length<2&&dif<.15?`O solver quase sempre escolhe ${esc(rot(pref.a).toLowerCase())}, embora as melhores opções rendam quase o mesmo.`:mix.length>1&&dif<.15?`Com esta mão o solver varia entre ${esc(lista(mix.map(x=>rot(x.a).toLowerCase())))}. As opções rendem quase o mesmo, e variar impede que o adversário leia seu jogo.`:`O melhor é ${esc(b)}. Rende ${num(dif,2)} bb a mais que ${esc(rot(o[1]?.a||o[0].a).toLowerCase())}.`} Sua chance contra as mãos dele é ${num(Math.abs(r.eq*100))}%.</p>`);
 const g=faixa.reduce((s,f,j)=>/^(bet|raise|allin)/.test(no.acoes[j])?s+f:s,0);if(no.acoes[0].startsWith('check'))t.push(`<p>No conjunto das mãos possíveis nesta posição, o solver aposta ${num(g*100)}% das vezes.</p>`);else t.push(`<p>No conjunto das mãos possíveis nesta posição, ele desiste ${num(faixa[0]*100)}%, paga ${num((faixa[no.acoes.findIndex(a=>a.startsWith('call'))]||0)*100)}% e aumenta ${num(g*100)}%.</p>`);
 const cl={};no.maos.forEach((m,i)=>{const x=App.classe(...m),q=cl[x]=cl[x]||{w:0,a:no.acoes.map(()=>0)};q.w+=no.w[i];q.a.forEach((_,j)=>q.a[j]+=no.w[i]*no.estr[j*k+i])});const mxw=Math.max(...Object.values(cl).map(x=>x.w)),RR='AKQJT98765432';
 const gr=[...RR].map((a,i)=>[...RR].map((d,j)=>{const x=i===j?a+d:i<j?a+d+'s':d+a+'o',q=cl[x];if(!q||q.w<mxw*.002)return`<span>${x}</span>`;let ac=0;const st=q.a.map((v,z)=>{const de=ac;ac+=v/q.w*100;return`${c[z]} ${de.toFixed(1)}% ${ac.toFixed(1)}%`}).join(',');return`<span style="background:linear-gradient(90deg,${st});color:#fff" title="${x}: ${no.acoes.map((y,z)=>rot(y)+' '+Math.round(q.a[z]/q.w*100)+'%').join(', ')}">${x}</span>`}).join('')).join('');
 return`<div class="sbar">${r.l.map((x,j)=>`<div class="${j===r.j?'eu':''}"><span>${esc(rot(x.a))}${j===r.j?' (você)':''}</span><i><u style="width:${(x.f*100).toFixed(1)}%;background:${c[j]}"></u></i><b>${num(x.f*100)}%</b><span class="n">${num(x.ev,2)} bb</span></div>`).join('')}</div>${t.join('')}<details><summary>Ver todas as mãos desta posição</summary><p class="peq">${no.acoes.map((a,j)=>`<span class="cor" style="background:${c[j]}"></span>${esc(rot(a))} ${num(faixa[j]*100)}%`).join(' &nbsp; ')}</p><div class="grade">${gr}</div></details>`}
App.explicarSolver=explicar;App.lerSolver=ler;
const barra=(d,txt)=>{d.innerHTML=`<p>${txt}</p><progress max="100" value="0" style="width:100%"></progress><p class="sub peq" data-e>Preparando o solver.</p>`;return p=>{const x=d.querySelector('progress');if(!x)return;x.value=Math.min(97,p.it/50*100);d.querySelector('[data-e]').textContent=`${num(p.it)} rodadas em ${num(p.s)} s. ${p.e<100?`Margem de erro: ${num(p.e,1)}% do pote.`:''}`}};App.barraSolver=barra;
const comMao=(l,m)=>l.some(x=>x.includes(m[0])&&x.includes(m[1]))?l:[...l,[m[0],m[1],.05]];
/* resolve uma decisão e devolve quanto ela custou */
App.solverDecisao=async(f,x,av)=>{emB=false;const c={oop:f.oop.combos,ip:f.ip.combos,mesa:f.mesa,pote:f.pote,stack:f.stack,linha:f.linha,alvo:1},lado=f.eu?'ip':'oop';c[lado]=comMao(c[lado],f.mao);
 const feita=x?(x.type==='check'||x.type==='call'||x.type==='fold'?x.type+':0':(x.amount>=f.stack||x.type==='allin'?'allin:'+f.stack:x.type+':'+x.amount)):null;if(feita&&/^(bet|raise)/.test(feita))c.linha=[...f.linha,feita];
 const r=await Solver.resolver(c,av),no=await Solver.no(f.linha),l=ler(no,f.mao,feita,f.bb);return{r,l,perda:l.perda,html:explicar(no,l)}};
/* consulta na mesa: resolve a rua atual com os ranges estimados pelas ações */
App.consultar=async(d,f,x)=>{if(typeof f==='string'){d.innerHTML=`<p>${esc(f)}</p>`;return}
 emB=false;Solver.parar();const av=barra(d,f.mesa.length===3?'Calculando o flop inteiro, até o river.':'Calculando.');
 try{const {r,l,html}=await App.solverDecisao(f,x,av);d.innerHTML=html+`<p class="sub peq">Margem de erro de ${num(r.e,1)}% do pote, em ${num(r.s,1)} s. As mãos de cada um são estimadas pelas ações: ${esc(f.oop.desc)} contra ${esc(f.ip.desc)}.${r.simples?' Usei menos tamanhos de aposta para caber na memória.':''}${r.nucleos===1?' Usando um núcleo só. No Chrome do computador, fica bem mais rápido.':''}</p>`;
  if(x){(mem.solver=mem.solver||[]).push({d:Date.now(),st:x.st,p:l.perda});salvar()}
 }catch(e){if(e.message!=='parado'&&d.isConnected)d.innerHTML=`<p class="mau">O solver não conseguiu calcular: ${esc(e.message)}</p>`}};

/* Treino depois do flop: uma solução, muitas mãos */
const ch=(p,s,v)=>{const c=E.preflopChart(p,s,100);return Object.keys(c).filter(k=>c[k]===v)};
const SP=[{n:'Botão abriu, big blind pagou',ip:['Botão',()=>ch('BTN','rfi','raise')],oop:['Big blind',()=>ch('BB','vsRaise:BTN','call')],pote:55,stack:975},
{n:'Cutoff abriu, big blind pagou',ip:['Cutoff',()=>ch('CO','rfi','raise')],oop:['Big blind',()=>ch('BB','vsRaise:CO','call')],pote:55,stack:975},
{n:'Small blind abriu, big blind pagou',oop:['Small blind',()=>ch('SB','rfi','raise')],ip:['Big blind',()=>ch('BB','vsRaise:SB','call')],pote:60,stack:970},
{n:'Big blind reaumentou, botão pagou',ip:['Botão',()=>ch('BTN','vs3bet','call')],oop:['Big blind',()=>ch('BB','vsRaise:BTN','raise')],pote:225,stack:890}];
let vez=0;App.pararPos=()=>{vez++;Solver.parar()};
App.posflop=el=>{const c=Object.assign({sp:0,eu:1,alvo:document.body.classList.contains('cel')?2:1},mem.pos||{});emB=true;let J=null,meu=++vez;const RU=['Flop','Turn','River'];
 const media=()=>{const l=(mem.solver||[]).slice(-200);return l.length?`Perda média: ${num(l.reduce((s,x)=>s+x.p,0)/l.length,2)} bb por decisão, nas últimas ${num(l.length)}.`:'Quanto menor a perda média por decisão, melhor você joga.'};
 function menu(){el.innerHTML=`<p class="sub">Jogue flop, turn e river contra um adversário que segue o solver. ${media()}</p><p class="sub peq">Motor: <a href="https://github.com/b-inary/postflop-solver" target="_blank" rel="noopener">postflop-solver</a>, de Wataru Inariba, licença AGPL. <a href="https://estevaolutz.github.io/treinador-de-poker/solver/fonte/LEIAME.md">Código da integração</a>.</p><div class="lin"><label class="campo">Situação<select id="ps">${SP.map((s,i)=>`<option value="${i}">${s.n}</option>`).join('')}</select></label><label class="campo">Você é<select id="pe"><option value="0">${SP[c.sp].oop[0]}, age primeiro</option><option value="1">${SP[c.sp].ip[0]}, age por último</option></select></label><label class="campo">Precisão<select id="pa"><option value="2">Rápida</option><option value="1">Normal</option><option value="0.5">Alta, demora mais</option></select></label><button class="bt p" id="pn" style="align-self:end">Sortear flop</button></div><div id="pj" style="margin-top:1rem"></div>`;
  const q=s=>el.querySelector(s);q('#ps').value=c.sp;q('#pe').value=c.eu;q('#pa').value=c.alvo;const g=()=>{c.sp=+q('#ps').value;c.eu=+q('#pe').value;c.alvo=+q('#pa').value;mem.pos=c;salvar()};q('#ps').onchange=()=>{g();menu()};q('#pe').onchange=q('#pa').onchange=g;q('#pn').onclick=novo}
 async function novo(){const eu=meu=++vez;Solver.parar();const s=SP[c.sp],mesa=App.baralho().slice(0,3),cb=f=>E.parseRange(f().join(',')).filter(x=>!mesa.includes(x[0])&&!mesa.includes(x[1]));J={s,eu:c.eu,mesa,r:[cb(s.oop[1]),cb(s.ip[1])]};
  const d=el.querySelector('#pj'),av=barra(d,`${mesa.map(x=>carta(x)).join(' ')}</p><p>Calculando este flop. Depois disso, as mãos são imediatas.`);
  try{J.res=await Solver.resolver({oop:J.r[0],ip:J.r[1],mesa,pote:s.pote,stack:s.stack,alvo:c.alvo},p=>av({...p,alvo:c.alvo}));if(eu===vez)mao()}catch(e){if(eu===vez)d.innerHTML=`<p class="mau">O solver não conseguiu calcular: ${esc(e.message)}</p>`}}
 function mao(){const al=(l,x)=>{const k=l.filter(m=>!m.some(z=>x.includes(z)));return k[Math.floor(Math.random()*k.length)]};const a=al(J.r[J.eu],J.mesa),b=al(J.r[1-J.eu],[...J.mesa,...a]);J.m=[];J.m[J.eu]=a;J.m[1-J.eu]=b;J.h=[];J.b=J.mesa.slice();J.pote=J.s.pote;J.ap=[0,0];J.gasto=[0,0];J.dec=[];J.log=[];andar()}
 function aplicar(j,a){const[t,v]=a.split(':');if(t==='call')J.ap[j]=J.ap[1-j];else if(+v)J.ap[j]=+v;J.h.push(a);J.log.push(`${j===J.eu?'Você':J.s[j?'ip':'oop'][0]}: ${rot(a).toLowerCase()}`);if(t==='fold')J.saiu=j}
 async function andar(){const eu=vez;J.saiu=null;for(;;){const no=await Solver.no(J.h);if(eu!==vez)return;
   if(no.vez===-1){J.pote+=J.ap[0]+J.ap[1];J.ap=[0,0];const x=App.baralho().find(z=>!J.b.includes(z)&&!J.m.flat().includes(z));J.b.push(x);J.h.push('carta:'+x);J.log.push(RU[J.b.length-3]);continue}
   if(no.vez===-2)return fim();if(no.vez===J.eu)return pergunta(no);
   const i=acha(no,J.m[no.vez]),k=no.maos.length;let z=Math.random(),e=0;for(;e<no.acoes.length-1;e++){z-=no.estr[e*k+i];if(z<=0)break}aplicar(no.vez,no.acoes[e])}}
 const cena=()=>`<div class="cena"><div>${J.b.map(x=>carta(x)).join(' ')}</div><p>Pote de ${num((J.pote+J.ap[0]+J.ap[1])/10,1)} bb${J.ap[1-J.eu]>J.ap[J.eu]?`. Faltam ${num((J.ap[1-J.eu]-J.ap[J.eu])/10,1)} bb para pagar`:''}.</p><p>Sua mão: ${J.m[J.eu].map(x=>carta(x)).join(' ')}</p>${J.log.length?`<p class="sub peq">${esc(J.log.join('. '))}.</p>`:''}</div>`;
 function pergunta(no){const d=el.querySelector('#pj');d.innerHTML=cena()+`<div class="lin">${no.acoes.map((a,i)=>`<button class="bt" data-j="${i}">${esc(rot(a))}</button>`).join('')}</div><div id="px" aria-live="polite"></div>`;
  d.onclick=e=>{const b=e.target.closest('[data-j]');if(b&&!b.disabled){const a=no.acoes[+b.dataset.j],r=ler(no,J.m[J.eu],a,10);J.dec.push({st:J.b.length,r});(mem.solver=mem.solver||[]).push({d:Date.now(),st:['flop','turn','river'][J.b.length-3],p:r.perda});salvar();App.som(r.perda<.25?'certo':'errado');d.querySelectorAll('[data-j]').forEach(x=>x.disabled=true);b.classList.add(r.perda<.25?'certo':'errado');d.querySelector('#px').innerHTML=explicar({...no,acoes:no.acoes},r)+'<button class="bt p" id="pc">Continuar a mão</button>';aplicar(J.eu,a);d.querySelector('#pc').focus({preventScroll:true})}
   else if(e.target.closest('#pc')){const eu=vez;andarSeguro(eu)}}}
 const andarSeguro=eu=>andarC().catch(e=>{if(eu===vez)el.querySelector('#pj').innerHTML=`<p class="mau">${esc(e.message)}</p>`});
 async function andarC(){const s=J.saiu;if(s!=null)return fim();return andar()}
 function fim(){const d=el.querySelector('#pj'),pt=(J.pote+J.ap[0]+J.ap[1])/10,p=J.dec.reduce((s,x)=>s+x.r.perda,0);let t;const v=J.m[1-J.eu];
  if(J.h.at(-1)==='fold:0'){t=J.log.at(-1).startsWith('Você')?'Você desistiu.':'O adversário desistiu. O pote é seu.'}
  else{while(J.b.length<5)J.b.push(App.baralho().find(z=>!J.b.includes(z)&&!J.m.flat().includes(z)));const a=E.evaluate([...J.m[J.eu],...J.b]),b=E.evaluate([...v,...J.b]);t=`${a.score>b.score?'Você ganhou':a.score<b.score?'O adversário ganhou':'Empate'}. Você: ${a.name.toLowerCase()}. Adversário: ${b.name.toLowerCase()}.`}
  d.innerHTML=cena()+`<p>Mão do adversário: ${v.map(x=>carta(x)).join(' ')}</p><p><b>${esc(t)}</b></p><p>${J.dec.length?`Suas decisões custaram ${num(p,2)} bb nesta mão. O resultado depende das cartas; a perda mede o seu jogo.`:'Você não precisou decidir nesta mão.'}</p><div class="lin"><button class="bt p" id="pm">Outra mão neste flop</button><button class="bt" id="pf">Sortear outro flop</button></div><p class="sub peq" style="margin-top:.8rem">${media()} Solução com margem de ${num(J.res.e,1)}% do pote, em ${num(J.res.s,1)} s com ${J.res.nucleos} ${J.res.nucleos===1?'núcleo. No Chrome do computador, fica bem mais rápido':'núcleos'}.${J.res.simples?' Este flop usa um tamanho de aposta por rua, para caber na memória.':''}</p>`;d.onclick=null;d.querySelector('#pm').onclick=()=>mao();d.querySelector('#pf').onclick=novo}
 menu()};
})();
