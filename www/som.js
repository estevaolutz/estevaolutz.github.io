/* Batalha Naval — som. Amostras prontas em som/ (feitas por fontes/som.py), posicionadas no estéreo pela coluna do tiro. */
"use strict";
const SOM={ ac:null, out:null, sea:null, buf:{}, vol:{m:.7,e:1}, get mute(){ return this.vol.m===0&&this.vol.e===0; }, files:["canhao","canhao_longe","projetil","explosao1","explosao2","explosao3","agua1","agua2","afunda","sonar","torpedo","aviao","mar"], started:false,
  init(){ try{ const v=JSON.parse(localStorage.getItem("bn2-vol")); if(v&&v.m>=0&&v.e>=0) this.vol={m:Math.min(1,v.m),e:Math.min(1,v.e)}; else if(localStorage.getItem("bn-mute")==="1") this.vol={m:0,e:0}; }catch(e){} },
  wake(){
    if(!this.ac){ const A=window.AudioContext||window.webkitAudioContext; if(!A) return; this.ac=new A(); const c=this.ac.createDynamicsCompressor(); c.threshold.value=-9; c.ratio.value=5; c.attack.value=.004; c.release.value=.22;
      this.out=this.ac.createGain(); this.out.gain.value=.95*this.vol.e; this.out.connect(c).connect(this.ac.destination);
      MUS.bus(this.ac,c);
      this.files.forEach(n=>fetch("som/"+n+".mp3").then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>this.ac.decodeAudioData(b,ok,no))).then(b=>{ this.buf[n]=b; if(n==="mar") this.ambient(); }).catch(()=>{})); }
    if(this.ac.state!=="running") this.ac.resume().catch(()=>{});
  },
  ambient(){ if(this.sea||!this.buf.mar) return; const s=this.ac.createBufferSource(); s.buffer=this.buf.mar; s.loop=true; s.loopStart=.3; s.loopEnd=12.3; const g=this.ac.createGain(); g.gain.value=0; g.gain.linearRampToValueAtTime(.16,this.ac.currentTime+3); s.connect(g).connect(this.out); s.start(0,.3); this.sea=g; },
  play(n,{pan=0,gain=1,delay=0,rate=1}={}){ if(!this.ac||!this.vol.e) return; const b=this.buf[n]; if(!b) return; const s=this.ac.createBufferSource(); s.buffer=b; s.playbackRate.value=rate*(.96+Math.random()*.08); const g=this.ac.createGain(); g.gain.value=gain; let q=s.connect(g);
    if(this.ac.createStereoPanner){ const p=this.ac.createStereoPanner(); p.pan.value=Math.max(-1,Math.min(1,pan)); q=q.connect(p); } q.connect(this.out); s.start(this.ac.currentTime+delay); },
  tone(f,t0,d,g,type="triangle"){ if(!this.ac||!this.vol.e) return; const t=this.ac.currentTime+t0,o=this.ac.createOscillator(),a=this.ac.createGain(); o.type=type; o.frequency.value=f; a.gain.setValueAtTime(.0001,t); a.gain.exponentialRampToValueAtTime(g,t+.02); a.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(a).connect(this.out); o.start(t); o.stop(t+d+.05); },
  boom(pan,far){ MUS.duck(.42,1.3); this.play("explosao"+(1+Math.floor(Math.random()*3)),{pan,gain:far?.8:1}); },
  water(pan,far){ MUS.duck(.55,1); this.play("agua"+(1+Math.floor(Math.random()*2)),{pan:pan*.6,gain:far?.95:1.2}); },
  tick(){ this.tone(1250,0,.06,.05); },
  put(){ this.tone(190,0,.14,.16,"sine"); this.tone(520,0,.05,.05); },
  setVol(k,v){ this.vol[k]=v; try{ localStorage.setItem("bn2-vol",JSON.stringify(this.vol)); }catch(e){} if(!this.ac) return; const t=this.ac.currentTime; this.out.gain.setTargetAtTime(.95*this.vol.e,t,.03); MUS.main.gain.setTargetAtTime(MUS.K*this.vol.m,t,.05); if(k==="m"&&v>0) MUS.apply(); },
};
/* Trilha (fontes/trilha.py). Menu: um laço. Batalha: três camadas gravadas no mesmo compasso, que
   começam juntas e só mudam de volume; a segunda entra com o combate, a terceira quando alguém corre perigo. */
