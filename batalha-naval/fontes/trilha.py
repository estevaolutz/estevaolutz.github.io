# Trilha da Batalha Naval — composição original, tocada com a VS Chamber Orchestra: Community Edition (CC0, Versilian Studios).
# Uso: python3 trilha.py <pasta VSCO-2-CE> <saida>. Laços circulares: a cauda do fim entra no começo.
import sys,os,re,glob,subprocess,numpy as np,soundfile as sf
from scipy.signal import fftconvolve,butter,sosfiltfilt,sosfilt
V,OUT=sys.argv[1],sys.argv[2]; SR=44100; rng=np.random.default_rng(3); PC=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def midi(s): m=re.match(r'([A-G])([#b]?)(-?\d)$',s); return 12*(int(m[3])+1)+PC[m[1]]+{'#':1,'b':-1,'':0}[m[2]]
def pitch(x,lo=30,hi=1600):
    i=np.argmax(np.convolve(x**2,np.ones(2205),'same')); w=x[i+2205:i+2205+16384]; w=w if len(w)>8000 else x[-16384:]; w=(w-w.mean())*np.hanning(len(w)); X=np.abs(np.fft.rfft(w,65536)); f=np.fft.rfftfreq(65536,1/SR)
    ac=np.fft.irfft(np.abs(np.fft.rfft(w,65536))**2); a,b=int(SR/hi),int(SR/lo); ac=ac/ac[0]; seg=ac[a:b]; k=a+np.argmax(seg*(1-np.arange(b-a)/(b-a)*.12)); return 69+12*np.log2(SR/k/440)
