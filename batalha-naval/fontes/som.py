import numpy as np, subprocess, wave
from scipy.signal import fftconvolve, butter, sosfilt, resample_poly
SR=48000; rng=np.random.default_rng(11)
n=lambda s:int(s*SR); T=lambda s:np.arange(n(s))/SR
def flt(x,kind,f,o=2): return sosfilt(butter(o,np.array(f)/(SR/2),kind,output='sos'),x,axis=-1)
lp=lambda x,f,o=2:flt(x,'low',f,o); hp=lambda x,f,o=2:flt(x,'high',f,o); bp=lambda x,a,b,o=2:flt(x,'band',[a,b],o)
wn=lambda s:rng.normal(size=n(s))
def pink(s,slope=1.):
    N=n(s); X=np.fft.rfft(rng.normal(size=N)); f=np.fft.rfftfreq(N,1/SR); f[0]=f[1]; y=np.fft.irfft(X/f**(slope/2),N); return y/y.std()
def add(a,b,t=0,g=1.):
    i=n(t); m=min(a.shape[-1]-i,b.shape[-1]); 
    if m>0: a[...,i:i+m]+=g*b[...,:m]
def fried(td,b=1.6,dur=6):            # onda de choque de Friedlander: pico instantâneo e fase negativa
    t=T(td*dur); return (1-t/td)*np.exp(-b*t/td)
def ir(low,high,dur,direct=1.,echo=((.09,.35),(.21,.25),(.43,.2),(.8,.13),(1.3,.08))):
    # campo aberto sobre a água: graves duram, agudos somem no ar
    out=np.zeros((2,n(dur))); fs=[30,90,220,500,1100,2400,5200,11000]; t=T(dur)
    for ch in range(2):
        for i in range(len(fs)-1):
            rt=low*(high/low)**(i/(len(fs)-2)); out[ch]+=bp(wn(dur),fs[i],fs[i+1])*10**(-3*t/rt)*(1.0/(1+i*.55))*(1-np.exp(-t/.02))
        out[ch]*=.085
        for d,g in echo: add(out[ch],lp(wn(.16)*np.exp(-T(.16)/.035)*(1-np.exp(-T(.16)/.012)),1900)*g*.05,d*(1+rng.uniform(-.03,.03)))
        out[ch,0]+=direct
    return out
def conv(x,h): return np.stack([fftconvolve(x,h[i]) for i in(0,1)])
def blast(td,k,spread,dur):
    x=np.zeros(n(dur)); add(x,fried(td),0,1.)
    add(x,fried(td*.8),.0035,-.35)
    for i in range(k): d=rng.exponential(spread); add(x,fried(td*rng.uniform(.15,.8)),.006+d,rng.uniform(-.5,.7)*np.exp(-d/spread*.6))
    return x
def modes(fs,rt,dur,g=None):
    t=T(dur); y=np.zeros(len(t))
    for i,f in enumerate(fs): y+=np.sin(2*np.pi*f*t+rng.uniform(0,6))*np.exp(-6.9*t/(rt*(fs[0]/f)**.5))*(g[i] if g is not None else 1/(1+i*.5))
    return y
def debris(dur,k,t0=.25):
    o=np.zeros((2,n(dur)))
    for _ in range(k):
        t=t0+rng.exponential(.55); 
        if t>dur-.4: continue
        b=rng.uniform(500,2600); m=modes(b*np.array([1,1.59,2.14,2.65,3.4,4.2]),rng.uniform(.06,.32),.35)*rng.uniform(.1,1)**2
        p=rng.uniform(.15,.85); add(o[0],m,t,np.sqrt(1-p)); add(o[1],m,t,np.sqrt(p))
    return o
