# Navios vistos de cima: cada um é um relevo (altura + cor) iluminado pelo mesmo sol nas 4 direções.
import numpy as np, cv2, sys
U=128; P=26; SS=2; u=U*SS
rng=np.random.default_rng(7)
def fbm(h,w,base,oct=5,seed=0):
    r=np.random.default_rng(seed); o=np.zeros((h,w),np.float32); a=1;t=0
    for i in range(oct):
        n=max(2,int(base*2**i)); g=r.random((max(2,int(n*h/w)+2),n+2)).astype(np.float32)
        o+=a*cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC); t+=a; a*=.55
    return o/t
class S:
    def __init__(s,L,Hc):
        s.W=int(L*u);s.H=int(Hc*u);s.p=P*SS
        s.h=np.zeros((s.H+2*s.p,s.W+2*s.p),np.float32); s.c=np.zeros(s.h.shape+(3,),np.float32); s.a=np.zeros_like(s.h)
    def px(s,pts): return np.array([[(x*u+s.p)*16,(y*u+s.p)*16] for x,y in pts],np.int32)
    def mask(s,pts):
        m=np.zeros(s.h.shape,np.uint8); cv2.fillPoly(m,[s.px(pts)],255,cv2.LINE_AA,4); return m.astype(np.float32)/255
    def cmask(s,x,y,rx,ry=None,ang=0):
        t=np.linspace(0,2*np.pi,60); ry=ry or rx; ca,sa=np.cos(ang),np.sin(ang)
        return s.mask([(x+rx*np.cos(q)*ca-ry*np.sin(q)*sa, y+rx*np.cos(q)*sa+ry*np.sin(q)*ca) for q in t])
    def put(s,m,z,col,bev=0,add=False):
        if bev: 
            k=max(3,int(bev*u)|1); e=cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5)/(bev*u); zz=z*np.sqrt(np.clip(1-(1-np.clip(e,0,1))**2,0,1))
        else: zz=np.full(m.shape,z,np.float32)
        if add: zz=zz+s.h
        s.h=np.where(m>.5,np.maximum(zz,s.h) if not add else zz,s.h)
        c=np.array(col,np.float32)/255; s.c=s.c*(1-m[...,None])+c*m[...,None]; s.a=np.maximum(s.a,m)
    def box(s,x,y,w,h,z,col,bev=0,ang=0):
        ca,sa=np.cos(ang),np.sin(ang); q=[(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]
        s.put(s.mask([(x+a*ca-b*sa,y+a*sa+b*ca) for a,b in q]),z,col,bev)
    def disc(s,x,y,r,z,col,bev=0,ry=None): s.put(s.cmask(x,y,r,ry),z,col,bev)
    def paint(s,m,col,k=1):
        c=np.array(col,np.float32)/255; m=(m*k)[...,None]; s.c=s.c*(1-m)+c*m
    def line(s,x0,y0,x1,y1,w,col,k=1):
        m=np.zeros(s.h.shape,np.uint8); a=s.px([(x0,y0),(x1,y1)]); cv2.line(m,tuple(map(int,a[0])),tuple(map(int,a[1])),255,max(1,int(w*u)),cv2.LINE_AA,4); s.paint(m.astype(np.float32)/255,col,k)
def hull(L,w,y=.5,bow=.9,stern=.35,sw=.62,x0=.06,x1=None):
    x1=x1 or L-.05; t=np.linspace(0,1,40); top=[]
    for q in t:
        x=x0+(x1-x0)*q; d=1
        if x>x1-bow: k=(x-(x1-bow))/bow; d=(1-k**2.1)
        if x<x0+stern: k=1-(x-x0)/stern; d=min(d,1-(1-sw)*k**2)
        top.append((x,y-w/2*d))
    return top+[(x,2*y-yy) for x,yy in top[::-1]]
GR=(132,140,146);GD=(104,112,118);GL=(168,175,179);WOOD=(158,132,98);DK=(58,63,68)
def turret(s,x,y,r,dirn,n=2,z=.34,L=.42):
    for i in range(n):
        yy=y+(i-(n-1)/2)*r*.55; s.box(x+dirn*(r*.6+L/2),yy,L,.035,z*.92,(92,98,103),.017); s.box(x+dirn*(r*.6+L*.97),yy,.035,.045,z*.94,(70,75,80))
    s.disc(x,y,r*1.12,z*.6,GD,.02)
    pts=[(-1,-.62),(-.55,-.9),(.45,-.8),(1,-.42),(1,.42),(.45,.8),(-.55,.9),(-1,.62)]
    s.put(s.mask([(x+dirn*a*r,y+b*r) for a,b in pts]),z,GL,.035)
    s.box(x-dirn*r*.35,y,r*.3,r*1.5,z*1.06,GR,.01)
def aa(s,x,y,z):
    s.disc(x,y,.045,z+.03,GD); s.box(x+.05,y,.09,.018,z+.05,(70,75,80)); s.disc(x,y,.022,z+.06,GL)
def deckhull(s,L,w,deckcol,bow,stern=.35,sw=.62):
    s.put(s.mask(hull(L,w,bow=bow,stern=stern,sw=sw)),.14,(92,100,107),.05)
    s.put(s.mask(hull(L,w-.09,bow=bow-.05,stern=stern,sw=sw,x0=.1,x1=L-.13)),.135,deckcol)
    s.h=np.where((s.mask(hull(L,w-.09,bow=bow-.05,stern=stern,sw=sw,x0=.1,x1=L-.13))>.5),.125,s.h)
def planks(s,m,k=.16):
    yy=(np.arange(s.h.shape[0])/(u*.028)); g=(np.abs(yy%1-.5)>.42).astype(np.float32)[:,None]*np.ones((1,s.h.shape[1]),np.float32)
    s.paint(m*g,(80,62,42),k*2); n=fbm(s.h.shape[0],s.h.shape[1],6,3,3); 
def pa():
    s=S(5,1)
    s.put(s.mask(hull(5,.62,bow=.75,stern=.3,sw=.7)),.12,(84,92,99),.05)
    d=[(.08,.2),(.2,.1),(3.2,.1),(3.45,.16),(4.75,.2),(4.86,.3),(4.86,.68),(4.7,.78),(3.6,.84),(1.9,.92),(.5,.9),(.08,.78)]
    m=s.mask(d); s.put(m,.24,(82,87,91),.02)
    for x in np.arange(.4,4.8,.62): s.line(x,.12,x,.9,.006,(60,64,68),.7)
    s.line(.18,.44,4.8,.44,.012,(225,222,205),.0)
    for x in np.arange(.25,4.7,.24): s.line(x,.47,x+.13,.47,.02,(232,230,215),.9)
    s.line(.2,.3,4.7,.34,.012,(230,228,214),.75); s.line(.2,.66,4.7,.62,.012,(230,228,214),.75)
    for y in np.arange(.33,.65,.055): s.line(.16,y,.3,y,.022,(225,222,205),.8)
    for x in (.62,.72,.82,.92): s.line(x,.3,x,.66,.006,(40,43,46),.9)
    for x,y in((1.55,.76),(3.72,.71)): 
        s.box(x,y,.36,.2,.243,(70,75,79)); [s.line(*l,.009,(200,190,120),.8) for l in((x-.18,y-.1,x+.18,y-.1),(x-.18,y+.1,x+.18,y+.1),(x-.18,y-.1,x-.18,y+.1),(x+.18,y-.1,x+.18,y+.1))]
    # ilha
    s.box(2.62,.165,.78,.13,.4,GR,.02); s.box(2.72,.165,.42,.11,.52,GL,.02); s.box(2.86,.165,.16,.1,.6,GR,.015)
    s.disc(2.48,.165,.055,.6,GD,.02,.045); s.disc(2.48,.165,.035,.45,(25,25,25)); s.disc(2.72,.165,.03,.72,GL); s.box(2.72,.165,.02,.2,.7,GL)
    for x in(2.16,3.1): aa(s,x,.165,.24)
    for x in(.7,1.2,2.2,2.9,3.4): aa(s,x,.89 if x<3 else .86,.18)
    for x,y,a in((3.35,.3,.35),(3.62,.31,.35),(3.9,.33,.35),(4.15,.34,.35),(1.1,.78,-.5),(2.0,.8,-.5),(2.3,.8,-.5),(4.35,.52,0)): plane(s,x,y,.15,a,.3)
    return s
def plane(s,x,y,k,a,z,col=(62,88,112)):
    ca,sa=np.cos(a),np.sin(a); f=lambda pts:s.mask([(x+(p*ca-q*sa)*k,y+(p*sa+q*ca)*k) for p,q in pts])
    s.put(f([(.35,-1),(.5,-.95),(.42,0),(.5,.95),(.35,1),(-.05,.9),(-.1,0),(-.05,-.9)]),z,col,.01)
    s.put(f([(-.75,-.36),(-.6,-.36),(-.55,0),(-.6,.36),(-.75,.36)]),z,col)
    s.put(f([(.85,-.08),(.95,0),(.85,.08),(-.85,.05),(-.85,-.05)]),z+.03,tuple(min(255,c+14) for c in col),.012)
    s.put(f([(.35,-.06),(.35,.06),(0,.05),(0,-.05)]),z+.045,(30,40,50))
    for q in(-.6,.6): s.put(s.cmask(x+(.2*ca-q*sa)*k,y+(.2*sa+q*ca)*k,.13*k),z+.012,(236,236,230)); 
def de():
    s=S(4,1); deckhull(s,4,.56,(112,120,125),1.7,.4,.7)
    s.box(2.05,.5,1.5,.3,.2,GR,.02)
    turret(s,3.02,.5,.13,1,2,.32,.3); turret(s,2.68,.5,.12,1,2,.42,.27); turret(s,.95,.5,.125,-1,2,.36,.28); turret(s,.55,.5,.12,-1,2,.27,.26)
    s.box(2.36,.5,.34,.32,.46,GL,.03); s.box(2.4,.5,.2,.4,.52,GR,.02); s.box(2.42,.5,.12,.18,.62,GL,.02); s.disc(2.36,.5,.04,.8,GL)
    s.box(2.505,.5,.02,.3,.5,(36,46,56))
    for x in(1.98,1.55): s.disc(x,.5,.12,.5,GD,.03,.085); s.disc(x,.5,.09,.42,(22,22,24),0,.058)
    s.box(1.76,.5,.16,.09,.3,GD,.01); 
    for y in(.42,.46,.5,.54,.58): s.box(1.76,y,.34,.022,.33,(84,90,95),.01)
    s.box(1.25,.5,.16,.2,.34,GL,.02); s.disc(1.25,.5,.03,.6,GL)
    for x in(2.12,1.4): 
        for y in(.29,.71): aa(s,x,y,.16)
    for y in(.31,.69): s.box(1.72,y,.26,.06,.24,(176,168,150),.02); s.box(1.72,y,.2,.035,.23,(92,84,70))
    for y in(.44,.56): s.line(3.25,y,3.7,.5,.008,(60,64,68),.8)
    s.box(3.35,.5,.1,.08,.2,GD,.01); return s
def en():
    s=S(2,1); L=2
    s.put(s.mask(hull(2,.74,bow=.95,stern=.4,sw=.55)),.15,(88,96,103),.05)
    m=s.mask(hull(2,.64,bow=.9,stern=.4,sw=.55,x0=.1,x1=1.88)); s.paint(m,WOOD); s.h=np.where(m>.5,.14,s.h); planks(s,m)
    s.box(.95,.5,.66,.4,.24,GR,.03)
    turret(s,1.47,.5,.155,1,3,.34,.24); turret(s,.4,.5,.15,-1,3,.34,.2)
    s.box(1.12,.5,.2,.32,.46,GL,.03); s.box(1.12,.5,.13,.42,.54,GR,.02); s.box(1.12,.5,.1,.14,.7,GL,.02); s.box(1.12,.5,.03,.24,.76,GD); s.box(1.215,.5,.015,.26,.5,(36,46,56))
    s.disc(.87,.5,.085,.56,GD,.03,.075); s.disc(.87,.5,.062,.48,(20,20,22),0,.052); s.box(.7,.5,.09,.14,.42,GL,.02)
    for x in(.75,.93,1.1):
        for y in(.265,.735): s.disc(x,y,.05,.3,GL,.025); s.box(x+.05,y+(.03 if y>.5 else -.03),.09,.016,.29,(70,75,80),0,.5 if y>.5 else -.5)
    for y in(.46,.54): s.line(1.6,y,1.82,.5,.01,(60,64,68),.8)
    return s
def su():
    s=S(1,1); y=.5
    m=s.mask(hull(1,.27,bow=.34,stern=.42,sw=.12,x0=.05,x1=.96)); s.put(m,.12,(52,60,64),.13)
    m2=s.mask(hull(1,.12,bow=.3,stern=.3,sw=.3,x0=.12,x1=.9)); s.put(m2,.135,(74,82,85),.02)
    for x in np.arange(.16,.86,.035): s.line(x,.455,x,.545,.006,(36,41,44),.8)
    s.box(.13,y,.045,.27,.08,(52,60,64),.01); s.box(.83,y,.05,.3,.08,(56,64,68),.01)
    s.disc(.53,y,.105,.3,(92,101,104),.03,.062); s.disc(.54,y,.07,.26,(40,46,49),0,.038); s.disc(.56,y,.014,.42,(150,155,155)); s.disc(.51,y,.011,.46,(150,155,155))
    s.box(.71,y,.07,.05,.2,(88,95,98),.01); s.box(.77,y,.12,.016,.2,(60,66,70)); return s
def hi():
    # Y: pontas das asas nas casas de cima, nariz na de baixo
    s=S(3,2); C=(74,104,128); D=(58,84,106)
    f=lambda pts:s.mask(pts+[(3-x,y) for x,y in pts[::-1]])
    w=f([(1.5,.78),(1.28,.8),(.95,.52),(.42,.2),(.22,.2),(.14,.34),(.2,.5),(.5,.78),(1.1,1.28),(1.5,1.42)]); s.put(w,.3,C,.05)
    for q in(-1,1):
        X=lambda x:1.5+q*(x-1.5)
        s.line(X(.3),.24,X(1.2),.86,.012,(42,62,80),.8); s.line(X(.62),.72,X(.8),.44,.01,(42,62,80),.7)
        s.disc(X(.5),.5,.13,.302,(238,238,230)); s.disc(X(.5),.5,.085,.303,(40,66,120)); s.disc(X(.5),.5,.035,.304,(236,190,60))
        s.disc(X(.92),.98,.085,.44,(96,108,116),.05,.19); s.disc(X(.92),1.17,.045,.46,(40,44,48),.02); s.box(X(.92),1.19,.42,.022,.47,(28,30,32))
        s.disc(X(.24),.36,.05,.2,(170,176,178),.03,.16)
    s.put(f([(1.5,.62),(1.42,.66),(1.36,1.0),(1.33,1.4),(1.36,1.74),(1.44,1.9),(1.5,1.92)]),.46,(88,120,144),.12)
    s.put(f([(1.5,.6),(1.2,.58),(1.16,.68),(1.36,.8),(1.5,.82)]),.4,D,.02); s.box(1.5,.7,.022,.24,.6,(200,70,50))
    s.put(f([(1.5,1.4),(1.42,1.42),(1.41,1.56),(1.5,1.6)]),.52,(26,38,50),.03); s.line(1.5,1.4,1.5,1.6,.008,(150,170,180),.8)
    s.disc(1.5,1.86,.05,.42,(190,200,205),.03); return s
def shade(h,c,a,wreck,seed):
    H,W=h.shape; al=a.copy()
    if wreck:
        n=fbm(H,W,W/u*2.2,5,seed+90); hole=np.clip((n-.57)*14,0,1)*(cv2.erode(a,np.ones((9,9)))>.5); hole=cv2.GaussianBlur(hole.astype(np.float32),(0,0),1.5)
        n2=fbm(H,W,W/u*3,5,seed+50); soot=np.clip((n2-.36)*4.2,0,1)
        h=h*(1-.75*hole)+fbm(H,W,W/u*14,3,seed+4)*.05*(a>.5)*soot; c=c*(1-.8*soot[...,None])+np.array([.085,.075,.07])*.8*soot[...,None]
        rim=np.clip(1-np.abs(n-.565)*45,0,1); c=c*(1-hole[...,None]*.8); c=c+rim[...,None]*np.array([.30,.10,.02])*(a>.5)[...,None]*.6
    else:
        dirt=fbm(H,W,W/u*3,5,seed); c=c*(.84+.34*dirt[...,None]); r=np.clip((fbm(H,W,W/u*7,4,seed+9)-.62)*5,0,1)*.35; c=c*(1-r[...,None])+np.array([.42,.25,.14])*r[...,None]
    hh=h*u; g=cv2.GaussianBlur(hh,(0,0),1.1); gx=cv2.Sobel(g,cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(g,cv2.CV_32F,0,1,ksize=3)/8
    gx=np.clip(gx,-2.2,2.2);gy=np.clip(gy,-2.2,2.2); l=np.array([-.5,-.62,.72]); l/=np.linalg.norm(l); nz=1/np.sqrt(gx*gx+gy*gy+1); lam=np.clip((-gx*l[0]-gy*l[1]+l[2])*nz,0,1)
    sh=np.zeros_like(h); dx,dy=l[0]/np.hypot(l[0],l[1]),l[1]/np.hypot(l[0],l[1]); sl=l[2]/np.hypot(l[0],l[1])
    for i in range(1,int(.75*u/sl),2):
        M=np.float32([[1,0,-dx*i],[0,1,-dy*i]]); sh=np.maximum(sh,cv2.warpAffine(hh*.62,M,(W,H))-i*sl)
    shadow=cv2.GaussianBlur(np.clip((sh-hh*.62-(hh*.38>0)*0)/3,0,1),(0,0),1.8)
    ao=np.clip(1-(cv2.GaussianBlur(hh,(0,0),u*.05)-hh)/(u*.09),.45,1.1); ao=np.clip(ao,.45,1.05)
    hv=np.array([l[0],l[1],l[2]+1]);hv/=np.linalg.norm(hv); sp=np.clip((-gx*hv[0]-gy*hv[1]+hv[2])*nz,0,1)**38
    sun=(1-.78*shadow)*lam; rgb=(c**2.2)*((sun*1.55)[...,None]*np.array([1,.95,.85])+(ao*.42)[...,None]*np.array([.72,.86,1]))+(sp*(1-shadow)*.16*(0.2 if wreck else 1))[...,None]
    rgb=np.clip(rgb,0,None); rgb=(rgb*1.25/(1+rgb*.35))**(1/2.2)
    # sombra na água
    wsh=cv2.GaussianBlur(np.clip(sh/(u*.02),0,1),(0,0),u*.018)*.5*(1-al)
    yy,xx=np.mgrid[0:H,0:W]; ed=np.minimum(np.minimum(xx,W-1-xx),np.minimum(yy,H-1-yy))/(P*SS*.6); wsh=wsh*np.clip(ed,0,1)
    A=al+wsh; out=rgb*al[...,None]/np.maximum(A,1e-4)[...,None]
    return np.clip(np.dstack([out[...,::-1],A])*255,0,255).astype(np.uint8)
if __name__=="__main__":
    out=sys.argv[1]; prev=[]
    for i,(n,f) in enumerate(dict(pa=pa,de=de,hi=hi,en=en,su=su).items()):
        s=f()
        for w in(0,1):
            for r in range(4):
                h,c,a=[np.ascontiguousarray(np.rot90(q,-r)) for q in(s.h,s.c,s.a)]
                # as manchas giram com o navio: sorteio na mesma base
                im=shade(h.copy(),c.copy(),a,w,i*7+3)
                im=im.astype(np.float32); im[...,:3]*=im[...,3:]/255; im=cv2.resize(im,(im.shape[1]//SS,im.shape[0]//SS),interpolation=cv2.INTER_AREA); im[...,:3]/=np.maximum(im[...,3:],1)/255; im=np.clip(im,0,255).astype(np.uint8)
                cv2.imwrite(f"{out}/{n}{r}{'x' if w else ''}.webp",im,[cv2.IMWRITE_WEBP_QUALITY,82])
                if r==0 or(r==1 and n=='de'): prev.append(im)
    W=2*U*5+200; y=0; rows=[]
    can=np.zeros((1500,1500,3),np.float32); can[:]=(120,90,35); x=y=10; rh=0
    for im in prev:
        if x+im.shape[1]>1490: x=10;y+=rh+6;rh=0
        if y+im.shape[0]>1490: break
        A=im[...,3:]/255.; can[y:y+im.shape[0],x:x+im.shape[1]]=can[y:y+im.shape[0],x:x+im.shape[1]]*(1-A)+im[...,:3]*A; x+=im.shape[1]+6; rh=max(rh,im.shape[0])
    cv2.imwrite('prev.png',np.clip(can[:y+rh+10],0,255).astype(np.uint8))
