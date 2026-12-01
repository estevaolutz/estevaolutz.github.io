#!/usr/bin/env python3
"""Coloca o botão "Voltar" (lib/voltar.js) em todas as páginas do site.

Uso: python3 tools/voltar.py        (rodar da raiz do repositório; pode repetir à vontade)

Insere <script src="/lib/voltar.js" defer></script> antes de </head> em cada .html,
menos na página inicial, na janela de projeção (lib/) e nas fontes das conjecturas
(conjecturas/fonte/ — os builders já põem o botão nas páginas montadas).
"""
import os, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TAG = '<script src="/lib/voltar.js" defer></script>'
PULAR_DIRS = {'.git', 'lib', 'node_modules', 'miniaturas'}
PULAR_ARQ = {'index.html'}  # só a da raiz
PULAR_PREFIXOS = ('conjecturas/fonte/',)


def por_tag(html):
    if 'lib/voltar.js' in html:
        return None
    low = html.lower()
    i = low.find('</head>')
    if i < 0:
        i = low.find('<body')
    if i < 0:
        return TAG + '\n' + html
    return html[:i] + TAG + '\n' + html[i:]


def main():
    mudou = 0
    for raiz, dirs, arqs in os.walk(REPO):
        rel_dir = os.path.relpath(raiz, REPO).replace(os.sep, '/')
        dirs[:] = [d for d in dirs if d not in PULAR_DIRS]
        for nome in arqs:
            if not nome.endswith('.html'):
                continue
            rel = nome if rel_dir == '.' else rel_dir + '/' + nome
            if rel in PULAR_ARQ or rel.startswith(PULAR_PREFIXOS):
                continue
            p = os.path.join(raiz, nome)
            html = open(p, encoding='utf-8').read()
            novo = por_tag(html)
            if novo is None:
                continue
            open(p, 'w', encoding='utf-8').write(novo)
            mudou += 1
            if '-v' in sys.argv:
                print('  +', rel)
    print(f'voltar: {mudou} página(s) atualizada(s)')


if __name__ == '__main__':
    main()