def drops(dur,k,t0,tau,f0=900,f1=6500):
    o=np.zeros((2,n(dur)))
    for _ in range(k):
        t=t0+rng.gamma(2.,tau/2)
        if t>dur-.05: continue
        f=np.exp(rng.uniform(np.log(f0),np.log(f1))); tt=T(.045); m=np.sin(2*np.pi*f*tt*(1+tt*rng.uniform(0,6)))*np.exp(-tt*f*rng.uniform(.03,.09))*rng.uniform(.05,1)**2
        p=rng.uniform(.1,.9); add(o[0],m,t,np.sqrt(1-p)); add(o[1],m,t,np.sqrt(p))
    return o
def bubbles(dur,k,t0,t1,lo=160,hi=1100):
    o=np.zeros((2,n(dur)))
    for _ in range(k):
        t=rng.uniform(t0,t1); f=np.exp(rng.uniform(np.log(lo),np.log(hi))); d=min(.22,14/f+.02); tt=T(d)
        m=np.sin(2*np.pi*f*(tt+tt**2*rng.uniform(1.,5)))*np.exp(-tt/d*4)*(1-np.exp(-tt*900))*rng.uniform(.2,1); p=rng.uniform(.2,.8); add(o[0],m,t,np.sqrt(1-p)); add(o[1],m,t,np.sqrt(p))
    return o
def rumble(dur,f,att,dec):
    t=T(dur); e=(1-np.exp(-t/att))*np.exp(-t/dec); return np.stack([lp(pink(dur,1.6),f,3)*e*(1+.5*lp(wn(dur),9)*18) for _ in(0,1)])
nz=lambda x:x/np.abs(x).max()
def save(name,x,peak=.92,drive=1.,kb=128,fade=.25):
    x=hp(x,24); x=nz(x)*drive; x=np.tanh(x)/np.tanh(drive); 
    if fade: 
        x[:,-n(fade):]*=np.linspace(1,0,n(fade))**2
    x=nz(x)*peak; w=wave.open('t.wav','wb'); w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x.T*32767).astype('<i2').tobytes());w.close()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','t.wav','-c:a','libmp3lame','-b:a',f'{kb}k',f'som/{name}.mp3'],check=True)
    X=np.abs(np.fft.rfft(x.mean(0)))**2; f=np.fft.rfftfreq(x.shape[1],1/SR); b=[0,60,120,250,500,1000,2000,4000,8000,24000]; e=[10*np.log10(X[(f>=a)&(f<c)].sum()/X.sum()+1e-9) for a,c in zip(b,b[1:])]
    env=[np.sqrt((x[:,i:i+n(.2)]**2).mean()) for i in range(0,x.shape[1],n(.2))]; print(name,f'{x.shape[1]/SR:.1f}s',np.round(e).astype(int),'rms',[round(20*np.log10(v+1e-6)) for v in env[:12]])
def cut(x,d): return x[:,:n(d)]
def explosion(seed,big=1.):
    global rng; rng=np.random.default_rng(seed); D=3.2+big*.6
    x=blast(.011*big+.004,42,.045*big,.6); y=cut(conv(x,ir(1.9*big+.6,.35,D)),D); y=nz(y)
    r=nz(rumble(y.shape[1]/SR,120,.03,.85*big)); w=lp(hp(np.stack([wn(D)]*2)+.6*np.stack([wn(D),wn(D)]),140),1500)*np.exp(-T(D)/(.20*big))*(1-np.exp(-T(D)/.006)); 
    crack=np.stack([hp(blast(.0012,18,.006,.12),900)]*2)
    o=y*1.; add(o,r,0,.55); add(o,nz(w),0,.55); add(o,nz(crack),0,.45); add(o,nz(debris(D,int(60*big))),.0,.10); add(o,nz(drops(D,500,.5,.8)),0,.035); return o
