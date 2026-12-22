const {T,trace}=require('./lab.js');
const piso={type:'tijolos',x:480,y:628,len:960};
function run(fixed,goals,steps=400,probe){const L={fixed:[piso,...fixed],goals:goals||[]};const s=T.createSim(L,[]);for(let i=0;i<steps;i++){s.step(); if(s.st.won)break;} return s;}
const K=(s,k)=>s.bodies().filter(b=>s.metaOf(b).kind===k);
let s;
s=run([{type:'tenis',x:100,y:300},{type:'portal',x:100,y:450},{type:'portal',x:600,y:200,angle:0},{type:'cesta',id:'c',x:800,y:584}],[{type:'cesta',id:'c'}],400);
console.log('portal: tênis em', K(s,'tenis').map(b=>b.position.x.toFixed(0)+','+b.position.y.toFixed(0)), 'eventos portal ok?', s.st.won);
s=run([{type:'boliche',x:300,y:400},{type:'botao',x:300,y:600},{type:'lampada',x:500,y:500},{type:'ventilador',x:100,y:300,botao:true},{type:'balao',x:150,y:330}],[{type:'acender'}],200);
console.log('botão: energia', s.st.power, 'venceu', s.st.won);
s=run([{type:'tenis',x:200,y:300},{type:'mola',x:200,y:596}],[],80); console.log('mola: tênis y', K(s,'tenis')[0].position.y.toFixed(0));
s=run([{type:'tenis',x:200,y:300},{type:'bumper',x:205,y:500}],[],60); console.log('bumper: tênis', K(s,'tenis')[0].position.x.toFixed(0), K(s,'tenis')[0].position.y.toFixed(0));
s=run([{type:'boliche',x:100,y:300},{type:'rampa_longa',x:250,y:450,angle:20},{type:'vidro',x:500,y:560}],[{type:'quebrar'}],300); console.log('vidro com boliche quebrou:', s.st.won);
s=run([{type:'tenis',x:100,y:300},{type:'rampa_longa',x:250,y:450,angle:20},{type:'vidro',x:500,y:560}],[{type:'quebrar'}],300); console.log('vidro com tênis quebrou (deve ser false):', s.st.won);
s=run([{type:'ovo',x:200,y:100}],[],200); console.log('ovo caindo no chão quebrou:', s.st.eggs.size>0);
s=run([{type:'ovo',x:200,y:100},{type:'almofada',x:200,y:600}],[],200); console.log('ovo na almofada inteiro:', s.st.eggs.size===0);
s=run([{type:'boliche',x:200,y:100},{type:'dinamite',x:200,y:598},{type:'dinamite',x:300,y:598},{type:'caixa',x:420,y:596},{type:'vidro',x:250,y:450}],[],150); console.log('dinamite: caixa x', K(s,'caixa')[0]&&K(s,'caixa')[0].position.x.toFixed(0), 'dinamites restantes', K(s,'dinamite').length, 'vidro quebrado', s.st.glass.size);
s=run([{type:'tenis',x:200,y:300},{type:'foguete',x:200,y:593}],[],120); console.log('foguete y', K(s,'foguete')[0]&&K(s,'foguete')[0].position.y.toFixed(0));
s=run([{type:'pendulo',x:300,y:200,angle:-80},{type:'tesoura',x:300,y:330,angle:0},{type:'tenis',x:280,y:200}],[],200); console.log('pêndulo: bola em', K(s,'ferro')[0].position.x.toFixed(0),K(s,'ferro')[0].position.y.toFixed(0), 'cordas', s.constraints().filter(c=>c.plugin&&c.plugin.corda).length);
s=run([{type:'balao_preso',x:500,y:600},{type:'tesoura',x:470,y:540,angle:0},{type:'tenis',x:450,y:300}],[],200); console.log('balão preso: balão y', K(s,'balao')[0]&&K(s,'balao')[0].position.y.toFixed(0), 'cordas', s.constraints().filter(c=>c.plugin&&c.plugin.corda).length);
s=run([{type:'ferro',x:300,y:598},{type:'ima',x:550,y:598}],[],200); console.log('ímã: ferro x', K(s,'ferro')[0].position.x.toFixed(0));
s=run([{type:'pena',x:500,y:300},{type:'aspirador',x:300,y:300}],[],200); console.log('aspirador: pena x', K(s,'pena')[0].position.x.toFixed(0), K(s,'pena')[0].position.y.toFixed(0));
s=run([{type:'tenis',x:300,y:300},{type:'roda',x:320,y:540}],[],150); console.log('roda: tênis', K(s,'tenis')[0].position.x.toFixed(0), K(s,'tenis')[0].position.y.toFixed(0));
s=run([{type:'caixa',x:400,y:560},{type:'elevador',x:400,y:600}],[],150); console.log('elevador: caixa y', K(s,'caixa')[0].position.y.toFixed(0), 'elev y', K(s,'elevador')[0].position.y.toFixed(0));
s=run([{type:'tenis',x:200,y:100},{type:'estrela',id:'e',x:200,y:300}],[{type:'estrelas'}],100); console.log('estrela coletada:', s.st.won);
s=run([{type:'ferro',x:255,y:300},{type:'tenis',x:410,y:570},{type:'alavanca',x:250,y:575,angle:15}],[],200); console.log('catapulta: tênis', K(s,'tenis')[0]&&K(s,'tenis')[0].position.x.toFixed(0), 'pico?');
s=run([{type:'boliche',x:120,y:100},{type:'curva',x:180,y:550}],[],200); {const b=K(s,'boliche')[0]; console.log('curva: boliche', b?b.position.x.toFixed(0)+' '+b.position.y.toFixed(0):'saiu do palco (a curva jogou longe)');}
s=run([{type:'basquete',x:500,y:300},{type:'gol',id:'g',x:510,y:570}],[{type:'gol',id:'g'}],200); console.log('gol:', s.st.won);
s=run([{type:'praia',x:300,y:100},{type:'gude',x:400,y:100},{type:'bigorna',x:500,y:100},{type:'barril',x:600,y:100},{type:'balde',x:700,y:100},{type:'tabua',x:200,y:100},{type:'cano',x:480,y:400},{type:'gelo',x:800,y:400},{type:'alvo',id:'a',x:880,y:200},{type:'gangorra',x:300,y:576}],[],100); console.log('outras peças ok, corpos:', s.bodies().length);
