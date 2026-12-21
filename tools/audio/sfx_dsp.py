"""Ferramentas de síntese dos efeitos (numpy/scipy + um filtro em C). Tudo a 88,2 kHz; decimado para 44,1 kHz no fim."""
import ctypes, os, subprocess, tempfile, zlib
import numpy as np
from scipy import signal

SR = 88200; OUT = 44100
_C = r'''
#include <math.h>
/* filtro de estado variável (TPT) com corte e ressonância variáveis no tempo. m: 0 passa-baixa, 1 banda, 2 alta */
void svf(const double*x,const double*fc,const double*q,double*y,int n,int m,double sr){double a=0,b=0;
 for(int i=0;i<n;i++){double f=fc[i];if(f>sr*.45)f=sr*.45;if(f<5)f=5;double g=tan(M_PI*f/sr),k=1/q[i],h=1/(1+g*(g+k));
  double hp=(x[i]-(g+k)*a-b)*h,bp=g*hp+a,lp=g*bp+b;a=g*hp+bp;b=g*bp+lp;y[i]=m==0?lp:(m==1?bp*k:hp);}}
/* oscilador dente de serra sem serrilhado (polyBLEP) com frequência variável; pw>0 = pulso */
void saw(const double*f,double*y,int n,double sr,double ph,double pw){double p=ph;
 for(int i=0;i<n;i++){double d=f[i]/sr;p+=d;p-=floor(p);double v=2*p-1;
  if(p<d){double t=p/d;v-=t+t-t*t-1;}else if(p>1-d){double t=(p-1)/d;v-=t*t+t+t+1;}
  if(pw>0){double r=p+pw;r-=floor(r);double w=2*r-1;if(r<d){double t=r/d;w-=t+t-t*t-1;}else if(r>1-d){double t=(r-1)/d;w-=t*t+t+t+1;}v=(v-w);}
  y[i]=v;}}
'''
_d = tempfile.mkdtemp(); open(_d + '/f.c', 'w').write(_C)
subprocess.run(['gcc', '-O2', '-shared', '-fPIC', '-o', _d + '/f.so', _d + '/f.c', '-lm'], check=True)
_L = ctypes.CDLL(_d + '/f.so'); _p = np.ctypeslib.ndpointer(np.float64, flags='C')
_L.svf.argtypes = [_p, _p, _p, _p, ctypes.c_int, ctypes.c_int, ctypes.c_double]
_L.saw.argtypes = [_p, _p, ctypes.c_int, ctypes.c_double, ctypes.c_double, ctypes.c_double]

RNG = np.random.default_rng(1)
def seed(name): global RNG; RNG = np.random.default_rng(zlib.crc32(name.encode()))
def N(s): return int(round(s * SR))
def T(s): return np.arange(N(s)) / SR
def arr(v, n): return np.ascontiguousarray(np.broadcast_to(np.asarray(v, float), (n,)).copy())
def _svf(x, fc, q, m):
    y = np.zeros(len(x)); _L.svf(arr(x, len(x)), arr(fc, len(x)), arr(q, len(x)), y, len(x), m, SR); return y
def lp(x, fc, q=.707): return _svf(x, fc, q, 0)
def bp(x, fc, q=1.0): return _svf(x, fc, q, 1)
def hp(x, fc, q=.707): return _svf(x, fc, q, 2)
def noise(s): return RNG.standard_normal(N(s)) * .5
def pink(s):
    n = N(s); X = np.fft.rfft(RNG.standard_normal(n)); f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 15); x = np.fft.irfft(X / np.sqrt(f), n); return x / x.std() * .4
def saw(f, s=None, pw=0.0):
    n = len(f) if np.ndim(f) else N(s); y = np.zeros(n); _L.saw(arr(f, n), y, n, SR, RNG.random(), pw); return y
def sine(f, s=None, ph=0.0):
    n = len(f) if np.ndim(f) else N(s); return np.sin(2 * np.pi * np.cumsum(arr(f, n)) / SR + ph)
def expo(a, b, s, tau): t = T(s); return b + (a - b) * np.exp(-t / tau)
def sweep(a, b, s, k=1.0): u = np.linspace(0, 1, N(s)) ** k; return a * (b / a) ** u
def env(s, a, d, hold=0.0, curve=1.0):
    """ataque em cosseno (sem estalo), sustentação e queda exponencial de constante d"""
    t = T(s); e = np.where(t < a, .5 - .5 * np.cos(np.pi * np.minimum(t / max(a, 1e-5), 1)), np.exp(-np.maximum(0, t - a - hold) / d) ** curve); return e
def pts(s, P):
    """envelope por pontos (t, valor)"""
    return np.interp(T(s), [p[0] for p in P], [p[1] for p in P])
def sat(x, g=1.0, bias=0.0): return (np.tanh(x * g + bias) - np.tanh(bias)) / np.tanh(max(g, 1e-6)) if g > 1 else np.tanh(x * g + bias) - np.tanh(bias)
def mix(*L):
    """soma camadas (sinal, ganho[, início em s]); cada camada entra normalizada pelo pico, então o ganho é o equilíbrio real"""
    n = max(len(l[0]) + (N(l[2]) if len(l) > 2 else 0) for l in L); y = np.zeros(n)
    for l in L:
        o = N(l[2]) if len(l) > 2 else 0; y[o:o + len(l[0])] += l[0] * (l[1] / max(1e-9, np.abs(l[0]).max()))
    return y