for i in(1,2,3): save(f'explosao{i}',explosion(20+i,1.+.12*i),drive=2.6)
rng=np.random.default_rng(5)
# canhão perto: boca de fogo + eco
D=2.4; x=blast(.009,14,.012,.4); y=nz(cut(conv(x,ir(1.5,.25,D,echo=((.16,.4),(.37,.28),(.7,.06)))),D)); add(y,nz(rumble(D,95,.01,.42)),0,.6); add(y,nz(np.stack([hp(blast(.0008,8,.003,.1),1500)]*2)),0,.35); t=T(D); add(y,nz(lp(np.stack([wn(D),wn(D)]),900)*np.exp(-t/.11)),0,.45); save('canhao',y,drive=2.4)
# canhão longe
D=2.6; x=lp(blast(.016,20,.05,.6),420); y=nz(cut(conv(x,ir(2.4,.3,D,direct=.5)),D)); y=lp(y,700); add(y,nz(rumble(D,80,.05,.5)),0,.5); save('canhao_longe',y,.6,drive=1.4,kb=96)
# projétil passando
D=.8; t=T(D); e=(t/D)**2.2*np.minimum(1,(D-t)/.02); w=np.stack([wn(D),wn(D)]); y=sum(bp(w,f,f*1.35)*np.interp(t,[0,D],[g0,g1]) for f,g0,g1 in((2600,1,.2),(1700,.6,1),(1000,.1,1.1)))*e*(1+.35*np.sin(2*np.pi*31*t)); save('projetil',y,.5,kb=96,fade=.02)
# bomba na água: baque, detonação submersa, coluna que sobe e massa de água que desaba
for i in(1,2):
    rng=np.random.default_rng(60+i); D=3.6; t=T(D); y=np.zeros((2,n(D))); st=lambda:np.stack([wn(D),wn(D)])
    slap=np.stack([bp(blast(.0035,16,.008,.2),160,2600)]*2); add(y,nz(slap),0,.55)
    f=34+88*np.exp(-t/.075); sub=np.sin(2*np.pi*np.cumsum(f)/SR)*(1-np.exp(-t/.004))*np.exp(-t/.42); y+=np.tanh(sub*3.2)*.42           # saturado: aparece até em alto-falante pequeno
    x=lp(blast(.021,30,.05,.7),950); add(y,nz(cut(conv(x,ir(1.7,.3,D,echo=((.17,.25),(.42,.18)))),D)),.045,1.)
    y+=nz(rumble(D,210,.05,.75))*.5
    y+=nz(bp(st(),110,1100)*(1-np.exp(-t/.07))*np.exp(-t/.46))*1.0                 # coluna subindo
    y+=nz(bp(st(),700,3600)*(1-np.exp(-t/.09))*np.exp(-t/.38))*.24
    fall=np.exp(-((t-1.12)/.30)**2)+.55*np.exp(-((t-1.62)/.34)**2); y+=nz(bp(st(),130,900)*fall*(1+.5*np.stack([lp(wn(D),14)*20]*2)))*.85   # a massa desaba
    y+=nz(bp(st(),900,4200)*fall)*.17; y+=nz(bubbles(D,220,.25,2.6,70,520))*.26; y+=nz(drops(D,900,1.1,1.0,700,3800))*.09
    save(f'agua{i}',y,.95,drive=2.3)
# navio afundando
rng=np.random.default_rng(77); D=6.4; y=np.zeros((2,n(D))); e=explosion(31,1.5); add(y,nz(e),0,1.); add(y,nz(explosion(32,1.1)),.62,.5)
t=T(D); g=np.zeros(n(D)); ph=0; tt=1.1
while tt<5.2:                       # chapa cedendo: prende e solta, excitando o casco
    add(g,fried(.0012)*rng.uniform(.4,1),tt); fr=np.interp(tt,[1.1,2.2,3.4,5.2],[70,34,48,18])*(1+.25*np.sin(tt*7)+rng.normal()*.09); tt+=1/max(9,fr)
