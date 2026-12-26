import sys
L=open('dados/estrategia.txt').read().split('\n');i=0;S={}
while i<len(L):
    if L[i].startswith('N '):
        _,id,alc,rest=L[i].split(' ',3);i+=1;a=[]
        while i<len(L) and L[i] and not L[i].startswith('N '):
            p,q=L[i].split(' | ');a.append((p.split()[0],p.split()[1],float(q.split()[0])));i+=1
        S[rest]=(float(alc),a)
    else: i+=1
for k,(al,a) in S.items():
    if al>float(sys.argv[1] if len(sys.argv)>1 else 2e-3): print(f'{al:.4f} {k:44s}',' '.join(f'{x[0]}{x[1]}:{x[2]:.1f}' for x in a))
