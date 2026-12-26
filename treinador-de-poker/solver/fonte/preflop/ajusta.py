# transforma a medição do flop em ajustes por classe: d(h)=EV-equidade*pote líquido
import sys,numpy as np
N=169;I,J=np.divmod(np.arange(N),13);SU=I>J;PA=I==J;H=np.maximum(I,J);B=np.minimum(I,J);G=H-B
PO=dict(LJ=2,HJ=3,CO=4,BTN=5,SB=0,BB=1);PN=['LJ','HJ','CO','BTN','SB','BB']
def viz(a,b): # semelhança entre classes
    if PA[a]!=PA[b]: return 0
    return np.exp(-abs(H[a]-H[b])/1.2-abs(B[a]-B[b])/1.2-abs(G[a]-G[b])/2-(SU[a]!=SU[b])*1.5)
V=np.array([[viz(a,b) for b in range(N)] for a in range(N)])
CB=np.where(PA,6,np.where(SU,4,12))
C5=np.maximum(0,5-G)*(~PA);RO=(H==12)&(B<=3)
X=np.stack([np.ones(N),SU*1.,PA*1.,H/12,B/12,PA*H/12,C5/4,SU*C5/4,SU*H/12,RO*1.],1)
# processo gaussiano: mãos parecidas têm correções parecidas; o ruído vem da variação entre flops
KG=np.exp(-((H[:,None]-H)**2+(B[:,None]-B)**2)/(2*2.5**2)-(G[:,None]-G)**2/(2*3.**2))*np.where(SU[:,None]==SU,1,.6)*(PA[:,None]==PA)
def suave(q,ok,w,fl,liq):
    i=np.where(ok)[0];tot=w[:,0].sum();v=np.zeros(N);n2=np.zeros(N)
    for f in fl:
        o=ok&(f[:,0]>0);r=np.where(o,(f[:,1]-f[:,2]*liq)/np.where(o,f[:,0],1)-q,0);m=(f[:,0]*r).sum()/f[:,0].sum()
        p=np.where(ok,f[:,0]/np.where(ok,w[:,0],1),0);v+=p**2*(r-m)**2;n2+=p**2
    vm=np.median(v[i]);v=.5*v+.5*vm+1e-6
    R=np.diag([1e-3]+[1.]*9)*np.var(q[i]);sg=max(.02*liq,.5*np.std(q[i]))**2*.35
    K=X@(R*3)@X.T+sg*KG+1e3*np.var(q[i])
    return K[:,i]@np.linalg.solve(K[np.ix_(i,i)]+np.diag(v[i]),q[i])
RD=[]
for g in sys.argv[1:]:  # cada argumento é uma rodada: arquivos separados por vírgula
    Q={}
    for f in g.split(','):
        for l in open(f):
            x=l.split()
            if len(x)!=4+3*N: continue
            k=(int(x[0]),int(x[3]));v=np.array(x[4:],float).reshape(N,3)*float(x[2]);Q.setdefault(k,[np.zeros((N,3)),0,[]]);Q[k][0]+=v;Q[k][1]+=1;Q[k][2].append(v)
    RD.append(Q)
P={}
L=open('dados/potes.txt').read().split('\n')
for i in range(0,len(L)-2,3):
    a,n=L[i].split('|');id,al,p,x,y=a.split();r=[t.split(':')[0] for t in n.split() if t.endswith(':r')]
    ag=0 if PN[int(x)]==r[-1] else 1 if PN[int(y)]==r[-1] else -1
    pa,pb=PO[PN[int(x)]],PO[PN[int(y)]]
    P[int(id)]=dict(p=float(p),n=n,r=len(r),ag=ag,ip=0 if pa>pb else 1,al=float(al))
A={};lista={}
for Q in RD:
    for id in sorted({k[0] for k in Q}):
        if (id,0) not in Q or (id,1) not in Q or min(Q[id,0][1],Q[id,1][1])<(10 if len(RD)>1 else 4): continue
        W=[Q[id,z][0] for z in(0,1)]
        ev=[w[:,1].sum()/w[:,0].sum() for w in W];liq=sum(ev);d=[];c=[]
        for z in(0,1):
            w=W[z];ok=w[:,0]>w[:,0].max()*1e-7;q=np.where(ok,(w[:,1]-w[:,2]*liq)/np.where(ok,w[:,0],1),0)
            d.append(suave(q,ok,w,Q[id,z][2],liq));c.append(np.where(ok,1.,.02))
        D=[(W[z][:,0]*d[z]).sum()/W[z][:,0].sum() for z in(0,1)]
        lista.setdefault(id,[]).append((liq,D,d,c))
for id,r in lista.items(): # rodadas novas pesam mais; classe medida pesa mais que a completada por vizinhas
    r=r[-3:];w=[.5**(len(r)-1-i) for i in range(len(r))];S=sum(w)
    liq=sum(a*x[0] for a,x in zip(w,r))/S;D=[sum(a*x[1][z] for a,x in zip(w,r))/S for z in(0,1)]
    d=[sum(a*x[3][z]*x[2][z] for a,x in zip(w,r))/sum(a*x[3][z] for a,x in zip(w,r)) for z in(0,1)]
    A[id]=(liq,D,d);P[id]['m']=1
    print(f"{id} rodadas {len(r)} liq {liq/P[id]['p']:.3f} | vantagem A {D[0]:+.2f} bb de {P[id]['p']} | {P[id]['n']}")
o=open('dados/ajustes.txt','w');emp=0
for id,q in P.items():
    if id in A: s=id;tr=0
    else:
        c=[(abs(np.log(P[m]['p']/q['p']))+(P[m]['r']!=q['r'])*3+((P[m]['ag']==P[m]['ip'])!=(q['ag']==q['ip']))*2-min(.3,np.log10(P[m]['al']+1e-9)*.05),m) for m in A]
        if not c: continue
        s=min(c)[1];tr=P[s]['ip']!=q['ip'];emp+=1
    k=q['p']/P[s]['p'];liq,D,d=A[s];D=D[::-1] if tr else D;d=d[::-1] if tr else d
    # a_i(h)-média(a_j)=d_i(h)
    m=(D[0]+D[1])/2
    a=[d[0]-D[0]/2,d[1]-D[1]/2]  # média de a_A = D_A/2
    a=[a[0]-D[0]+D[0]+0,a[1]]
    # corrige a constante: d_A=a_A-ā_B e ā_B=D_B/2 => soma D_B/2; idem B; D_A+D_B~0
    a=[d[0]+D[1]/2,d[1]+D[0]/2]
    print(id,f'{liq*k:.4f}',*[f'{v*k:.4f}' for v in np.concatenate(a)],file=o)
print(len(A),'medidos,',emp,'emprestados')
