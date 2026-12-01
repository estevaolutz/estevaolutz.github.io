/* Formações — esqueleto da obra (troca de imagens, controles, salvar/baixar/salvas), compartilhado por formacoes/ e formacoes-cor/.
   Cada página define window.FORMACOES_CFG = {titulo, chave} e makeEnv(canvas, seed), e carrega algoritmos.js antes deste arquivo. */
(function(){
  if(window.__TEST__)return;
  const CFG=window.FORMACOES_CFG||{titulo:'FORMAÇÕES',chave:'formacoes'};
  let INTERVAL=10000;try{const v=+localStorage.getItem(CFG.chave+'-intervalo');if([3000,5000,10000].includes(v))INTERVAL=v;}catch(_){}
  const stage=document.getElementById('stage'),info=document.getElementById('info'),bar=document.getElementById('bar');
  const tempoBts=[...document.querySelectorAll('#tempo button')];
  function setTempo(ms,avisar){INTERVAL=ms;try{localStorage.setItem(CFG.chave+'-intervalo',ms);}catch(_){}tempoBts.forEach(b=>b.classList.toggle('on',+b.dataset.s*1000===ms));
    if(!paused)nextAt=performance.now()+INTERVAL;if(avisar)toast('Nova imagem a cada '+ms/1000+' s');}
  tempoBts.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();setTempo(+b.dataset.s*1000,true);b.blur();}));
  let cur=null,pend=null,hist=[],hi=-1,paused=false,nextAt=Infinity,infoT=0,lastDims='';const esp=document.getElementById('esp');
  setTempo(INTERVAL,false);
  const dims=()=>{const dpr=Math.min(window.devicePixelRatio||1,2);let W=Math.round(innerWidth*dpr),H=Math.round(innerHeight*dpr);const mx=6e6;if(W*H>mx){const k=Math.sqrt(mx/(W*H));W=Math.round(W*k);H=Math.round(H*k);}return[Math.max(W,2),Math.max(H,2)];};
  /* sorteia a próxima semente evitando as bases (famílias de algoritmo) das últimas imagens e, se der, a mesma família */
  const newSeed=()=>{const rec=hist.slice(Math.max(0,hi-11),hi+1).map(s=>G[genIndex(s)]),bases=new Set(rec.map(g=>g.base)),ult=rec.length?rec[rec.length-1].fam:null;let s=1;
    for(let t=0;t<400;t++){s=1+Math.floor(Math.random()*999999);const g=G[genIndex(s)];if(bases.has(g.base))continue;if(t<200&&g.fam===ult)continue;return s;}return s;};
  const pad=n=>String(n).padStart(6,'0');
  function setInfo(o){if(!o)return;info.innerHTML='<b>'+CFG.titulo+'</b> &nbsp;nº '+pad(o.seed)+' · '+o.name+(o.paleta?' · '+o.paleta:'')+(paused?' · pausa':'')+'<br><span class="h">'+G.length+' algoritmos · espaço/→ próxima · ← anterior · P pausa · T tempo · F tela cheia · S salvar · D baixar · G salvas · I info</span>';}
  function flash(){info.classList.add('show');bar.classList.add('show');clearTimeout(infoT);infoT=setTimeout(()=>{if(!info.dataset.pin){info.classList.remove('show');bar.classList.remove('show');}},4000);}
  /* cada imagem é calculada inteira, escondida (enquanto a anterior está na tela), e só então entra com o fade */
  function criar(seed,alvo,imediato){const [W,H]=dims();const cv=document.createElement('canvas');cv.width=W;cv.height=H;const e=makeEnv(cv,seed),gi=genIndex(seed);let gen=null;
    try{gen=G[gi].fn(e);}catch(err){console.error(G[gi].nome,err);}
    return {cv,gen,seed,alvo,imediato,name:G[gi].nome,paleta:e.P&&e.P.nome&&e.P.nome!=='P&B'?e.P.nome:'',done:!gen,gasto:0,dims:W+'x'+H};}
  function mostrar(p){
    if(p.alvo<0){hist.push(p.seed);hi=hist.length-1;}else hi=p.alvo;
    stage.appendChild(p.cv);void p.cv.offsetWidth;p.cv.classList.add('on');
    const velhos=[...stage.children].filter(el=>el!==p.cv);setTimeout(()=>velhos.forEach(el=>el.remove()),1900);
    cur=p;lastDims=p.dims;nextAt=performance.now()+INTERVAL;esp.classList.remove('on');
    try{history.replaceState(null,'','#'+p.seed);}catch(_){}
    setInfo(cur);preparar();}
  function preparar(){pend=hi<hist.length-1?criar(hist[hi+1],hi+1,false):criar(newSeed(),-1,false);}
  function next(){if(pend)pend.imediato=true;}
  function prev(){if(hi>0)pend=criar(hist[hi-1],hi-1,true);}
  function irPara(seed){hist.splice(hi+1,0,seed);pend=criar(seed,hi+1,true);}
  function loop(now){
    if(pend&&!pend.done){const t0=performance.now();try{pend.done=!!pend.gen.step(t0+(pend.imediato?40:24));}catch(err){console.error(pend.name,err);pend.done=true;}
      pend.gasto+=performance.now()-t0;if(!pend.done&&pend.gasto>9000){try{pend.gen.forcar&&pend.gen.forcar();}catch(_){}pend.done=true;}}
    if(pend&&pend.done&&(pend.imediato||(!paused&&now>=nextAt))){const p=pend;pend=null;mostrar(p);}
    else if(pend&&!pend.done&&(pend.imediato||(!paused&&now>=nextAt+300)))esp.classList.add('on');
    bar.style.width=(paused||!cur?0:Math.min(1,1-(nextAt-now)/INTERVAL)*100)+'%';
    requestAnimationFrame(loop);
  }
  let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{const[W,H]=dims();if(W+'x'+H!==lastDims&&cur)pend=criar(cur.seed,hi,true);},300);});
  const fs=()=>{try{if(document.fullscreenElement)document.exitFullscreen();else(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement);}catch(_){}};
  let wl=null;const wake=async()=>{try{if('wakeLock' in navigator&&!wl){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>wl=null);}}catch(_){}};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wake();});
  addEventListener('keydown',ev=>{if(galeria.classList.contains('on')){if(ev.key==='Escape'||ev.key.toLowerCase()==='g')fecharGaleria();return;}if(ev.shiftKey||ev.metaKey||ev.ctrlKey||ev.altKey)return;const k=ev.key.toLowerCase();
    if(k===' '||k==='arrowright'){ev.preventDefault();next();}
    else if(k==='arrowleft')prev();
    else if(k==='p'){paused=!paused;if(!paused)nextAt=performance.now()+INTERVAL;}
    else if(k==='t'){const o=[10000,5000,3000];setTempo(o[(o.indexOf(INTERVAL)+1)%3],true);}
    else if(k==='f')fs();
    else if(k==='s')salvar(false);
    else if(k==='d')salvar(true);
    else if(k==='g'){abrirGaleria();return;}
    else if(k==='i'){if(info.dataset.pin){delete info.dataset.pin;}else info.dataset.pin=1;}
    else return;
    setInfo(cur);flash();wake();});
  // setas laterais ‹ › (lib/setas.js, 01/12/2026)
  if(window.Setas)Setas({anterior:()=>{prev();setInfo(cur);flash();wake();},proxima:()=>{next();setInfo(cur);flash();wake();}});
  let tapT=0,lastTap=0,tx=0;
  addEventListener('pointerdown',ev=>{acorda();if(ev.target.closest&&ev.target.closest('.ui'))return;tx=ev.clientX;});
  addEventListener('pointerup',ev=>{if(ev.target.closest&&ev.target.closest('.ui'))return;wake();const dx=ev.clientX-tx;if(Math.abs(dx)>60){dx<0?next():prev();setInfo(cur);flash();return;}
    const t=performance.now();if(t-lastTap<320){clearTimeout(tapT);lastTap=0;fs();return;}lastTap=t;tapT=setTimeout(()=>{setInfo(cur);flash();},330);});
  let idleT=0;const acorda=()=>{document.body.classList.remove('idle');clearTimeout(idleT);idleT=setTimeout(()=>{if(!document.querySelector('#acoes:hover'))document.body.classList.add('idle');else acorda();},3500);};addEventListener('pointermove',acorda);
  document.body.classList.add('idle');

  /* ---------- Salvar / Baixar / Salvas ----------
     Salvar: guarda o PNG na pasta "Salvas" da obra (IndexedDB deste navegador) e, se escolhida, numa pasta do computador.
     Baixar: baixa o PNG e salva automaticamente. A galeria mostra, baixa (uma ou todas em .zip), reabre pelo número e apaga. */
  const galeria=document.getElementById('galeria'),grade=document.getElementById('grade'),toastEl=document.getElementById('toast'),nSalvas=document.getElementById('nSalvas');
  const DB=(()=>{let p=null;const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open(CFG.chave,1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('salvas',{keyPath:'id'});d.createObjectStore('cfg');};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}));
    const tx=(st,mode,fn)=>open().then(d=>new Promise((res,rej)=>{const t=d.transaction(st,mode),q=fn(t.objectStore(st));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error);}));
    return{put:o=>tx('salvas','readwrite',s=>s.put(o)),del:id=>tx('salvas','readwrite',s=>s.delete(id)),all:()=>tx('salvas','readonly',s=>s.getAll()),get:id=>tx('salvas','readonly',s=>s.get(id)),
      cget:k=>tx('cfg','readonly',s=>s.get(k)),cset:(k,v)=>tx('cfg','readwrite',s=>s.put(v,k))};})();
  let toastT=0;const toast=m=>{toastEl.textContent=m;toastEl.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('on'),2600);};
  const semAcento=t=>t.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').toLowerCase();
  const nomeArq=o=>CFG.chave+'-'+pad(o.seed)+'-'+semAcento(o.name)+'.png';
  const baixarBlob=(b,n)=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);};
  let pasta=null;const temPasta=!!window.showDirectoryPicker;
  const permite=async d=>{try{const o={mode:'readwrite'};if(await d.queryPermission(o)==='granted')return true;return await d.requestPermission(o)==='granted';}catch(_){return false;}};
  const gravaNaPasta=async(nome,blob)=>{const fh=await pasta.getFileHandle(nome,{create:true});const w=await fh.createWritable();await w.write(blob);await w.close();};
  async function contar(){try{const a=await DB.all();nSalvas.textContent=a.length;return a;}catch(_){nSalvas.textContent='–';return[];}}
  async function salvar(baixar){
    const o=cur;if(!o)return;
    const okPasta=pasta?await permite(pasta):false;           // pede permissão ainda dentro do clique
    const blob=await new Promise(r=>o.cv.toBlob(r,'image/png'));if(!blob)return toast('Não foi possível gerar a imagem');
    const nome=nomeArq(o);
    if(baixar)baixarBlob(blob,nome);
    const tc=document.createElement('canvas'),k=Math.min(1,480/Math.max(o.cv.width,o.cv.height));tc.width=Math.round(o.cv.width*k);tc.height=Math.round(o.cv.height*k);
    const tx2=tc.getContext('2d');tx2.imageSmoothingQuality='high';tx2.drawImage(o.cv,0,0,tc.width,tc.height);
    const rec={id:o.seed+'-'+o.cv.width+'x'+o.cv.height,seed:o.seed,name:o.name,w:o.cv.width,h:o.cv.height,t:Date.now(),file:nome,blob,thumb:tc.toDataURL('image/jpeg',.82)};
    let salvo=true;try{await DB.put(rec);}catch(_){salvo=false;}
    let naPasta=false;if(okPasta){try{await gravaNaPasta(nome,blob);naPasta=true;}catch(_){}}
    await contar();
    toast((baixar?'Baixada':'Salva')+' · nº '+pad(o.seed)+(salvo?'':' (sem espaço no navegador)')+(naPasta?' · na pasta '+pasta.name:''));
  }
  const dataBR=t=>new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'});
  let pausaAntes=false;
  async function abrirGaleria(){
    if(!galeria.classList.contains('on')){pausaAntes=paused;paused=true;galeria.classList.add('on');}
    document.getElementById('gPasta').style.display=temPasta?'':'none';
    document.getElementById('gPasta').textContent=pasta?'Pasta: '+pasta.name+' · copiar todas':'Pasta no computador…';
    document.getElementById('gDica').textContent=temPasta?(pasta?'Cada imagem salva também é gravada na pasta "'+pasta.name+'".':'Escolha uma pasta no computador para as imagens salvas irem direto para ela.'):'As imagens ficam guardadas neste navegador. Use "Baixar todas" para levá-las para uma pasta.';
    const a=(await contar()).sort((x,y)=>y.t-x.t);
    grade.innerHTML=a.length?'':'<p id="vazio">Nenhuma imagem salva ainda. Use ♡ Salvar (S) ou ↓ Baixar (D) quando uma figura interessar.</p>';
    for(const r of a){const el=document.createElement('div');el.className='cart';
      const img=document.createElement('img');img.src=r.thumb;img.alt='nº '+pad(r.seed)+' '+r.name;img.title='Reabrir esta imagem';
      const leg=document.createElement('div');leg.className='leg';leg.textContent='nº '+pad(r.seed)+' · '+r.name;const sm=document.createElement('small');sm.textContent=r.w+'×'+r.h+' · '+dataBR(r.t);leg.appendChild(sm);
      const bt=document.createElement('div');bt.className='bt';
      const bv=document.createElement('button');bv.textContent='Ver';const bb=document.createElement('button');bb.textContent='Baixar';const ba=document.createElement('button');ba.textContent='Apagar';
      const ver=()=>{fecharGaleria();irPara(r.seed);paused=true;flash();toast('nº '+pad(r.seed)+' · pausada (P continua)');};
      img.onclick=ver;bv.onclick=ver;bb.onclick=()=>baixarBlob(r.blob,r.file);
      ba.onclick=async()=>{if(ba.dataset.c){await DB.del(r.id);el.remove();contar();if(!grade.children.length)abrirGaleria();}else{ba.dataset.c=1;ba.textContent='Confirmar';setTimeout(()=>{delete ba.dataset.c;ba.textContent='Apagar';},3000);}};
      bt.append(bv,bb,ba);el.append(img,leg,bt);grade.appendChild(el);}
  }
  function fecharGaleria(){galeria.classList.remove('on');paused=pausaAntes;if(!paused)nextAt=performance.now()+INTERVAL;}
  let jszip=null;const carregaZip=()=>jszip||(jszip=new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';sc.onload=()=>res(window.JSZip);sc.onerror=rej;document.head.appendChild(sc);}));
  document.getElementById('gZip').onclick=async()=>{const a=await DB.all();if(!a.length)return toast('Nenhuma imagem salva');
    try{toast('Montando o .zip…');const Z=await carregaZip(),z=new Z(),f=z.folder(CFG.chave+'-salvas');a.forEach(r=>f.file(r.file,r.blob));
      const b=await z.generateAsync({type:'blob'});baixarBlob(b,CFG.chave+'-salvas.zip');toast(a.length+' imagens no .zip');}catch(_){toast('Não foi possível montar o .zip');}};
  document.getElementById('gPasta').onclick=async()=>{
    try{if(!pasta){pasta=await window.showDirectoryPicker({id:CFG.chave,mode:'readwrite',startIn:'pictures'});await DB.cset('pasta',pasta);}
      if(!await permite(pasta))return toast('Sem permissão para gravar na pasta');
      const a=await DB.all();let n=0;for(const r of a){try{await gravaNaPasta(r.file,r.blob);n++;}catch(_){}}
      toast('Pasta "'+pasta.name+'": '+n+' imagens');abrirGaleria();}catch(e){if(e&&e.name!=='AbortError')toast('Não foi possível usar a pasta');}};
  document.getElementById('gFechar').onclick=fecharGaleria;
  document.getElementById('bSalvar').onclick=()=>{wake();salvar(false);};
  document.getElementById('bBaixar').onclick=()=>{wake();salvar(true);};
  document.getElementById('bGaleria').onclick=abrirGaleria;
  if(temPasta)DB.cget('pasta').then(d=>{if(d)pasta=d;}).catch(()=>{});
  contar();
  const h=parseInt((location.hash||'').slice(1),10);
  pend=h>0?criar(h,-1,true):criar(newSeed(),-1,true);
  wake();requestAnimationFrame(loop);
})();
