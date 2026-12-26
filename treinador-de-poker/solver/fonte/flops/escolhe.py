# 40 flops que representam os 1755: amostra em passos iguais de peso, na ordem da textura
import itertools
from collections import Counter
C=Counter()
for f in itertools.combinations(range(52),3):
    best=None
    for p in itertools.permutations(range(4)):
        k=tuple(sorted(((c//4)*4+p[c%4] for c in f),reverse=True))
        if best is None or k>best: best=k
    C[best]+=1
assert len(C)==1755
def tex(f):
    r=[c//4 for c in f];n=len({c%4 for c in f});par=len(set(r))<3
    lig=0 if par else (2 if r[0]-r[2]<=4 else 1 if r[0]-r[1]<=2 or r[1]-r[2]<=2 else 0)
    return (par,n,r[0]==12,r[0],lig,r[1],r[2])
O=sorted(C,key=tex,reverse=True);T=sum(C.values());K=40;ac=0;i=0;R='23456789TJQKA';o=open('/home/claude/poker/flops/flops.txt','w')
for f in O:
    ac+=C[f]
    if ac>=(i+.5)*T/K and i<K: i+=1;print(*f,file=o);print(' '.join(R[c//4]+'cdhs'[c%4] for c in f),end=' | ')
print(i)
