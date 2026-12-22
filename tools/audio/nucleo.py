"""Núcleo de síntese do áudio do Patrulha Neon: osciladores sem serrilhado, envoltórias, filtros (dsp.c), eco, reverb,
compressor, limitador, medidas (LUFS BS.1770, pico real) e exportação OGG. Nada de amostras de terceiros: tudo é calculado.
Precisa de numpy, scipy, gcc e ffmpeg."""
import os, subprocess, ctypes, tempfile, hashlib
import numpy as np
from scipy import signal
from scipy.ndimage import minimum_filter1d, uniform_filter1d

SR = 48000
D = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(D, '..', '..'))

# ---------------------------------------------------------------- dsp.c
def _lib():
    src = os.path.join(D, 'dsp.c')
    h = hashlib.md5(open(src, 'rb').read()).hexdigest()[:10]
    so = os.path.join(tempfile.gettempdir(), 'pn_dsp_%s.so' % h)
    if not os.path.exists(so):
        subprocess.run(['gcc', '-O2', '-shared', '-fPIC', '-o', so, src, '-lm'], check=True)
    return ctypes.CDLL(so)
_L = _lib()
_dp = np.ctypeslib.ndpointer(dtype=np.float64, flags='C_CONTIGUOUS')
_L.svf.argtypes = [_dp, _dp, ctypes.c_double, _dp, ctypes.c_int, ctypes.c_double, ctypes.c_int]
_L.escada.argtypes = [_dp, _dp, ctypes.c_double, ctypes.c_double, _dp, ctypes.c_int, ctypes.c_double]
_L.eco.argtypes = [_dp, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_double, ctypes.c_double, ctypes.c_double, _dp, _dp]
_L.comp.argtypes = [_dp, _dp, ctypes.c_int] + [ctypes.c_double] * 6 + [_dp]
_L.seguidor.argtypes = [_dp, ctypes.c_int, ctypes.c_double, ctypes.c_double, ctypes.c_double, _dp]
_L.pente.argtypes = [_dp, ctypes.c_int, ctypes.c_double, ctypes.c_double, ctypes.c_double, _dp]

def _c(x): return np.ascontiguousarray(x, dtype=np.float64)
def _arr(v, n): return _c(np.full(n, float(v))) if np.isscalar(v) else _c(v[:n])

def svf(x, fc, q=0.707, modo='lp'):
    x = _c(x); out = np.empty_like(x)
    _L.svf(x, _arr(fc, len(x)), float(q), out, len(x), float(SR), {'lp': 0, 'bp': 1, 'hp': 2, 'notch': 3}[modo]); return out
def escada(x, fc, res=0.3, drive=1.0):
    x = _c(x); out = np.empty_like(x)
    _L.escada(x, _arr(fc, len(x)), float(res), float(drive), out, len(x), float(SR)); return out
def eco(x, tL, tR, fb=0.4, lp=6000.0, hp=250.0):
    """x mono → (n,2) só com as repetições"""
    x = _c(x); l = np.empty_like(x); r = np.empty_like(x)
    _L.eco(x, len(x), int(round(tL * SR)), int(round(tR * SR)), float(fb), 1 - np.exp(-2 * np.pi * lp / SR), 1 - np.exp(-2 * np.pi * hp / SR), l, r)
    return np.stack([l, r], 1)
def seguidor(x, att=0.005, rel=0.1):
    x = _c(x); out = np.empty_like(x); _L.seguidor(x, len(x), att, rel, float(SR), out); return out
def pente(x, freq, fb=0.95, amort=0.5):
    x = _c(x); out = np.empty_like(x); _L.pente(x, len(x), SR / freq, fb, amort, out); return out
def comp_ganho(st, thr=-18.0, ratio=3.0, att=0.01, rel=0.15, knee=6.0):
    L = _c(st[:, 0]); R = _c(st[:, 1]); g = np.empty_like(L)
    _L.comp(L, R, len(L), thr, ratio, att, rel, knee, float(SR), g); return g

# ---------------------------------------------------------------- utilidades
def db(v): return 20 * np.log10(np.maximum(np.abs(v), 1e-12))
def lin(d): return 10 ** (d / 20.0)
def nota(m): return 440.0 * 2 ** ((m - 69) / 12.0)
def secs(t): return int(round(t * SR))
def tempo(n): return np.arange(n) / SR

