#!/usr/bin/env python3
"""Fotografa cada projeto do projetos.json e grava miniaturas/<id>.webp (480×270).

Uso (na raiz do repositório, com um servidor local):
    python3 -m http.server 8765 &
    python3 tools/miniaturas.py [--so id1,id2] [--base http://localhost:8765/]

Precisa de: pip install playwright pillow && playwright install chromium
(ou --chrome /caminho/do/chrome). Cada página recebe o "toque para começar",
câmera e microfone falsos, e espera alguns segundos antes da foto.
Imagens quase lisas (página que não carregou) são descartadas: a página
inicial mostra uma capa de texto no lugar.

--npm: serve os scripts de CDN (jsdelivr, cdnjs, unpkg) a partir do registro
do npm — para máquinas onde esses CDNs estão bloqueados.
"""
import argparse, asyncio, io, json, os, re, subprocess, tarfile, urllib.request
from PIL import Image, ImageStat

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CACHE = os.path.join(os.path.expanduser('~'), '.cache', 'miniaturas-npm')

CDNJS = {  # nome no cdnjs -> (pacote npm, função versão)
    'three.js': ('three', lambda v: '0.%s.0' % v.lstrip('r')),
}


def npm_arquivo(pkg, ver, caminho):
    d = os.path.join(CACHE, pkg.replace('/', '__') + '@' + ver)
    if not os.path.isdir(d):
        os.makedirs(CACHE, exist_ok=True)
        meta = json.load(urllib.request.urlopen('https://registry.npmjs.org/%s/%s' % (pkg.replace('/', '%2f'), ver), timeout=30))
        dados = urllib.request.urlopen(meta['dist']['tarball'], timeout=120).read()
        with tarfile.open(fileobj=io.BytesIO(dados)) as t:
            t.extractall(d)
    base = os.path.join(d, 'package')
    caminho = caminho.lstrip('/')
    nome = os.path.basename(caminho)
    sem_min = nome.replace('.min.', '.')  # o npm às vezes só traz a versão não minificada
    for c in (caminho, 'dist/' + caminho, 'build/' + caminho, 'dist/' + nome, 'build/' + nome, nome,
              'dist/' + sem_min, sem_min):
        f = os.path.join(base, c)
        if os.path.isfile(f):
            return open(f, 'rb').read()
    return None


def resolver(url):
    m = re.match(r'https://(?:cdn\.jsdelivr\.net/npm|unpkg\.com)/((?:@[^/]+/)?[^@/]+)@([^/]+)/(.*)', url)
    if m:
        return npm_arquivo(m.group(1), m.group(2), m.group(3).split('?')[0])
    m = re.match(r'https://cdnjs\.cloudflare\.com/ajax/libs/([^/]+)/([^/]+)/(.*)', url)
    if m:
        nome, ver, cam = m.groups()
        pkg, fv = CDNJS.get(nome, (nome, lambda v: v))
        return npm_arquivo(pkg, fv(ver), cam)
    return None


TOQUE = """() => { const re = /^\\s*[▶►]?\\s*(come[cç]ar|entrar|iniciar|tocar|ligar|start|play|abrir|jogar|ouvir)\\b/i;
  const vis = e => { if (e.offsetParent === null || e.disabled) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.top >= 0 && r.left >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth; };
  const ok = e => vis(e) && e.children.length < 3 && re.test(e.textContent || '') && (e.textContent || '').trim().length < 40;
  const bt = [...document.querySelectorAll('button,[role=button],a,.btn')].find(ok) || [...document.querySelectorAll('div,span')].find(ok);
  if (bt) { const r = bt.getBoundingClientRect(); return [r.left + r.width/2, r.top + r.height/2]; }
  return [innerWidth/2, innerHeight/2]; }"""

# Preparo por projeto (id ou prefixo de id terminado em '*'):
#   toque: False = não clica no "toque para começar" (páginas de lista, onde o
#          clique no centro abriria outro projeto)
#   clica: seletores clicados depois do toque, em ordem (ex.: modo "Ver exemplo")
#   js: código rodado na página depois dos cliques (botões escondidos em painéis)
#   espera: segundos extras de espera (obras que nascem do preto devagar)
#   limiar: desvio mínimo para aceitar a foto (obras escuras por natureza)
# espera a partida carregar (SEQ) e pinta a partida inteira
PINTA = """() => new Promise(r => { let n = 0; const t = setInterval(() => {
  let ok = false; try { ok = SEQ.length > 0; } catch (e) {}
  if (ok || ++n > 80) { clearInterval(t); document.getElementById('bAll').click(); r(); } }, 250); })"""
PREPARO = {
    'conjecturas': {'toque': False},
    'conjecturas--*': {'espera': 18, 'limiar': 2},
    'xadrez-sonoro': {'toque': False, 'js': PINTA, 'espera': 6},
    'go-sonoro': {'toque': False, 'js': PINTA, 'espera': 6},
    'libras': {'toque': False},
}
EXEMPLO = {'clica': ['#kit-demo'], 'espera': 20}
for _id in ('camara-de-nuvens', 'grade', 'harpa-de-ar', 'interferencia', 'neurografico', 'voxel'):
    PREPARO[_id] = EXEMPLO
