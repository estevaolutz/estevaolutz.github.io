# Joga no Chrome sem tela: partidas inteiras nos dois idiomas e tamanhos, anúncio falso, botão Voltar, salvar/retomar e dois aparelhos.
import asyncio,os,re,sys,http.server,threading,functools
from playwright.async_api import async_playwright
RAIZ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); CAP=os.environ.get('CAPTURAS',os.path.join(RAIZ,'tests/capturas')); os.makedirs(CAP,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8977),functools.partial(H,directory=os.path.join(RAIZ,'www'))); threading.Thread(target=srv.serve_forever,daemon=True).start()
U='http://localhost:8977/'; FALHAS=[]
PT=re.compile(r"[ãõçáéíóúâêô]|\b(navio|navios|frota|tiros?|partida|vez|você|jogar|voltar|sair|água|rodada|vitória|esperando|aparelhos?|mar)\b",re.I)
def ok(c,m):
    print(('ok   ' if c else 'FALHA ')+m)
    if not c: FALHAS.append(m)
AD='''window.__ads=[];window.__AdFalso={h:{},requestConsentInfo:async()=>({status:"NOT_REQUIRED",canRequestAds:true,privacyOptionsRequirementStatus:"REQUIRED"}),showConsentForm:async()=>({canRequestAds:true}),initialize:async()=>{},addListener(e,f){this.h[e]=f},prepareInterstitial:async()=>{},showPrivacyOptionsForm:async()=>{},showInterstitial:async function(){__ads.push(Date.now()); setTimeout(()=>this.h[window.__adErro?"interstitialAdFailedToShow":"interstitialAdDismissed"](),60)}};'''
async def ctx(b,w,h,l,ad=True,extra=''):
    c=await b.new_context(viewport={'width':w,'height':h},locale=l,has_touch=True,is_mobile=True,device_scale_factor=2)
    p=await c.new_page(); p.erros=[]; p.on('pageerror',lambda e:p.erros.append(str(e))); 
    if ad: await p.add_init_script(AD)
    if extra: await p.add_init_script(extra)
    await p.goto(U); await p.wait_for_timeout(900); return c,p
async def texto(p): return await p.evaluate("document.body.innerText")
async def cabe(p,n):
    v=await p.evaluate('''()=>{const o=[];document.querySelectorAll(".screen.on button,.screen.on h2,.sheet:not([hidden]) button").forEach(e=>{const r=e.getBoundingClientRect(); if(r.width&&(e.scrollWidth>e.clientWidth+1||r.right>innerWidth+1||r.left<-1)) o.push(e.id+"|"+e.textContent.slice(0,30))}); return o}''')
    ok(not v,f'{n}: nenhum botão ou título estoura {v or ""}')