class Inst:
    def __init__(s,pat,adv=.0,rel=.18,perc=False,pan=0.,wet=.3,lo=30,hi=1600):
        s.L=[]; s.adv,s.rel,s.pan,s.wet=adv,rel,pan,wet; s.rr={}
        for f in sorted(glob.glob(f'{V}/{pat}')):
            b=os.path.basename(f)[:-4]; m=re.search(r'_([A-G]#?)(\d)_',b+'_'); v=re.search(r'_v(\d)',b); s.L.append([f,m,int(v[1]) if v else 1,None,None])
        # a oitava dos nomes varia de naipe para naipe: mede a altura real e guarda a diferença mais comum
        d=[]
        for q in s.L[::max(1,len(s.L)//9)]:
            x,_=sf.read(q[0]); p=pitch(x.mean(1),lo,hi); d.append(round((p-midi(q[1][1]+q[1][2]))/12))
        s.oct=1  # nesta biblioteca os nomes estão uma oitava abaixo do som real (conferido nos naipes de arco e metais)
        for q in s.L: q[1]=midi(q[1][1]+q[1][2])+12*s.oct
        print(pat,'oitava',s.oct,d,'de',min(q[1] for q in s.L),'a',max(q[1] for q in s.L))
    def get(s,q):
        if q[3] is None:
            x,sr=sf.read(q[0],always_2d=True); x=x.astype(np.float32); m=np.abs(x).max(1); on=np.argmax(m>m.max()*.03); x=x[max(0,on-60):]; e=np.sqrt(np.convolve((x**2).mean(1),np.ones(6615)/6615,'valid')[::200].max()); q[3]=x/(e+1e-6)*.1
        return q[3]
    def note(s,p,dur,vel):
        vs=sorted({q[2] for q in s.L}); v=vs[min(len(vs)-1,int(vel*len(vs)*.999))]; near=min(s.L,key=lambda q:(abs(q[1]-p)*2+abs(q[2]-v)*3)); C=[q for q in s.L if q[1]==near[1] and q[2]==near[2]]; i=s.rr[p]=s.rr.get(p,-1)+1; q=C[i%len(C)]
        x=s.get(q); r=2**((p-q[1])/12)*2**(rng.normal()*3/1200); N=min(int((dur+s.rel*3)*SR),int((len(x)-2)/r)); ix=np.arange(N)*r; k=ix.astype(int); fr=(ix-k)[:,None]; y=x[k]*(1-fr)+x[k+1]*fr
        t=np.arange(N)/SR; env=np.where(t<dur,1,np.exp(-(t-dur)/s.rel*2.2)); env[-400:]*=np.linspace(1,0,min(400,N))[-400:] ; return y*env[:,None]*(.25+.75*vel)
class Hit:
    def __init__(s,pat,pan=0.,wet=.3): s.F=sorted(glob.glob(f'{V}/Percussion/{pat}')); assert s.F,pat; s.pan,s.wet,s.adv=pan,wet,0; s.c={}; s.i=0
    def note(s,p,dur,vel):
        f=s.F[s.i%len(s.F)]; s.i+=1
        if f not in s.c: x,_=sf.read(f,always_2d=True); m=np.abs(x).max(1); on=np.argmax(m>m.max()*.03); s.c[f]=(x[max(0,on-40):]/m.max()).astype(np.float32)
        x=s.c[f]; 
        if dur and dur*SR<len(x): n=int(dur*SR); x=x[:n]*np.minimum(1,np.arange(n)[::-1]/(.12*SR))[:,None]
        return x*.42*vel**1.3
def hall():
    n=int(2.6*SR); t=np.arange(n)/SR; o=np.zeros((n,2)); r=np.random.default_rng(8)
    for lo,hi,rt,g in((60,250,2.3,1.),(250,900,2.1,1.),(900,3000,1.7,.8),(3000,8000,1.0,.5)):
        o+=sosfilt(butter(2,[lo/(SR/2),hi/(SR/2)],'band',output='sos'),r.normal(size=(n,2)),axis=0)*(10**(-3*t/rt))[:,None]*g
    o*=(1-np.exp(-t/.018))[:,None]
    for k in range(14): d=int(r.uniform(.012,.085)*SR); o[d,r.integers(2)]+=r.uniform(-1,1)*2.4
    return o/np.sqrt((o**2).sum(0).mean())
IR=hall()
class Mix:
    def __init__(s,sec,loop=True): s.n=int(round(sec*SR)); s.loop=loop; s.N=s.n+(0 if loop else 0); s.dry=np.zeros((s.N,2)); s.wet=np.zeros((s.N,2))
    def add(s,I,p,t,dur,vel=.7,g=1.):
        y=I.note(p,dur,min(1,max(.02,vel+rng.normal()*.03)))*g; t=t-I.adv+rng.normal()*.006; l,r=np.cos((I.pan+1)*np.pi/4)*1.41,np.sin((I.pan+1)*np.pi/4)*1.41; y=y*[l,r]; i=int(round(t*SR))
        if s.loop: 
            ix=(np.arange(len(y))+i)%s.N; np.add.at(s.dry,ix,y); np.add.at(s.wet,ix,y*I.wet)
        else:
            if i<0: y=y[-i:]; i=0
            y=y[:s.N-i]; s.dry[i:i+len(y)]+=y; s.wet[i:i+len(y)]+=y*I.wet
    def out(s):
        w=np.stack([fftconvolve(s.wet[:,c],IR[:,c]) for c in(0,1)],1); y=s.dry.copy()
        if s.loop:
            for k in range(0,len(w),s.N): q=w[k:k+s.N]; y[:len(q)]+=q
        else: y+=w[:s.N]
        return y
def eq(y,loop):  # tira o excesso de subgrave e dá ar; circular para não criar emenda
    X=np.fft.rfft(y,axis=0); f=np.fft.rfftfreq(len(y),1/SR); H=1/np.sqrt(1+(34/np.maximum(f,1))**6); H*=1-.24*np.exp(-(np.log2(np.maximum(f,1)/290)/.9)**2); H*=1+.45/(1+(3800/np.maximum(f,1))**2); return np.fft.irfft(X*H[:,None],len(y),axis=0)
def write(name,y,g,kb=128,loop=True):
    y=np.tanh(y*g*1.05)/1.05; r=20*np.log10(np.sqrt((y**2).mean())+1e-9); print(name,f'{len(y)/SR:.3f}s pico {np.abs(y).max():.2f} rms {r:.1f} dB')
    if loop: y=np.concatenate([y[-int(.3*SR):],y,y[:int(.3*SR)]])
    sf.write('t.wav',y,SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','t.wav','-c:a','libmp3lame','-b:a',f'{kb}k',f'{OUT}/{name}.mp3'],check=True)
def seq(txt,unit,t0=0):  # "D4:3 F#4:2 r:1" → (nota, início, duração)
    t=t0
    for w in txt.replace('|',' ').split():
        a,d=w.split(':'); d=float(d)*unit
        if a!='r': yield midi(a),t,d
        t+=d
CH={'D':(2,6,9),'Dm':(2,5,9),'C':(0,4,7),'G':(7,11,2),'Gm':(7,10,2),'Bm':(11,2,6),'F#m':(6,9,1),'Em':(4,7,11),'A':(9,1,4),'Asus':(9,2,4),'Bb':(10,2,5),'F':(5,9,0),'Eb':(3,7,10)}
def near(pc,c): return c+((pc-c+6)%12)-6
def voic(ch,center): return sorted(near(p,center) for p in CH[ch])

vc=Inst('Strings/Cello Section/susvib/*.wav',.07,.25,pan=.35,wet=.38); vcs=Inst('Strings/Cello Section/spic/*.wav',.01,.12,pan=.35,wet=.3); vcp=Inst('Strings/Cello Section/pizzT/*.wav',0,.3,pan=.3,wet=.35)
va=Inst('Strings/Viola Section/susvib/*.wav',.08,.3,pan=.12,wet=.4); vas=Inst('Strings/Viola Section/spic/*.wav',.01,.12,pan=.1,wet=.3); vat=Inst('Strings/Viola Section/trem/*.wav',.05,.25,pan=.12,wet=.4)
vn=Inst('Strings/Violin Section/susVib/*.wav',.08,.3,pan=-.4,wet=.42,hi=2500); vns=Inst('Strings/Violin Section/Spic/*.wav',.01,.12,pan=-.4,wet=.32,hi=2500); vnt=Inst('Strings/Violin Section/Trem/*.wav',.05,.25,pan=-.4,wet=.42,hi=2500)
cb=Inst('Strings/Solo Contrabass/SusVib/*.wav',.07,.25,pan=.5,wet=.3); cbp=Inst('Strings/Solo Contrabass/Pizz/*.wav',0,.35,pan=.5,wet=.3); cbs=Inst('Strings/Solo Contrabass/Spic/*.wav',.01,.12,pan=.5,wet=.25)
hn=Inst('Brass/F Horn/sus/*.wav',.05,.22,pan=-.25,wet=.6); hns=Inst('Brass/F Horn/stac/*.wav',.02,.15,pan=-.25,wet=.55); tb=Inst('Brass/Tenor Trombone/sus/*.wav',.04,.2,pan=.4,wet=.5); tbs=Inst('Brass/Tenor Trombone/stac/*.wav',.02,.15,pan=.4,wet=.45); tu=Inst('Brass/Tuba/sus/*.wav',.05,.2,pan=.5,wet=.42)
tp=Inst('Brass/Trumpet/susvib/*.wav',.03,.18,pan=.15,wet=.5,hi=2500); fl=Inst('Woodwinds/Flute/susvib/*.wav',.05,.2,pan=-.1,wet=.5,hi=3000)
class Timp:  # escolhe o tímpano mais próximo da nota, medindo cada um
    def __init__(s):
        s.pan,s.wet,s.adv=-.3,.45,0; s.L=[]; s.c={}; s.i=0
        for k in range(1,6):
            F=sorted(glob.glob(f'{V}/Percussion/Timpani/Timpani{k}_Hit_*.wav'))
            if F: x,_=sf.read(F[-1]); s.L.append((pitch(x.mean(1),55,190),k,F))
        print('timpanos',[round(a,1) for a,_,_ in s.L]); s.R={k:sorted(glob.glob(f'{V}/Percussion/Timpani/Rolls/Timpani{k}_*.wav')) for _,k,_ in s.L}
    def note(s,p,dur,vel,roll=False):
        p=min((p-12,p,p+12),key=lambda q:min(abs(a-q) for a,_,_ in s.L)); a,k,F=min(s.L,key=lambda q:abs(q[0]-p)); F=s.R[k] if roll and s.R[k] else F; s.i+=1; n=len(F); f=F[min(n-1,int(vel*n*.99)//2*2+s.i%2)] if not roll else F[0]
        x,_=sf.read(f,always_2d=True); x=x/np.abs(x).max(); m=np.abs(x).max(1); x=x[max(0,np.argmax(m>.03)-40):]; r=2**((p-a)/12); N=int((len(x)-2)/r); ix=np.arange(N)*r; j=ix.astype(int); y=x[j]+(x[j+1]-x[j])*(ix-j)[:,None]
        if dur and dur*SR<len(y): m=int(dur*SR); y=y[:m]*np.minimum(1,np.arange(m)[::-1]/(.15*SR))[:,None]
        if roll: y=y*np.linspace(.15,1,len(y))[:,None]**1.4
        return y*.42*vel**1.2
class Roll:
    def __init__(s,T): s.T=T; s.pan,s.wet,s.adv=T.pan,T.wet,0
    def note(s,p,d,v): return s.T.note(p,d,v,True)
ti=Timp(); tir=Roll(ti); bd=Hit('BDrumNewhit_v[56]*.wav',0,.45); bdl=Hit('BDrumNewhit_v3*.wav',0,.45); sn=Hit('Snare2-HitSN_v7*.wav',.05,.32); snl=Hit('Snare2-HitSN_v3*.wav',.05,.3); snr=Hit('Snare2-rollSN_v3*.wav',.05,.35)
cy=Hit('cymbal-crash1_ff*.wav',.1,.4); cyl=Hit('cymbal-crash1_mp*.wav',.1,.4); sw=Hit('susCymb1-cresc-Median*.wav',.1,.4); gg=Hit('gongHit_f.wav',-.1,.4); gl=Inst('Percussion/Glock/glock*.wav',0,.8,pan=-.3,wet=.5,hi=5000)

# ---------- MENU: "Mar aberto", 6/8, Ré maior ----------
E8=1/3.; B=6*E8; P='D D C G D Bm G A D F#m G D Em G Asus A Bb C D D Bb C Asus A'.split(); m=Mix(24*B)
A1='D4:3 F#4:2 E4:1 | D4:3 A3:3 | E4:3 G4:2 E4:1 | D4:6 | F#4:3 A4:2 G4:1 | F#4:3 D4:3 | G4:2 F#4:1 E4:2 D4:1 | E4:6'
A2='D4:3 F#4:2 E4:1 | C#4:3 A3:3 | B3:3 D4:2 G4:1 | F#4:6 | G4:3 B4:2 A4:1 | G4:3 D4:2 E4:1 | E4:3 D4:3 | C#4:6'
B1='F4:3 Bb4:2 A4:1 | G4:3 E4:3 | F#4:3 A4:2 D5:1 | D5:5 r:1 | D5:3 Bb4:2 C5:1 | C5:3 G4:3 | A4:3 D4:3 | E4:4 C#4:2'
for p,t,d in seq(A1,E8): m.add(hn,p,t,d*.97,.45,.95)
for p,t,d in seq(A2,E8,8*B): m.add(hn,p,t,d*.97,.5,.75); m.add(vn,p+12,t,d*1.02,.5,.62)
for p,t,d in seq(B1,E8,16*B): m.add(vn,p+12,t,d*1.02,.7,.7); m.add(hn,p,t,d*.97,.7,.85); m.add(tp,p,t,d*.95,.4,.42)
FL='r:6 | r:3 D5:1 E5:1 F#5:1 | G5:3 E5:3 | B4:1 D5:1 G5:1 F#5:3 | r:6 | r:3 F#5:1 E5:1 D5:1 | B4:3 D5:3 | C#5:4 A4:2 | A5:3 F#5:3 | E5:3 C#5:3 | D5:1 E5:1 G5:1 B5:3 | A5:6 | r:6 | B4:1 D5:1 E5:1 G5:3 | A5:6 | G5:1 F#5:1 E5:1 C#5:3'
for p,t,d in seq(FL,E8): m.add(fl,p,t,d*.95,.5,.36)
for i,c in enumerate(P):
    t=i*B; r=CH[c][0]; big=i>=16; lo=near(r,40); m.add(cb,lo,t,B*1.0,.45+.2*big,.62); m.add(cbp,lo,t,1.2,.6,.6); m.add(cbp,near(CH[c][2],42),t+3*E8,.9,.45,.45)
    v=voic(c,50); r2=near(r,48); tones=[r2,near(CH[c][2],r2+6),r2+12,near(CH[c][1],r2+16),r2+12,near(CH[c][2],r2+6)]
    for k,p in enumerate(tones): m.add(vcs if big else vcp,p,t+k*E8,.28,.62 if k in(0,3) else .42,.62 if big else .75)
    for p in voic(c,60): m.add(va,p,t,B*1.03,.4+.2*big,.42)
    if i>=8:
        for p in voic(c,69)[:2]: m.add(vn,p,t,B*1.03,.35,.3)
    if big:
        for p in voic(c,53)[:2]: m.add(tb,p,t,B*.98,.4,.4)
        m.add(tu,near(r,36),t,B*.96,.4,.42); m.add(ti,near(r,42),t,2.5,.45,.55); 
        if i%2: m.add(ti,near(r,42),t+4*E8,1,.3,.4); m.add(ti,near(r,42),t+5*E8,1.4,.38,.45)
for i in(0,8): m.add(gl,86,i*B,3,.5,.22); m.add(gl,90,i*B+E8*2,3,.4,.16)
for i,p in((18,93),(19,86)): m.add(gl,p,i*B,3,.5,.2)
m.add(sw,0,16*B-1.75,0,.75,.42); m.add(cyl,0,16*B,0,.8,.42); m.add(cyl,0,20*B,0,.6,.3); m.add(tir,near(9,42),23*B,B,.6,.4); m.add(bdl,0,16*B,0,.9,.6)
y=eq(m.out(),1); write('m_menu',y,.60/np.percentile(np.abs(y),99.9))

# ---------- BATALHA: "Três tiros", 4/4, Ré menor, 3 camadas que somam ----------
Q=60/108.; B=4*Q; P='Dm Dm Bb Bb Gm Gm A A Dm Dm F C Bb Gm A A Dm Eb Dm Eb Bb Gm A A'.split()
a,b,c_=Mix(24*B),Mix(24*B),Mix(24*B)
for i,c in enumerate(P):
    t=i*B; r=CH[c][0]; lo=near(r,41); lo-=12*(lo>46); f=near(CH[c][2],lo+7); th=near(CH[c][1],lo+15); 
    # A: motor grave
    for k,(p,v) in enumerate(((lo,.85),(lo,.4),(lo+12,.62),(lo,.4),(f,.7),(lo,.4),(th,.6),(f,.45))): a.add(vcs,p,t+k*Q/2,.2,v,.95); (k%2==0) and a.add(cbs,near(r,33)if k<4 else near(CH[c][2],33),t+k*Q/2,.2,v,.6)
    a.add(cb,near(r,33),t,B*1.0,.35,.45)
    for p in voic(c,57)[:2]: a.add(vat,p,t,B*1.02,.3,.30)
    if i%2==0: a.add(ti,near(r,42),t,2.5,.55,.62); a.add(ti,near(r,42),t+3.5*Q,1,.3,.42)
    else: a.add(ti,near(r,42),t+2*Q,2,.38,.5)
    # B: marcha e cordas agudas
    u=voic(c,62); u2=voic(c,74); ar=[u[0],u[1],u[2],u2[0],u[2],u[1],u[2],u[1]]; ar2=[u2[2],u2[1],u2[0],u2[1]]
    for k in range(16): b.add(vas,ar[k%8],t+k*Q/4,.12,.75 if k%4==0 else .38,.5); 
    for k in range(8): b.add(vns,ar2[k%4] if i%2==0 else ar2[::-1][k%4],t+k*Q/2,.16,.72 if k%4==0 else .45,.55)
    for q,v in((0,.62),(.75,.3),(1,.5),(1.5,.3),(1.75,.34),(2,.62),(2.75,.3),(3,.5),(3.25,.3),(3.5,.4),(3.75,.44)): b.add(sn if v>.55 else snl,0,t+q*Q,0,v,.62)
    b.add(bd,0,t,0,.75,.85); b.add(bdl,0,t+2.5*Q,0,.6,.7)
    if i in(7,15,23): b.add(snr,0,t+2*Q,2*Q,.8,.5); b.add(sw,0,t+B-1.75,0,.8,.45)
    if i in(0,8,16): b.add(cyl,0,t,0,.9,.5)
    # C: metais graves
    lw=near(r,38); c_.add(tu,lw,t,B*.95,.6,.62)
    for p in(near(r,50),near(CH[c][2],50+5)): c_.add(tb,p,t,B*.95,.6,.45)
    if i>=16:
        for q in(0,1.5,3): 
            for p in voic(c,55): c_.add(tbs,p,t+q*Q,.2,.85,.42)
TH='D4:2 A4:2 | G4:1 F4:1 E4:1 F4:1 | D4:3 C4:1 | Bb3:4 | Bb3:2 G4:2 | F4:1 D4:1 Bb3:2 | E4:3 F4:1 | E4:2 C#4:2 | D4:2 A4:2 | D5:2 C5:1 A4:1 | C5:3 A4:1 | G4:2 E4:2 | F4:2 D4:1 F4:1 | G4:3 Bb4:1 | A4:4 | A4:2 C#4:2 | D4:1.5 D4:.5 F4:2 | Eb4:1.5 Eb4:.5 G4:2 | A4:1.5 A4:.5 F4:2 | Bb4:2 G4:2 | F4:2 Bb4:2 | D5:2 Bb4:2 | C#5:3 E4:1 | A4:4'
for p,t,d in seq(TH,Q): c_.add(hn,p,t,d*.96,.85,1.0); (t>=8*B-.1) and c_.add(tp,p,t,d*.93,.75,.6); (t>=16*B-.1) and c_.add(vn,p+12,t,d,.85,.6)
for i in(0,8,16): c_.add(cy,0,i*B,0,.85,.42); c_.add(gg,0,i*B,0,.5,.35)
S=[eq(x.out(),1) for x in(a,b,c_)]; g=.80/np.percentile(np.abs(sum(S)),99.9)
S=[S[0]*1.3,S[1]*1.1,S[2]*.62]; g=.80/np.percentile(np.abs(sum(S)),99.9)
for n_,s in zip(('m_batalha1','m_batalha2','m_batalha3'),S): write(n_,s,g)
print('soma: pico',np.abs(sum(S)*g).max())

# ---------- FINAIS ----------
Q=60/104.; m=Mix(8.5,False); V1='D4:.67 D4:.33 D4:.67 A4:.33 | F#4:1 A4:1 | Bb4:1.5 C5:.5 | D5:4'
for p,t,d in seq(V1,Q,.05): m.add(tp,p,t,d*.93,.9,.85); m.add(hn,p,t,d*.95,.9,.8); m.add(vn,p+12,t,d,.8,.6); m.add(tb,p-12,t,d*.93,.8,.5)
for c,t,d in(('D',0,2),('D',2,2),('Bb',4,1.5),('C',5.5,.5),('D',6,4)):
    t=t*Q+.05; r=CH[c][0]
    for p in voic(c,57)+voic(c,69): m.add(va if p<66 else vn,p,t,d*Q,.7,.36)
    for p in voic(c,50): m.add(tb,p,t,d*Q*.95,.75,.42)
    m.add(tu,near(r,38),t,d*Q*.95,.7,.6); m.add(cb,near(r,38),t,d*Q,.7,.6); m.add(ti,near(r,42),t,3,.8,.8); m.add(bd,0,t,0,.75,.7)
m.add(cy,0,.05,0,.8,.45); m.add(sw,0,6*Q-1.7,0,.9,.45); m.add(cy,0,6*Q+.05,0,1,.6); m.add(tir,near(2,42),6*Q,2.2,.8,.4); m.add(gl,86,6*Q,3,.6,.3); m.add(gl,90,6.33*Q,3,.6,.25); m.add(gl,93,6.67*Q,3,.6,.25); m.add(ti,38,9.4*Q,3,.9,.9); m.add(bd,0,9.4*Q,0,.9,.8)
y=eq(m.out(),0); y[-int(1.4*SR):]*=np.linspace(1,0,int(1.4*SR))[:,None]**2; write('m_vitoria',y,.85/np.abs(y).max(),loop=False)
Q=60/58.; m=Mix(9.5,False)
for p,t,d in seq('D4:1 A4:1.5 G4:.5 | F4:1 E4:1 | D4:3',Q,.05): m.add(vc,p,t,d*1.02,.6,1.); m.add(hn,p-12 if p>66 else p,t,d,.35,.5)
for c,t,d in(('Dm',0,1),('Bb',1,2),('Gm',3,1),('A',4,1),('Dm',5,3)):
    t=t*Q+.05; r=CH[c][0]; m.add(cb,near(r,38),t,d*Q,.5,.7); m.add(tu,near(r,38),t,d*Q*.95,.3,.35)
    for p in voic(c,57): m.add(va,p,t,d*Q*1.03,.4,.45)
m.add(gg,0,.02,0,.6,.5); m.add(bdl,0,.02,0,.8,.8); m.add(ti,38,5*Q+.05,3,.4,.7); m.add(tir,38,4*Q,Q,.4,.35)
y=eq(m.out(),0); y[-int(1.8*SR):]*=np.linspace(1,0,int(1.8*SR))[:,None]**2; write('m_derrota',y,.7/np.abs(y).max(),loop=False)