PREPARO['poeira-sonora'] = {'toque': False, 'clica': ['button[data-src=demo]'], 'espera': 12}
PREPARO['osciloscopio-harmonicos'] = {'toque': False, 'js': "document.querySelectorAll('.semproj').forEach(e=>e.style.display='none')", 'espera': 3}


def preparo(pid):
    if pid in PREPARO:
        return PREPARO[pid]
    for k, v in PREPARO.items():
        if k.endswith('*') and pid.startswith(k[:-1]):
            return v
    return {}


async def principal():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:8765/')
    ap.add_argument('--so', default='')
    ap.add_argument('--chrome', default=None)
    ap.add_argument('--npm', action='store_true')
    ap.add_argument('--espera', type=float, default=6)
    ap.add_argument('--paralelo', type=int, default=4)
    ap.add_argument('--pula', action='store_true', help='não refaz as que já existem')
    a = ap.parse_args()
    from playwright.async_api import async_playwright
    D = json.load(open(os.path.join(RAIZ, 'projetos.json'), encoding='utf-8'))
    so = set(filter(None, a.so.split(',')))
    saida = os.path.join(RAIZ, 'miniaturas')
    os.makedirs(saida, exist_ok=True)
    vistos, feitos, lisos = set(), 0, []
    async with async_playwright() as p:
        # câmera falsa preta: sem ela o Chrome mostra um desenho de teste verde
        # que aparece por trás das obras de câmera transparente
        args = ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
                '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader']
        preto = os.path.join(CACHE, 'camera-preta.y4m')
        if not os.path.exists(preto):
            os.makedirs(CACHE, exist_ok=True)
            try:
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=black:s=640x480:r=15',
                                '-t', '2', '-pix_fmt', 'yuv420p', preto], check=True)
            except Exception:
                preto = None
        if preto:
            args.append('--use-file-for-fake-video-capture=' + preto)
        b = await p.chromium.launch(executable_path=a.chrome, args=args)
        ctx = await b.new_context(viewport={'width': 1280, 'height': 720}, device_scale_factor=1)

        async def rota(route):
            url = route.request.url
            if 'fonts.g' in url:
                return await route.abort()
            if a.npm and re.match(r'https://(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com)/', url):
                try:
                    corpo = await asyncio.to_thread(resolver, url)
                except Exception:
                    corpo = None
                if corpo is None:
                    return await route.abort()
                tipo = 'text/javascript' if re.search(r'\.m?js(\?|$)|\+esm', url) else 'application/json' if '.json' in url else 'application/octet-stream'
                if url.endswith('.wasm'):
                    tipo = 'application/wasm'
                return await route.fulfill(body=corpo, content_type=tipo, headers={'Access-Control-Allow-Origin': '*'})
            await route.continue_()
        await ctx.route(re.compile(r'^https://'), rota)

        sem = asyncio.Semaphore(a.paralelo)

        async def foto(pr):
            nonlocal feitos
            async with sem:
                pg = await ctx.new_page()
                try:
                    await pg.goto(a.base + pr['href'], wait_until='load', timeout=40000)
                except Exception:
                    pass
                pp = preparo(pr['id'])
                await pg.wait_for_timeout(1500)
                if pp.get('toque', True):
                    try:
                        x, y = await pg.evaluate(TOQUE)
                        await pg.mouse.click(x, y)
                    except Exception:
                        pass
                for sel in pp.get('clica', []):
                    await pg.wait_for_timeout(800)
                    try:
                        await pg.click(sel, timeout=5000)
                    except Exception:
                        pass
                if pp.get('js'):
                    await pg.wait_for_timeout(1500)
                    try:
                        await pg.evaluate(pp['js'])
                    except Exception:
                        pass
                await pg.wait_for_timeout((a.espera + pp.get('espera', 0)) * 1000)
                try:
                    png = await pg.screenshot(type='png', timeout=15000)
                    im = Image.open(io.BytesIO(png)).convert('RGB')
                    desvio = sum(ImageStat.Stat(im.resize((64, 36))).stddev) / 3
                    f = os.path.join(saida, pr['id'] + '.webp')
                    if desvio < pp.get('limiar', 4):
                        lisos.append(pr['id'])
                        if os.path.exists(f):
                            os.remove(f)
                    else:
                        im.resize((480, 270), Image.LANCZOS).save(f, 'WEBP', quality=72, method=6)
                        feitos += 1
                except Exception as e:
                    lisos.append(pr['id'] + ' (' + type(e).__name__ + ')')
                await pg.close()
                print('.', end='', flush=True)

        tarefas = []
        for pr in D['projetos']:
            if pr['href'] in vistos or (so and pr['id'] not in so) or 'plugin' in pr['tecnica']:
                continue
            vistos.add(pr['href'])
            if a.pula and os.path.exists(os.path.join(saida, pr['id'] + '.webp')):
                continue
            tarefas.append(foto(pr))
        await asyncio.gather(*tarefas)
        await b.close()
    print('\n%d miniaturas; sem imagem: %s' % (feitos, ', '.join(lisos) or 'nenhuma'))


if __name__ == '__main__':
    asyncio.run(principal())
