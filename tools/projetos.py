#!/usr/bin/env python3
"""Gera projetos.json a partir dos cartões da Lista completa (abas/index.html).

A Lista completa é a fonte: para pôr um projeto novo no site, crie o cartão
em abas/index.html (os links são relativos à raiz, por causa do <base>). Este script lê os cartões, olha o código
de cada pasta e o histórico do git e escreve projetos.json com as etiquetas
(tecnologia, entradas, aparelhos, estado, datas, ligações).

Rodar na raiz do repositório:  python3 tools/projetos.py
O GitHub Actions (.github/workflows/projetos.yml) roda sozinho a cada push.
"""
import html, json, os, re, subprocess, sys
from html.parser import HTMLParser

RAIZ = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')


class Cartoes(HTMLParser):
    """Lê <details class="sec"> e os cartões a.c / div.c.dual."""

    def __init__(self):
        super().__init__()
        self.sec = None
        self.cartoes = []
        self.atual = None
        self.campo = None
        self.em_t = False
        self.prof_dual = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = (a.get('class') or '').split()
        if tag == 'span' and 't' in cls and self.atual is None:
            self.em_t = True
            self.sec = ''
        elif tag == 'a' and 'c' in cls:
            self.atual = {'secao': self.sec, 'href': a['href'], 'titulo': '', 'descricao': '', 'versoes': [],
                          'estado': a.get('data-estado')}
        elif tag == 'div' and 'c' in cls and 'dual' in cls:
            self.atual = {'secao': self.sec, 'href': None, 'titulo': '', 'descricao': '', 'versoes': [],
                          'celular': a.get('data-cel'), 'estado': a.get('data-estado')}
            self.prof_dual = 1
        elif tag == 'div' and self.prof_dual:
            self.prof_dual += 1
        elif tag == 'a' and self.atual is not None and 'm' in cls:
            self.atual['href'] = a['href']
        elif tag == 'a' and self.atual is not None and self.prof_dual:
            self.atual['versoes'].append({'href': a['href'], 'nome': ''})
            self.campo = 'versao'
        elif tag == 'b' and self.atual is not None:
            self.campo = 'titulo'
        elif tag == 'span' and self.atual is not None:
            self.campo = 'descricao'

    def handle_endtag(self, tag):
        if tag == 'span' and self.em_t:
            self.em_t = False
        elif tag in ('b', 'span') and self.campo in ('titulo', 'descricao'):
            self.campo = None
        elif tag == 'a' and self.campo == 'versao':
            self.campo = None
        elif tag == 'a' and self.atual is not None and not self.prof_dual:
            self.cartoes.append(self.atual)
            self.atual = None
        elif tag == 'div' and self.prof_dual:
            self.prof_dual -= 1
            if self.prof_dual == 0:
                self.cartoes.append(self.atual)
                self.atual = None

    def handle_data(self, d):
        if self.em_t:
            self.sec += d
        elif self.atual is not None and self.campo == 'titulo':
            self.atual['titulo'] += d
        elif self.atual is not None and self.campo == 'descricao':
            self.atual['descricao'] += d
        elif self.atual is not None and self.campo == 'versao':
            self.atual['versoes'][-1]['nome'] += d


# --- detecção pelo código -------------------------------------------------

SINAIS = {
    # entradas
    'camera': [r'getUserMedia\(\s*\{\s*video', r'getUserMedia\([^)]{0,80}video\s*:\s*(true|\{)', r'lib/camera\.js', r'facingMode', r'mediapipe'],
    'microfone': [r'getUserMedia\(\s*\{\s*audio', r'audio\s*:\s*true', r'SpeechRecognition', r'createMediaStreamSource'],
    'midi': [r'requestMIDIAccess'],
    'joystick': [r'getGamepads'],
    'maos': [r'[Hh]ands|HandLandmarker'],
    # saídas e técnica
    'som': [r'AudioContext', r'Tone\.', r'lib/motor-(natureza|knick)\.js', r'nucleo2'],
    '3d': [r'three(\.module)?(\.min)?\.js', r'THREE\.', r'Vista3D\(', r'cesium', r'deck\.gl', r'globe\.gl'],
    'webgl': [r'getContext\([\'"]webgl2?', r'THREE\.WebGLRenderer'],
    'mapa': [r'leaflet', r'maplibre', r'mapbox', r'openstreetmap'],
    'projecao': [r'lib/projecao\.js', r'projecao\.html'],
    'gravacao': [r'lib/gravacao\.js', r'MediaRecorder'],
    'instalavel': [r'rel=["\']manifest'],
    'online': [r'peerjs', r'Peer\(', r'WebSocket\(', r'firebase', r'supabase'],
    'dados': [r'fetch\([\'"][^\'"]*\.json', r'brapi', r'dadosabertos', r'api\.'],
}

