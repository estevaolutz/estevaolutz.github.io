/* dados/*.json (saída do cálculo) -> app/flops/*.json (compacto) e content/flops6-dados.js (índice com os resumos) */
const fs=require('fs'),D=__dirname+'/dados/',O=__dirname+'/../app/flops/';fs.mkdirSync(O,{recursive:true});fs.readdirSync(O).forEach(f=>fs.unlinkSync(O+f));
const R='23456789TJQKA',N='cdhs',tx=i=>R[i>>2]+N[i&3],b64=t=>Buffer.from(t.buffer).toString('base64');
const ordem=fs.readFileSync(__dirname+'/flops.txt','utf8').trim().split('\n').map(l=>l.replace(/ /g,'-')),ks=['fffrfc','ffrffc','ffffrc','fffrfrc','fffrrfc'],out={};let tot=0,pior=0;
for(const k of ks){out[k]={};for(const f of ordem){const a=`${D}${k}_${f}.json`;if(!fs.existsSync(a))continue;const j=JSON.parse(fs.readFileSync(a,'utf8'));pior=Math.max(pior,j.erro);
 const nos=j.n.map(n=>{const c=n.w.length,na=n.a.length,mx=Math.max(...n.nw,1e-9);return[n.h.join('/'),n.v,n.a.join('/'),b64(Uint8Array.from(n.s.slice(0,(na-1)*c),x=>Math.round(x*250))),b64(Int16Array.from(n.e,x=>Math.max(-32768,Math.min(32767,Math.round(x*10))))),b64(Uint8Array.from(n.q,x=>Math.round(x*250))),b64(Uint16Array.from(n.w,x=>Math.round(x*60000))),b64(Uint16Array.from(n.nw,x=>Math.round(x/mx*60000)))]});
 const s=JSON.stringify({p:j.p,st:j.st,erro:j.erro,m:j.m.map(l=>l.map(x=>tx(Math.floor(x/52))+tx(x%52)).join('')),n:nos});tot+=s.length;fs.writeFileSync(`${O}${k}_${f}.json`,s);
 const res=h=>{const n=j.n.find(x=>x.h.join('/')===h);if(!n)return null;const c=n.w.length,W=n.nw.reduce((a,b)=>a+b,0);return[n.a.join('/'),n.a.map((_,i)=>Math.round(n.nw.reduce((s,w,z)=>s+w*n.s[i*c+z],0)/W*1000)/10)]};
 out[k][f]=[j.ev.map(x=>Math.round(x*10)/100),j.eq.map(x=>Math.round(x*1000)/10),res(''),res('check:0')];}}
fs.writeFileSync(__dirname+'/../content/flops6-dados.js','/* Resumo dos flops resolvidos com antecedência (ver solver/fonte/flops). */\n(function(r){r.FLOPS6='+JSON.stringify(out)+'})(typeof window!=="undefined"?window:globalThis);\n');
console.log(ks.map(k=>k+' '+Object.keys(out[k]).length).join(', '),(tot/1e6).toFixed(1)+' MB, pior margem '+pior+'% do pote');
