#!/usr/bin/env python3
"""Vista de cima e perfil das pistas: audita.gd -- --mapa=/tmp ; python3 tools/mapa.py /tmp saida.png"""
import sys, csv
import numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection
d, out = sys.argv[1], sys.argv[2]
NM = ['Anel de Partida', 'Vale dos Loopings', 'Serpente de Neon', 'Espiral do Abismo', 'Caos Total']
fig, ax = plt.subplots(2, 5, figsize=(30, 14), gridspec_kw={'height_ratios': [4, 1]})
for i in range(5):
    try: r = list(csv.reader(open(f'{d}/pista{i}.csv')))
    except OSError: continue
    x, y, z, w, k = [np.array([float(q[c]) for q in r]) for c in range(5)]; fl = np.array([int(q[5]) for q in r])
    a = ax[0][i]; P = np.stack([z, x], 1); s = np.stack([P[:-1], P[1:]], 1)
    lc = LineCollection(s, cmap='turbo', linewidths=6); lc.set_array(y); a.add_collection(lc)
    for c, m in [('k', fl & 1), ('gold', fl & 2), ('cyan', fl & 4)]: q = m > 0; a.scatter(z[q], x[q], s=3, c=c, zorder=3)
    pr = None
    for j, q in enumerate(r):
        if q[6] != pr and q[6] not in ('reta', 'retaL', 'retaXL', 'arcos', '-') and not q[6].startswith('curva'): a.text(z[j], x[j], q[6], fontsize=7)
        pr = q[6]
    a.plot(z[0], x[0], 'r^', ms=12); a.autoscale(); a.set_aspect('equal'); a.set_title(NM[i])
    b = ax[1][i]; L = np.arange(len(x)) * 3; b.plot(L, y); b2 = b.twinx(); b2.fill_between(L, np.abs(k) * 1000, color='r', alpha=.25); b2.set_ylim(0, 40)
plt.tight_layout(); plt.savefig(out, dpi=55)
