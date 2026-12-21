#!/usr/bin/env python3
"""Mede assets/sfx (decodificado do OGG): pico real, loudness, energia 2–5 kHz, ataque, emenda dos laços; --sheet = espectrogramas.
python3 tools/audio/sfx_check.py [--sheet /tmp/pasta] [nomes...]"""
import sys, os, glob, subprocess
import numpy as np
from scipy import signal
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx_dsp import lufs, tpeak, db
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'sfx'); A = sys.argv[1:]; sheet = None
if '--sheet' in A: i = A.index('--sheet'); sheet = A[i + 1]; del A[i:i + 2]
def load(p):
    ch = int(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=channels', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip().split('\n')[0]) if True else 1
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-'], capture_output=True, check=True).stdout; return np.frombuffer(r, '<f4').reshape(-1, ch).astype(float)
def isloop(k): return k.startswith(('eng_', 'amb_')) or k in ('riv', 'msl', 'scr', 'chg')
R = []
print('%-12s ch  dur  pico  LUFS | <120  120-500 .5-2k  2-5k  >5k (dB rel.) | ataque ms | emenda' % 'nome')
for p in sorted(glob.glob(P + '/*.ogg')):
    k = os.path.basename(p)[:-4]
    if A and not any(k.startswith(a) for a in A): continue
    x = load(p); m = x.mean(1); X = np.abs(np.fft.rfft(m)) ** 2; f = np.fft.rfftfreq(len(m), 1 / 44100); tot = X.sum(); B = [10 * np.log10(X[(f >= a) & (f < b)].sum() / tot + 1e-9) for a, b in ((0, 120), (120, 500), (500, 2000), (2000, 5000), (5000, 22050))]
    e = np.sqrt(signal.lfilter(np.ones(88) / 88, 1, m ** 2)); at = np.argmax(np.abs(m) > np.abs(m).max() * .5) / 44.1; s = ''
    if isloop(k):       # emenda: comparar o salto (e a 2ª diferença) na junção com o resto do laço; e o nível dos 20 ms em volta
        y = np.concatenate([m[-2205:], m[:2205]]); d = np.abs(np.diff(m)); j = np.abs(np.diff(y))[2200:2210].max(); hf = signal.sosfilt(signal.butter(4, 6000, 'hp', fs=44100, output='sos'), np.concatenate([m[-22050:], m[:22050]])) ; c = np.abs(hf[22050 - 90:22050 + 400]).max(); s = 'salto %.2f× do p99,9; estalo >6k %.0f dBFS (laço %.0f)' % (j / np.percentile(d, 99.9), db(c), db(np.abs(hf[2000:20000]).max()))
        en = np.sqrt(np.convolve(m ** 2, np.ones(4410) / 4410, 'valid')); s += '; variação de nível (p5–p95) %.1f dB' % (db(np.percentile(en, 95)) - db(np.percentile(en, 5)))
    print('%-12s %d %5.2f %5.1f %5.1f | ' % (k, x.shape[1], len(m) / 44100, db(tpeak(x)), lufs(x, 44100, 3.0 if isloop(k) else .4)) + ' '.join('%5.0f' % b for b in B) + ' | %4.0f | %s' % (at, s)); R.append((k, m))
if sheet:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; os.makedirs(sheet, exist_ok=True)
    for q in range(0, len(R), 12):
        fig, ax = plt.subplots(3, 4, figsize=(18, 11)); ax = ax.ravel()
        for a, (k, m) in zip(ax, R[q:q + 12]):
            f, t, Z = signal.spectrogram(m, 44100, nperseg=1024, noverlap=768); Z = 10 * np.log10(Z + 1e-12); a.pcolormesh(t, f[1:], Z[1:], vmin=Z.max() - 75, vmax=Z.max(), cmap='magma', rasterized=True); a.set_yscale('log'); a.set_ylim(43, 16000); a.set_title(k, fontsize=10); w = a.twinx(); w.plot(np.arange(len(m)) / 44100, m, color='w', lw=.3, alpha=.6); w.set_ylim(-1, 5); w.set_yticks([])
        plt.tight_layout(); plt.savefig('%s/s%d.png' % (sheet, q // 12), dpi=60); plt.close()
