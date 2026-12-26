# junta os potes a dois que mais importam e acrescenta quanto cada um investiu
import sys
L=open('dados/potes.txt').read().split('\n');lim=float(sys.argv[1]);S=[]
for i in range(0,len(L)-2,3):
    a,n=L[i].split('|');id,al,p,x,y=a.split();b={}
    lv=0;cur=1
    S.append((float(al),id,p,x,y,n,L[i+1],L[i+2]))
S.sort(key=lambda z:-z[0]);o=open('dados/medir.txt','w');k=0
for al,id,p,x,y,n,r1,r2 in S:
    if al*float(p)<lim: continue
    # quem fica investe igual: descobre pelo pote menos o dinheiro dos que saíram
    fora={0:0,1:0,2:0,3:0,4:.5,5:1};lv={}
    b=[0,0,0,0,.5,1];q=None;r=0;c=0;PN=['LJ','HJ','CO','BTN','SB','BB'];PO=[2,3,4,5,0,1]
    for t in n.split():
        j,a=t.split(':');j=PN.index(j)
        if a=='c': b[j]=b[q]; c+= (r==1 and j!=5)
        elif a=='r':
            if r==0:v=3 if j==4 else 2.5
            elif r==1:v=(14 if j==5 else 13.5 if j==4 else 11) if c else (9 if q==4 else 12) if j==5 else 11 if j==4 else 7.5
            elif r==2:v=b[q]*(2.2 if PO[j]>PO[q] else 2.7)
            else:v=100
            b[j]=int(v*2+.5)/2;q=j;r+=1
    assert abs(sum(b)-float(p))<.6,(n,b,p)
    o.write(f'{id} {al} {p} {x} {y} {b[int(x)]}|{n}\n{r1}\n{r2}\n');k+=1
print(k,'potes');o.close()
