"""Pós-processo do render: corta silêncios, recorta laços exatos, mede picos/loudness, confere as emendas e exporta OGG.
Uso: python3 -I tools/audio/post.py [regex]   (lê tools/audio/raw/*.f32 + .json; grava assets/sfx, assets/music e tools/audio/niveis.json)"""
import sys, os, json, re, subprocess, glob
import numpy as np
from scipy.io import wavfile
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(D, '..', '..'))
RAW = os.path.join(D, 'raw'); SFX = os.path.join(ROOT, 'assets', 'sfx'); MUS = os.path.join(ROOT, 'assets', 'music')
os.makedirs(SFX, exist_ok=True); os.makedirs(MUS, exist_ok=True)
SR = 48000; Q = os.environ.get('Q', '6')
only = sys.argv[1] if len(sys.argv) > 1 else ''
db = lambda v: float(20*np.log10(max(float(v), 1e-12)))
def load(name):
    a = np.fromfile(os.path.join(RAW, name + '.f32'), dtype=np.float32); n = len(a)//2
    return np.stack([a[:n], a[n:]], 1), json.load(open(os.path.join(RAW, name + '.json')))
def enc(x, path):
    tmp = '/tmp/pn_post.wav'; wavfile.write(tmp, SR, x.astype(np.float32))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-c:a', 'libvorbis', '-q:a', Q, path], check=True)
def decode(path):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).reshape(-1, 2)
def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', r.stderr); return float(m[-1]) if m else None
def seam(x, a, b, n=480):
    """emenda b→a: salto na volta comparado ao maior salto normal entre amostras vizinhas, e diferença entre o que viria depois de b e o começo em a"""
    d = np.abs(np.diff(x[a:b], axis=0)); typ = float(np.percentile(d, 99.9)); jump = float(np.max(np.abs(x[b-1] - x[a])))
    return jump, typ
out = json.load(open(os.path.join(D, 'niveis.json'))) if os.path.exists(os.path.join(D, 'niveis.json')) else {}
for f in sorted(glob.glob(os.path.join(RAW, '*.json'))):
    name = os.path.basename(f)[:-5]
    if only and not re.search(only, name): continue
    x, meta = load(name); k = meta.get('kind', 'sfx'); info = {}
    if k == 'sfx':
        lv = np.max(np.abs(x), 1); idx = np.nonzero(lv > 1e-4)[0]
        if len(idx) == 0: print('VAZIO', name); continue
        a = max(0, idx[0] - 24); b = min(len(x), idx[-1] + int(0.01*SR))
        idx2 = np.nonzero(lv > 10**(-84/20))[0]; b = min(len(x), max(b, idx2[-1] + 1))
        y = x[a:b].copy(); fl = min(len(y)//4, int(0.012*SR)); y[-fl:] *= np.linspace(1, 0, fl)[:, None]
        path = os.path.join(SFX, name + '.ogg'); enc(y, path)
        dec = decode(path)
        info = dict(pico=round(db(np.max(np.abs(y))), 1), pico_ogg=round(db(np.max(np.abs(dec))), 1), rms=round(db(np.sqrt(np.mean(y**2))), 1), dur=round(len(y)/SR, 3))
    elif k == 'loop':
        a = int(meta['from']*SR); L = int(meta['len']*SR); y = x[a:a+L]
        jump, typ = seam(x, a, a+L); dif = float(np.sqrt(np.mean((x[a+L:a+L+4800]-x[a:a+4800])**2)) / np.sqrt(np.mean(x[a:a+4800]**2)))
        path = os.path.join(SFX, name + '.ogg'); enc(y, path); dec = decode(path)
        j2 = float(np.max(np.abs(dec[-1]-dec[0]))); t2 = float(np.percentile(np.abs(np.diff(dec, axis=0)), 99.9))
        info = dict(pico=round(db(np.max(np.abs(y))), 1), rms=round(db(np.sqrt(np.mean(y**2))), 1), dur=meta['len'], emenda_salto=round(jump, 5), salto_tipico=round(typ, 5), dif_rel_volta=round(dif, 5), emenda_ogg=round(j2, 5), tipico_ogg=round(t2, 5))
    else:
        T1 = int(round(meta['T1']*SR)); T2 = int(round(meta['T2']*SR))
        a = 0 if meta['keepIntro'] else T1
        y = x[a:T2]
        n = 9600; dif = float(np.sqrt(np.mean((x[T2:T2+n]-x[T1:T1+n])**2)) / np.sqrt(np.mean(x[T1:T1+n]**2)))
        jump, typ = seam(x, T1, T2)
        path = os.path.join(MUS, name + '.ogg'); enc(y, path); dec = decode(path)
        lo = T1 - a; j2 = float(np.max(np.abs(dec[-1]-dec[lo]))); t2 = float(np.percentile(np.abs(np.diff(dec[lo:], axis=0)), 99.9))
        info = dict(pico=round(db(np.max(np.abs(y))), 1), lufs=lufs(path), bpm=meta['bpm'], tr=meta['tr'], dur=round(len(y)/SR, 4), loop_offset=round(lo/SR, 6), loop_offset_amostras=lo,
                    emenda_salto=round(jump, 5), salto_tipico=round(typ, 5), dif_rel_volta=round(dif, 5), emenda_ogg=round(j2, 5), tipico_ogg=round(t2, 5))
    info['kb'] = round(os.path.getsize(path)/1024)
    out[name] = info; print(name, info, flush=True)
json.dump(out, open(os.path.join(D, 'niveis.json'), 'w'), indent=1, ensure_ascii=False)