LIBS = ['audio-arquivo', 'camera', 'colecoes-sync', 'espacial', 'explica', 'gravacao', 'leitura',
        'motor-knick', 'motor-natureza', 'obra-base', 'projecao']


def pasta_de(href):
    if not href or href.startswith('http'):
        return None
    p = href.split('#')[0].split('?')[0].strip('/')
    return p or None


def arquivos_codigo(pasta, so_topo):
    base = os.path.join(RAIZ, pasta)
    if not os.path.isdir(base):
        return []
    out = []
    for raiz, dirs, fs in os.walk(base):
        rel = os.path.relpath(raiz, base)
        prof = 0 if rel == '.' else rel.count(os.sep) + 1
        if so_topo and prof > 0:
            dirs[:] = []
            continue
        dirs[:] = [d for d in dirs if d not in ('data', 'dados', 'downloads', 'node_modules', '.git', 'build', 'fonte')]
        for f in fs:
            if f.endswith(('.html', '.js')) and f not in ('sw.js',):
                caminho = os.path.join(raiz, f)
                if os.path.getsize(caminho) < 4_000_000:
                    out.append(caminho)
    return out


def tamanho(pasta, so_topo):
    base = os.path.join(RAIZ, pasta)
    total, n = 0, 0
    for raiz, dirs, fs in os.walk(base):
        if so_topo and raiz != base:
            dirs[:] = []
            continue
        for f in fs:
            total += os.path.getsize(os.path.join(raiz, f))
            n += 1
    return total, n


def git(*args):
    try:
        return subprocess.run(['git', '-C', RAIZ, *args], capture_output=True, text=True, timeout=60).stdout.strip()
    except Exception:
        return ''


def datas(pasta):
    log = git('log', '--format=%ad', '--date=short', '--', pasta + '/')
    linhas = [l for l in log.splitlines() if l]
    if not linhas:
        return None, None, 0
    return linhas[-1], linhas[0], len(linhas)


# --- montagem --------------------------------------------------------------

