#!/usr/bin/env python3
"""Renderiza o áudio do original (Web Audio, tools/original_index.html) em arquivos .ogg para o Godot.
O código de som (S, engineOn, playStep...) é copiado do original e roda num OfflineAudioContext (Chromium).
Uso: python3 tools/audio/render.py   → assets/sfx/*.ogg e assets/music/*.ogg"""
import os, re, base64, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
src = open(os.path.join(ROOT, 'tools', 'original_index.html'), encoding='utf-8').read()
a = src.index('let AC=null,master=null'); b = src.index("addEventListener('pointerdown',audio)")
code = src[a:b]
SR = 44100
PAGE = r"""<html><body><script>
const store={get:(k,d)=>d,set(){}};let mode='race',paused=false,sound=1,race=null;
const $=()=>({});function toast(){};
%CODE%
function initOff(sec){AC=new OfflineAudioContext(2,Math.ceil(%SR%*sec),%SR%);
  const comp=AC.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=4;master=AC.createGain();master.gain.value=.85;master.connect(comp);comp.connect(AC.destination);
  NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  rev=AC.createConvolver();const L=Math.floor(AC.sampleRate*2.8),ib=AC.createBuffer(2,L,AC.sampleRate);for(let c=0;c<2;c++){const x=ib.getChannelData(c);for(let i=0;i<L;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/L,2.6)}rev.buffer=ib;const rg=AC.createGain();rg.gain.value=.45;rev.connect(rg);rg.connect(master);
  fxG=AC.createGain();fxG.gain.value=1;fxG.connect(master);musicG=AC.createGain();musicG.gain.value=1;musicG.connect(master);}
function wav(buf,from,to){const n=Math.floor((to-from)*buf.sampleRate),o=Math.floor(from*buf.sampleRate),out=new DataView(new ArrayBuffer(44+n*4));
  const w=(p,s)=>{for(let i=0;i<s.length;i++)out.setUint8(p+i,s.charCodeAt(i))};w(0,'RIFF');out.setUint32(4,36+n*4,true);w(8,'WAVE');w(12,'fmt ');out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,2,true);out.setUint32(24,buf.sampleRate,true);out.setUint32(28,buf.sampleRate*4,true);out.setUint16(32,4,true);out.setUint16(34,16,true);w(36,'data');out.setUint32(40,n*4,true);
  const L=buf.getChannelData(0),R=buf.getChannelData(1);for(let i=0;i<n;i++){out.setInt16(44+i*4,Math.max(-1,Math.min(1,L[o+i]))*32767,true);out.setInt16(46+i*4,Math.max(-1,Math.min(1,R[o+i]))*32767,true)}
  let s='';const u=new Uint8Array(out.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}
async function sfx(expr,sec){initOff(sec);eval(expr);const buf=await AC.startRendering();
  // corta o silêncio do fim
  const L=buf.getChannelData(0);let e=L.length-1;while(e>0&&Math.abs(L[e])<1e-4)e--;return wav(buf,0,Math.min(sec,e/buf.sampleRate+.05))}
async function musicLoop(tempo){const spb=60/tempo/4,loop=64*spb;initOff(loop*3+.2);let t=.0;for(let s=0;s<64*3;s++){playStep(s%64,t);t+=spb}const buf=await AC.startRendering();return wav(buf,loop,loop*2)}
// camadas do motor (loops de 2 s), com os mesmos nós de engineOn em um estado fixo
async function layer(kind,arg){const sec=4;initOff(sec);const t=0,out=GN(AC.destination,1);const O=(type,f,dst)=>OS(type,f,t,sec,dst),N=dst=>NZ(t,sec,dst);
  if(!SHAPE){SHAPE=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;SHAPE[i]=Math.tanh(x*2.6)}}
  if(kind==='hum'){const ld=arg;const amG=GN(out,.7),hf=BQ('lowpass',900+ld*500,1.5,amG),sh=AC.createWaveShaper();sh.curve=SHAPE;sh.connect(hf);const pre=GN(sh,.9);
    O('sawtooth',100,pre);O('sawtooth',101.3,pre);O('square',50,GN(pre,.4));const lfoG=GN(amG.gain,.18+.22*ld);O('sine',10,lfoG)}
  if(kind==='whine'){const h=arg;const whF=BQ('bandpass',1200,3,out),w1=O('triangle',1000,whF),w2=O('sine',1000*h,GN(whF,.6));const vibG=AC.createGain();vibG.gain.value=6;vibG.connect(w1.frequency);vibG.connect(w2.frequency);O('sine',5,vibG)}
  if(kind==='jet'){const jf=BQ('bandpass',1000,.8,out);N(jf);const flG=GN(out.gain,0);out.gain.value=1;flG.gain.value=.35;O('sine',12,flG)}
  if(kind==='hp'){N(BQ('highpass',arg,0,out))}
  if(kind==='bp'){N(BQ('bandpass',arg[0],arg[1],out))}
  if(kind==='flyby'){const bf=BQ('bandpass',700,2,out);N(bf);O('sawtooth',90,BQ('lowpass',900,0,GN(out,.5)))}
  const buf=await AC.startRendering();return wav(buf,1,3)}
</script></body></html>"""
html = PAGE.replace('%CODE%', code).replace('%SR%', str(SR))
tmp = tempfile.mkdtemp(); hp = os.path.join(tmp, 'r.html'); open(hp, 'w', encoding='utf-8').write(html)
SFX = {'laser': 'S.laser(1)', 'missile': 'S.missile(1)', 'boom': 'S.boom(1,0)', 'boom_big': 'S.boom(1,1)', 'turbo': 'S.turbo(1)', 'boostPad': 'S.boostPad()',
       'emp': 'S.emp(1)', 'shield': 'S.shield()', 'shieldHit': 'S.shieldHit()', 'mine': 'S.mine(1)', 'pickup': 'S.pickup()', 'itemReady': 'S.itemReady()',
       'count': 'S.count()', 'go': 'S.go()', 'fall': 'S.fall()', 'lap': 'S.lap()', 'finish': 'S.finish()', 'slip': 'S.slip()', 'warn': 'S.warn()', 'alert': 'S.alert()',
       'field': 'S.field(1)', 'land': 'S.land(1,.5)'}