def butter(x, fc, tipo='low', ordem=2, zero_fase=False):
    sos = signal.butter(ordem, fc, tipo, fs=SR, output='sos')
    return signal.sosfiltfilt(sos, x, axis=0) if zero_fase else signal.sosfilt(sos, x, axis=0)
def lp(x, fc, o=2): return butter(x, fc, 'low', o)
def hp(x, fc, o=2): return butter(x, fc, 'high', o)
def bp(x, f1, f2, o=2): return butter(x, [f1, f2], 'band', o)
def pico_eq(x, f, ganho_db, q=1.0):
    """sino paramétrico (RBJ)"""
    A = 10 ** (ganho_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)
def prateleira(x, f, ganho_db, alta=True):
    A = 10 ** (ganho_db / 40); w = 2 * np.pi * f / SR; c = np.cos(w); al = np.sin(w) / 2 * np.sqrt(2)
    s = 2 * np.sqrt(A) * al
    if alta:
        b = [A * ((A + 1) + (A - 1) * c + s), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - s)]
        a = [(A + 1) - (A - 1) * c + s, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - s]
    else:
        b = [A * ((A + 1) - (A - 1) * c + s), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - s)]
        a = [(A + 1) + (A - 1) * c + s, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - s]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)

# ---------------------------------------------------------------- osciladores
def _fase(f, n, ph=0.0):
    if np.isscalar(f):
        dt = np.full(n, f / SR); p = (ph + np.arange(n) * (f / SR)) % 1.0
    else:
        dt = np.asarray(f[:n], dtype=np.float64) / SR; p = (ph + np.cumsum(dt) - dt) % 1.0
    return p, dt
def _blep(p, dt):
    out = np.zeros_like(p)
    a = p < dt; t = p[a] / dt[a]; out[a] = t + t - t * t - 1.0
    b = p > 1.0 - dt; t = (p[b] - 1.0) / dt[b]; out[b] = t * t + t + t + 1.0
    return out
def serra(f, n, ph=0.0):
    p, dt = _fase(f, n, ph); return 2 * p - 1 - _blep(p, dt)
def quadrada(f, n, pw=0.5, ph=0.0):
    p, dt = _fase(f, n, ph); p2 = (p + (pw if np.isscalar(pw) else pw[:n])) % 1.0
    return (2 * p - 1 - _blep(p, dt)) - (2 * p2 - 1 - _blep(p2, dt))
def seno(f, n, ph=0.0):
    p, _ = _fase(f, n, ph); return np.sin(2 * np.pi * p)
def triang(f, n, ph=0.0):
    p, _ = _fase(f, n, ph); return 4 * np.abs(p - 0.5) - 1
def fm(f, n, razao=2.0, indice=2.0, ph=0.0, realim=0.0):
    """2 operadores; indice escalar ou curva"""
    p, _ = _fase(f, n, ph); pm, _ = _fase(f * razao if np.isscalar(f) else np.asarray(f[:n]) * razao, n, 0.0)
    return np.sin(2 * np.pi * p + (indice if np.isscalar(indice) else indice[:n]) * np.sin(2 * np.pi * pm))
def ruido(n, rng, cor='branco'):
    x = rng.standard_normal(n)
    if cor == 'rosa':
        X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR); f[0] = f[1] if n > 1 else 1; X /= np.sqrt(f); x = np.fft.irfft(X, n); x /= np.std(x) + 1e-12
    elif cor == 'marrom':
        X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR); f[0] = f[1] if n > 1 else 1; X /= np.maximum(f, 20.0); x = np.fft.irfft(X, n); x /= np.std(x) + 1e-12
    return x

# ---------------------------------------------------------------- envoltórias
def adsr(n, a, d, s, r, dur=None):
    """n amostras no total; a nota é solta em `dur` segundos (padrão: n − r)"""
    t = tempo(n); dur = (n / SR - r) if dur is None else dur
    e = np.where(t < a, t / max(a, 1e-6), s + (1 - s) * np.exp(-(t - a) / max(d / 4, 1e-6)))
    rel = t > dur
    e[rel] = e[np.searchsorted(t, dur) - 1 if dur > 0 else 0] * np.exp(-(t[rel] - dur) / max(r / 5, 1e-6))
    return e