def principal():
    p = Cartoes()
    with open(os.path.join(RAIZ, 'abas', 'index.html'), encoding='utf-8') as f:
        p.feed(f.read())

    pastas_todas = sorted(d for d in os.listdir(RAIZ) if os.path.isdir(os.path.join(RAIZ, d)) and not d.startswith('.'))
    projetos = []
    vistos = {}
    for c in p.cartoes:
        pasta = pasta_de(c['href'])
        if not pasta:
            continue
        sec = html.unescape(c['secao'].strip())
        ancora = c['href'].split('#')[1] if '#' in c['href'] else ''
        chave = pasta + ('#' + ancora if ancora else '')
        if chave in vistos:  # mesmo projeto em duas abas: acumula a aba
            if sec not in vistos[chave]['abas']:
                vistos[chave]['abas'].append(sec)
            continue
        # a página de entrada das conjecturas e a dos plugins não descem nas subpastas
        so_topo = pasta in ('conjecturas',)
        codigo = ''
        for arq in arquivos_codigo(pasta, so_topo):
            try:
                with open(arq, encoding='utf-8', errors='ignore') as f:
                    codigo += f.read()
            except OSError:
                pass
        # obra com modos em outras pastas (cartão dual: Feedback Digital, Ceraunoscópio…): o código dos modos também conta
        for v in c['versoes']:
            vp = pasta_de(v['href'])
            if vp and vp.split('/')[0] != pasta.split('/')[0] and vp.split('/')[0] != 'plugins':
                for arq in arquivos_codigo(vp, False):
                    try:
                        with open(arq, encoding='utf-8', errors='ignore') as f:
                            codigo += f.read()
                    except OSError:
                        pass
        # o bloco de compartilhamento (tools/metadados.py) não é código da obra: não conta para etiquetas nem ligações
        codigo = re.sub(r'<!-- og:inicio.*?<!-- og:fim -->', '', codigo, flags=re.S)
        etiquetas = [k for k, pads in SINAIS.items() if any(re.search(x, codigo) for x in pads)]
        if 'conjecturas/' in pasta + '/' and pasta != 'conjecturas':
            # o núcleo das conjecturas é embutido no build: som, vista 3D, gravação
            for k in ('som', '3d', 'instalavel'):
                if k not in etiquetas:
                    etiquetas.append(k)
        libs = [l for l in LIBS if re.search(r'lib/' + re.escape(l) + r'\.js', codigo)]
        refs = sorted({d for d in pastas_todas if d != pasta.split('/')[0] and d not in ('lib',)
                       and re.search(r'(\.\./|/)' + re.escape(d) + r'/', codigo)})
        if ancora:  # plugin dentro da página dos plugins: não herda o código da página
            etiquetas, libs, refs, codigo = ['som', 'plugin'], [], [], ''
        criado, mexido, commits = datas(pasta)
        byts, nfiles = tamanho(pasta, so_topo)
        aparelhos = ['computador']
        if c.get('celular') or re.search(r'pointer:\s*coarse|ontouchstart|touchstart|pointerdown', codigo):
            aparelhos.append('celular')
        if 'projecao' in etiquetas or sec in ('Mapping',):
            aparelhos.append('projetor')
        entradas = [e for e in ('camera', 'microfone', 'midi', 'joystick', 'maos') if e in etiquetas]
        # estado (dez/2026): data-estado="desenvolvimento" ou "estudo" no cartão; aba Testes = teste; o resto = pronto
        estado = c.get('estado') or ('teste' if sec == 'Testes' else 'pronto')
        item = {
            'id': pasta.replace('/', '--') + ('--' + ancora if ancora else ''),
            'titulo': html.unescape(c['titulo'].strip()),
            'descricao': html.unescape(re.sub(r'\s+', ' ', c['descricao']).strip()),
            'href': c['href'],
            'pasta': pasta,
            'abas': [sec],
            'estado': estado,
            'tecnica': [e for e in etiquetas if e not in entradas],
            'entradas': entradas,
            'aparelhos': aparelhos,
            'versoes': [{'nome': v['nome'].strip(), 'href': v['href']} for v in c['versoes']],
            'libs': libs,
            'refs': refs,
            'criado': criado,
            'atualizado': mexido,
            'commits': commits,
            'bytes': byts,
            'arquivos': nfiles,
        }
        vistos[chave] = item
        projetos.append(item)

    # ligações para a constelação: libs em comum e referências diretas
    pasta_id = {x['pasta']: x['id'] for x in projetos}
    topo_id = {}
    for x in projetos:
        topo_id.setdefault(x['pasta'].split('/')[0], x['id'])
    ligacoes = []
    for x in projetos:
        for r in x['refs']:
            alvo = pasta_id.get(r) or topo_id.get(r)
            if alvo and alvo != x['id']:
                ligacoes.append({'de': x['id'], 'para': alvo, 'tipo': 'usa'})

    saida = {
        'gerado': git('log', '-1', '--format=%ad', '--date=iso-strict'),
        'abas': list(dict.fromkeys(a for x in projetos for a in x['abas'])),
        'projetos': projetos,
        'ligacoes': ligacoes,
        'miniaturas': sorted(f[:-5] for f in os.listdir(os.path.join(RAIZ, 'miniaturas')) if f.endswith('.webp'))
        if os.path.isdir(os.path.join(RAIZ, 'miniaturas')) else [],
    }
    with open(os.path.join(RAIZ, 'projetos.json'), 'w', encoding='utf-8') as f:
        json.dump(saida, f, ensure_ascii=False, indent=1)
    print(f'{len(projetos)} projetos, {len(ligacoes)} ligações → projetos.json')


if __name__ == '__main__':
    principal()
