// Driver do render: troca o AudioContext por OfflineAudioContext (48 kHz, estéreo), monta a cadeia ORIGINAL
// (audio(): compressor geral, barramentos, reverb, eco da música) e chama as funções originais (sfx, boom, setLaser,
// setEngine, playStep). Nada do som é alterado; só o relógio (offline) e a semente do Math.random.
const SR=48000;
function log(s){return fetch('/log',{method:'POST',body:String(s)});}
function newCtx(sec,seed){
  setSeed(seed||1);
  const len=Math.ceil(sec*SR);
  window.AudioContext=function(){return new OfflineAudioContext(2,len,SR);};window.webkitAudioContext=undefined;
  ac=null;noiseBuf=null;brownBuf=null;stereoBuf=null;revIn=null;shaper=null;hardC=null;LZ=null;ENG=[];lzOn=false;
  for(const k in lastT)delete lastT[k];
  M.playing=true;            // impede musicStart() (setInterval) — a música é agendada aqui, passo a passo
  audio();
  return ac;
}
async function send(name,buf,meta){
  const n=buf.length,out=new Float32Array(n*2);out.set(buf.getChannelData(0),0);out.set(buf.getChannelData(1),n);
  await fetch('/save?name='+encodeURIComponent(name)+'&meta='+encodeURIComponent(JSON.stringify(meta||{})),{method:'POST',body:out.buffer});
}
async function one(name,sec,seed,fn,meta){
  const c=newCtx(sec,seed);fn(c);const buf=await c.startRendering();await send(name,buf,Object.assign({kind:'sfx'},meta||{}));
}
// ---------------- trabalhos ----------------
const J=[];
const V=(n,k)=>Array.from({length:k},(_,i)=>i);
// efeitos (centro; o panorâmico é feito no Godot). 'tail' = duração total renderizada
for(const v of V(0,4)){J.push(['shot_'+v,1.6,101+v,()=>sfx.shot()]);J.push(['eshot_'+v,1.7,201+v,()=>sfx.eshot()]);}
for(const w of [0.6,1,1.6,2.5,3.5,5])for(const v of V(0,3))J.push([`hit_w${w}_${v}`,2.2,301+v+Math.round(w*10)*7,()=>sfx.hit(undefined,w)]);
for(const v of V(0,3)){J.push(['block_'+v,2.4,401+v,()=>sfx.block()]);J.push(['missile_'+v,2.2,501+v,()=>sfx.missile()]);J.push(['beam_'+v,2.8,601+v,()=>sfx.beam()]);J.push(['die_'+v,4.5,701+v,()=>sfx.die()]);}
for(const v of V(0,2)){J.push(['reflect_'+v,1.6,801+v,()=>sfx.reflect()]);J.push(['charge_'+v,3.0,901+v,()=>sfx.charge()]);J.push(['bomb_'+v,5.5,1001+v,()=>sfx.bomb()]);}
J.push(['onda_0',2.0,1101,()=>sfx.onda()]);J.push(['power_0',2.0,1201,()=>sfx.power()]);J.push(['wave_0',2.2,1301,()=>sfx.wave()]);
for(const [d,nm] of [[-1,'m1'],[0,'0'],[1,'p1']])for(const v of V(0,2))J.push([`dash_${nm}_${v}`,2.0,1401+v+d*10,()=>sfx.dash(d)]);
// explosões: x no centro da tela (W/2) para os estilhaços e as explosões secundárias se espalharem no estéreo como no jogo
for(const z of [0.4,0.6,0.8,1.1,1.5,2,2.4,2.8,3.5])for(const v of V(0,3))J.push([`boom_${z}_${v}`,3.2+z*1.0,1501+v+Math.round(z*10)*5,()=>boom(z,W/2)]);
// tone() do original (todas as chamadas que existem no jogo)
for(const [f1,f2,dur,ty,vol] of [[300,120,0.3,'sine',0.05],[300,90,0.4,'sine',0.08],[180,60,0.6,'sawtooth',0.06],[200,1200,1.8,'sine',0.08],[90,700,1.8,'sawtooth',0.05],[120,900,2.2,'sine',0.1],[60,500,2.2,'sawtooth',0.04]])
  J.push([`tone_${f1}_${f2}_${dur}_${ty}_${vol}`,dur+1.6,1,()=>tone(f1,f2,dur,ty,vol)]);
// laser: ignição só (zumbido silenciado), laço (estado estável, 14 s; o pós-processo corta 10 s exatos), desligar só
J.push(['laser_on',1.6,1,()=>{setLaser(true);LZ.out.gain.cancelScheduledValues(0);LZ.out.gain.value=0;}]);
J.push(['laser_off',1.8,1,()=>{lzOn=true;setLaser(false);}]);
J.push(['laser_loop',14,1,()=>{setLaser(true);}, {kind:'loop',from:3,len:10}]);
// jato: 3 estados estáveis (laços de 4 s exatos: todas as frequências do motor são múltiplas de 0,25 Hz)
for(const [nm,spd,bo] of [['idle',0,0],['fast',1,0],['boost',1,1]])J.push(['engine_'+nm,9,1,()=>{setEngine(0,true,spd,bo,W/2);},{kind:'loop',from:4,len:4,spd,boost:bo}]);
// ---------------- música ----------------
function stepSeed(s){return 50000+(s%256)*7919;}   // aleatório depende só da posição na forma → voltas idênticas
async function music(name,mode,opt,passes,keepIntro){
  M.zone=opt.zone||0;M.sector=opt.sector||0;M.tr=opt.tr||0;M.bossBpm=opt.bossBpm||140;M.mode='';M.th={nome:''};
  // contexto primeiro (audio() cria o eco), depois o tema
  const th0=themeFor(mode),sp=60/th0.bpm/4,steps=256*passes+32,sec=steps*sp+3;
  const c=newCtx(sec,7);M.mode='';M.th={nome:''};musicMode(mode);const th=M.th;
  dly.delayTime.setValueAtTime(sp*3,0);
  for(let s=0;s<steps;s++){setSeed(stepSeed(s));playStep(s,s*sp,sp,th);}
  const buf=await c.startRendering();
  await send(name,buf,{kind:'music',mode,bpm:th.bpm,sp,nome:th.nome,tr:M.tr,passes,keepIntro,T1:256*sp,T2:512*sp,opt});
}
const MJ=[];
MJ.push(['mus_menu','menu',{},2,false]);
for(let z=0;z<4;z++)MJ.push(['mus_z'+z,'play',{zone:z},2,true]);
for(let s=0;s<3;s++){MJ.push(['mus_s'+s,'3d',{sector:s},2,true]);MJ.push(['mus_s'+s+'boss','boss3d',{sector:s},2,false]);}
for(let z=0;z<4;z++)MJ.push(['mus_lat'+z,'lat',{zone:z},2,true]);
MJ.push(['mus_latboss','latboss',{},2,false]);
for(let tr=-8;tr<=7;tr++)MJ.push(['mus_boss_tr'+tr,'boss',{tr,bossBpm:140},2,false]);
(async()=>{
  const only=await (await fetch('/only')).json();
  try{
    for(const [name,sec,seed,fn,meta] of J){if(only&&!name.match(only))continue;await one(name,sec,seed,fn,meta);}
    for(const j of MJ){if(only&&!j[0].match(only))continue;await music(...j);}
  }catch(e){await log('ERRO '+e+' '+e.stack);}
  await fetch('/done',{method:'POST',body:''});
})();
