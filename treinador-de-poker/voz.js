'use strict';
/* Comandos de voz em português. No navegador usa o reconhecimento do Chrome; no aplicativo Android, o do próprio telefone. */
(()=>{const {mem,salvar,esc}=App,$=s=>document.querySelector(s),SR=window.SpeechRecognition||window.webkitSpeechRecognition,NA=window.AndroidVoz;
if(!SR&&!NA)return;let on=false,ouvindo=false,rec=null,conf=0,tq=0,erro=0;
const lim=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9,./ ]/g,' ').replace(/\s+/g,' ').trim();
const U={zero:0,um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,quatorze:14,catorze:14,quinze:15,dezesseis:16,dezessete:17,dezoito:18,dezenove:19,vinte:20,trinta:30,quarenta:40,cinquenta:50,sessenta:60,setenta:70,oitenta:80,noventa:90,cem:100,cento:100,duzentos:200,duzentas:200,trezentos:300,trezentas:300,quatrocentos:400,quatrocentas:400,quinhentos:500,quinhentas:500,seiscentos:600,setecentos:700,oitocentos:800,novecentos:900};
function numero(s){const m=s.match(/\d+(?:[.,]\d+)?/);if(m){const x=m[0];return /[.]\d{3}$/.test(x)?+x.replace('.',''):+x.replace(',','.')}let v=0,p=false;for(const w of s.split(' ')){if(w==='mil'){v=(v||1)*1000;p=true}else if(w in U){v+=U[w];p=true}else if(w!=='e'&&p)break;else if(w==='meio'&&p)v+=.5}return p?v:null}
/* texto -> comando */
function entender(f){const s=lim(f),t=r=>r.test(s);if(!s)return null;
 if(t(/\b(confirmar|confirmo|confirma|sim)\b/))return{c:'sim'};if(t(/\b(cancelar|cancela|nao)\b/))return{c:'nao'};
 if(t(/\b(proxima|proximo|continuar|continua|seguir|seguinte)\b/))return{c:'seguir'};
 if(t(/\b(conselho|dica|ajuda|sugestao)\b/))return{c:'dica'};
 if(t(/\b(all ?in|ol ?in|al ?in|olin|tudo)\b/))return{c:'allin'};
 if(t(/\b(aposta|apostar|aposto|apostei|bet|bete|aumentar|aumenta|aumento|raise|reise|subir|subo)\b/)||t(/^(meio pote|pote|metade)/)){const a={c:'aposta'};if(t(/\b(meio pote|metade|meio)\b/)&&!/\d/.test(s))a.f='1/2';else if(t(/\b(dois tercos|2\/3)\b/))a.f='2/3';else if(t(/\b(um terco|1\/3|terco)\b/))a.f='1/3';else if(t(/\bpote\b/))a.f='Pote';else if(t(/\bminim[oa]\b/))a.f='Mín.';else{a.v=numero(s.replace(/\b(uma?)\b(?= (aposta|bet))/,''));a.bb=t(/\b(bb|bbs|blind|blinds|blain|blains|big)\b/)}return a}
 if(t(/\b(desistir|desisto|desiste|fold|folde|foldar|foldo|fould|folha|corro|correr|fora)\b/))return{c:'fold'};
 if(t(/\b(pagar|pago|paga|call|cal|col|cobrir|cubro)\b/))return{c:'call'};
 if(t(/\b(passar|passo|passa|check|cheque|chek|mesa)\b/))return{c:'check'};return null}
App.entenderVoz=entender;
const diz=(t,k='')=>{const v=$('#vozt');if(v){v.textContent=t;v.className=k;v.hidden=!t}};
const bot=s=>[...document.querySelectorAll(s)].find(b=>!b.disabled&&b.offsetParent!==null),rotulos=()=>[...document.querySelectorAll('#tela [data-j],#tela .op')].filter(b=>!b.disabled&&b.offsetParent!==null);
const agora=()=>document.body.dataset.s==='mesa'?bot('[data-a],[data-n]'):['treinos','sessao'].includes(document.body.dataset.s)?rotulos()[0]||bot('#tp,#pc,#pm,#rp'):null;
function fazer(c){const mesa=document.body.dataset.s==='mesa';if(c.c==='nao'){conf=0;diz('Cancelado.');return true}
 if(c.c==='sim'){if(!conf)return false;conf=0;const x=bot('[data-v]')&&[...document.querySelectorAll('[data-v]')].find(b=>b.textContent==='All-in');if(x)x.click();bot('[data-a=bet],[data-a=raise],[data-a=call]')?.click();return true}
 if(c.c==='seguir'){const b=bot('[data-n],#tp,#pc,#pm,#rp');if(b){b.click();return true}diz('A mão ainda não terminou.');return true}
 if(c.c==='dica'){const b=bot('#ped');if(b){if(App.abrirPainel)App.abrirPainel();b.click()}else diz('Não há conselho para pedir agora.');return true}
 if(mesa){const a=s=>bot(`[data-a=${s}]`);
  if(c.c==='fold'){if(a('fold'))a('fold').click();else diz('Você pode passar de graça. Diga passar.');return true}
  if(c.c==='check'){if(a('check'))a('check').click();else diz('Há uma aposta. Diga pagar ou desistir.');return true}
  if(c.c==='call'){if(a('call'))a('call').click();else diz('Não há aposta para pagar. Diga passar.');return true}
  const b=a('raise')||a('bet');if(c.c==='allin'){if(!b&&!a('call'))return false;conf=1;diz('All-in. Diga confirmar ou cancelar.','at');return true}
  if(!b){diz('Agora não dá para aumentar. Diga pagar ou desistir.');return true}
  if(c.f){const p=[...document.querySelectorAll('[data-v]')].find(x=>x.textContent===c.f);if(!p){diz('Esse tamanho só vale depois do flop. Diga um valor.');return true}p.click()}
  else if(c.v!=null){const i=App.mesaInfo(),x=$('#vn'),v=Math.round(c.v*(c.bb||i.unid==='bb'?i.bb:1));if(v>+x.max){conf=1;diz('Isso é all-in. Diga confirmar ou cancelar.','at');return true}if(v<+x.min){diz(`O mínimo é ${x.min} fichas.`);return true}x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))}
  b.click();return true}
 const R=rotulos(),ini={fold:/^Desistir/,check:/^Passar/,call:/^Pagar/,allin:/^All-in/,aposta:/^(Apostar|Aumentar)/}[c.c];let l=R.filter(b=>ini.test(b.textContent.trim()));if(!l.length){diz('Essa opção não existe aqui.');return true}
 if(c.v!=null&&l.length>1)l.sort((x,y)=>Math.abs(numero(lim(x.textContent))-c.v)-Math.abs(numero(lim(y.textContent))-c.v));l[0].click();return true}
