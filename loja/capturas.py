# Capturas da ficha (1080 x 1920) nos dois idiomas, com uma partida Clássica encenada pelas regras do jogo.
import asyncio,os,http.server,threading,functools
from playwright.async_api import async_playwright
D=os.path.dirname(os.path.abspath(__file__))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',8978),functools.partial(H,directory=D+'/../www')); threading.Thread(target=s.serve_forever,daemon=True).start()
CENA='''([modo,lv,n])=>{ CFG.mode=modo; CFG.pw=true; newGame("solo",{lvl:lv,n1:"Marina",n2:BOTS[lv].n}); G.me.ships=randomFleet(M()); G.me.ready=true; G.phase="battle"; G.turn="me"; G.left=3; G.t0=Date.now()-312000; G.rounds=n/3|0; G.lvl=lv;
 for(let i=0;i<n;i++){ let a=botChoose(M(),"dificil",{...G.me,pw:{}}); if(i===8) a={a:"sonar",r:3,c:3}; learn(M(),G.me,resolve(M(),G.op,a)); a=botChoose(M(),"normal",{...G.op,pw:{}}); if(i<n*.7) learn(M(),G.op,resolve(M(),G.me,a)); } G.phase="battle"; openBattle(); }'''
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
    for l,t in [('pt-BR','pt'),('en-US','en')]:
        c=await b.new_context(viewport={'width':412,'height':732},device_scale_factor=2.6215,locale=l,has_touch=True,is_mobile=True); g=await c.new_page(); await g.goto('http://localhost:8978/'); await g.fill('#name','Marina'); await g.evaluate('document.activeElement.blur()'); await g.wait_for_timeout(1500)
        f=lambda n: g.screenshot(path=f'{D}/capturas/{t}-{n}.png',clip={'x':0,'y':0,'width':411.95,'height':732})
        await f('1-inicio')
        await g.evaluate(CENA,['rapida','dificil',26]); await g.wait_for_timeout(700)
        for k in range(9):
            if await g.evaluate("G.phase")!="battle": await g.evaluate(CENA,['rapida','dificil',18])
        await g.evaluate("(()=>{const a=botChoose(M(),'dificil',{...G.me,pw:{}}); setAim({r:a.r,c:a.c})})()"); await g.wait_for_timeout(300); await f('2-batalha')
        await g.evaluate("(()=>{const o=occ(G.op.ships), k=Object.keys(o).find(k=>!G.me.shots[k]); const [r,c]=unkey(k); setAim({r,c}); fire();})()"); await g.wait_for_timeout(1080); await f('3-explosao')
        await g.evaluate("(()=>{wipe(); CFG.mode='classica'; newGame('solo',{lvl:'normal',n1:'Marina',n2:BOTS.normal.n}); G.me.ships=randomFleet(M()); plc.snap.ships=G.me.ships; P.sel=-1; placeUI();})()"); await g.wait_for_timeout(500); await f('4-frota')
        await g.evaluate(CENA,['classica','normal',60]); await g.wait_for_timeout(900); await f('5-classica')
        await g.evaluate("(()=>{store.set('bn2-recordes',{run:3,games:19,wins:12,best:{'rapida||normal':44,'rapida|p|dificil':37,'classica||facil':121},medals:['primeira','trinca','olho','relampago','longa','serie','amigos']}); medals();})()"); await g.wait_for_timeout(300); await f('6-medalhas'); await c.close()
    await b.close()
asyncio.run(main())

import subprocess,glob
for f in glob.glob(D+'/capturas/*.png'): subprocess.run(['convert',f,'-resize','1080x1920!','-alpha','off',f],check=True)
