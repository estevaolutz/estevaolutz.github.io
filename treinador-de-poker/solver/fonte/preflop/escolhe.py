import numpy as np
from scipy.optimize import nnls
D=np.loadtxt('dados/flops_todos.txt');C=D[:,:3].astype(int);m=D[:,3];E=D[:,4:];p=m/m.sum()
pr=np.array([(6 if i==j else 4 if i>j else 12)/1326 for i in range(13) for j in range(13)])
F=[(E[:,h]-0.5)*np.sqrt(pr[h])*3 for h in range(169)]
r=C//4;s=C%4;ns=np.array([len(set(x)) for x in s]);nr=np.array([len(set(x)) for x in r])
for k in(1,2,3):F.append((ns==k)*.5)
for k in(1,2,3):F.append((nr==k)*.5)
for t in range(13):F.append((r.max(1)==t)*.35);F.append((np.sort(r,1)[:,1]==t)*.2)
con=np.array([(max(x)-min(x)<=4) and len(set(x))==3 for x in r]);F.append(con*.5)
F.append(np.ones(len(m))*3);F=np.array(F);y=F@p;rng=np.random.default_rng(3);best=(9,None)
def res(S):
    w,e=nnls(F[:,S],y);return e+ .02*max(0,(w.max()-.16)/.05),w
K=12
for t in range(10):
    S=list(rng.choice(len(m),K,replace=False,p=p));e,w=res(S)
    for it in range(2500):
        S2=S[:];i=int(np.argmin(w)) if rng.random()<.3 else rng.integers(K);S2[i]=int(rng.choice(len(m),p=p))
        if len(set(S2))<K:continue
        e2,w2=res(S2)
        if e2<e:S,e,w=S2,e2,w2
    print(t,round(e,4));
    if e<best[0]:best=(e,S,w)
e,S,w=best;w=w/w.sum();R='23456789TJQKA'
with open('dados/flops.txt','w') as f:
    for i,x in sorted(zip(S,w),key=lambda z:-z[1]):
        if x>.002:f.write('%d %d %d %.5f\n'%(*C[i],x));print(''.join(R[c//4]+'cdhs'[c%4] for c in C[i]),round(x,3))
err=(E[S].T@w-E.T@p);print('erro medio de equidade',np.sqrt((pr*err**2).sum()))
