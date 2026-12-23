#!/usr/bin/env python3
"""Testa um jogo: python3 testa.py <id> [--tam 1600x900] [--js 'código'] --foto saida.png
Abre com ?teste (relógio parado). O código roda na página; use Neon.comeca(), Neon.passo(n), Neon.j(0).bot={x:1,s:{X:1}}, Neon.quadro().
Pode repetir --js e --foto: executam em pares, na ordem. O valor devolvido por cada --js é impresso; erros da página também."""
import argparse,pathlib,functools,threading,http.server
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser();a.add_argument('id');a.add_argument('--tam',default='1600x900');a.add_argument('--js',action='append',default=[]);a.add_argument('--foto',action='append',default=[]);a.add_argument('--toque',action='store_true');o=a.parse_args()
raiz=pathlib.Path(__file__).parent
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(raiz)));threading.Thread(target=sv.serve_forever,daemon=True).start()
w,h=map(int,o.tam.split('x'))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);c=b.new_context(viewport={'width':w,'height':h},has_touch=o.toque);g=c.new_page()
    g.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    g.on('pageerror',lambda e:print('ERRO',e));g.on('console',lambda m:print('console',m.text) if m.type in('error','log') and 'ERR_FAILED' not in m.text else None)
    caminho='index.html' if o.id=='menu' else f'jogos/{o.id}/index.html'
    g.goto(f'http://127.0.0.1:{sv.server_port}/{caminho}?teste',wait_until='load');g.wait_for_function('!window.Neon||Neon.g||document.getElementById("maq")');g.wait_for_timeout(150)
    for i in range(max(len(o.js),len(o.foto))):
        if i<len(o.js):print('js',i,'=>',g.evaluate('async()=>{'+o.js[i]+'}'))
        if i<len(o.foto):
            g.evaluate('window.Neon&&Neon.def&&Neon.quadro()');g.screenshot(path=o.foto[i],type='jpeg' if o.foto[i].endswith('jpg') else 'png')
    b.close()
