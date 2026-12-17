#!/usr/bin/env python3
"""Miniaturas das obras de mãos/corpo (dez/2026).

A câmera falsa do Chrome não tem ninguém na frente, então as obras de câmera saíam vazias.
Aqui o MediaPipe (vision_bundle.mjs) é trocado por tools/maos-sinteticas.mjs, que devolve um
corpo e duas mãos que se mexem sozinhos; a obra reage como se alguém estivesse tocando.

    python3 -m http.server 8765 &
    python3 tools/miniaturas_maos.py --so cordas-de-luz,tinta-viva [--fotos 4]

Tira várias fotos de cada obra (miniaturas/_candidatas/<id>-N.png) e grava a mais rica em
detalhe como miniaturas/<id>.webp (480×270). Depois: python3 tools/projetos.py.
"""
import argparse, asyncio, io, json, os, re, subprocess
from PIL import Image, ImageStat, ImageFilter, ImageChops

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
STUB = open(os.path.join(RAIZ, 'tools', 'maos-sinteticas.mjs'), encoding='utf-8').read()


LIMPA = """document.querySelectorAll('body *').forEach(e => {
  if (!['CANVAS', 'VIDEO'].includes(e.tagName) && !e.querySelector('canvas,video')) e.style.setProperty('visibility', 'hidden', 'important');
});
const h = document.getElementById('cHud'); if (h && h.checked) { h.checked = false; h.dispatchEvent(new Event('change', { bubbles: true })); }"""


def riqueza(im):
    p = im.resize((320, 180)).convert('L')
    return sum(ImageStat.Stat(p).stddev) + 2 * ImageStat.Stat(p.filter(ImageFilter.FIND_EDGES)).mean[0]


async def principal():
    ap = argparse.ArgumentParser()
    ap.add_argument('--so', required=True)
    ap.add_argument('--base', default='http://localhost:8765/')
    ap.add_argument('--fotos', type=int, default=5)
    ap.add_argument('--espera', type=float, default=6)
    ap.add_argument('--js', default='', help='JS a rodar depois do toque (ex.: ligar a câmera)')
    ap.add_argument('--cfg', default='', help='posição das mãos, JSON: {"d":[x,y],"e":[x,y],"amp":[ax,ay]}')
    ap.add_argument('--exposicao', type=int, default=0, help='junta N quadros (o mais claro de cada pixel), como foto de longa exposição')
    ap.add_argument('--recorte', action='store_true', help='fotografa só o miolo 960×540 (tira as barras laterais e de baixo)')
    ap.add_argument('--com-textos', action='store_true', help='não esconde os textos e painéis por cima da obra')
    a = ap.parse_args()
    from playwright.async_api import async_playwright
    D = {p['id']: p for p in json.load(open(os.path.join(RAIZ, 'projetos.json'), encoding='utf-8'))['projetos']}
    cand = os.path.join(RAIZ, 'miniaturas', '_candidatas')
    os.makedirs(cand, exist_ok=True)
    preto = '/tmp/camera-preta.y4m'
    if not os.path.exists(preto):
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=black:s=640x480:r=15',
                        '-t', '2', '-pix_fmt', 'yuv420p', preto], check=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
                                          '--use-file-for-fake-video-capture=' + preto, '--autoplay-policy=no-user-gesture-required',
                                          '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 720})

        async def rota(route):
            url = route.request.url
            if 'vision_bundle' in url:
                return await route.fulfill(body=STUB, content_type='text/javascript', headers={'Access-Control-Allow-Origin': '*'})
            if 'fonts.g' in url or 'mediapipe-models' in url:
                return await route.abort()
            await route.continue_()
        await ctx.route(re.compile(r'^https://'), rota)
        if a.cfg:
            await ctx.add_init_script('globalThis.MAOS_CFG = ' + a.cfg + ';')
        for pid in a.so.split(','):
            pr = D[pid]
            pg = await ctx.new_page()
            await pg.goto(a.base + pr['href'], wait_until='load', timeout=40000)
            await pg.wait_for_timeout(1500)
            await pg.mouse.click(640, 360)
            if a.js:
                await pg.wait_for_timeout(800)
                try:
                    await pg.evaluate(a.js)
                except Exception as e:
                    print(pid, 'js:', e)
            await pg.wait_for_timeout(a.espera * 1000)
            if not a.com_textos:   # só a imagem da obra: esconde tudo o que não é canvas/vídeo nem contém um
                await pg.evaluate(LIMPA)
            melhor = None
            for n in range(a.fotos):
                im = Image.open(io.BytesIO(await pg.screenshot(type='png'))).convert('RGB')
                for _ in range(a.exposicao - 1):   # longa exposição: soma os quadros seguintes pelo mais claro
                    await pg.wait_for_timeout(350)
                    im = ImageChops.lighter(im, Image.open(io.BytesIO(await pg.screenshot(type='png'))).convert('RGB'))
                if a.recorte:
                    im = im.crop((160, 30, 1120, 570))
                im.save(os.path.join(cand, '%s-%d.png' % (pid, n)))
                r = riqueza(im)
                if not melhor or r > melhor[0]:
                    melhor = (r, im, n)
                await pg.wait_for_timeout(1700)
            melhor[1].resize((480, 270), Image.LANCZOS).save(os.path.join(RAIZ, 'miniaturas', pid + '.webp'), 'WEBP', quality=72, method=6)
            print(pid, 'foto', melhor[2], 'riqueza %.1f' % melhor[0])
            await pg.close()
        await b.close()


if __name__ == '__main__':
    asyncio.run(principal())