body=np.zeros_like(g)
for f,rt in((92,1.1),(147,.9),(203,.8),(318,.6),(467,.5),(655,.4),(940,.25)): body+=fftconvolve(g,modes([f*rng.uniform(.98,1.02)],rt,1.2))[:n(D)]*(1/(1+f/500))
body*=np.interp(t,[0,1.1,1.6,2.4,2.9,3.7,5.,6.4],[0,0,1,.45,.95,.5,.2,0]); add(y,nz(cut(conv(body,ir(1.8,.3,2.,echo=())),D)),0,.33)
inr=np.stack([lp(pink(D,1.2),1300),lp(pink(D,1.2),1300)])*np.interp(t,[0,.9,2.,4.2,6.4],[0,0,1,.7,0]); y+=nz(inr)*.22; y+=nz(bubbles(D,900,1.3,6.0,110,900))*.24; y+=nz(drops(D,900,.6,1.))*.05; save('afunda',y,drive=2.)
# sonar
D=3.; t=T(D); s=(np.sin(2*np.pi*1180*t)+.18*np.sin(2*np.pi*2360*t))*(1-np.exp(-t/.004))*np.exp(-t/.16); h=np.stack([bp(wn(D),900,1500)*np.exp(-t/.75) for _ in(0,1)])*.012; h[:,0]=1; y=cut(conv(s,h),D); add(y,lp(y,1400),.42,.16); add(y,lp(y,1300),.95,.07); save('sonar',y,.5,kb=96)
# torpedo
D=1.9; t=T(D); air=np.stack([wn(D),wn(D)]); y=nz(bp(air,300,3800)*np.exp(-t/.13)*(1-np.exp(-t/.006))); scr=np.stack([bp(wn(D),90,720) for _ in(0,1)])*(1+.8*np.sign(np.sin(2*np.pi*38*t)))*np.interp(t,[0,.25,1.5,1.9],[0,1,.8,0]); y+=nz(scr)*.6+nz(bubbles(D,260,.1,1.7,200,1500))*.35; save('torpedo',y,.75,drive=1.4,kb=96)
# avião de hélice passando
D=3.4; t=T(D); x=(t-1.6)*75; d=np.hypot(x,42); v=np.gradient(d,t); dop=1/(1+v/340); y=np.zeros((2,n(D)))
for f0 in(88,91.3):
    ph=2*np.pi*np.cumsum(f0*dop)/SR; s=sum(np.sin(ph*k+rng.uniform(0,6))/k**.85 for k in range(1,34)); s*=1+.25*np.sin(ph/2); p=np.clip(.5+x/160,.05,.95); y+=np.stack([s*np.sqrt(1-p),s*np.sqrt(p)])
air=np.stack([bp(wn(D),200,2500) for _ in(0,1)]); y=(nz(y)+.22*nz(air))*(42/d)**1.5; y=lp(y,3400); save('aviao',y,.7,drive=1.5,kb=96,fade=.5)
# mar em volta: 12 s que se repetem sem emenda (o arquivo leva sobra dos dois lados)
P=12; N=n(P); t=T(P); f=np.fft.rfftfreq(N,1/SR); f[0]=1; o=[]
for ch in(0,1):
    def band(a,b,sl): X=np.fft.rfft(rng.normal(size=N))*f**-sl/(1+(a/f)**4)/(1+(f/b)**4); y=np.fft.irfft(X,N); return y/y.std()
    L=lambda k,p,q:(.5+.5*np.sin(2*np.pi*k*t/P+p+ch*.7))**q
    o.append(band(60,420,.8)*(.5+.5*L(2,0,1.5))+band(400,2600,.5)*(.06+.5*L(2,.4,3)+.35*L(3,2,4))*.55+band(2200,8000,.2)*(.03+.3*L(2,.9,5)+.2*L(3,2.6,6))*.3)
o=np.array(o); o=np.concatenate([o[:,-n(.5):],o,o[:,:n(.5)]],1); hpp=hp; x=nz(o)*.5; w=wave.open('t.wav','wb'); w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x.T*32767).astype('<i2').tobytes());w.close(); subprocess.run('ffmpeg -y -loglevel error -i t.wav -c:a libmp3lame -b:a 96k som/mar.mp3',shell=True,check=True)
