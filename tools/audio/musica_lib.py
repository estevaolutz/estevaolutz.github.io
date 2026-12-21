"""Motor da trilha: sequenciador, bateria sintetizada, efeitos e masterização em LAÇO CIRCULAR.
Todo efeito linear (EQ, reverb, delay) é convolução circular por FFT e todo efeito com memória roda duas voltas:
a cauda do fim já está somada no começo, então a emenda não tem clique nem buraco."""
import ctypes as C, numpy as np, os, subprocess, tempfile, zlib
from scipy import fft as F, signal as sg
from scipy.ndimage import minimum_filter1d, uniform_filter1d
SR = 44100
_h = os.path.dirname(os.path.abspath(__file__)); _so = os.path.join(tempfile.gettempdir(), 'musica_dsp_%08x.so' % zlib.crc32(open(_h + '/musica_dsp.c', 'rb').read()))
if not os.path.exists(_so): subprocess.check_call(['gcc', '-O3', '-ffast-math', '-march=native', '-shared', '-fPIC', '-o', _so, _h + '/musica_dsp.c', '-lm'])
D = C.CDLL(_so); fp = C.POINTER(C.c_float)
FIELDS = ('freq freq0 glide gate vel pan saw pulse pw pwm pwmr sub sine noise uni det spread prand seed fc fenv fend res fa fd fs fr lfor lfod lfoph '
          'a d s r drive vib vibr vibd fm1 r1 d1 fm2 r2 d2 hp trem tremr').split()
class P(C.Structure): _fields_ = [(k, C.c_double) for k in FIELDS]
DEF = dict(freq0=0, glide=0, vel=1, pan=0, saw=0, pulse=0, pw=.5, pwm=0, pwmr=.3, sub=0, sine=0, noise=0, uni=1, det=0, spread=0, prand=1, seed=1,
    fc=20000, fenv=0, fend=0, res=0, fa=.002, fd=.2, fs=0, fr=.2, lfor=0, lfod=0, lfoph=0, a=.003, d=.3, s=1, r=.05, drive=0, vib=0, vibr=5.2, vibd=.25,
    fm1=0, r1=1, d1=1, fm2=0, r2=1, d2=1, hp=0, trem=0, tremr=4)
D.comp.restype = C.c_double
def ptr(a): return a.ctypes.data_as(fp)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def m(n):
    if not isinstance(n, str): return n
    v = NOTE[n[0]]; i = 1
    while n[i] in '#b': v += 1 if n[i] == '#' else -1; i += 1
    return v + 12 * (int(n[i:]) + 1)
def hz(n): return 440 * 2 ** ((m(n) - 69) / 12)
def db(x): return 10 ** (x / 20)

# ---------- medições ----------
def kpow(x):
    """potência K-ponderada (BS.1770) em blocos de 400 ms a cada 100 ms; x = [2, N]"""
    b1, a1 = [1.5308412300498355, -2.6509799951536985, 1.1690790799210682], [1, -1.6636551132560204, 0.7125954280732254]
    b2, a2 = [1, -2, 1], [1, -1.9891696736297957, 0.9891990357870394]
    y = sg.lfilter(b2, a2, sg.lfilter(b1, a1, x.astype(np.float64)))
    c = np.cumsum(np.concatenate([[0], (y ** 2).sum(0)])); h = SR // 10; i = np.arange(0, x.shape[1] - 4 * h, h)
    return (c[i + 4 * h] - c[i]) / (4 * h)
def lufs(x):
    p = kpow(x); p = p[p > 10 ** ((-70 + .691) / 10)]
    if len(p) == 0: return -99.
    p = p[p > p.mean() * .1]; return -.691 + 10 * np.log10(p.mean())
def upc(x, k=4):
    n = x.shape[-1]; X = F.rfft(x, workers=2); return F.irfft(X, n * k, workers=2) * k
def tp(x): return 20 * np.log10(max(np.abs(upc(c)).max() for c in x) + 1e-9)

