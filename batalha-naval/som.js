/* Batalha Naval — som. Amostras prontas em som/ (feitas por fontes/som.py), posicionadas no estéreo pela coluna do tiro. */
"use strict";
const SOM={ ac:null, out:null, sea:null, buf:{}, mute:false, amb:true, files:["canhao","canhao_longe","projetil","explosao1","explosao2","explosao3","agua1","agua2","afunda","sonar","torpedo","aviao","mar"], started:false,
  init(){ try{ this.mute=localStorage.getItem("bn-mute")==="1"; }catch(e){} },
  wake(){
    if(!this.ac){ const A=window.AudioContext||window.webkitAudioContext; if(!A) return; this.ac=new A(); const c=this.ac.createDynamicsCompressor(); c.threshold.value=-9; c.ratio.value=5; c.attack.value=.004; c.release.value=.22;
      this.out=this.ac.createGain(); this.out.gain.value=this.mute?0:.95; this.out.connect(c).connect(this.ac.destination);
      this.files.forEach(n=>fetch("som/"+n+".mp3").then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>this.ac.decodeAudioData(b,ok,no))).then(b=>{ this.buf[n]=b; if(n==="mar") this.ambient(); }).catch(()=>{})); }
    if(this.ac.state!=="running") this.ac.resume().catch(()=>{});
  },
  ambient(){ if(this.sea||!this.buf.mar) return; const s=this.ac.createBufferSource(); s.buffer=this.buf.mar; s.loop=true; s.loopStart=.3; s.loopEnd=12.3; const g=this.ac.createGain(); g.gain.value=0; g.gain.linearRampToValueAtTime(.16,this.ac.currentTime+3); s.connect(g).connect(this.out); s.start(0,.3); this.sea=g; },
  play(n,{pan=0,gain=1,delay=0,rate=1}={}){ if(!this.ac||this.mute) return; const b=this.buf[n]; if(!b) return; const s=this.ac.createBufferSource(); s.buffer=b; s.playbackRate.value=rate*(.96+Math.random()*.08); const g=this.ac.createGain(); g.gain.value=gain; let q=s.connect(g);
    if(this.ac.createStereoPanner){ const p=this.ac.createStereoPanner(); p.pan.value=Math.max(-1,Math.min(1,pan)); q=q.connect(p); } q.connect(this.out); s.start(this.ac.currentTime+delay); },
  tone(f,t0,d,g,type="triangle"){ if(!this.ac||this.mute) return; const t=this.ac.currentTime+t0,o=this.ac.createOscillator(),a=this.ac.createGain(); o.type=type; o.frequency.value=f; a.gain.setValueAtTime(.0001,t); a.gain.exponentialRampToValueAtTime(g,t+.02); a.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(a).connect(this.out); o.start(t); o.stop(t+d+.05); },
  boom(pan,far){ this.play("explosao"+(1+Math.floor(Math.random()*3)),{pan,gain:far?.8:1}); },
  water(pan,far){ this.play("agua"+(1+Math.floor(Math.random()*2)),{pan,gain:far?.6:.8}); },
  tick(){ this.tone(1250,0,.06,.05); },
  put(){ this.tone(190,0,.14,.16,"sine"); this.tone(520,0,.05,.05); },
  // toque de apito de marinheiro na vitória; notas graves na derrota
  end(won){ if(won) [[784,0,.18],[1047,.18,.18],[1319,.36,.2],[1568,.56,.7]].forEach(([f,t,d])=>{ this.tone(f,t,d,.16); this.tone(f/2,t,d,.10); }); else [[294,0,.5],[277,.45,.5],[220,.9,1.1]].forEach(([f,t,d])=>{ this.tone(f,t,d,.16); this.tone(f/2,t,d,.14,"sine"); }); },
  setMute(m){ this.mute=m; try{ localStorage.setItem("bn-mute",m?"1":"0"); }catch(e){} if(this.out) this.out.gain.setTargetAtTime(m?0:.95,this.ac.currentTime,.03); },
};
SOM.init();
