#!/usr/bin/env python3
"""Vista de cima e perfil das pistas: audita.gd -- --mapa=/tmp ; python3 tools/mapa.py /tmp saida.png"""
import sys, csv
import numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection
d, out = sys.argv[1], sys.argv[2]
import os
from itertools import takewhile, count
nm = {}
if os.path.exists(f'{d}/nomes.txt'): nm = dict(enumerate(open(f'{d}/nomes.txt').read().splitlines()))
idx = list(takewhile(lambda i: os.path.exists(f'{d}/pista{i}.csv'), count())); lin = (len(idx) + 4) // 5
fig, ax = plt.subplots(2 * lin, 5, figsize=(26, 7.2 * lin), gridspec_kw={'height_ratios': [4, 1] * lin}, squeeze=False)
for q in ax.flat: q.axis('off')
for i in idx:
    try: r = list(csv.reader(open(f'{d}/pista{i}.csv')))
    except OSError: continue
    x, y, z, w, k = [np.array([float(q[c]) for q in r]) for c in range(5)]; fl = np.array([int(q[5]) for q in r])
    a = ax[2 * (i // 5)][i % 5]; P = np.stack([z, x], 1); s = np.stack([P[:-1], P[1:]], 1)
    lc = LineCollection(s, cmap='turbo', linewidths=6); lc.set_array(y); a.add_collection(lc)
    for c, m in [('k', fl & 1), ('gold', fl & 2), ('cyan', fl & 4)]: q = m > 0; a.scatter(z[q], x[q], s=3, c=c, zorder=3)
    pr = None
    for j, q in enumerate(r):
        if q[6] != pr and q[6] not in ('reta', 'retaL', 'retaXL', 'arcos', '-') and not q[6].startswith('curva'): a.text(z[j], x[j], q[6], fontsize=7)
        pr = q[6]
    a.plot(z[0], x[0], 'r^', ms=12); a.autoscale(); a.set_aspect('equal'); a.set_title(f'{i} {nm.get(i, "")}  {len(x) * 3 / 1000:.1f} km', fontsize=15)
    b = ax[2 * (i // 5) + 1][i % 5]; L = np.arange(len(x)) * 3; b.plot(L, y); b2 = b.twinx(); b2.fill_between(L, np.abs(k) * 1000, color='r', alpha=.25); b2.set_ylim(0, 40)
plt.tight_layout(); plt.savefig(out, dpi=60)
