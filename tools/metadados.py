#!/usr/bin/env python3
"""Metadados de compartilhamento de todas as páginas do site (dez/2026).

Para cada projeto do projetos.json:
  1. gera a imagem de compartilhamento miniaturas/og/<id>.jpg (1200×630): a miniatura
     do projeto com o título e "Estevão Lutz" embaixo; sem miniatura, uma capa de texto
     na cor da aba;
  2. escreve na página (entre <!-- og:inicio --> e <!-- og:fim -->, logo depois do <title>)
     description (se a página ainda não tiver), og:title, og:description, og:image,
     og:url, og:type, og:locale e twitter:card — é o que faz o link aparecer com
     imagem e texto no WhatsApp, Instagram, Telegram, e-mail etc.;
  3. põe lang="pt-BR" no <html> que ainda não tem idioma.

Idempotente: rodar de novo só troca o bloco. Rodar depois de tools/projetos.py e
tools/miniaturas.py (e depois de qualquer builder que reescreva um index.html, como os
das conjecturas e o da Máquina Maluca):

    python3 tools/metadados.py            # tudo
    python3 tools/metadados.py --so <id>  # um projeto
"""
import html, json, os, re, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SITE = 'https://estevaolutz.github.io/'
OG_DIR = os.path.join(RAIZ, 'miniaturas', 'og')
W, H = 1200, 630

COR = {
    'Obras audiovisuais': '#5ec8e5', 'Instrumentos sonoros': '#ff7a90', 'Natureza': '#6fd38a', 'Feedback': '#ff9d5c',
    'Conjecturas': '#8fa8ff', 'Jogos': '#ffd166', 'Mapas e atlas': '#e8b04a', 'Literatura': '#e0a3ff', 'Coleções': '#9ee08a',
    'Política e dados': '#c3a6ff', 'Estudos': '#7fd6c2', 'Ferramentas': '#b8c2d6', 'Oráculos': '#d4a5ff',
}