for i in range(3):
    SFX['scrape_%d' % i] = 'S.scrape()'; SFX['charge_%d' % i] = 'S.charge()'; SFX['click_%d' % i] = 'S.click()'
LAYERS = {'eng_hum0': "layer('hum',0)", 'eng_hum1': "layer('hum',1)", 'eng_whine0': "layer('whine',1.5)", 'eng_whine1': "layer('whine',2)", 'eng_whine3': "layer('whine',1.33)", 'eng_whine4': "layer('whine',2.5)",
          'eng_jet': "layer('jet')", 'eng_off': "layer('hp',2400)", 'eng_ab': "layer('hp',900)", 'eng_cr': "layer('bp',[1500,.7])", 'eng_drift': "layer('hp',3500)", 'eng_flyby': "layer('flyby')"}
os.makedirs(os.path.join(ROOT, 'assets', 'sfx'), exist_ok=True); os.makedirs(os.path.join(ROOT, 'assets', 'music'), exist_ok=True)
def save(b64, dst):
    w = os.path.join(tmp, 'x.wav'); open(w, 'wb').write(base64.b64decode(b64))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-c:a', 'libvorbis', '-q:a', '5', dst], check=True)
with sync_playwright() as p:
    br = p.chromium.launch(); pg = br.new_page(); pg.goto('file://' + hp)
    for k, e in SFX.items():
        save(pg.evaluate("sfx(%r,%s)" % (e, 2.4 if k not in ('finish', 'go', 'turbo', 'fall', 'emp', 'boom_big') else 3.6)), os.path.join(ROOT, 'assets', 'sfx', k + '.ogg')); print(k)
    for k, e in LAYERS.items():
        save(pg.evaluate(e), os.path.join(ROOT, 'assets', 'sfx', k + '.ogg')); print(k)
    for t in (128, 146):
        save(pg.evaluate("musicLoop(%d)" % t), os.path.join(ROOT, 'assets', 'music', 'trilha_%d.ogg' % t)); print('music', t)
    br.close()
