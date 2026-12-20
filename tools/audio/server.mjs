// Servidor local do render offline do áudio do Patrulha Neon.
// Serve a página (shim + código de áudio ORIGINAL, linhas "ÁUDIO" até "FORMAS" do index.html, sem alteração)
// e recebe os buffers renderizados (Float32 planar) via POST, gravando em raw/<nome>.f32 + raw/<nome>.json.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const DIR=path.dirname(fileURLToPath(import.meta.url)),ORIG=path.join(DIR,'..','original_index.html'),RAW=path.join(DIR,'raw');
fs.mkdirSync(RAW,{recursive:true});
const src=fs.readFileSync(ORIG,'utf8').split('\n');
const a=src.findIndex(l=>l.includes('/* ================= ÁUDIO')),b=src.findIndex(l=>l.includes('/* ================= FORMAS'));
const audioCode=src.slice(a,b).join('\n');
const only=process.argv[2]||'';
const port=+process.env.PORT||8765;let done=false;
const srv=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://x');
  if(req.method==='GET'){
    let body,type='text/javascript';
    if(u.pathname==='/'){body=fs.readFileSync(path.join(DIR,'page.html'),'utf8');type='text/html';}
    else if(u.pathname==='/orig.js')body=audioCode;
    else if(u.pathname==='/driver.js')body=fs.readFileSync(path.join(DIR,'driver.js'),'utf8');
    else if(u.pathname==='/only')body=JSON.stringify(only);
    else{res.writeHead(404);return res.end();}
    res.writeHead(200,{'content-type':type});return res.end(body);
  }
  const chunks=[];req.on('data',c=>chunks.push(c));req.on('end',()=>{
    const buf=Buffer.concat(chunks);
    if(u.pathname==='/log'){console.log(buf.toString());res.end('ok');return;}
    if(u.pathname==='/done'){console.log('FIM');res.end('ok');done=true;setTimeout(()=>process.exit(0),200);return;}
    const name=u.searchParams.get('name'),meta=u.searchParams.get('meta');
    fs.writeFileSync(path.join(RAW,name+'.f32'),buf);fs.writeFileSync(path.join(RAW,name+'.json'),meta);
    console.log('gravado',name,(buf.length/8/48000).toFixed(2)+' s');res.end('ok');
  });
});
srv.listen(port,()=>console.log('servidor em http://127.0.0.1:'+port));
setTimeout(()=>{if(!done){console.log('TEMPO ESGOTADO');process.exit(1);}},+process.env.TIMEOUT||4000000);