def decai(n, tc): return np.exp(-tempo(n) / tc)
def rampa(n, v0, v1, curva=1.0):
    x = np.linspace(0, 1, n) ** curva; return v0 + (v1 - v0) * x
def expo(n, v0, v1): return v0 * (v1 / v0) ** np.linspace(0, 1, n)
def janela_fim(x, t_in=0.002, t_out=0.01):
    """entrada e saída em cosseno: garante começo e fim em zero (sem estalo)"""
    x = np.array(x, dtype=np.float64); n = len(x); a = min(secs(t_in), n // 2); b = min(secs(t_out), n // 2)
    w = np.ones(n)
    if a > 0: w[:a] = 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
    if b > 0: w[-b:] = 0.5 + 0.5 * np.cos(np.pi * np.arange(b) / b)
    return x * (w[:, None] if x.ndim == 2 else w)

def satura(x, g=1.0): return np.tanh(x * g) / np.tanh(g) if g > 0 else x
def dobra(x, g=1.0):
    """dobrador de onda (timbre metálico)"""
    return np.sin(x * g * np.pi / 2)

def pan(x, p):
    """mono → estéreo, potência constante; p −1…1 (escalar ou curva)"""
    a = (np.clip(p, -1, 1) + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], 1)
def largura(st, w):
    m = (st[:, 0] + st[:, 1]) / 2; s = (st[:, 0] - st[:, 1]) / 2 * w
    return np.stack([m + s, m - s], 1)
def mono_grave(st, f=150.0):
    """tira o grave do lado (S): abaixo de f fica mono"""
    m = (st[:, 0] + st[:, 1]) / 2; s = (st[:, 0] - st[:, 1]) / 2
    s = butter(s, f, 'high', 2, zero_fase=True)
    return np.stack([m + s, m - s], 1)

# ---------------------------------------------------------------- reverb (resposta ao impulso sintética + convolução)
_IR = {}
def resp_impulso(t60=1.8, pre=0.018, brilho=6000.0, grave=250.0, semente=7, difusao=1.0):
    k = (t60, pre, brilho, grave, semente, difusao)
    if k in _IR: return _IR[k]
    rng = np.random.default_rng(semente); n = secs(t60 * 1.25); t = tempo(n)
    ir = np.zeros((n, 2))
    for c in range(2):
        x = rng.standard_normal(n)
        # decaimento mais curto no agudo: três faixas com tempos diferentes
        lo = butter(x, 500, 'low', 2) * np.exp(-6.91 * t / (t60 * 1.1))
        mi = butter(x, [500, 3000], 'band', 2) * np.exp(-6.91 * t / t60)
        hi = butter(x, 3000, 'high', 2) * np.exp(-6.91 * t / (t60 * 0.45))
        y = lo + mi + hi
        # densidade crescendo (começo ralo = primeiras reflexões)
        dens = np.clip(t / (0.05 * difusao), 0, 1) ** 2
        mask = rng.random(n) < (0.05 + 0.95 * dens)
        ir[:, c] = y * mask
    ir = butter(ir, grave, 'high', 2); ir = butter(ir, brilho, 'low', 2)
    ir[:secs(0.002)] *= np.linspace(0, 1, secs(0.002))[:, None]
    ir /= np.sqrt(np.sum(ir ** 2) / 2)
    out = np.zeros((n + secs(pre), 2)); out[secs(pre):] = ir
    _IR[k] = out; return out
def reverb(x, **kw):
    """x mono ou estéreo → só o efeito (len(x) + cauda)"""
    ir = resp_impulso(**kw)
    if x.ndim == 1: x = np.stack([x, x], 1)
    return np.stack([signal.fftconvolve(x[:, c], ir[:, c]) for c in range(2)], 1)

# ---------------------------------------------------------------- dinâmica de saída
def limitador(st, teto_db=-1.0, janela=0.004, circular=False):
    """limitador com antecipação: o ganho mínimo da janela, suavizado, nunca deixa passar do teto (em amostras)"""
    pk = np.max(np.abs(st), axis=1); teto = lin(teto_db)
    g = np.minimum(1.0, teto / np.maximum(pk, 1e-9)); w = max(3, secs(janela) | 1); modo = 'wrap' if circular else 'nearest'
    g = minimum_filter1d(g, w, mode=modo); g = uniform_filter1d(g, w, mode=modo)
    g2 = minimum_filter1d(g, secs(0.03) | 1, mode=modo)   # soltura: não volta de uma vez
    rel = uniform_filter1d(g2, secs(0.06) | 1, mode=modo)
    g = np.minimum(g, rel)
    return st * g[:, None], g
