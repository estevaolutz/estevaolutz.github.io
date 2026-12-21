// node tools/track_test.cjs — imprime números das pistas prontas no original (comparar com tools/track_test.gd)
const fs=require('fs'),path=require('path');const src=fs.readFileSync(path.join(__dirname,'original_index.html'),'utf8');
const m=src.match(/<script id="core">([\s\S]*?)<\/script>/)[1];fs.writeFileSync('/tmp/cf_core.cjs',m);
const {buildTrack,PRESETS}=require('/tmp/cf_core.cjs');
for(const p of PRESETS){const T=buildTrack(p.pieces);let sk=0;for(let i=0;i<T.N;i++)sk+=T.K[i]*(i%7);console.log(p.name,T.N,T.L.toFixed(4),T.minY.toFixed(3),T.maxY.toFixed(3),T.items.length,T.obs.length,T.connLen.toFixed(3),sk.toFixed(5),T.P[1000*3].toFixed(3),T.U[2000*3+1].toFixed(4))}
