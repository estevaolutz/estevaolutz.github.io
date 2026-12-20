import json,sys
js=[json.loads(l) for l in open('/tmp/bt/js.txt')]
gd=[json.loads(l.split('JSON:',1)[1]) for l in open('/tmp/bt/gdout.txt') if l.startswith('JSON:')]
def cmp(a,b,path):
    if isinstance(a,(int,float)) and isinstance(b,(int,float)) and not isinstance(a,bool):
        if abs(a-b)>1e-9: return [f"{path}: {a} != {b}"]
        return []
    if isinstance(a,list):
        if not isinstance(b,list) or len(a)!=len(b): return [f"{path}: len {len(a)} != {len(b) if isinstance(b,list) else b}"]
        return sum((cmp(x,y,f"{path}[{i}]") for i,(x,y) in enumerate(zip(a,b))),[])
    if isinstance(a,dict):
        out=[]
        if set(a)!=set(b): out.append(f"{path}: keys {set(a)^set(b)}")
        for k in a:
            if k in b: out+=cmp(a[k],b[k],f"{path}.{k}")
        return out
    return [] if a==b else [f"{path}: {a!r} != {b!r}"]
bad=0
for a,b in zip(js,gd):
    d=cmp(a,b,f"k{a['k']}")
    if d: bad+=1; print("\n".join(d[:5]))
    else: print("ok", a['k'], a['nome'], a['col'], a['col2'], a['pats'], a['furia'])
print("diferentes:",bad,"de",len(js), "(gd linhas:",len(gd),")")