async def fim(p,ganha=True):  # termina a partida pelas próprias regras, sem esperar as animações
    await p.evaluate('''g=>{ const s=g?["me","op"]:["op","me"]; for(const sh of G[s[1]].ships) for(const [r,c] of cellsOf(sh)){ if(G[s[1]].rec[key(r,c)]) continue; const x=resolve(M(),G[s[1]],{a:"shot",r,c}); learn(M(),G[s[0]],x); if(resOver(x)){ G.phase="end"; G.winner=s[0]; g?G.wins++:G.losses++; G.t1=Date.now(); } } wipe(); snapAll(); idle(); }''',ganha)
    await p.wait_for_timeout(1300 if ganha else 3000)
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-features=WebRtcHideLocalIpsWithMdns'])
    for l,w,h in [('en-US',390,844),('pt-BR',390,844),('en-US',844,390),('en-US',360,640),('en-US',1280,800)]:
        n=f'{l[:2]}-{w}x{h}'; c,p=await ctx(b,w,h,l); en=l[:2]=='en'
        t=await texto(p); ok(('Navy' in t)==en,n+': idioma do aparelho'); await cabe(p,n+' início'); await p.screenshot(path=f'{CAP}/{n}-1-inicio.png')
        if en: ok(not PT.search(t),n+f': início sem português {PT.findall(t)[:5]}')
        for bt,nome in [('#b-help','ajuda'),('#b-medals','medalhas'),('#b-cfg','ajustes')]:
            await p.click(bt); await p.wait_for_timeout(150); t=await texto(p)
            if en: t2=t.replace('Português',''); ok(not PT.search(t2),n+f': {nome} sem português {PT.findall(t2)[:5]}')
            await p.screenshot(path=f'{CAP}/{n}-{nome}.png'); await cabe(p,n+' '+nome); await p.evaluate("APP.voltar()"); ok(await p.is_hidden('#sheet'),n+f': Voltar fecha {nome}')
        await p.click('#pw'); await p.evaluate("document.querySelector('[data-l=normal]').click()"); await p.wait_for_timeout(500); await cabe(p,n+' posicionar'); await p.screenshot(path=f'{CAP}/{n}-2-posicionar.png')
        await p.click('#b-rand'); await p.click('#b-ready'); await p.wait_for_timeout(700)
        vistos=[]
        for i in range(4):
            await p.wait_for_function("canAim()",timeout=60000)
            if i==1: await p.evaluate("setTool('sonar')"); vistos.append(await p.inner_text('#t-sub'))
            await p.evaluate("(()=>{const a=botChoose(M(),'normal',{...G.me,pw:{}}); setAim({r:a.r,c:a.c})})()"); await p.click('#b-fire'); await p.wait_for_timeout(1300); vistos.append(await p.inner_text('#t-sub'))
        await p.wait_for_function("canAim()",timeout=60000); vistos.append(await p.inner_text('#t-sub')); await cabe(p,n+' batalha'); await p.screenshot(path=f'{CAP}/{n}-3-batalha.png')
        if en: ok(not PT.search(' '.join(vistos)+await texto(p)),n+f': batalha sem português {[v for v in vistos if PT.search(v)]}')
        # guardar e retomar pelo botão Voltar
        await p.evaluate("APP.voltar()"); await p.wait_for_timeout(100); ok(await p.is_visible('#sheet'),n+': Voltar na batalha pergunta antes de sair')
        await p.locator('#sheet-in .btn').nth(1).click(); ok(await p.is_visible('#resume'),n+': partida guardada'); await p.click('#resume'); await p.wait_for_timeout(500); ok(await p.is_visible('#s-battle'),n+': partida retomada')
        await fim(p,w!=360); t=await p.inner_text('#sheet-in'); await cabe(p,n+' resultado'); await p.screenshot(path=f'{CAP}/{n}-4-resultado.png')
        if en: ok(not PT.search(t),n+f': resultado sem português {PT.findall(t)[:5]}')
        await p.locator('#sheet-in .btn').nth(0).click(); await p.wait_for_timeout(300); ok(await p.is_visible('#s-place') and await p.evaluate("__ads.length")==0,n+': jogar de novo, sem anúncio na 1ª partida')
        ok(not p.erros,n+f': sem erro de script {p.erros[:2]}'); await c.close()
    # anúncios: ritmo, falha e nunca durante a partida
    c,p=await ctx(b,390,844,'pt-BR'); await p.evaluate("document.querySelector('[data-l=facil]').click()"); linha=[]
    for i in range(1,7):
        await p.click('#b-rand'); await p.click('#b-ready'); await p.wait_for_timeout(300); a=await p.evaluate("__ads.length"); await fim(p)
        ok(await p.evaluate("__ads.length")==a,f'partida {i}: nada durante o jogo nem sobre o resultado')
        if i==5: await p.evaluate("(()=>{const s=JSON.parse(localStorage['bn2-anuncios']); s.em=0; localStorage['bn2-anuncios']=JSON.stringify(s); window.__adErro=1})()")
        await p.locator('#sheet-in .btn').nth(0).click(); await p.wait_for_timeout(500); linha.append(await p.evaluate("__ads.length")); ok(await p.is_visible('#s-place'),f'partida {i}: o jogo segue')
    ok(linha==[0,0,1,1,2,2],f'ritmo dos anúncios por partida {linha} (esperado 0,0,1,1,2,2; na 5ª o relógio foi adiantado e o anúncio falha)')
    ok(not p.erros,f'anúncios: sem erro {p.erros[:2]}'); await c.close()
    c,p=await ctx(b,390,844,'pt-BR'); await p.click('#b-cfg'); await p.click('[data-lang=en]'); await p.wait_for_timeout(1000); ok('Navy' in await texto(p),'troca de idioma nos Ajustes'); await p.reload(); await p.wait_for_timeout(500); ok('Navy' in await texto(p),'idioma guardado'); await c.close()
    # dois no mesmo aparelho
    c,p=await ctx(b,390,844,'en-US'); await p.fill('#name','Ana'); await p.fill('#name2','Bob'); await p.click('#b-local'); await p.click('#b-rand'); await p.click('#b-ready'); t=await p.inner_text('#curtain'); ok('Bob' in t and not PT.search(t),'dois jogadores: cortina '+repr(t[:70])); await p.click('#cur-ok'); await p.click('#b-rand'); await p.click('#b-ready'); await p.click('#cur-ok'); await p.wait_for_timeout(300)
    for i in range(3):
        await p.wait_for_function("canAim()",timeout=30000); await p.evaluate(f"setAim({{r:{i*2},c:{i}}})"); await p.click('#b-fire'); await p.wait_for_timeout(300)
    await p.wait_for_selector('#curtain:not([hidden])',timeout=30000); t=await p.inner_text('#curtain'); ok('Bob' in t and not PT.search(t),'dois jogadores: troca '+repr(t[:90])); await c.close()
    # dois aparelhos, com servidor de sinalização local (PEER=porta)
    if os.environ.get('PEER'):
        X="addEventListener('DOMContentLoaded',()=>{const O=window.Peer; window.Peer=function(a,b){const o={host:'localhost',port:%s,path:'/',secure:false,debug:0}; return typeof a==='string'?new O(a,o):new O(o)}})"%os.environ['PEER']
        c1,p1=await ctx(b,390,844,'en-US',extra=X); c2,p2=await ctx(b,390,844,'pt-BR',extra=X); await p1.fill('#name','Ana'); await p2.fill('#name','Beto'); await p1.click('#b-create'); await p1.wait_for_selector('#s-lobby.on',timeout=15000); cod=await p1.inner_text('#room'); await p1.screenshot(path=f'{CAP}/sala.png'); await p2.fill('#code',cod); await p2.click('#b-join')
        await p1.wait_for_selector('#s-place.on',timeout=20000); await p2.wait_for_selector('#s-place.on',timeout=20000); ok(True,'dois aparelhos: entraram na sala '+cod)
        for q in(p1,p2): await q.click('#b-rand'); await q.click('#b-ready')
        await p1.wait_for_selector('#s-battle.on',timeout=10000); vez=[p1,p2]
        for k in range(6):
            q=vez[k//3]; await q.wait_for_function("canAim()",timeout=40000); await q.evaluate(f"setAim({{r:{k},c:{k%5}}})"); await q.click('#b-fire'); await q.wait_for_timeout(200)
        await p1.wait_for_function("canAim()",timeout=40000); ok(await p1.evaluate("Object.keys(G.me.rec).length")==3 and await p2.evaluate("Object.keys(G.me.rec).length")==3,'dois aparelhos: 6 tiros chegaram dos dois lados')
        await p2.evaluate("NET.conn.close()"); await p2.wait_for_timeout(500); await p1.wait_for_function("NET.up",timeout=30000); await p2.wait_for_function("NET.up",timeout=30000); ok(True,'dois aparelhos: reconecta depois de cair'); ok(not p1.erros and not p2.erros,f'dois aparelhos: sem erro {p1.erros+p2.erros}'); await c1.close(); await c2.close()
    await b.close()
asyncio.run(main()); print('FALHAS:',FALHAS or 0); sys.exit(bool(FALHAS))
