'use strict';
/* Camada do telefone sobre o mesmo treinador: navegação embaixo, folhas, vibração e instalação. */
(()=>{const B=document.body,$=s=>document.querySelector(s);
const I={mesa:'<ellipse cx="12" cy="12" rx="10" ry="6.500"/><path d="M9 10h2.500v4H9zM13 10h2.500v4H13z"/>',treinos:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r=".8"/>',curso:'<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',analise:'<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>',mais:'<path d="M4 7h16M4 12h16M4 17h16"/>'},N={analise:'Analisar'};
const ic=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${I[k]}</svg>`;
const fechar=()=>{B.classList.remove('painel','opcoes');$('#mais').hidden=true;const c=$('#cf');if(c)c.hidden=true;$('#op')?.setAttribute('aria-expanded','false');B.classList.remove('coberto')};
const abrirFolha=f=>{const j=B.classList.contains('coberto');fechar();if(f)f();B.classList.add('coberto')};
App.fecharFolhas=fechar;App.abrirPainel=()=>abrirFolha(()=>B.classList.add('painel'));
/* vibração curta na sua vez e no resultado dos treinos */
const som=App.som;App.som=(n,o)=>{som(n,o);if(navigator.vibrate&&navigator.userActivation?.hasBeenActive){if(n==='vez')navigator.vibrate(25);else if(n==='errado')navigator.vibrate([20,50,20])}};
let trava=null;const acordado=async()=>{try{if(B.dataset.s==='mesa'&&!document.hidden&&!trava){trava=await navigator.wakeLock?.request('screen');trava?.addEventListener('release',()=>trava=null)}}catch(e){}};
/* ajusta as seções depois de montadas */
const depois=(id,f)=>{const s=App.secoes[id],o=s.f;s.f=(el,a)=>{fechar();o(el,a);f&&f(el)}};
depois('mesa',el=>{const c=el.querySelector('#cf');c.append(el.querySelector('.som'),el.querySelector('#en'),el.querySelector('#nm'));c.insertAdjacentHTML('afterbegin','<h2>Opções da mesa</h2>');const op=el.querySelector('#op');op.setAttribute('aria-label','Opções da mesa');op.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>';
 op.onclick=()=>abrirFolha(()=>{c.hidden=false;op.setAttribute('aria-expanded','true')});el.querySelector('#nm').addEventListener('click',fechar);el.querySelector('#tr').onclick=App.abrirPainel;
 el.querySelector('#jg').addEventListener('click',e=>{if(e.target.closest('[data-n],[data-a]'))setTimeout(fechar)});acordado()});
depois('curso',el=>{const i=el.querySelector('.indice'),b=document.createElement('button');b.className='bt';b.textContent='Escolher lição';b.style.marginBottom='.8rem';b.onclick=()=>{i.classList.toggle('aberto');b.textContent=i.classList.contains('aberto')?'Fechar lista':'Escolher lição'};el.prepend(b);i.addEventListener('click',e=>{if(e.target.closest('button')){i.classList.remove('aberto');b.textContent='Escolher lição'}})});
['sessao','rivais','treinos','analise','torneios','banca','plano'].forEach(id=>depois(id));
let pedido=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();pedido=e});
App.celular=()=>{const nav=$('#nav');nav.querySelectorAll('button').forEach(b=>{const s=b.dataset.s;if(!I[s])b.hidden=true;else b.innerHTML=ic(s)+`<span>${N[s]||b.textContent}</span>`});
 const m=document.createElement('button');m.innerHTML=ic('mais')+'<span>Mais</span>';m.id='bmais';nav.append(m);
 nav.addEventListener('click',e=>{if(!e.target.closest('#bmais'))return;e.stopPropagation();const inst=matchMedia('(display-mode:standalone)').matches,ios=/iP(hone|ad|od)/.test(navigator.userAgent);abrirFolha(()=>{const f=$('#mais');f.hidden=false;
  f.innerHTML=`<h2>Mais</h2>${['sessao','rivais','torneios','banca','plano'].map(s=>`<button class="bt" data-s="${s}">${App.secoes[s].nome}</button>`).join('')}${inst?'':'<button class="bt p" data-i>Instalar no celular</button><p class="sub peq" data-ajuda hidden></p>'}${document.fullscreenEnabled&&!inst?'<button class="bt" data-tc>Tela cheia</button>':''}<a class="bt" href="./?computador">Versão para computador</a><a class="bt" href="/">Voltar para a página principal</a>`;
  f.onclick=async x=>{const b=x.target.closest('button');if(!b)return;if(b.dataset.s){fechar();App.abrir(b.dataset.s)}else if('tc'in b.dataset){fechar();document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})}else if('i'in b.dataset){if(pedido){pedido.prompt();pedido=null}else{const a=f.querySelector('[data-ajuda]');a.hidden=false;a.textContent=ios?'No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.':'No Chrome, abra o menu de três pontos e toque em Adicionar à tela inicial ou Instalar app.'}}}})},true);
 $('#fundo').onclick=fechar;document.addEventListener('visibilitychange',acordado);addEventListener('pointerdown',acordado,{passive:true})};
/* puxar a folha para baixo fecha */
let y0=null;addEventListener('touchstart',e=>{const f=e.target.closest('.abas,.folha h2,#cf h2');y0=f?e.touches[0].clientY:null},{passive:true});addEventListener('touchend',e=>{if(y0!=null&&e.changedTouches[0].clientY-y0>60)fechar();y0=null},{passive:true});
})();