function ouvi(alts){erro=0;for(const f of alts){const c=entender(f);if(c){diz('Ouvi: '+f);if(!fazer(c))diz('Isso não vale agora.');return}}diz(alts[0]?`Não entendi "${alts[0]}". Diga passar, pagar, desistir ou apostar.`:'')}
function parar(){ouvindo=false;$('#mic')?.classList.remove('ouve');try{NA?NA.parar():rec?.abort()}catch(e){}}
function comecar(){if(!on||ouvindo||document.hidden||!agora())return;ouvindo=true;$('#mic')?.classList.add('ouve');if(!conf)diz('Ouvindo');
 if(NA){NA.iniciar();return}rec=new SR();rec.lang='pt-BR';rec.maxAlternatives=5;rec.interimResults=false;
 rec.onresult=e=>{const r=e.results[e.results.length-1];ouvi([...r].map(x=>x.transcript))};rec.onerror=e=>falha(e.error);rec.onend=()=>{ouvindo=false;$('#mic')?.classList.remove('ouve');agendar(350)};try{rec.start()}catch(e){ouvindo=false}}
function falha(e){if(e==='not-allowed'||e==='service-not-allowed'){on=false;pintar();diz('O microfone está bloqueado. Libere o acesso ao microfone nas permissões e toque de novo.')}else if(e==='network'){on=false;pintar();diz('O reconhecimento de voz precisa de internet.')}else if(e==='sem-servico'||e==='sem-portugues'){on=false;ouvindo=false;pintar();diz(e==='sem-servico'?'Este telefone não tem reconhecimento de voz instalado.':'O reconhecimento de voz deste telefone não tem português. Baixe o idioma nas configurações de voz.')}else if(e!=='aborted'&&++erro>12){on=false;pintar();diz('Desliguei o microfone porque não ouvi comandos.')}}
const agendar=ms=>{clearTimeout(tq);tq=setTimeout(comecar,ms)};
window.vozNativa=(t,x)=>{if(t==='texto')ouvi(x);else if(t==='erro')falha(x);else if(t==='fim'){ouvindo=false;$('#mic')?.classList.remove('ouve');agendar(350)}};
const pintar=()=>{const b=$('#mic');if(!b)return;b.setAttribute('aria-pressed',on);b.title=on?'Desligar comandos de voz':'Ligar comandos de voz'};
function alternar(){on=!on;erro=0;pintar();if(on){diz(mem.vozAviso?'Diga passar, pagar, desistir ou apostar 50.':'Diga passar, pagar, desistir ou apostar 50. O áudio é reconhecido pelo serviço de voz do '+(NA?'telefone':'navegador')+'.');mem.vozAviso=1;salvar();agendar(600)}else{conf=0;clearTimeout(tq);parar();diz('')}}
App.voz={alternar};
App.ligarVoz=()=>{const d=document.createElement('div');d.id='voz';d.innerHTML='<span id="vozt" role="status" hidden></span><button id="mic" type="button" aria-pressed="false" aria-label="Comandos de voz"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/></svg></button>';document.body.append(d);$('#mic').onclick=alternar;pintar();
 let havia=false;new MutationObserver(()=>{const h=!!agora();d.hidden=!['mesa','treinos','sessao'].includes(document.body.dataset.s);if(h&&!havia)agendar(450);else if(!h&&ouvindo)parar();havia=h}).observe($('#tela'),{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});
 document.addEventListener('visibilitychange',()=>document.hidden?parar():agendar(400));addEventListener('keydown',e=>{if(e.key.toLowerCase()==='v'&&!e.ctrlKey&&!e.metaKey&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))alternar()})};
})();