def fonte(peso, tam):
    for f in (f'/usr/share/fonts/opentype/inter/Inter-{peso}.otf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf',
              '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(f):
            return ImageFont.truetype(f, tam)
    return ImageFont.load_default()


def hexrgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def quebra(d, txt, fnt, largura, max_linhas):
    palavras, linhas, atual = txt.split(), [], ''
    for p in palavras:
        t = (atual + ' ' + p).strip()
        if d.textlength(t, font=fnt) <= largura:
            atual = t
        else:
            linhas.append(atual)
            atual = p
    linhas.append(atual)
    if len(linhas) > max_linhas:
        linhas = linhas[:max_linhas]
        while d.textlength(linhas[-1] + '…', font=fnt) > largura and ' ' in linhas[-1]:
            linhas[-1] = linhas[-1].rsplit(' ', 1)[0]
        linhas[-1] += '…'
    return [l for l in linhas if l]


def imagem(p, aba):
    os.makedirs(OG_DIR, exist_ok=True)
    cor = hexrgb(COR.get(aba, '#e8b04a'))
    mini = os.path.join(RAIZ, 'miniaturas', p['id'] + '.webp')
    if os.path.exists(mini):
        im = Image.open(mini).convert('RGB')
        esc = max(W / im.width, H / im.height)
        im = im.resize((round(im.width * esc), round(im.height * esc)), Image.LANCZOS)
        x, y = (im.width - W) // 2, (im.height - H) // 2
        im = im.crop((x, y, x + W, y + H))
    else:
        im = Image.new('RGB', (W, H), (16, 19, 26))
        luz = Image.new('RGB', (W, H), cor)
        mask = Image.new('L', (W, H), 0)
        ImageDraw.Draw(mask).ellipse((-200, -260, 900, 640), fill=120)
        im = Image.composite(luz, im, mask.filter(ImageFilter.GaussianBlur(160)))
    # degradê embaixo para o texto
    grad = Image.new('L', (1, H))
    for j in range(H):
        grad.putpixel((0, j), int(248 * min(1, max(0, (j - H * .3) / (H * .55))) ** 1.1))
    im = Image.composite(Image.new('RGB', (W, H), (9, 11, 16)), im, grad.resize((W, H)))
    d = ImageDraw.Draw(im)
    f_aba, f_tit, f_ass = fonte('SemiBold', 26), fonte('Bold', 64), fonte('Medium', 28)
    linhas = quebra(d, p['titulo'], f_tit, W - 120, 2)
    y = H - 64 - 34 - 18 - len(linhas) * 74 - 40
    d.text((60, y), aba.upper(), font=f_aba, fill=cor)
    y += 42
    for l in linhas:
        d.text((60, y), l, font=f_tit, fill=(255, 255, 255))
        y += 74
    d.text((60, H - 64), 'Estevão Lutz', font=f_ass, fill=(200, 205, 215))
    saida = os.path.join(OG_DIR, p['id'] + '.jpg')
    im.save(saida, 'JPEG', quality=82, optimize=True, progressive=True)
    return 'miniaturas/og/' + p['id'] + '.jpg'


def bloco(titulo, descricao, img, url, tem_desc):
    e = lambda x: html.escape(x, quote=True)
    linhas = ['<!-- og:inicio — gerado por tools/metadados.py, não editar à mão -->']
    if not tem_desc:
        linhas.append(f'<meta name="description" content="{e(descricao)}">')
    linhas += [
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="Estevão Lutz">',
        '<meta property="og:locale" content="pt_BR">',
        f'<meta property="og:title" content="{e(titulo)}">',
        f'<meta property="og:description" content="{e(descricao)}">',
        f'<meta property="og:url" content="{e(url)}">',
        f'<meta property="og:image" content="{e(SITE + img)}">',
        f'<meta property="og:image:width" content="{W}">',
        f'<meta property="og:image:height" content="{H}">',
        '<meta name="twitter:card" content="summary_large_image">',
        '<!-- og:fim -->',
    ]
    return '\n'.join(linhas)


def escreve(arq, titulo, descricao, img, url):
    if not os.path.exists(arq):
        return False
    with open(arq, encoding='utf-8') as f:
        s = f.read()
    orig = s
    s = re.sub(r'\n?<!-- og:inicio.*?<!-- og:fim -->', '', s, flags=re.S)
    tem_desc = re.search(r'<meta\s+name=["\']description["\']', s, re.I) is not None
    b = bloco(titulo, descricao, img, url, tem_desc)
    m = re.search(r'</title>', s, re.I) or re.search(r'<meta\s+charset[^>]*>', s, re.I)
    if not m:
        return False
    s = s[:m.end()] + '\n' + b + s[m.end():]
    s = re.sub(r'<html(?![^>]*\blang=)([^>]*)>', r'<html lang="pt-BR"\1>', s, count=1, flags=re.I)
    if s != orig:
        with open(arq, 'w', encoding='utf-8') as f:
            f.write(s)
        return True
    return False


def principal():
    so = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else None
    with open(os.path.join(RAIZ, 'projetos.json'), encoding='utf-8') as f:
        dados = json.load(f)
    feitos, paginas = 0, set()
    for p in dados['projetos']:
        if so and p['id'] != so:
            continue
        aba = p['abas'][0]
        img = imagem(p, aba)
        pasta = p['pasta']
        if '#' in p['href'] or pasta in paginas:  # plugins/#x: a página é uma só, feita abaixo
            continue
        paginas.add(pasta)
        desc = p['descricao'] or aba
        if escreve(os.path.join(RAIZ, pasta, 'index.html'), p['titulo'] + ' · Estevão Lutz', desc, img, SITE + pasta + '/'):
            feitos += 1
        # versões separadas (celular etc.) que moram em subpastas
        for v in p.get('versoes', []):
            sub = v['href'].split('#')[0].split('?')[0].strip('/')
            if sub and sub != pasta and sub not in paginas and os.path.isdir(os.path.join(RAIZ, sub)):
                paginas.add(sub)
                if escreve(os.path.join(RAIZ, sub, 'index.html'), p['titulo'] + ' (' + v['nome'] + ') · Estevão Lutz', desc, img, SITE + sub + '/'):
                    feitos += 1
    if not so:
        # páginas gerais
        geral = {'id': 'site', 'titulo': 'Obras audiovisuais, instrumentos e conjecturas em som e luz'}
        img = imagem(geral, 'Estevão Lutz')
        for arq, tit, desc, url in [
            ('index.html', 'Estevão Lutz', 'Obras audiovisuais, instrumentos, conjecturas em som e luz, mapas, jogos e dados', SITE),
            ('sobre/index.html', 'Sobre · Estevão Lutz', 'Engenheiro de áudio há mais de 20 anos e artista de obras audiovisuais em código, no Rio de Janeiro', SITE + 'sobre/'),
            ('abas/index.html', 'Lista completa · Estevão Lutz', 'Todos os projetos de Estevão Lutz, aba por aba', SITE + 'abas/'),
            ('panorama/index.html', 'Panorama · Estevão Lutz', 'Todos os projetos numa constelação, num plano som × imagem e numa linha do tempo', SITE + 'panorama/'),
            ('exposicao/index.html', 'Modo exposição · Estevão Lutz', 'As obras em sequência, em tela cheia, como numa exposição', SITE + 'exposicao/'),
            ('instrumentos/index.html', 'Instrumentos sonoros · Estevão Lutz', 'Instrumentos musicais no navegador: tocados com as mãos diante da câmera, com MIDI, com o joystick ou com o toque', SITE + 'instrumentos/'),
            ('plugins/index.html', 'Plugins de áudio · Estevão Lutz', 'Plugins AU/VST3 para o Logic e o Pro Tools: fase, gate de bateria, randomizador, limpeza de vazamento e condutor de voz', SITE + 'plugins/'),
        ]:
            if escreve(os.path.join(RAIZ, arq), tit, desc, img, url):
                feitos += 1
    print(f'{feitos} páginas atualizadas; imagens em miniaturas/og/')


if __name__ == '__main__':
    principal()