# ---------- efeitos circulares ----------
def _bq(kind, f, g=0, q=.707):
    w = 2 * np.pi * f / SR; al = np.sin(w) / 2 / q; A = 10 ** (g / 40); c = np.cos(w)
    if kind == 'pk': return [1 + al * A, -2 * c, 1 - al * A], [1 + al / A, -2 * c, 1 - al / A]
    if kind == 'hp': return [(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + al, -2 * c, 1 - al]
    if kind == 'lp': return [(1 - c) / 2, 1 - c, (1 - c) / 2], [1 + al, -2 * c, 1 - al]
    s = 2 * np.sqrt(A) * al
    if kind == 'ls': return [A * (A + 1 - (A - 1) * c + s), 2 * A * (A - 1 - (A + 1) * c), A * (A + 1 - (A - 1) * c - s)], [A + 1 + (A - 1) * c + s, -2 * (A - 1 + (A + 1) * c), A + 1 + (A - 1) * c - s]
    return [A * (A + 1 + (A - 1) * c + s), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - s)], [A + 1 - (A - 1) * c + s, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - s]
def eqH(n, bands):
    z = np.exp(-2j * np.pi * F.rfftfreq(n)); H = np.ones(len(z), np.complex128)
    for b in bands:
        B, A = _bq(*b); H *= (B[0] + B[1] * z + B[2] * z * z) / (A[0] + A[1] * z + A[2] * z * z)
    return H.astype(np.complex64)
def eq(x, bands): return x if not bands else F.irfft(F.rfft(x, workers=2) * eqH(x.shape[1], bands), x.shape[1], workers=2).astype(np.float32)
def conv(x, ir):
    n = x.shape[1]; h = np.zeros((2, n), np.float32); k = min(n, ir.shape[1]); h[:, :k] = ir[:, :k]
    return F.irfft(F.rfft(x, workers=2) * F.rfft(h, workers=2), n, workers=2).astype(np.float32)
def reverb_ir(rt=2.2, pre=.02, dark=1.0, size=1.0, lo=220, hi=9500, seed=3):
    """cauda de ruído descorrelacionado com decaimento por faixa + primeiras reflexões (nada de anel metálico)"""
    r = np.random.default_rng(seed); n = int(SR * (rt * 1.3 + .1)); t = np.arange(n) / SR; out = np.zeros((2, n))
    for a, b, mul in [(60, 250, .8), (250, 700, 1.05), (700, 2000, 1.0), (2000, 4500, .72 / dark ** .5), (4500, 9000, .45 / dark), (9000, 18000, .26 / dark)]:
        s = sg.butter(2, [a, b], 'band', fs=SR, output='sos'); out += sg.sosfilt(s, r.standard_normal((2, n))) * np.exp(-6.91 * t / (rt * mul))
    out *= 1 - np.exp(-t / (.012 * size)); out /= np.sqrt((out ** 2).sum(1, keepdims=True))
    for c in 0, 1:
        for i in range(9): out[c, int(SR * size * (.004 + .009 * i * (1 + .3 * r.random())))] += r.choice([-1, 1]) * .16 * .82 ** i
    out = sg.sosfilt(sg.butter(2, [lo, hi], 'band', fs=SR, output='sos'), out); p = int(pre * SR)
    return np.pad(out, ((0, 0), (p, 0))).astype(np.float32)
def delay_ir(tl, tr, fb=.45, reps=9, lo=300, hi=4500, wob=1):
    """pingue-pongue: cada repetição mais escura e com menos grave"""
    n = int((tl + tr) * SR * (reps / 2 + 1)) + 4000; out = np.zeros((2, n)); t = 0.; s = sg.butter(1, [lo, hi], 'band', fs=SR, output='sos'); pulse = np.zeros(3000); pulse[4] = 1
    for i in range(reps):
        c = i & 1; t += tr if c else tl; k = int(t * SR); pulse = sg.sosfilt(s, pulse); out[c, k:k + 3000] += pulse * fb ** i; out[1 - c, k + 9 * wob:k + 9 * wob + 3000] += pulse * fb ** i * .22
    return out.astype(np.float32)