const MUS={ K:1, want:null, level:0, cur:null, nodes:[], buf:{}, load:{}, main:null,
  SETS:{menu:["m_menu"],batalha:["m_batalha1","m_batalha2","m_batalha3"]}, LEN:{menu:48,batalha:24*240/108},
  bus(ac,dest){ this.ac=ac; this.main=ac.createGain(); this.main.gain.value=this.K*SOM.vol.m; this.dk=ac.createGain(); this.lp=ac.createBiquadFilter(); this.lp.type="lowpass"; this.lp.Q.value=.4; this.lp.frequency.value=20000; this.lp.connect(this.dk).connect(this.main).connect(dest); this.apply(); },
  get(n){ return this.load[n]=this.load[n]||fetch("som/"+n+".mp3").then(r=>{ if(!r.ok) throw 0; return r.arrayBuffer(); }).then(b=>new Promise((ok,no)=>this.ac.decodeAudioData(b,ok,no))).then(b=>this.buf[n]=b).catch(()=>{ delete this.load[n]; }); },
  // cena: "menu", "posicionar", "batalha" ou null; nível 0 a 2 na batalha
  scene(s,level=0){ if(s===this.want&&level===this.level) return; this.want=s; this.level=level; this.apply(); },
  apply(){ if(!this.ac||SOM.vol.m===0&&!this.cur) return; const s=this.want, set=s==="menu"?"menu":s?"batalha":null, t=this.ac.currentTime;
    if(set!==this.cur){ this.stop(s?.5:.18); if(set){ const L=this.SETS[set]; Promise.all(L.map(n=>this.get(n))).then(()=>{ const w=this.want==="menu"?"menu":this.want?"batalha":null; if(w!==set||this.cur===set||!L.every(n=>this.buf[n])) return; this.cur=set; const t0=this.ac.currentTime+.08;
        this.nodes=L.map(n=>{ const q=this.ac.createBufferSource(), g=this.ac.createGain(); q.buffer=this.buf[n]; q.loop=true; q.loopStart=.3; q.loopEnd=.3+this.LEN[set]; g.gain.value=0; q.connect(g).connect(this.lp); q.start(t0,.3); return {q,g}; }); this.mix(); }); } return; }
    this.mix(); },
  mix(){ if(!this.nodes.length) return; const t=this.ac.currentTime, p=this.want==="posicionar", G=this.want==="menu"?[1]:p?[.8,0,0]:[1,this.level>0?1:0,this.level>1?1:0]; this.nodes.forEach((n,i)=>n.g.gain.setTargetAtTime(G[i],t,i?1.1:.5)); this.lp.frequency.setTargetAtTime(p?1100:20000,t,p?.4:.9); },
  stop(tc){ const t=this.ac.currentTime; this.nodes.forEach(n=>{ n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0,t,tc); n.q.stop(t+tc*7); }); this.nodes=[]; this.cur=null; },
  duck(to,sec){ if(!this.dk) return; const g=this.dk.gain,t=this.ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(to,t,.025); g.setTargetAtTime(1,t+.28,sec/2.5); },
  // final: a batalha some e entra a fanfarra ou o lamento
  end(won){ this.scene(null); if(!this.ac||!SOM.vol.m) return; const n=won?"m_vitoria":"m_derrota"; this.get(n).then(b=>{ if(!b||this.want!==null) return; const q=this.ac.createBufferSource(); q.buffer=b; const g=this.ac.createGain(); g.gain.value=1.15; q.connect(g).connect(this.main); q.start(this.ac.currentTime+.25); this.fin=g; }); },
  cut(){ if(this.fin){ this.fin.gain.setTargetAtTime(0,this.ac.currentTime,.25); this.fin=null; } },
};
SOM.init();
