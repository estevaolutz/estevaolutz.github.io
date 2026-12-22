#!/usr/bin/env python3
"""Quanto as pistas se parecem.  audita.gd -- --mapa=/tmp ; python3 tools/semelhanca.py /tmp
planta: 1 = mesmo desenho visto de cima, descontando tamanho, posição, rotação, espelho, sentido e ponto de largada (correlação da direção
ao longo da volta: um círculo contra uma elipse 2:1 dá ~0,95; plantas de circuitos reais bem diferentes ficam abaixo de 0,85).
peças: 1 = mesma sequência, sem contar as ligações (retas, arcos e curvas simples) e sem distinguir esquerda/direita."""
import sys, csv, re, difflib
import numpy as np
LIG = re.compile(r'^(reta|retaL|retaXL|arcos|itens|acel|recarga|curva.*|-)$')
def norm(P):
    P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[P, P[:1]], axis=0).T))]; q = np.linspace(0, d[-1], 256, endpoint=False)
    z = np.interp(q, d, np.r_[P[:, 0], P[0, 0]]) + 1j * np.interp(q, d, np.r_[P[:, 1], P[0, 1]]); z = np.roll(z, -2) - np.roll(z, 2); return z / np.linalg.norm(z)
def planta(a, b):
    A = np.fft.fft(a); return max(np.abs(np.fft.ifft(A * np.conj(np.fft.fft(q)))).max() for q in (b, b.conj(), b[::-1], b.conj()[::-1]))
def limpa(ids): return [re.sub(r'(?<=[a-z])[ED]$', '', i) for i in ids if not LIG.match(i)]
def seq(a, b): return difflib.SequenceMatcher(None, limpa(a), limpa(b), autojunk=False).ratio()
if __name__ == '__main__':
    Z = []; S = []; i = 0
    while True:
        try: r = list(csv.reader(open(f'{sys.argv[1]}/pista{i}.csv')))
        except OSError: break
        Z.append(norm([(float(q[0]), float(q[2])) for q in r])); s = [q[6] for q in r]; S.append([x for k, x in enumerate(s) if k == 0 or s[k - 1] != x]); i += 1
    for nome, f, X in (('planta', planta, Z), ('peças', seq, S)):
        M = np.array([[f(X[a], X[b]) if a != b else 0 for b in range(i)] for a in range(i)]); u = M[np.triu_indices(i, 1)]
        o = sorted(((M[a, b], a, b) for a in range(i) for b in range(a)), reverse=True)[:6]
        print(f'{nome}: média {u.mean():.2f}, máxima {u.max():.2f}; mais parecidas: ' + ', '.join(f'{b}x{a} {v:.2f}' for v, a, b in o))
