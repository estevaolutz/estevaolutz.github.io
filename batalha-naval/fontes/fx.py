import subprocess,numpy as np,cv2,sys
q='q' in sys.argv
def run(name,mode,N,F,cols,seed,Q):
    h=F//2; ps=[subprocess.Popen(['./fx',str(mode),str(N),str(F),str(a),str(b),str(seed),f'{name}{a}.raw']) for a,b in((0,h),(h,F))]; [p.wait() for p in ps]
    d=np.concatenate([np.fromfile(f'{name}{a}.raw',np.uint8) for a in(0,h)]).reshape(F,N,N,4)
    if mode!=1: d=np.stack([np.dstack([cv2.bilateralFilter(x[...,:3],5,22,2),x[...,3]]) for x in d])
    rows=-(-F//cols); im=np.zeros((rows*N,cols*N,4),np.uint8)
    for i in range(F): im[i//cols*N:i//cols*N+N,i%cols*N:i%cols*N+N]=d[i][...,[2,1,0,3]]
    cv2.imwrite(f'img/{name}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,Q]); bg=np.full(im.shape[:2]+(3,),(110,80,30),np.float32); A=im[...,3:]/255.; cv2.imwrite(f'p-{name}.jpg',bg*(1-A)+im[...,:3]*A)
run('explosao',0,192,40,8,3.1,72); run('fogo',1,128,24,8,5.7,72); run('jorro',2,160,30,6,9.2,72)
# mar: espectro de ondas de Phillips, periódico no espaço e no tempo
N=224;F=32;L=60.;TT=5.; k=np.fft.fftfreq(N,1/N)*2*np.pi/L; kx,ky=np.meshgrid(k,k); K=np.hypot(kx,ky);K[0,0]=1
r=np.random.default_rng(4); V=7.; g=9.81; Lw=V*V/g; w=np.array([.8,.6]); dot=(kx*w[0]+ky*w[1])/K
P=np.exp(-1/(K*Lw)**2)/K**4*(.25+.75*dot**2)*np.exp(-(K*.35)**2)*np.where(dot<0,.15,1); P[0,0]=0
h0=(r.normal(size=K.shape)+1j*r.normal(size=K.shape))*np.sqrt(P/2); om=np.round(np.sqrt(g*K)/(2*np.pi/TT))*(2*np.pi/TT); inv=np.roll(np.conj(h0)[::-1,::-1],(1,1),(0,1))
fr=[]
for f in range(F):
    t=f/F*TT; H=h0*np.exp(-1j*om*t)+inv*np.exp(1j*om*t); z=np.real(np.fft.ifft2(H)); sx=np.real(np.fft.ifft2(1j*kx*H)); sy=np.real(np.fft.ifft2(1j*ky*H))
    if f==0: sc=.17/sx.std(); zs=1/z.std()
    sx,sy,z=sx*sc,sy*sc,z*zs; nz=1/np.sqrt(sx**2+sy**2+1); l=np.array([-.5,-.62,.72]);l/=np.linalg.norm(l); hv=l+[0,0,1];hv/=np.linalg.norm(hv)
    dif=np.clip((-sx*l[0]-sy*l[1]+l[2])*nz,0,1); sp=np.clip((-sx*hv[0]-sy*hv[1]+hv[2])*nz,0,1)**170; fz=(1-nz)**1*3.2
    deep=np.array([.006,.075,.125]);mid=np.array([.02,.19,.25]);sky=np.array([.34,.55,.66]); m=np.clip(.42+z*.17+(dif-.7)*1.4,0,1)[...,None]
    c=deep*(1-m)+mid*m+sky*np.clip(fz,0,.35)[...,None]+np.array([1,.95,.8])*np.clip(sp,0,1)[...,None]*.38; fr.append((np.clip(c,0,1)**(1/2.2)*255).astype(np.uint8)[...,::-1])
im=np.zeros((4*N,8*N,3),np.uint8)
for i,x in enumerate(fr): im[i//8*N:i//8*N+N,i%8*N:i%8*N+N]=x
cv2.imwrite('img/mar.webp',im,[cv2.IMWRITE_WEBP_QUALITY,66]); cv2.imwrite('p-mar.jpg',np.tile(fr[0],(2,3,1)))