def satur(x, g, mix=1.0, asym=0.0):
    """saturação suave com 4x de sobreamostragem"""
    o = []
    for c in x:
        u = upc(c); y = np.tanh(u * g + asym) - np.tanh(asym); y /= g ** .75; n = len(c); o.append(F.irfft(F.rfft(y, workers=2)[:n // 2 + 1], n, workers=2) / 4)
    y = np.array(o, np.float32); return x * (1 - mix) + y * mix
def svf(x, fc, res=.3, mode=0):
    x = np.ascontiguousarray(x, np.float32); fc = np.ascontiguousarray(np.broadcast_to(np.asarray(fc, np.float32), (x.shape[1],)))
    for c in 0, 1:
        y = x[c].copy(); D.svfmod(ptr(y), C.c_long(len(y)), ptr(fc), C.c_double(res), C.c_int(mode)); x[c] = y
    return x
def comp(x, thr=-18, ratio=3, att=.01, rel=.12, knee=6, mk=0, sc=None):
    l = x[0].copy(); r = x[1].copy(); s = np.ascontiguousarray((l + r) * .5 if sc is None else sc, np.float32)
    g = D.comp(ptr(l), ptr(r), ptr(s), C.c_long(len(l)), *[C.c_double(v) for v in (thr, ratio, att, rel, knee, mk)]); return np.stack([l, r]), g
def limiter(x, ceil=-1.5, look=.0025, rel=.06):
    u = np.abs(np.stack([upc(c) for c in x])).max(0).reshape(-1, 4).max(1); g = np.minimum(1, db(ceil) / np.maximum(u, 1e-9)); w = int(look * SR) | 1
    g = minimum_filter1d(g, 2 * w + 1, mode='wrap'); a = np.exp(-1 / (rel * SR)); gd = 1 - g; o = 0.  # soltura exponencial
    k = 64; q = gd[:len(gd) // k * k].reshape(-1, k).max(1); e = np.empty_like(q); ak = a ** k
    for _ in 0, 1:
        for i, v in enumerate(q): o = v if v > o else o * ak; e[i] = o
    e = np.interp(np.arange(len(gd)), np.arange(len(q)) * k + k / 2, e, period=len(q) * k); gd = np.maximum(gd, np.minimum(e, 1))
    return (x * uniform_filter1d(1 - gd, w, mode='wrap')).astype(np.float32), 20 * np.log10((1 - gd).min())

# ---------- bateria (toda sintetizada) ----------
def _hp(x, f, o=2): return sg.sosfilt(sg.butter(o, f, 'high', fs=SR, output='sos'), x)
def _lp(x, f, o=2): return sg.sosfilt(sg.butter(o, f, 'low', fs=SR, output='sos'), x)
def _bp(x, a, b, o=2): return sg.sosfilt(sg.butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def _st(x): return np.stack([x, x]).astype(np.float32) if x.ndim == 1 else x.astype(np.float32)
def _fim(x, ms=6): k = int(ms * SR / 1000); x[..., -k:] *= np.linspace(1, 0, k); return x
def _nrm(x): return x / np.abs(x).max()
def _over(fn, n, *a): return sg.resample_poly(fn(np.arange(n * 4) / (SR * 4.), *a), 1, 4)
def kick(f0=47, punch=170, dec=.34, click=.5, drive=2.0, hold=.04, seed=1):
    r = np.random.default_rng(seed); n = int(SR * (dec * 2.2 + .05))
    def f(t):
        ph = 2 * np.pi * (f0 * t + punch * .028 * (1 - np.exp(-t / .028)) + punch * 5 * .0035 * (1 - np.exp(-t / .0035)))
        e = np.where(t < hold, 1, np.exp(-np.maximum(t - hold, 0) / (dec * .42))); return np.tanh(np.sin(ph) * e * drive) / np.tanh(drive) * np.minimum(1, t / .0006)
    x = _over(f, n); t = np.arange(n) / SR; x += click * _bp(r.standard_normal(n), 1800, 9000) * np.exp(-t / .0035) * .5
    return _st(_fim(_nrm(x)))
def snare(f=185, tone=.55, dec=.13, noise=1.0, lo=1100, hi=10500, body=.09, crack=.6, seed=2):
    r = np.random.default_rng(seed); n = int(SR * (dec * 5 + .05)); t = np.arange(n) / SR
    b = np.sin(2 * np.pi * (f * t + f * .7 * .012 * (1 - np.exp(-t / .012)))) * np.exp(-t / body) + .55 * np.sin(2 * np.pi * (f * 1.83 * t + f * .012 * (1 - np.exp(-t / .01)))) * np.exp(-t / (body * .6))
    o = []
    for c in 0, 1:
        z = r.standard_normal(n); w = _bp(z, lo, hi) * (np.exp(-t / dec) * .75 + .6 * np.exp(-t / .018)) + .35 * _bp(z, 280, 1100) * np.exp(-t / (dec * .5)); o.append(w)
    o = np.array(o); mid = o.mean(0) * 1.2; o = mid + (o - o.mean(0)) * .55; x = tone * b + noise * .62 * o + crack * _hp(r.standard_normal(n), 2500) * np.exp(-t / .0025) * .5
    return _st(_fim(_nrm(np.tanh(x * 1.6))))
def clap(dec=.11, lo=800, hi=6500, seed=4):
    r = np.random.default_rng(seed); n = int(SR * .5); t = np.arange(n) / SR; o = []
    for c in 0, 1:
        e = np.zeros(n)
        for k, a in [(0, .7), (.0105, .8), (.0205, .9)]: e += a * np.where(t >= k + c * .0008, np.exp(-(t - k) / .004), 0)
        e += np.where(t >= .029, np.exp(-(t - .029) / dec), 0); o.append(_bp(r.standard_normal(n), lo, hi) * e)
    return _st(_fim(_nrm(np.tanh(np.array(o) * .9))))
def metal(n, seed, base=(205.3, 304.4, 369.6, 522.7, 540, 800), mult=1.55):
    t = np.arange(n * 4) / (SR * 4.); r = np.random.default_rng(seed); x = sum(np.sign(np.sin(2 * np.pi * (b * mult * (1 + .01 * r.standard_normal()) * t + r.random()))) for b in base); return sg.resample_poly(x, 1, 4)
def hat(dec=.035, f=7500, seed=5, mix=.5, att=0.0006, wid=.35):
    n = int(SR * (dec * 6 + .02)); t = np.arange(n) / SR; r = np.random.default_rng(seed); z = r.standard_normal((2, n)); z = z.mean(0) * (1 - wid) + z * wid; mt = metal(n, seed) / 3
    x = _hp(mix * mt + (1 - mix) * z, f, 3) * np.exp(-t / dec) * np.minimum(1, t / att); return _st(_fim(_nrm(_lp(x, 15500, 1))))
def cym(dec=1.2, f=3500, seed=6, n_part=70, att=.001, noise=.7, ping=0):
    n = int(SR * dec * 3.2); t = np.arange(n) / SR; r = np.random.default_rng(seed); o = []
    fr = np.exp(r.uniform(np.log(f), np.log(14500), n_part)); dc = dec * r.uniform(.35, 1.1, n_part) * (f / fr) ** .35
    for c in 0, 1:
        x = sum(np.sin(2 * np.pi * (q * t + r.random())) * np.exp(-t / d) for q, d in zip(fr, dc)) / np.sqrt(n_part)
        x += noise * _hp(r.standard_normal(n), f * 1.2) * (np.exp(-t / (dec * .5)) + .8 * np.exp(-t / .02)); 
        if ping: x += ping * sum(np.sin(2 * np.pi * q * t) * np.exp(-t / .12) for q in (3120, 4710, 5930, 7410))
        o.append(x * np.minimum(1, t / att))
    o = np.array(o); o = o.mean(0) + (o - o.mean(0)) * .7; return _st(_fim(_nrm(_lp(o, 15000, 1)), 60))
def tom(f=90, dec=.22, seed=7, skin=.35, bend=.6):
    n = int(SR * dec * 4.5); t = np.arange(n) / SR; r = np.random.default_rng(seed)
    x = np.sin(2 * np.pi * (f * t + f * bend * .03 * (1 - np.exp(-t / .03)))) * np.exp(-t / dec) + .35 * np.sin(2 * np.pi * f * 1.59 * t) * np.exp(-t / (dec * .4)) + .18 * np.sin(2 * np.pi * f * 2.3 * t) * np.exp(-t / (dec * .25))
    return _st(_fim(_nrm(np.tanh(1.3 * (x + skin * _bp(r.standard_normal(n), 500, 5000) * np.exp(-t / .009))))))
def wood(f=900, dec=.035, seed=8, q=2.7):
    n = int(SR * (dec * 6 + .02)); t = np.arange(n) / SR; r = np.random.default_rng(seed)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / dec) + .6 * np.sin(2 * np.pi * f * q * t) * np.exp(-t / (dec * .4)) + .25 * _bp(r.standard_normal(n), f, min(f * 5, 15000)) * np.exp(-t / .003); return _st(_fim(_nrm(x)))
def shaker(dec=.045, att=.018, seed=9, lo=4500):
    n = int(SR * (att + dec * 5)); t = np.arange(n) / SR; r = np.random.default_rng(seed); z = _bp(r.standard_normal((2, n)), lo, 13500); z = z.mean(0) + (z - z.mean(0)) * .5
    return _st(_fim(_nrm(z * np.where(t < att, (t / att) ** 1.7, np.exp(-(t - att) / dec)))))
def sweep(sec, up=True, f0=300, f1=9000, seed=11, res=.45):
    n = int(sec * SR); r = np.random.default_rng(seed); z = r.standard_normal((2, n)).astype(np.float32) * .3; u = np.linspace(0, 1, n); u = u if up else 1 - u
    k = f0 * (f1 / f0) ** u; z = svf(z, k, res, 2); e = u ** 2.2 if up else u ** 2.6; return _st(_fim(_nrm(z * e), 12))
def impact(sec=2.6, f=42, seed=12):
    n = int(sec * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed); x = np.sin(2 * np.pi * (f * t + 60 * .06 * (1 - np.exp(-t / .06)))) * np.exp(-t / (sec * .22)); z = r.standard_normal((2, n))
    z = _bp(z, 90, 2200) * np.exp(-t / (sec * .13)) * .8 + _hp(z, 3000) * np.exp(-t / .05) * .25; return _st(_fim(_nrm(np.tanh(1.5 * (x + z))), 80))

# ---------- música ----------
class Song:
    def __init__(s, bpm, bars, seed=1, swing=0.0):
        s.bar = int(round(240 * SR / bpm / 32)) * 32; s.bpm = 240 * SR / s.bar; s.bars = bars; s.N = s.bar * bars; s.st = s.bar / 16; s.swing = swing
        s.b = {}; s.rng = np.random.default_rng(seed); s.seed = seed * 1000; s.kicks = []; s.log = []; s.sec16 = s.st / SR; s.mixb = None; s.auto = {}
    def pos(s, bar, step=0.0): return bar * s.bar + step * s.st + (s.swing * s.st if (step % 2 == 1) else 0)
    def buf(s, k):
        if k not in s.b: s.b[k] = np.zeros((2, s.N), np.float32)
        return s.b[k]
    def note(S, ch, n, bar, step, dur, vel=1.0, hum=0.0, **kw):
        b = S.buf(ch); p = dict(DEF); p.update(kw); S.seed += 1; f = hz(n); p.update(freq=f, gate=max(.004, dur * S.sec16), vel=vel, seed=S.seed % 9973)
        fr = p.pop('frm', None); p['freq0'] = hz(fr) if fr is not None else f
        if fr is None: p['glide'] = 0
        if p.get('lfob'):  # LFO preso ao compasso: lfob = ciclos por compasso
            c = p.pop('lfob'); p['lfor'] = c * SR / S.bar; p['lfoph'] = ((bar + step / 16) * c + p['lfoph']) % 1
        st = int(S.pos(bar, step) + hum * S.rng.standard_normal() * SR) % S.N; D.synth(ptr(b[0]), ptr(b[1]), C.c_long(S.N), C.c_long(st), C.byref(P(*[p[k] for k in FIELDS])))
        S.log.append((ch, bar * 16 + step, dur, m(n), vel))
    def pluck(s, ch, n, bar, step, dur, vel=1.0, t60=3., bright=.6, pos=.18, pan=0., bend=0., bendt=.05, vib=0., vibr=5.5):
        b = s.buf(ch); s.seed += 1
        D.pluck(ptr(b[0]), ptr(b[1]), C.c_long(s.N), C.c_long(int(s.pos(bar, step)) % s.N), *[C.c_double(v) for v in (hz(n), dur * s.sec16, t60, bright, pos, vel, pan, bend, bendt, vib, vibr, s.seed % 9973)]); s.log.append((ch, bar * 16 + step, dur, m(n), vel))
    def hit(s, ch, smp, bar, step, vel=1.0, pan=0., hum=0., end=False):
        if isinstance(smp, list): smp = smp[s.rng.integers(len(smp))]
        b = s.buf(ch); st = int(s.pos(bar, step) + hum * s.rng.standard_normal() * SR); n = smp.shape[1]
        if end: st -= n
        gl, gr = np.cos((pan + 1) * np.pi / 4) * 1.4142 * vel, np.sin((pan + 1) * np.pi / 4) * 1.4142 * vel; i = 0; st %= s.N
        while i < n:
            k = min(n - i, s.N - st); b[0, st:st + k] += smp[0, i:i + k] * gl; b[1, st:st + k] += smp[1, i:i + k] * gr; i += k; st = 0
    def kick(s, ch, smp, bar, step, vel=1.0, duck=1.0): s.hit(ch, smp, bar, step, vel); s.kicks.append((bar, step, duck * min(1, vel)))
    def pat(s, ch, smp, bars, pat, vel=1.0, pan=0., hum=0., acc=.0, fn=None):
        """pat: '.'=pausa, 1-9 = força; string de 16 (ou 32...) passos repetida"""
        for b in bars:
            k = (b * 16) % len(pat)
            for i in range(16):
                c = pat[(k + i) % len(pat)]
                if c != '.': (fn or s.hit)(ch, smp, b, i, vel * (int(c) / 9) ** 1.35 * (1 + acc * s.rng.uniform(-1, 1)), *((pan, hum) if fn is None else ()))
    def duckenv(s, rel=.16, kicks=None):
        e = np.zeros(s.N, np.float32); n = int(rel * 2.2 * SR); t = np.arange(n) / SR; c = np.where(t < rel, .5 + .5 * np.cos(np.pi * np.minimum(t / rel, 1)), 0) ** .8; pre = int(.003 * SR)
        for b, st, v in (s.kicks if kicks is None else kicks):
            i = (int(s.pos(b, st)) - pre + np.arange(n)) % s.N; e[i] = np.maximum(e[i], c * v * np.minimum(1, np.arange(n) / pre))
        return e
    def curve(s, pts):
        """automação por compasso, interpolada em log"""
        x = [p[0] * s.bar for p in pts]; y = [np.log(p[1]) for p in pts]; return np.exp(np.interp(np.arange(s.N), x, y)).astype(np.float32)
    def ch(s, k, lev, bands=(), duck=0., rel=.16, rev=0., dly=0., sat=0., width=1., cmp=None, cut=None, res=.25, gain=None, abs_=None):
        """canal: EQ, filtro automatizado, saturação, compressão, nível em LUFS (janela ativa), sidechain, envios"""
        if k not in s.b: return
        x = s.b.pop(k); x = eq(x, bands)
        if cut is not None: x = svf(x, cut, res, 0)
        x *= db(-14 - lufs(x))
        if sat: x = satur(x, 1 + sat * 3)
        if cmp: x, _ = comp(x, **cmp)
        x *= db(lev - lufs(x))
        if width != 1: mm = x.mean(0); x = mm + (x - mm) * width
        if gain is not None: x = x * gain
        if duck: x = x * (1 - duck * s.duckenv(rel))
        x = x.astype(np.float32)
        if s.mixb is None: s.mixb = np.zeros((2, s.N), np.float32); s.rv = np.zeros((2, s.N), np.float32); s.dl = np.zeros((2, s.N), np.float32)
        s.mixb += x
        if rev: s.rv += x * rev
        if dly: s.dl += x * dly
        s.lv = getattr(s, 'lv', {}); s.lv[k] = round(float(lufs(x)), 1)
    def master(s, target=-16., rev=None, dly=None, rduck=.35, dduck=.3, bands=(), glue=2.0, side=170, ceil=-1.6, drv=1.0):
        x = s.mixb; e = s.duckenv(.22)
        if dly: d = conv(s.dl, delay_ir(*dly[0], **dly[1])); s.rv += d * .25; x += d * (1 - dduck * e)
        if rev: x += conv(s.rv, reverb_ir(**rev)) * (1 - rduck * e)
        md = x.mean(0, keepdims=True); sd = x[:1] - md; sd = eq(sd, [('hp', side, 0, .6), ('hp', side, 0, 1.2)]); x = np.concatenate([md + sd, md - sd])
        x = eq(x, [('hp', 28, 0, .8), ('lp', 17500, 0, .7), *bands]); x *= db(-16 - lufs(x)); x, gr = comp(x, thr=-19, ratio=glue, att=.03, rel=.18, knee=8)
        g = target - lufs(x)
        for _ in range(4):
            y = satur(x * db(g), 1.0 * drv, .5) if drv else x * db(g); y, lim = limiter(y, ceil); er = target - lufs(y); g += er
            if abs(er) < .05: break
        s.info = dict(lufs=round(float(lufs(y)), 2), tp=round(float(tp(y)), 2), glue=round(gr, 1), lim=round(float(lim), 1), canais=s.lv); return y
def ogg(x, path, q):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '44100', '-ac', '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libvorbis', '-q:a', str(q), path], stdin=subprocess.PIPE); p.communicate(np.ascontiguousarray(x.T, '<f4').tobytes()); assert p.returncode == 0
def leia(path): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-'], capture_output=True).stdout, '<f4').reshape(-1, 2).T.copy()