def modal(freqs, decs, amps, s):
    t = T(s); y = np.zeros(len(t))
    for f, d, a in zip(freqs, decs, amps): y += a * np.sin(2 * np.pi * f * t + RNG.random() * 6.28) * np.exp(-t / d)
    return y * np.minimum(1, t / .0008)
def crackle(s, dens, lo=300, hi=2500, dec=.004, q=3):
    """estalos granulados: dens = taxa (por s), pode variar no tempo"""
    n = N(s); d = arr(dens, n); hits = np.flatnonzero(RNG.random(n) < d / SR); y = np.zeros(n + N(.1))
    for i in hits:
        f = lo * (hi / lo) ** RNG.random(); D = dec * (.5 + RNG.random() * 1.5); m = N(min(.08, D * 6)); t = np.arange(m) / SR
        g = RNG.standard_normal(m) * .5 + np.sin(2 * np.pi * f * t); y[i:i + m] += g * np.exp(-t / D) * np.minimum(1, t / .0003) * (RNG.random() ** 2 + .1)
    return lp(y[:n], hi * 1.5)
def verb(x, rt=1.5, wet=.3, pre=.012, bright=2500, dark=350, er=.5, stereo=False, tail=None):
    """reverberação por convolução com resposta sintética: primeiras reflexões + cauda cujos agudos morrem antes dos graves"""
    x = x.copy(); fd = min(len(x) // 5, N(.12)); x[-fd:] *= np.cos(np.linspace(0, np.pi / 2, fd)) ** 2          # o som seco nunca termina em degrau
    tl = tail or rt * 1.1; outs = []
    for ch in range(2 if stereo else 1):
        w = RNG.standard_normal(N(tl)); t = T(tl)
        b0 = lp(w, dark); b1 = lp(hp(w, dark), bright); b2 = lp(hp(w, bright), 7000)
        ir = b0 * np.exp(-6.9 * t / (rt * 1.25)) * 1.0 + b1 * np.exp(-6.9 * t / (rt * .75)) + b2 * np.exp(-6.9 * t / (rt * .3)) * .5
        ir *= np.minimum(1, t / .015)
        ir /= np.sqrt((ir ** 2).sum())
        for k in range(7):
            i = N(.006 + .05 * RNG.random()); ir[i] += er * (.3 + .3 * RNG.random()) * RNG.choice([-1, 1]) * (1 - k / 9)
        y = np.concatenate([np.zeros(N(pre)), signal.fftconvolve(x, ir)]); d = np.zeros(len(y)); d[:len(x)] = x
        outs.append(d + y * wet)
    return np.stack(outs, 1) if stereo else outs[0]
# ---------- laços: tudo circular (periódico em L segundos), portanto sem emenda por construção ----------
def cfreq(f, L): return max(1, round(f * L)) / L
def cnoise(L, shape):
    """ruído circular com espectro shape(f)"""
    n = N(L); f = np.fft.rfftfreq(n, 1 / SR); X = np.exp(2j * np.pi * RNG.random(len(f))) * shape(np.maximum(f, 1e-3)); X[0] = 0; X[-1] = 0
    x = np.fft.irfft(X, n); return x / x.std()
def cfilt(x, shape):
    n = len(x); f = np.fft.rfftfreq(n, 1 / SR); return np.fft.irfft(np.fft.rfft(x) * shape(np.maximum(f, 1e-3)), n)
def clfo(L, lo, hi):
    """modulação aleatória lenta circular (desvio 1)"""
    return cnoise(L, lambda f: ((f >= lo) & (f <= hi)) * 1.0)
def LPs(fc, o=4): return lambda f: 1 / np.sqrt(1 + (f / fc) ** o)
def HPs(fc, o=4): return lambda f: 1 / np.sqrt(1 + (fc / f) ** o)
def BUMP(fc, oct_, g): return lambda f: 1 + g * np.exp(-.5 * (np.log2(f / fc) / oct_) ** 2)
def MUL(*S):
    def r(f):
        y = np.ones_like(f)
        for s in S: y = y * s(f)
        return y
    return r
# ---------- medição ----------
def kw(x, sr):
    """ponderação K (BS.1770) via ffmpeg-equivalente: prateleira + passa-alta"""
    f0, G, Q = 1681.974450955533, 3.999843853973347, .7071752369554196; K = np.tan(np.pi * f0 / sr); Vh = 10 ** (G / 20); Vb = Vh ** .4996667741545416; a0 = 1 + K / Q + K * K
    b = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0]; a = [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]; x = signal.lfilter(b, a, x, axis=0)
    f0, Q = 38.13547087602444, .5003270373238773; K = np.tan(np.pi * f0 / sr); d = 1 + K / Q + K * K
    return signal.lfilter([1, -2, 1], [1, 2 * (K * K - 1) / d, (1 - K / Q + K * K) / d], x, axis=0)
def lufs(x, sr, win=.4):
    """maior loudness em janela de 'win' s"""
    y = kw(np.concatenate([x, np.zeros((N(win) if sr == SR else int(win * sr),) + x.shape[1:])]), sr) ** 2
    if y.ndim > 1: y = y.sum(1)
    n = int(win * sr); c = np.cumsum(np.concatenate([[0], y])); return -.691 + 10 * np.log10((c[n:] - c[:-n]).max() / n + 1e-12)
def tpeak(x): return np.abs(signal.resample_poly(x, 4, 1, axis=0)).max()
def db(v): return 20 * np.log10(max(v, 1e-9))
