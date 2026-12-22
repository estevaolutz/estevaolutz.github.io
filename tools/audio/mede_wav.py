"""Mede uma gravação do jogo (tools/audio/grava.gd): LUFS integrado, pico real, quanto tempo encosta no teto do limitador,
maior salto entre amostras vizinhas (estalo) e trechos mudos. Uso: python3 tools/audio/mede_wav.py a.wav [b.wav...]"""
import sys
import numpy as np
from nucleo import *
for p in sys.argv[1:]:
    x = le(p)
    if len(x) < SR: print(p, 'vazio'); continue
    x = x[secs(0.5):]
    pk = pico_real(x); L = lufs(x); teto = float(np.mean(np.max(np.abs(x), 1) > lin(-1.3)))
    d = np.abs(np.diff(x, axis=0)).max(1); b = secs(3.0)
    cur = np.array([lufs(x[i:i + b], portao=False) for i in range(0, len(x) - b, secs(1.0))])
    mudo = float(np.mean(np.max(np.abs(x), 1) < 1e-4))
    print('%s: %.1f s | %.1f LUFS (3 s: mín %.1f, máx %.1f) | pico %.2f dBTP | no teto %.3f%% das amostras | maior salto %.3f (p99,99 %.3f) | mudo %.1f%%' % (
        p.split('/')[-1], len(x) / SR, L, cur.min(), cur.max(), pk, teto * 100, d.max(), np.percentile(d, 99.99), mudo * 100))
