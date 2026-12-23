#!/usr/bin/env python3
"""Mede a trilha a partir dos OGG prontos (o que o jogo toca). uso: python3 tools/audio/musica_analise.py [tema ...]
Imagens (espectrograma, nível por compasso) em /tmp/mus/*.png; choques de semitom lidos da partitura gravada por musica.py."""
import sys, os, re, json, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from musica_lib import *
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/music/')
def ff(p):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', p, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return [float(re.findall(k + r':\s+(-?[\d.]+)', e)[-1]) for k in ('I', 'LRA', 'Peak')]
def faixa(x, a, b): return sg.sosfiltfilt(sg.butter(4, [a, b], 'band', fs=SR, output='sos'), x)
def oitavas(x):
    f, p = sg.welch(x, SR, nperseg=16384); p = p.mean(0); r = []
    for c in (40, 80, 160, 315, 630, 1250, 2500, 5000, 10000): k = (f >= c / 2 ** .5) & (f < c * 2 ** .5); r.append(10 * np.log10(p[k].sum() + 1e-15))
    return np.array(r) - 10 * np.log10(p.sum())
def grave(x): l = faixa(x, 25, 120); return np.corrcoef(l[0], l[1])[0, 1], 10 * np.log10(((l[0] - l[1]) ** 2).mean() / ((l[0] + l[1]) ** 2).mean() + 1e-12)
def emenda(x):
    """salto na emenda comparado com o percentil 99,9 dos saltos normais; e energia >4 kHz nos 3 ms da emenda contra a dos ataques da peça"""
    y = np.concatenate([x[:, -SR:], x[:, :SR]], 1); d = np.abs(np.diff(x)).max(0); sal = np.abs(x[:, 0] - x[:, -1]).max() / np.percentile(d, 99.9)
    h = sg.sosfilt(sg.butter(4, 4000, 'high', fs=SR, output='sos'), y); e = (h ** 2).sum(0); w = 132; g = sg.sosfilt(sg.butter(4, 4000, 'high', fs=SR, output='sos'), x); r = (g ** 2).sum(0)[:x.shape[1] // w * w].reshape(-1, w).mean(1)
    return sal, 10 * np.log10(e[SR - 66:SR + 66].mean() / np.percentile(r, 99))
def choques(j, extra=None, fora=('fx',)):
    c = collections.Counter(); ns = [n for n in j['log'] if n[0] not in fora]
    if extra: ns += [[n[0] + '+x', n[1] + r * extra['bars'] * 16, *n[2:]] for r in range(j['bars'] // extra['bars']) for n in extra['log']]
    ns.sort(key=lambda n: n[1]); at = []
    for n in ns:
        at = [o for o in at if o[1] + o[2] > n[1] + .01]
        for o in at:
            iv = abs(o[3] - n[3])
            if iv % 12 in (1, 11) and iv < 14 or iv == 6 and min(o[3], n[3]) < 45: c[(o[0], n[0], int(iv))] += min(o[1] + o[2], n[1] + n[2]) - n[1]
        at.append(n)
    return [(k, round(v / 16, 1)) for k, v in c.most_common(7)]
def png(x, nome, bar):
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    fig, ax = plt.subplots(2, 1, figsize=(15, 8), gridspec_kw=dict(height_ratios=[3, 1])); f, t, S = sg.stft(x.mean(0), SR, nperseg=4096, noverlap=2048)
    ax[0].pcolormesh(t * SR / bar, f[2:], 20 * np.log10(np.abs(S[2:]) + 1e-7), vmin=-95, vmax=-25, cmap='magma', shading='nearest', rasterized=True); ax[0].set_yscale('log'); ax[0].set_ylim(30, 20000); ax[0].set_title(nome); n = x.shape[1] // bar
    ax[1].plot(np.arange(n) + .5, [lufs(x[:, i * bar:(i + 1) * bar]) for i in range(n)], 'o-'); ax[1].set_xlim(0, n); ax[1].grid(); ax[1].set_ylabel('LUFS/compasso'); fig.tight_layout(); fig.savefig('/tmp/mus/' + nome + '.png', dpi=65); plt.close(fig)
if __name__ == '__main__':
    tot = 0; print('%-14s %6s %6s %5s %6s | %s | grave r, S/M dB | emenda salto, HF dB' % ('arquivo', 'seg', 'LUFS', 'LRA', 'pico', ' '.join('%5s' % c for c in (40, 80, 160, 315, 630, '1k2', '2k5', '5k', '10k'))))
    for t in sys.argv[1:] or ['menu', 'metropole', 'canion', 'selva', 'abismo', 'tempestade', 'relojoaria', 'meianoite']:
        d = {}
        for n in (t, t + '_x'):
            p = A + n + '.ogg'
            if not os.path.exists(p): continue
            x = d[n] = leia(p); I, L, K = ff(p); tot += os.path.getsize(p); g = grave(x); e = emenda(x); j = json.load(open('/tmp/mus/%s.json' % n)) if os.path.exists('/tmp/mus/%s.json' % n) else None
            print('%-14s %6.2f %6.1f %5.1f %6.1f | %s | %.3f %5.1f | %.2f %5.1f | %s' % (n, x.shape[1] / SR, I, L, K, ' '.join('%5.1f' % v for v in oitavas(x)), *g, *e, 'N ok' if j and j['bar'] * j['bars'] == x.shape[1] else 'N DIFERENTE'))
            if j: png(x, n, j['bar']); print('   seções:', [round(float(lufs(x[:, i * 8 * j['bar']:(i + 1) * 8 * j['bar']])), 1) for i in range(j['bars'] // 8)], ' semitons:', choques(j))
        if t + '_x' in d:
            b, x = d[t], d[t + '_x']; r = b.shape[1] // x.shape[1]; assert b.shape[1] == r * x.shape[1], 'camada não é divisor exato da base'; y = b + np.tile(x, r)
            print('   soma: %.1f LUFS (%+.1f), pico %.1f dBTP; choques base×camada: %s' % (lufs(y), lufs(y) - lufs(b), tp(y), [c for c in choques(json.load(open('/tmp/mus/%s.json' % t)), json.load(open('/tmp/mus/%s_x.json' % t))) if '+x' in c[0][0] or '+x' in c[0][1]]))
    print('total %.2f MB' % (tot / 1e6))
