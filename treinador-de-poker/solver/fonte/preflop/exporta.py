# dados/estrategia.txt -> content/preflop6.js (compacto)
import sys,json,numpy as np
lim=float(sys.argv[1]) if len(sys.argv)>1 else 3e-5;R='23456789TJQKA';N=169
nome=lambda i,j:R[i]*2 if i==j else R[max(i,j)]+R[min(i,j)]+('s' if i>j else 'o')
ord=[]  # ordem do motor: linhas e colunas do ás ao 2, naipadas acima da diagonal
for l in range(12,-1,-1):
    for c in range(12,-1,-1):
        if l==c: ord.append(l*13+c)
        elif c<l: ord.append(l*13+c)   # naipada: maior primeiro
        else: ord.append(l*13+c)       # i<j: de naipes diferentes
names=[nome(*divmod(h,13)) for h in ord]
L=open('/home/claude/poker/preflop/dados/estrategia.txt').read().split('\n');i=0;T={}
while i<len(L) and L[i]:
    c=L[i].split();hist=[] if c[4]=='-' else c[4:];i+=1;A=[]
    while i<len(L) and L[i] and L[i][0]!='N':
        a,b=L[i].split('|');a=a.split();b=b.split();A.append((a[0],float(a[1]),np.array(a[2:],float),np.array(b[1:],float)));i+=1
    T[''.join(x.split(':')[1] for x in hist)]=(float(c[2]),c[3],A)
D='0123456789abcdefghijklmnopqrstuvwxyz'
def reach(k):
    p=T[k][1];r=np.ones(N)
    for m in range(len(k)):
        t=T[k[:m]]
        if t[1]==p: r=r*next(a[2] for a in t[2] if a[0]==k[m])
    return r
out={}
for k,(al,p,A) in T.items():
    if al<lim: continue
    r=reach(k);F=np.array([a[2] for a in A]);E=np.array([a[3] for a in A]);best=E.max(0);loss=best-E
    fora=r<.004
    loss=np.where((F>=.5)&(loss<=.05),0,loss)
    for h in range(N):
        if fora[h]: F[:,h]=0;F[E[:,h].argmax(),h]=1
        else:
            f=F[:,h].copy();f[f<.04]=0
            if f.sum()==0:f[E[:,h].argmax()]=1
            F[:,h]=f/f.sum()
    q=np.rint(F*35).astype(int);q[-1]=35-q[:-1].sum(0)
    # passou de 35 por arredondamento
    for h in range(N):
        if q[-1,h]<0:q[q[:-1,h].argmax(),h]+=q[-1,h];q[-1,h]=0
    l=np.clip(np.rint(loss*100),0,1295).astype(int)
    out[k]=[p,''.join(a[0] for a in A),[a[1] for a in A],''.join(D[q[a,h]] for a in range(len(A)-1) for h in ord),''.join(D[l[a,h]//36]+D[l[a,h]%36] for a in range(len(A)) for h in ord),''.join(D[int(round(min(1,r[h])*35))] for h in ord),float(f'{al:.2g}')]
s='/* Soluções de antes do flop para 6 lugares, 100 bb, taxa de 5%. Geradas por preflop/ (veja solver/fonte). */\n(function(r){r.PREFLOP6='+json.dumps(dict(maos=names,n=out),separators=(',',':'))+'})(typeof window!=="undefined"?window:globalThis);\n'
open('/home/claude/poker/content/preflop6.js','w').write(s);print(len(out),'situações',len(s)//1024,'KB')
