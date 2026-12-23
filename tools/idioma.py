#!/usr/bin/env python3
"""Confere a tradução sem abrir o jogo (23/12/2026). Uso: python3 tools/idioma.py   (sai com 1 se houver problema)
- texto em português escrito no código e fora da tabela de inglês; chave da tabela que não existe mais no código;
- número de %s/%d diferente entre os dois idiomas; frase em inglês com cara de português; chave repetida."""
import re, sys, glob, json, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
TABELA = 'core/tx_en.gd'; FONTES = ['game/*.gd', 'ui/*.gd', 'render/*.gd', 'core/*.gd', 'audio/*.gd']; FORA = ['core/tests.gd', 'core/tx', 'core/track.gd']
LIVRES = {'Mundo', 'Jogador ', 'Fora da batalha!', 'Águas-vivas', 'Ruínas Submersas'}      # nunca aparecem na tela
MONTADAS = {'Jogador 1', 'Jogador 2'}
STR = re.compile(r'"((?:[^"\\]|\\.)*)"|\'((?:[^\'\\]|\\.)*)\'')
PT = re.compile(r'[à-úÀ-ÖØ-Ú]|\b(de|do|da|dos|das|em|para|com|não|sem|ou|uma?|seu|sua|vidas?|onda|zona|nave|pista|volta|jogador|voltar|jogar|tempo|melhor|mundo|andar)\b', re.I)
def limpa(l):      # tira o comentário do fim da linha
    i, q = 0, None
    while i < len(l):
        c = l[i]
        if q:
            if c == '\\': i += 1
            elif c == q: q = None
        elif c in '"\'': q = c
        elif c == '#': return l[:i]
        i += 1
    return l
def lits(l): return [(a or b).replace("\\'", "'").replace('\\"', '"') for a, b in STR.findall(l)]
ruins = []; tab = {}
for n, l in enumerate(open(TABELA, encoding='utf-8'), 1):
    l = limpa(l)
    for m in re.finditer('(?:' + STR.pattern + r')\s*:\s*(?:' + STR.pattern + ')', l):
        g = [x.replace("\\'", "'").replace('\\"', '"') if x is not None else None for x in m.groups()]
        k, v = (g[0] if g[0] is not None else g[1]), (g[2] if g[2] is not None else g[3])
        if k in tab: ruins.append(f'{TABELA}:{n}: chave repetida: {k}')
        tab[k] = v
        if re.findall(r'%[sd.\d]*[sdf]', k) != re.findall(r'%[sd.\d]*[sdf]', v): ruins.append(f'{TABELA}:{n}: %s diferentes: {k} → {v}')
        if re.search(r'[à-úÀ-ÖØ-Ú]|\b(não|voc[eê]|para|uma|com)\b', v, re.I): ruins.append(f'{TABELA}:{n}: inglês com cara de português: {v}')
tudo = ''; n_t = 0
for campo in ['name', 'desc']:      # das pistas, só o nome e a descrição aparecem
    tr = open('core/track.gd', encoding='utf-8').read(); tudo += tr
    for s in re.findall(campo + r'="([^"]*)"', tr):
        if s not in tab: ruins.append(f'core/track.gd: sem inglês: {s}')
for f in sorted(x for p in FONTES for x in glob.glob(p, recursive=True)):
    if any(s in f for s in FORA): continue
    src = open(f, encoding='utf-8').read(); tudo += src
    if f.endswith('.json'): continue
    for n, l in enumerate(src.split('\n'), 1):
        l = limpa(l)
        for m in re.finditer(r'Tx\.[tf]\(\s*(?:' + STR.pattern + ')', l):
            k = (m[1] if m[1] is not None else m[2]).replace("\\'", "'").replace('\\"', '"'); n_t += 1
            if k and k not in tab: ruins.append(f'{f}:{n}: sem inglês: {k}')
        if re.search(r'\bprint|push_error|push_warning|printerr', l): continue
        for s in lits(l):
            if s in tab or s in LIVRES or re.match(r'^(res|user)://|^--|^#', s): continue
            if PT.search(s) and not re.fullmatch(r'[a-z_0-9]+', s): ruins.append(f'{f}:{n}: português fora da tabela: {s}')
for k in tab:
    if k not in tudo and k.replace("'", "\\'") not in tudo and k.replace('"', '\\"') not in tudo and k not in MONTADAS: ruins.append(f'chave sem uso no código: {k}')
print('\n'.join(ruins)); print(f'{len(tab)} frases na tabela, {n_t} usos diretos. PROBLEMAS: {len(ruins)}'); sys.exit(1 if ruins else 0)
