# Carta náutica imaginária: papel, costa, curvas de profundidade, sondagens, rosas dos ventos e linhas de rumo.
import numpy as np, cv2, cairocffi as C, math, sys
N=1800; rng=np.random.default_rng(21); OUT=sys.argv[1]
def fbm(n,base,o,seed,g=.5):
    r=np.random.default_rng(seed); z=np.zeros((n,n),np.float32); a=1
    for i in range(o): k=int(base*2**i)+3; z+=a*cv2.resize(r.random((k,k)).astype(np.float32),(n,n),interpolation=cv2.INTER_CUBIC); a*=g
    return (z-z.min())/(z.max()-z.min())
yy,xx=np.mgrid[0:N,0:N]/N
h=fbm(N,3,8,44,.47)+.55*np.clip(np.hypot(xx-.5,yy-.5)*1.5-.45,-.2,.6)          # terra nas beiras, mar no meio
h=cv2.GaussianBlur(h,(0,0),1.6); L=np.quantile(h,.80); d=L-h                      # d>0: mar
gy,gx=np.gradient(h); gr=np.hypot(gx,gy)+1e-6
def iso(l,w): return np.clip(w/2+.5-np.abs(d-l)/gr,0,1)
land=np.clip(-d/gr+.5,0,1); dm=d/d.max()
hs=cv2.GaussianBlur(h,(0,0),2); sy,sx=np.gradient(hs); relief=np.clip((sx+sy)*160,-1,1)
S=C.ImageSurface(C.FORMAT_ARGB32,N,N); g=C.Context(S); g.set_source_rgba(0,0,0,1); g.set_line_cap(C.LINE_CAP_ROUND)
def line(x0,y0,x1,y1,w): g.set_line_width(w); g.move_to(x0,y0); g.line_to(x1,y1); g.stroke()
R=[(.525,.515,150),(.27,.70,105)]
for cx,cy,r in R:                                                                   # linhas de rumo
    for k in range(32):
        a=k*math.pi/16; line(cx*N+math.cos(a)*r*1.42,cy*N+math.sin(a)*r*1.42,cx*N+math.cos(a)*N*1.6,cy*N+math.sin(a)*N*1.6,1.5 if k%4==0 else .8)
RUMO=np.frombuffer(S.get_data(),np.uint8).reshape(N,N,4)[...,3]/255.
S=C.ImageSurface(C.FORMAT_ARGB32,N,N); g=C.Context(S); g.set_source_rgba(0,0,0,1)
st=N/9
for k in range(10): line(k*st,0,k*st,N,1.6); line(0,k*st,N,k*st,1.6)                # meridianos e paralelos, com escala de minutos
for k in range(9):
    for j in range(10):
        q=(k*st if k else 0); 
        if k in(2,6): line(q-6,j*st/1+0,q+6,j*st,1.2)
for k in(2,6):
    for j in range(180): 
        t=j*N/180; e=11 if j%10==0 else 7 if j%5==0 else 4; line(k*st,t,k*st+e,t,1.1); line(t,k*st,t,k*st+e,1.1)
S0,g0=S,g; S=C.ImageSurface(C.FORMAT_ARGB32,N,N); g=C.Context(S); g.set_source_rgba(0,0,0,1); g.select_font_face('serif',C.FONT_SLANT_ITALIC); used=[]
def far(x,y,m): return all((x-a)**2+(y-b)**2>max(m,c)**2 for a,b,c in used)
for cx,cy,r in R: used.append((cx*N,cy*N,r*1.55))
for _ in range(9000):                                                               # sondagens: mais densas perto da costa
    x,y=rng.uniform(20,N-20,2); D=dm[int(y),int(x)]
    if D<.025: continue
    if not far(x,y,30+46*D): continue
    used.append((x,y,0)); v=max(1,int(D**1.5*190+rng.normal()*1.5)); g.set_font_size(17 if v<100 else 16); e=g.text_extents(str(v)); g.move_to(x-e[2]/2,y+6); g.show_text(str(v))
for _ in range(700):                                                                # cruzes de pedra e pontinhos de areia junto à costa
    x,y=rng.uniform(10,N-10,2); D=dm[int(y),int(x)]
    if .006<D<.03: 
        if rng.random()<.25: line(x-4,y,x+4,y,1.2); line(x,y-4,x,y+4,1.2)
        else: g.arc(x,y,1.1,0,7); g.fill()
