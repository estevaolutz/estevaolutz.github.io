const ALLPATS=['leque','rajada','mergulho','espiral','enxame','anel','raio','parede','orbes','minas','rochas','trirraio'];
function rngOf(seed){let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
function hslHex(h,s,l){h=((h%360)+360)%360;s/=100;l/=100;const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1));};
  return '#'+[f(0),f(8),f(4)].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');}
const BNOMES=['Carcará','Basilisco','Quimera','Mantícora','Kraken','Grifo','Golias','Ciclope','Fênix','Escaravelho','Sentinela','Tritão','Ouroboros','Gárgula','Nautilus','Ceifador'];
const BEPI=['do Vazio','da Aurora','de Cobalto','das Cinzas','do Eclipse','da Tempestade','de Obsidiana','do Abismo','de Plasma','das Marés','do Zênite','de Quartzo','da Nebulosa','do Inverno','de Ferro-Rubro','do Último Sol'];
const BCACHE={};
function genBoss(k){
  const R=rngOf(k*2654435761+12345),rr=(a,b)=>a+R()*(b-a),pick=a=>a[R()*a.length|0],j=k-7,Mx=a=>a.map(([x,y])=>[-x,y]);
  // nome único: 16 nomes × 16 complementos (as 256 primeiras combinações não se repetem)
  const nome=BNOMES[j%16]+' '+BEPI[(j%16+5*Math.floor(j/16))%16];
  const hue=(k*137.508+40)%360,col=hslHex(hue,100,62),col2=hslHex(hue+150+rr(-25,25),100,72);
  // casco: meia silhueta sorteada e espelhada
  const n=4+(R()*3|0),half=[],w0=rr(0.25,0.45),bu=rr(0.2,0.45),pk=rr(0.3,0.7);for(let i=0;i<n;i++){const u=i/(n-1);half.push([(w0+bu*Math.sin(Math.PI*Math.min(1,u/pk/2+(u>pk?(u-pk)/(1-pk)/2:0)))+rr(-0.06,0.06))*(i===0?0.6:1),-0.82+1.6*u+rr(-0.05,0.05)]);}
  const top=[0,rr(-1,-0.82)],tip=[0,rr(0.75,1.05)],body=[top,...half,tip,...Mx(half).reverse()];
  const sh=[body,body.map(([x,y])=>[x*0.5,y*0.5+0.04])],guns=[];
  const mid=half[Math.floor(n/2)],wx=mid[0],my=mid[1],ws=pick(['flecha','delta','dupla','pods','garras','lâminas']);
  if(ws==='flecha'){const w=[[wx,my-0.15],[wx+rr(0.5,0.75),my+rr(0.1,0.4)],[wx+rr(0.35,0.5),my+rr(0.45,0.6)],[wx,my+0.2]];sh.push(w,Mx(w));guns.push(w[2]);}
  else if(ws==='delta'){const w=[[wx,my-0.35],[wx+rr(0.6,0.8),my+0.3],[wx,my+0.3]];sh.push(w,Mx(w),[[wx,my],[wx+0.4,my+0.3]],Mx([[wx,my],[wx+0.4,my+0.3]]));guns.push([w[1][0]-0.08,w[1][1]]);}
  else if(ws==='dupla'){for(const dy of[-0.3,0.2]){const w=[[wx,my+dy],[wx+rr(0.45,0.7),my+dy+0.12],[wx,my+dy+0.22]];sh.push(w,Mx(w));}guns.push([wx+0.4,my+0.34]);}
  else if(ws==='pods'){const px=wx+rr(0.3,0.5),py=my+rr(-0.1,0.2),w=[[px-0.1,py-0.25],[px+0.1,py-0.25],[px+0.1,py+0.25],[px-0.1,py+0.25]];sh.push(w,Mx(w),[[wx,py],[px-0.1,py]],[[-wx,py],[-px+0.1,py]],[[px-0.1,py],[px+0.1,py]],Mx([[px-0.1,py],[px+0.1,py]]));guns.push([px,py+0.3]);}
  else if(ws==='garras'){const w=[[wx,my],[wx+0.35,my+0.15],[wx+0.42,my+0.52],[wx+0.26,my+0.4],[wx+0.2,my+0.2]];sh.push(w,Mx(w));guns.push([wx+0.42,my+0.52]);}
  else{for(let i=0;i<3;i++){const w=[[wx,my-0.3+i*0.22],[wx+rr(0.35,0.6)-i*0.08,my-0.18+i*0.25],[wx,my-0.12+i*0.22]];sh.push(w,Mx(w));}guns.push([wx+0.3,my+0.4]);}
  guns.push([-guns[0][0],guns[0][1]]);
  sh.push([[0,top[1]+0.14],[0,tip[1]-0.28]]);                                                          // espinha
  for(let i=1;i<n-1;i++)if(R()<0.65){const[x,y]=half[i];sh.push([[x*0.58,y],[x*0.9,y]],[[-x*0.58,y],[-x*0.9,y]]);}  // placas
  if(R()<0.5)sh.push(...[-1,1].map(s=>[[s*half[1][0]*0.9,half[1][1]],[s*half[1][0]*0.9+s*0.12,half[1][1]-0.25]]));      // antenas
  // normaliza para caber no raio 1
  let mxx=0,myy=0;for(const p of sh)for(const[x,y]of p){mxx=Math.max(mxx,Math.abs(x));myy=Math.max(myy,Math.abs(y));}
  const sc=1/Math.max(mxx,myy,0.01),S2=a=>a.map(([x,y])=>[x*sc,y*sc]),shape=sh.map(S2),G=S2(guns);
  const deco=[],ne=pick([1,2,3]),ey=(half[0][1])*sc,ex=half[0][0]*sc*0.6;
  for(const x of ne===1?[0]:ne===2?[-ex,ex]:[-ex,0,ex])deco.push({t:'eng',x,y:x?ey:top[1]*sc+0.04,w:0.045,l:rr(0.8,1.4)});
  deco.push({t:'core',x:0,y:rr(-0.12,0.22)*sc,r:rr(0.09,0.14),f:pick(['dia','hex','circ','tri','star'])});
  for(const g of G)deco.push({t:'gun',x:g[0],y:g[1]});
  if(R()<0.45)deco.push({t:'ring',r:rr(1.02,1.2),n:pick([3,4,6,8]),sp:rr(0.4,1)*(R()<0.5?-1:1)});
  if(R()<0.4)deco.push({t:'tent',x:0,y:tip[1]*sc-0.04,l:rr(0.3,0.55),n:pick([1,2,3]),sp:0.2});
  const vis=pick(['eye','scan','eyes','nada']);
  if(vis==='eye')deco.push({t:'eye',x:0,y:rr(-0.45,-0.3),r:0.1});
  else if(vis==='eyes')for(const s of[-1,1])deco.push({t:'eye',x:s*0.18,y:rr(-0.4,-0.3),r:0.065});
  else if(vis==='scan')deco.push({t:'scan',x:0,y:rr(-0.45,-0.3),w:0.18});
  deco.push({t:'lights',p:G.map(([x,y])=>[x,y-0.12])});
  const pool=ALLPATS.concat(['investida','serpentes']).sort(()=>R()-0.5),np=3+(R()<0.5?1:0),pats=pool.slice(0,np);
  const r=rr(140,175);
  return{nome,col,col2,shape,r,ry:r*Math.max(0.55,myy*sc*0.85),hp:Math.round(rr(65,90)),tr:Math.round(rr(-5,7)),pats,furia:pool[np],orbN:R()<0.25?3+(R()*3|0):0,mov:R()*6|0,deco,guns:G};
}
for(let k=7;k<=26;k++){const b=genBoss(k);console.log(JSON.stringify(Object.assign({k},b)));}
for(const k of [100,257,1000]){const b=genBoss(k);console.log(JSON.stringify(Object.assign({k},b)));}
