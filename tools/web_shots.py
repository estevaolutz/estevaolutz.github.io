#!/usr/bin/env python3
"""Capturas de referência do jogo WEB (tools/original_index.html) para comparar com o Godot.
Uso: python3 tools/web_shots.py [pasta_saida] [cena...]   (precisa de playwright + chromium)
O tempo e o Math.random ficam determinísticos; cada cena é a mesma de tools/tests.gd (main.gd --test=CENA)."""
import sys, os
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/cmp'
NAMES = sys.argv[2:]
INIT = """
let __seed=12345;Math.random=function(){__seed=(__seed*16807)%2147483647;return (__seed-1)/2147483646};
let __t=0;performance.now=()=>__t;let __raf=[];window.requestAnimationFrame=f=>{__raf.push(f);return 1};
window.__step=(n)=>{for(let i=0;i<n;i++){__t+=1000/60;const q=__raf;__raf=[];q.forEach(f=>f(__t))}};
window.__key=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}));
"""
NM = ["Anel de Partida","Vale dos Loopings","Serpente de Neon","Espiral do Abismo","Caos Total"]
# cena: (pista, prepara(js), quadros, js antes de cada bloco)
UI = {
 'select':  "document.querySelector('[data-go=select]').click()",
 'help':    "document.querySelector('[data-go=help]').click()",
 'ctl':     "document.querySelector('[data-go=ctl]').click()",
 'builder': "document.querySelector('[data-go=select]').click();document.querySelectorAll('#tl .tc')[1].click();document.getElementById('editSel').click()",
 'builder0':"document.querySelector('[data-go=builder]').click()",
}
SCENES = {
 'menu':    None,
 'pause':   (0, "", 200),
 'results': (2, "__cf.race.time=1;__cf.race.racers.forEach(r=>{r.fin=1;r.ft=100+r.id;__cf.race.order.push(r)});__cf.race.end=0.5", 2),
 'largada': (0, "", 140),
 'reta':    (0, "__key('KeyW',1)", 600),
 'loop':    (1, "__key('KeyW',1);const h=__cf.race.racers.find(r=>r.human);h.s=__cf.race.T.pieceS[__presets[1].indexOf('loopG')]-60;h.lap=0;h.v=90;__cf.race.time=0.5", 150),
 'tubo':    (2, "__key('KeyW',1);const h=__cf.race.racers.find(r=>r.human);h.s=__cf.race.T.pieceS[__presets[2].indexOf('tubo')]-30;h.lap=0;h.v=80;__cf.race.time=0.5", 90),
 'cockpit': (0, "__key('KeyW',1);__cf.cfg.cock=[1,0]", 400),
 'espiral': (3, "__key('KeyW',1);const h=__cf.race.racers.find(r=>r.human);h.s=__cf.race.T.pieceS[__presets[3].indexOf('espiralS')]+60;h.lap=0;h.v=80;__cf.race.time=0.5", 120),
}
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, js in UI.items():
        if NAMES and name not in NAMES: continue
        pg = b.new_page(viewport={'width': 1600, 'height': 900}); pg.add_init_script(INIT)
        pg.goto('file://' + os.path.join(HERE, 'original_index.html')); pg.wait_for_timeout(1500)
        pg.evaluate("__step(30)"); pg.evaluate("(()=>{" + js + "})()"); pg.evaluate("__step(60)"); pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT, 'web_' + name + '.png')); pg.close()
    for name, sc in SCENES.items():
        if NAMES and name not in NAMES: continue
        pg = b.new_page(viewport={'width': 1600, 'height': 900})
        pg.add_init_script(INIT)
        pg.goto('file://' + os.path.join(HERE, 'original_index.html'))
        pg.wait_for_timeout(1500)
        if sc is None:
            pg.evaluate("__step(240)")
        else:
            tr, js, frames = sc
            pg.evaluate("__cf.cfg.players=1;__cf.cfg.gm='race';__cf.cfg.ai=5;__cf.cfg.cock=[0,0];__cf.startRace({name:%r,pieces:__presets[%d]},{from:'select'})" % (NM[tr], tr))
            if js: pg.evaluate("(()=>{" + js + "})()")
            pg.evaluate("__step(%d)" % frames)
            if name == 'pause': pg.evaluate("__key('Escape',1)"); pg.evaluate("__step(2)")
        pg.screenshot(path=os.path.join(OUT, 'web_' + name + '.png'))
        pg.close()
    b.close()
