#!/usr/bin/env python3
"""Fotografa a tela de título de cada jogo (sem botões) para o salão: python3 cartazes.py [id ...]. Rodar quando a arte de um menu mudar."""
import sys,io,functools,threading,http.server,pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
raiz=pathlib.Path(__file__).parent;ids=sys.argv[1:] or ['pinball','vidraca','cinturao','rastro','vortice','ceu-do-rio','pulso','disco','alunar']
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(raiz)));threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for j in ids:
        g=b.new_page(viewport={'width':1600,'height':900});g.goto(f'http://127.0.0.1:{sv.server_port}/jogos/{j}/index.html?teste');g.wait_for_function('window.Neon&&Neon.g');g.wait_for_timeout(300)
        g.evaluate('Neon.passo(260);Neon.quadro();document.querySelectorAll(".tela").forEach(e=>e.style.display="none")')
        Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((1280,720),Image.LANCZOS).save(raiz/'cartazes'/f'{j}.webp',quality=84,method=6);print(j);g.close()
    b.close()