def cola(st, thr=-14.0, ratio=2.0, att=0.02, rel=0.2, circular=False, compensa=True):
    """compressor de barramento; em modo circular roda duas voltas e fica com a segunda (estado estável)"""
    x = np.concatenate([st, st]) if circular else st
    g = comp_ganho(x, thr, ratio, att, rel)
    if circular: g = g[len(st):]
    y = st * g[:, None]
    return y, g

# ---------------------------------------------------------------- medidas
_K1 = ([1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585])
_K2 = ([1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621])
def kpond(x):
    return signal.lfilter(_K2[0], _K2[1], signal.lfilter(_K1[0], _K1[1], x, axis=0), axis=0)
def lufs(st, portao=True):
    """BS.1770: integrado com portões (−70 absoluto, −10 relativo). Mono conta nos dois canais."""
    if st.ndim == 1: st = np.stack([st, st], 1)
    y = kpond(st); n = len(y); b = secs(0.4); passo = secs(0.1)
    if n < b or not portao:
        return -0.691 + 10 * np.log10(np.sum(np.mean(y ** 2, axis=0)) + 1e-12)
    cs = np.concatenate([np.zeros((1, 2)), np.cumsum(y ** 2, axis=0)])
    idx = np.arange(0, n - b + 1, passo); z = (cs[idx + b] - cs[idx]) / b; e = z.sum(1)
    l = -0.691 + 10 * np.log10(e + 1e-12); ok = l > -70
    if not ok.any(): return -99.0
    rel = -0.691 + 10 * np.log10(e[ok].mean()) - 10
    ok2 = ok & (l > rel)
    return -0.691 + 10 * np.log10(e[ok2].mean())
def lufs_curto(st, janela=0.4):
    """maior loudness de janela curta (para efeitos: o trecho mais forte de 400 ms; sons menores contam inteiros)"""
    if st.ndim == 1: st = np.stack([st, st], 1)
    y = kpond(np.concatenate([st, np.zeros((secs(0.05), 2))])); b = secs(janela)
    if len(y) <= b: return -0.691 + 10 * np.log10(np.sum(np.sum(y ** 2, axis=0)) / b + 1e-12)
    cs = np.concatenate([np.zeros((1, 2)), np.cumsum(y ** 2, axis=0)]); z = (cs[b:] - cs[:-b]) / b
    return -0.691 + 10 * np.log10(z.sum(1).max() + 1e-12)
def pico_real(st):
    """pico entre amostras (4× sobreamostrado), dBTP"""
    return float(db(np.max(np.abs(signal.resample_poly(st, 4, 1, axis=0)))))
def oitavas(st):
    """energia por oitava (dB relativo ao total): 31…16k"""
    m = st.mean(1) if st.ndim == 2 else st
    f, p = signal.welch(m, SR, nperseg=16384); tot = p.sum() + 1e-20; out = {}
    for c in [31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]:
        out[c] = float(10 * np.log10(p[(f >= c / 1.4142) & (f < c * 1.4142)].sum() / tot + 1e-12))
    return out

# ---------------------------------------------------------------- arquivos
def grava_wav(path, x):
    from scipy.io import wavfile
    wavfile.write(path, SR, np.asarray(x, dtype=np.float32))
def grava_ogg(path, x, q=5):
    tmp = path + '.tmp.wav'; grava_wav(tmp, x)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-c:a', 'libvorbis', '-q:a', str(q), path], check=True)
    os.remove(tmp)
def canais_de(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=channels', '-of', 'csv=p=0', path], capture_output=True, text=True)
    return int(r.stdout.strip() or 2)
def le_jogo(path):
    """lê como o jogo toca: arquivo mono sai igual nos dois canais (o ffmpeg, ao abrir mono em estéreo, baixaria 3 dB)"""
    if canais_de(path) == 1:
        m = le(path, 1); return np.repeat(m, 2, 1)
    return le(path, 2)
def le(path, canais=2):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', str(canais), '-ar', str(SR), '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).reshape(-1, canais).astype(np.float64)