S.flush(); SOND=np.frombuffer(S.get_data(),np.uint8).reshape(N,N,4)[...,3]/255.; S,g=S0,g0; g.select_font_face('serif',C.FONT_SLANT_ITALIC)
def rose(cx,cy,r):
    g.save(); g.translate(cx,cy)
    for q,w in((1.36,1.6),(1.28,.9),(1.0,1.2),(.56,.9)): g.set_line_width(w); g.arc(0,0,r*q,0,2*math.pi); g.stroke()
    for k in range(360):
        a=math.radians(k); i=1.18 if k%10==0 else 1.22 if k%5==0 else 1.25; line(math.cos(a)*r*i,math.sin(a)*r*i,math.cos(a)*r*1.28,math.sin(a)*r*1.28,1.2 if k%10==0 else .7)
    g.set_font_size(r*.10)
    for k in range(0,360,30): a=math.radians(k-90); s=str(k); e=g.text_extents(s); g.save(); g.translate(math.cos(a)*r*1.09,math.sin(a)*r*1.09); g.rotate(a+math.pi/2); g.move_to(-e[2]/2,e[3]/2); g.show_text(s); g.restore()
    for n_,R0,ri in((8,.62,.17),(4,.80,.22),(0,1.0,.25)):
        for k in range(16 if n_==8 else 4):
            a=(k*math.pi/8 if n_==8 else k*math.pi/2+(math.pi/4 if n_==4 else 0))-math.pi/2; b=math.pi/16 if n_==8 else math.pi/4
            for s in(1,-1):
                g.move_to(0,0); g.line_to(math.cos(a)*r*R0,math.sin(a)*r*R0); g.line_to(math.cos(a+s*b)*r*ri*(.8 if n_==8 else 1),math.sin(a+s*b)*r*ri*(.8 if n_==8 else 1)); g.close_path()
                if s<0: g.fill_preserve()
                else: g.set_operator(C.OPERATOR_CLEAR); g.fill_preserve(); g.set_operator(C.OPERATOR_OVER)
                g.set_line_width(1.2); g.stroke()
    a=-math.pi/2; g.move_to(0,-r*1.52); g.line_to(-r*.06,-r*1.38); g.line_to(r*.06,-r*1.38); g.close_path(); g.fill(); g.restore()
for cx,cy,r in R: rose(cx*N,cy*N,r)
S.flush(); INK=np.frombuffer(S.get_data(),np.uint8).reshape(N,N,4)[...,3]/255.
sea=(1-land); lev=[.03,.07,.14,.24,.38,.55,.74]; cont=np.max([iso(l*d.max(),1.5) for l in lev],0)*sea; coast=iso(0,3.2)
hat=np.clip(1-np.abs(((xx+yy)*N/11)%1-.5)*7,0,1)*np.clip(1-(-d/d.max())/.035,0,1)*land                 # hachura da beira da terra
# papel
f1,f2=fbm(N,4,7,5,.6),fbm(N,60,4,6,.6); fib=cv2.GaussianBlur(rng.normal(size=(N,N)).astype(np.float32),(0,0),sigmaX=3.2,sigmaY=.6); fib/=fib.std()
P=np.array([241,231,207],np.float32)*np.ones((N,N,3),np.float32); P*=(1-.075*(f1-.5)*2-.03*(f2-.5)*2+.008*fib)[...,None]
def mixin(c,k): 
    global P; k=np.clip(k,0,1)[...,None]; P=P*(1-k)+np.array(c,np.float32)*k
mixin((190,214,212),sea*np.clip(1-dm/.10,0,1)**.8*.62); mixin((205,222,216),sea*np.clip(1-dm/.26,0,1)*.45)          # água rasa azulada
mixin((226,201,143),land*.62); P*=(1+.07*relief*land)[...,None]
ink=(38,74,98); mixin(ink,cont*.42); mixin(ink,hat*.35); mixin(ink,coast*.85); mixin((168,72,52),RUMO*.20); mixin(ink,SOND*.42); mixin(ink,INK*(.40*sea+.15*land+.0)); 
for c in(1/3,2/3):                                                                  # dobras do papel
    for ax in(xx,yy): k=np.exp(-((ax-c)*N/2.2)**2); P*=(1-.07*k)[...,None]; P*=(1+.045*np.exp(-(((ax-c)*N-5)/4.)**2))[...,None]
st_=np.zeros((N,N),np.float32)                                                     # marca de caneca
for cx,cy,r in((.13,.20,92),): q=np.hypot(xx-cx,yy-cy)*N; st_+=np.exp(-((q-r)/3.4)**2)*(.4+.6*f1)+.16*np.exp(-((q-r+5)/9)**2)
mixin((150,104,58),st_*.30)
cv2.imwrite(f'{OUT}/carta.webp',np.clip(P[...,::-1],0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,74])
# só as linhas, para pousar sobre o mar vivo
A=np.clip(cont*.55+coast*.0+INK*.85*sea+RUMO*.40,0,1); s=1000; A=cv2.resize(A.astype(np.float32),(s,s),interpolation=cv2.INTER_AREA)
cv2.imwrite(f'{OUT}/carta_linhas.webp',np.dstack([np.full((s,s),v,np.uint8) for v in(238,250,255)]+[(A*255).astype(np.uint8)]),[cv2.IMWRITE_WEBP_QUALITY,70])
