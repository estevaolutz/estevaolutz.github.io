"""Efeitos sonoros do Patrulha Neon, sintetizados do zero (sem amostras). Cada efeito é feito de camadas (estalo, corpo,
grave, cauda) e sai em várias VARIAÇÕES (sementes e parâmetros diferentes); o jogo ainda sorteia afinação e volume a cada toque.
Uso: python3 tools/audio/sfx.py [prefixo...]   → assets/sfx/NOME_v.ogg   (depois: godot --headless --import)
Todos os arquivos saem com o mesmo volume percebido (ALVO LUFS no trecho mais forte de 400 ms) e pico real <= TETO;
o equilíbrio entre eles é a tabela MIX de audio/snd.gd."""
import sys, os
import numpy as np
from nucleo import *

OUT = os.path.join(ROOT, 'assets', 'sfx')
ALVO = -20.0     # LUFS (janela de 400 ms) de todo one-shot
ALVO_LACO = -24.0
TETO = -1.5      # dBTP

def fin(x, alvo=ALVO, t_in=0.001, t_out=0.012, estereo=None):
    """acabamento: sem DC, começo/fim em zero, volume igualado, pico real limitado"""
    if x.ndim == 1: x = np.stack([x, x], 1)
    x = hp(x, 28, 2)
    x = janela_fim(x, t_in, t_out)
    x = x * lin(alvo - lufs_curto(x))
    for _ in range(4):
        pk = pico_real(x)
        if pk <= TETO: break
        # som muito curto e pontudo: arredonda o pico (tanh) e reajusta, em vez de baixar tudo
        lim = lin(TETO - 0.3); x = np.tanh(x / lim * 0.9) * lim / 0.9 if pk > TETO + 3 else x * lin(TETO - pk - 0.05)
    return janela_fim(x, 0.0005, 0.004)

def grava(nome, v, x, mono=False, q=5, laco=False):
    if not laco:   # 3 ms de silêncio antes: o pré-eco do Vorbis no ataque cai aí e o arquivo começa de fato em zero
        x = np.concatenate([np.zeros((secs(0.003),) + x.shape[1:]), x])
    if mono and x.ndim == 2: x = x.mean(1, keepdims=True) * np.ones((1, 1))
    os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, '%s_%d.ogg' % (nome, v)) if v is not None else os.path.join(OUT, nome + '.ogg')
    grava_ogg(p, x if x.ndim == 2 and x.shape[1] == 2 and not mono else x.reshape(-1), q)
    print('  %-16s %5.0f ms' % (os.path.basename(p), len(x) / SR * 1000), flush=True)

def R(nome, v): return np.random.default_rng(abs(hash((nome, v))) % (2 ** 31) if False else (sum(map(ord, nome)) * 131 + v * 7919))
def var(rng, c, pct): return c * (1 + (rng.random() * 2 - 1) * pct)

# ------------------------------------------------------------------ armas
def shot(v):
    rng = R('shot', v); n = secs(0.17); t = tempo(n)
    f0 = var(rng, 1650, 0.10); f1 = var(rng, 300, 0.10); tq = var(rng, 0.055, 0.2)
    f = f1 + (f0 - f1) * np.exp(-t / (tq / 3))
    corpo = (0.55 * quadrada(f, n, 0.32, rng.random()) + 0.45 * serra(f * 1.007, n, rng.random())) * decai(n, var(rng, 0.036, 0.15))
    corpo = svf(corpo, 1400 + 8000 * np.exp(-t / 0.03), 1.2)
    baque = seno(70 + 130 * np.exp(-t / 0.02), n) * decai(n, 0.03) * 0.55
    estalo = hp(ruido(n, rng), 4500) * decai(n, 0.005) * 0.35
    return fin(corpo + baque + estalo)

def eshot(v):
    rng = R('eshot', v); n = secs(0.26); t = tempo(n)
    f0 = var(rng, 540, 0.12); f = 130 + (f0 - 130) * np.exp(-t / 0.06)
    corpo = fm(f, n, 1.5, 0.5 + 4.0 * np.exp(-t / 0.05)) * decai(n, var(rng, 0.065, 0.15))
    cusp = svf(ruido(n, rng), var(rng, 1200, 0.2), 3.0, 'bp') * decai(n, 0.022) * 0.8
    sub = seno(f * 0.5, n) * decai(n, 0.05) * 0.4
    return fin(lp(corpo + cusp + sub, 5000))

def hit(v, tam):
    rng = R('hit' + tam, v)
    base, dur, tc = {'p': (980, 0.14, 0.028), 'm': (560, 0.22, 0.05), 'g': (270, 0.42, 0.10)}[tam]
    n = secs(dur); t = tempo(n); base = var(rng, base, 0.12); x = np.zeros(n)
    for k, r in enumerate([1.0, 1.47, 2.09, 2.56, 3.37][:4 if tam != 'g' else 5]):
        x += seno(base * var(rng, r, 0.03), n, rng.random()) * decai(n, tc / (1 + 0.5 * k)) / (1 + 0.6 * k)
    estalo = bp(ruido(n, rng), 1800, 7000) * decai(n, 0.006) * 0.9
    x = x * 0.6 + estalo
    if tam != 'p':
        x += seno(55 + (120 if tam == 'g' else 160) * np.exp(-t / 0.03), n) * decai(n, 0.05 if tam == 'm' else 0.11) * (0.5 if tam == 'm' else 0.9)
    if tam == 'g':
        x += lp(ruido(n, rng), 900) * decai(n, 0.07) * 0.5
        x = satura(x, 1.3)
    return fin(x)

def block(v):
    rng = R('block', v); n = secs(0.28); t = tempo(n)
    f = var(rng, 2300, 0.15)
    x = svf(ruido(n, rng), f, 9.0, 'bp') * decai(n, 0.03) * 1.2
    x += (seno(f * 0.78, n) + 0.6 * seno(f * 1.17, n)) * decai(n, 0.07) * 0.25
    x += quadrada(var(rng, 150, 0.1), n) * decai(n, 0.018) * 0.3
    return fin(x)

def reflect(v):
    rng = R('reflect', v); n = secs(0.34); t = tempo(n)
    f0 = var(rng, 1250, 0.12); f = f0 * (1 + 1.1 * (1 - np.exp(-t / 0.04)))
    x = seno(f, n) * decai(n, 0.07)
    x += fm(var(rng, 3100, 0.08), n, 1.41, 2.0 * np.exp(-t / 0.05)) * decai(n, 0.09) * 0.35
    x += hp(ruido(n, rng), 6000) * decai(n, 0.004) * 0.3
    return fin(x)

def missile(v):
    rng = R('missile', v); n = secs(0.5); t = tempo(n)
    env = np.minimum(t / 0.03, 1) * np.exp(-t / var(rng, 0.16, 0.2))
    sopro = svf(ruido(n, rng), expo(n, var(rng, 420, 0.15), var(rng, 2600, 0.15)), 2.5, 'bp') * env
    ronco = lp(serra(expo(n, 120, 62), n) + 0.5 * serra(expo(n, 181, 93), n), 600) * env * 0.5
    estalo = seno(900 * np.exp(-t / 0.01) + 200, n) * decai(n, 0.012) * 0.4
    return fin(sopro + ronco + estalo)

def onda(v):
    rng = R('onda', v); n = secs(0.62); t = tempo(n)
    env = np.sin(np.pi * np.minimum(t / 0.6, 1)) ** 0.7 * np.exp(-t / 0.5)
    f = expo(n, var(rng, 210, 0.08), var(rng, 340, 0.08))
    x = fm(f, n, 0.5, 6.0 * np.sin(np.pi * np.minimum(t / 0.5, 1))) * env
    x += svf(ruido(n, rng), expo(n, 500, 3000), 1.5, 'bp') * env * 0.35
    x += seno(f * 0.5, n) * env * 0.5
    y = pan(x, 0.0); w = pan(svf(ruido(n, rng), 1800, 1.0, 'bp') * env * 0.2, np.sin(2 * np.pi * 3 * t))
    return fin(y + w)

def sino(f, n, rng, tc=0.18, ind=2.0, razao=3.01):
    t = tempo(n); return fm(f, n, razao, ind * np.exp(-t / (tc * 0.6))) * decai(n, tc)

def power(v):
    rng = R('power', v); n = secs(0.7)
    f0 = [587.3, 659.3, 523.3][v % 3]; x = np.zeros(n)
    for k, (m, at) in enumerate([(1.0, 0.0), (1.5, 0.065), (2.25, 0.13)]):
        a = secs(at); s = sino(f0 * m, n - a, rng, 0.16 + 0.04 * k, 1.6) * (0.9 - 0.12 * k)
        x[a:] += s
    x += seno(f0 * 0.5, n) * decai(n, 0.08) * 0.3
    y = pan(x, 0.0) + reverb(x * 0.18, t60=0.7, brilho=7000)[:n]
    return fin(y)

def vida(v):
    rng = R('vida', v); n = secs(1.15); x = np.zeros(n)
    f0 = [440.0, 493.9][v % 2]
    for k, (m, at) in enumerate([(1.0, 0.0), (1.25, 0.08), (1.5, 0.16), (1.875, 0.24), (2.5, 0.34)]):
        a = secs(at); x[a:] += sino(f0 * m, n - a, rng, 0.22 + 0.05 * k, 1.4) * (0.8 - 0.08 * k)
    cama = lp(serra(f0 * 0.5, n) + serra(f0 * 0.7505, n), 1200) * np.minimum(tempo(n) / 0.2, 1) * decai(n, 0.4) * 0.12
    y = pan(x + cama, 0.0) + reverb((x + cama) * 0.22, t60=1.0, brilho=7000)[:n]
    return fin(y)

def dash(v):
    rng = R('dash', v); n = secs(0.3); t = tempo(n)
    env = np.sin(np.pi * np.minimum(t / 0.26, 1)) ** 1.5
    fc = var(rng, 900, 0.15) + var(rng, 2900, 0.15) * np.sin(np.pi * np.minimum(t / 0.22, 1)) ** 2
    x = svf(ruido(n, rng), fc, 2.2, 'bp') * env
    x += seno(expo(n, 180, var(rng, 620, 0.1)), n) * env * 0.18
    x += lp(ruido(n, rng, 'rosa'), 400) * env * 0.5
    return fin(x, t_in=0.004, t_out=0.03)

def charge(v):
    rng = R('charge', v); n = secs(1.1); t = tempo(n); u = t / 1.1
    f = expo(n, var(rng, 105, 0.05), var(rng, 440, 0.05))
    x = serra(f, n) + serra(f * 1.012, n, 0.3) + 0.5 * quadrada(f * 2.0, n, 0.4)
    x = svf(x, expo(n, 300, 4200), 2.5)
    trem = 0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(8 + 26 * u ** 2) / SR)
    x = x * trem * (0.15 + 0.85 * u ** 1.5)
    x += svf(ruido(n, rng), expo(n, 800, 6000), 4.0, 'bp') * u ** 2 * 0.4
    return fin(x, t_in=0.02, t_out=0.012)

def beam(v):
    rng = R('beam', v); n = secs(0.95); t = tempo(n)
    env = np.minimum(t / 0.004, 1) * np.where(t > 0.72, np.exp(-(t - 0.72) / 0.06), 1.0)
    f = var(rng, 72, 0.05)
    x = serra(f, n) + 0.8 * quadrada(f * 2.01, n, 0.3) + 0.5 * serra(f * 3.02, n)
    x = svf(x, 2600 + 900 * np.sin(2 * np.pi * 27 * t), 1.6)
    chiado = bp(ruido(n, rng), 2500, 7000) * (0.5 + 0.5 * np.sin(2 * np.pi * 54 * t)) * 0.35
    ataque = ruido(n, rng) * decai(n, 0.03) * 1.2 + seno(60 + 200 * np.exp(-t / 0.04), n) * decai(n, 0.12) * 1.2
    y = satura((x * 0.5 + chiado) * env + ataque, 1.5)
    return fin(pan(y, 0.0) + reverb(y * 0.12, t60=0.6)[:n], t_out=0.03)

# ------------------------------------------------------------------ explosões
BOOM = {'p': (0.55, 150, 55, 5, 0.5), 'm': (0.95, 120, 44, 9, 0.9), 'g': (1.6, 96, 36, 14, 1.4), 'x': (2.5, 78, 29, 22, 2.2)}
def boom(v, cl, rng=None, extra=0.0):
    rng = rng or R('boom' + cl, v); dur, fa, fb, graos, t60 = BOOM[cl]; n = secs(dur + extra); t = tempo(n)
    k = {'p': 0, 'm': 1, 'g': 2, 'x': 3}[cl]
    estalo = hp(ruido(n, rng), 2500) * decai(n, 0.004 + 0.002 * k) * 0.9
    corpo = svf(ruido(n, rng, 'rosa'), 250 + var(rng, 5200 - 700 * k, 0.15) * np.exp(-t / (dur * 0.13)), 0.8) * np.exp(-t / (dur * 0.2))
    corpo = satura(corpo * 2.2, 1.8)
    f = fb + (fa - fb) * np.exp(-t / (dur * 0.12))
    grave = seno(f * var(rng, 1.0, 0.06), n) * np.exp(-t / (dur * 0.25)) * (0.9 + 0.25 * k)
    grave = satura(grave, 1.2)
    baque = triang(var(rng, 2.0, 0.1) * f, n) * decai(n, 0.03) * 0.5
    centro = estalo + corpo * 0.8 + grave + baque
    st = pan(centro, 0.0)
    # estilhaços: grãos de ruído agudo espalhados no tempo e no estéreo
    for i in range(graos):
        a = secs(0.02 + rng.random() ** 1.6 * dur * 0.6); m = secs(0.012 + rng.random() * 0.05)
        if a + m >= n: continue
        g = svf(ruido(m, rng), 1500 + rng.random() * 5500, 3.0 + rng.random() * 4, 'bp') * decai(m, m / SR / 4) * (0.5 * (1 - a / n) + 0.1)
        st[a:a + m] += pan(g, rng.random() * 1.6 - 0.8)
    st += reverb(centro * (0.10 + 0.04 * k), t60=t60, brilho=5200 - 600 * k, grave=120)[:n]
    st *= np.minimum(1.0, (dur + extra - t) / (dur * 0.35))[:, None] ** 1.5
    return st

def die(v):
    rng = R('die', v); st = boom(v, 'g', rng, 0.3); n = len(st); t = tempo(n)
    # a nave "desliga": serra caindo, picotada (amostra e segura) e apagando
    f = expo(n, var(rng, 950, 0.1), 55)
    g = serra(f, n) + 0.6 * quadrada(f * 0.5, n, 0.25)
    passo = (8 + 60 * t / (n / SR)).astype(int); idx = np.arange(n); g = g[idx - idx % passo]
    g = svf(g, expo(n, 5000, 500), 1.5) * np.exp(-t / 0.35) * 0.55
    rasgo = svf(ruido(n, rng), expo(n, 6000, 700), 2.0, 'bp') * np.exp(-t / 0.2) * 0.4
    return fin(st + pan(g + rasgo, 0.3 * np.sin(2 * np.pi * 5 * t)), t_out=0.08)

def bomb(v):
    rng = R('bomb', v); pre = secs(0.14); st0 = boom(v, 'x', rng, 0.5); n = pre + len(st0); t = tempo(n)
    st = np.zeros((n, 2)); st[pre:] = st0 * 1.2
    # sucção antes do estouro
    u = np.minimum(t / (pre / SR), 1.0)
    suc = svf(ruido(n, rng), 300 + 5000 * u ** 2, 2.0, 'bp') * u ** 3 * (t < pre / SR) * 0.7
    st += pan(suc, 0.0)
    # queda grave longa + onda de choque que varre o estéreo
    tt = np.maximum(t - pre / SR, 0)
    queda = seno(26 + 70 * np.exp(-tt / 0.5), n) * np.exp(-tt / 0.9) * (t >= pre / SR) * 1.3
    st += pan(satura(queda, 1.5), 0.0)
    var_ = svf(ruido(n, rng, 'rosa'), 200 + 4000 * np.exp(-tt / 0.6), 1.2) * np.exp(-tt / 0.8) * (t >= pre / SR) * 0.6
    st += largura(pan(var_, 0.0) + reverb(var_ * 0.3, t60=2.6, brilho=4500)[:n], 1.4)
    return fin(st, t_out=0.15)

def wave(v):
    rng = R('wave', v); n = secs(1.35); t = tempo(n); t0 = var(rng, 0.42, 0.05)
    u = np.minimum(t / t0, 1.0)
    sobe = svf(ruido(n, rng), 300 + 4200 * u ** 2, 3.0, 'bp') * u ** 2 * (t < t0) * 0.6
    sobe += seno(expo(n, 110, 110 * 2 ** (n / SR / t0 * 1.0)), n) * u ** 2 * (t < t0) * 0.2
    tt = np.maximum(t - t0, 0); on = (t >= t0)
    imp = (seno(44 + 60 * np.exp(-tt / 0.05), n) * np.exp(-tt / 0.22) * 1.1 + lp(ruido(n, rng), 2800) * np.exp(-tt / 0.1) * 0.5) * on
    brilho = (seno(var(rng, 1320, 0.02), n) + 0.5 * seno(var(rng, 1980, 0.02), n)) * np.exp(-tt / 0.3) * on * 0.12
    x = sobe + imp + brilho
    return fin(pan(x, 0.0) + reverb(x * 0.2, t60=1.3)[:n], t_in=0.01, t_out=0.1)

# ------------------------------------------------------------------ inimigos / naves-mãe
def espora(v):
    rng = R('espora', v); n = secs(0.34); t = tempo(n)
    f = expo(n, var(rng, 310, 0.08), var(rng, 118, 0.08)) * (1 + 0.04 * np.sin(2 * np.pi * 31 * t))
    x = seno(f, n) * np.minimum(t / 0.008, 1) * decai(n, 0.11) + lp(ruido(n, rng), 700) * decai(n, 0.05) * 0.25
    return fin(x)
def queda(v):
    rng = R('queda', v); n = secs(0.46); t = tempo(n)
    f = expo(n, var(rng, 300, 0.06), var(rng, 88, 0.06))
    x = fm(f, n, 2.0, 1.6 * np.exp(-t / 0.15)) * np.minimum(t / 0.006, 1) * decai(n, 0.16)
    x += seno(f * 0.5, n) * decai(n, 0.14) * 0.6
    return fin(x)
def investida(v):
    rng = R('investida', v); n = secs(0.7); t = tempo(n); u = t / 0.7
    f = expo(n, var(rng, 185, 0.05), var(rng, 58, 0.05))
    x = escada(serra(f, n) + quadrada(f * 0.5, n, 0.3), expo(n, 1500, 260), 0.45, 1.6) * np.minimum(t / 0.02, 1) * (1 - u) ** 0.6
    x += svf(ruido(n, rng), expo(n, 3500, 500), 2.0, 'bp') * (1 - u) * 0.3
    return fin(x, t_out=0.05)
def portal(v):
    rng = R('portal', v); n = secs(2.3); t = tempo(n); u = t / 2.3
    a = seno(expo(n, 120, 900), n) * 0.6 + seno(expo(n, 180, 1350), n) * 0.3
    b = escada(serra(expo(n, 60, 500), n) + serra(expo(n, 60.6, 505), n), expo(n, 300, 5000), 0.3, 1.2) * 0.6
    c = svf(ruido(n, rng), expo(n, 400, 7000), 3.0, 'bp') * 0.5
    env = (0.1 + 0.9 * u ** 1.6) * np.minimum(1, (2.3 - t) / 0.12)
    trem = 0.7 + 0.3 * np.sin(2 * np.pi * np.cumsum(4 + 20 * u ** 2) / SR)
    st = pan((a + b) * env * trem, 0.0) + pan(c * env, 0.8 * np.sin(2 * np.pi * np.cumsum(1 + 6 * u) / SR))
    return fin(st + reverb(st.mean(1) * 0.15, t60=1.5)[:n], t_in=0.03, t_out=0.1)
def furia(v):
    rng = R('furia', v); n = secs(1.2); t = tempo(n)
    f = var(rng, 82, 0.04)
    x = escada(serra(f, n) + serra(f * 1.498, n) + quadrada(f * 0.5, n, 0.3), 400 + 3000 * np.exp(-t / 0.25), 0.5, 2.0)
    x *= np.minimum(t / 0.01, 1) * np.exp(-t / 0.45) * (1 + 0.5 * np.sin(2 * np.pi * 17 * t))
    x += lp(ruido(n, rng), 2500) * decai(n, 0.08) * 0.6 + seno(40 + 80 * np.exp(-t / 0.05), n) * decai(n, 0.25)
    return fin(pan(x, 0.0) + reverb(x * 0.2, t60=1.4)[:n], t_out=0.1)

# ------------------------------------------------------------------ menus
def ui_move(v):
    rng = R('ui_move', v); n = secs(0.07); t = tempo(n)
    x = seno(var(rng, 1400, 0.03), n) * decai(n, 0.012) + hp(ruido(n, rng), 5000) * decai(n, 0.002) * 0.3
    return fin(x, t_out=0.01)
def ui_ok(v):
    rng = R('ui_ok', v); n = secs(0.42); x = np.zeros(n)
    for m, at in [(1.0, 0.0), (1.5, 0.07)]:
        a = secs(at); x[a:] += sino(880 * m, n - a, rng, 0.12, 1.2)
    return fin(pan(x, 0.0) + reverb(x * 0.12, t60=0.5)[:n])
def ui_back(v):
    rng = R('ui_back', v); n = secs(0.36); x = np.zeros(n)
    for m, at in [(1.0, 0.0), (0.667, 0.07)]:
        a = secs(at); x[a:] += sino(784 * m, n - a, rng, 0.10, 0.9)
    return fin(pan(x, 0.0) + reverb(x * 0.1, t60=0.4)[:n])

# ------------------------------------------------------------------ laços (calculados em domínio circular: emenda exata)
def ruido_circ(n, rng, forma):
    """ruído periódico em n amostras com o espectro dado por forma(f) (ganho linear)"""
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    x = np.fft.irfft(X * forma(f), n); return x / (np.std(x) + 1e-12)
def faixa(f, f0, larg):
    return np.exp(-0.5 * (np.log2(np.maximum(f, 1) / f0) / larg) ** 2)
def fin_laco(x, alvo=ALVO_LACO):
    if x.ndim == 1: x = np.stack([x, x], 1)
    x = x - x.mean(0); x = x * lin(alvo - lufs(np.concatenate([x, x]), portao=False))
    pk = pico_real(np.concatenate([x, x, x])[len(x) - 100:2 * len(x) + 100])
    if pk > TETO: x *= lin(TETO - pk)
    return x
def cic(freq, dur): return round(freq * dur) / dur     # frequência com nº inteiro de ciclos no laço

def laser_loop():
    rng = np.random.default_rng(11); dur = 2.0; n = secs(dur); t = tempo(n)
    f = cic(118, dur)
    x = serra(f, n) * 0.5 + quadrada(cic(236.5, dur), n, 0.35) * 0.3 + seno(cic(59, dur), n) * 0.4
    X = np.fft.rfft(x); fr = np.fft.rfftfreq(n, 1 / SR); x = np.fft.irfft(X / (1 + (fr / 2600) ** 4), n)
    x *= 0.75 + 0.25 * np.sin(2 * np.pi * cic(31, dur) * t)
    ch = ruido_circ(n, rng, lambda f: faixa(f, 3200, 0.5)) * (0.6 + 0.4 * np.sin(2 * np.pi * cic(62, dur) * t)) * 0.22
    return fin_laco(x + ch)
def laser_on(v):
    rng = R('laser_on', v); n = secs(0.2); t = tempo(n)
    x = serra(expo(n, var(rng, 60, 0.2), var(rng, 240, 0.2)), n, rng.random()) * decai(n, var(rng, 0.06, 0.3)) + hp(ruido(n, rng), 3000) * decai(n, 0.01) * 0.5
    return fin(lp(x, 4000))
def laser_off(v):
    rng = R('laser_off', v); n = secs(0.22); t = tempo(n)
    x = serra(expo(n, var(rng, 240, 0.2), var(rng, 50, 0.2)), n, rng.random()) * decai(n, var(rng, 0.05, 0.3)) + lp(ruido(n, rng), 1200) * decai(n, 0.03) * 0.3
    return fin(lp(x, 3000))

def motor(tipo):
    """jato da nave: quase só ar (ruído moldado), sem nota fixa — não vira zumbido constante"""
    rng = np.random.default_rng({'idle': 21, 'fast': 22, 'boost': 23}[tipo]); dur = 4.0; n = secs(dur); t = tempo(n)
    if tipo == 'idle':
        forma = lambda f: faixa(f, 160, 0.9) + 0.25 * faixa(f, 900, 0.8)
        am = 1 + 0.10 * np.sin(2 * np.pi * cic(0.75, dur) * t) + 0.05 * np.sin(2 * np.pi * cic(7, dur) * t)
    elif tipo == 'fast':
        forma = lambda f: 0.8 * faixa(f, 260, 0.9) + 0.6 * faixa(f, 1500, 0.9)
        am = 1 + 0.08 * np.sin(2 * np.pi * cic(1.25, dur) * t) + 0.06 * np.sin(2 * np.pi * cic(11, dur) * t)
    else:
        forma = lambda f: 0.6 * faixa(f, 350, 0.8) + 1.0 * faixa(f, 2600, 0.8)
        am = 1 + 0.10 * np.sin(2 * np.pi * cic(17, dur) * t)
    l = ruido_circ(n, rng, forma) * am; r = ruido_circ(n, rng, forma) * am
    m = (l + r) / 2; s = (l - r) / 2 * 0.5
    return fin_laco(np.stack([m + s, m - s], 1))

# ------------------------------------------------------------------ lista
LISTA = []
def reg(nome, f, nvar, mono=True, **kw): LISTA.append((nome, f, nvar, mono, kw))
reg('shot', shot, 6); reg('eshot', eshot, 5)
for tam in 'pmg': reg('hit_' + tam, lambda v, tam=tam: hit(v, tam), 4)
reg('block', block, 4); reg('reflect', reflect, 4); reg('missile', missile, 4); reg('onda', onda, 3, False)
reg('power', power, 3, False); reg('vida', vida, 2, False); reg('dash', dash, 4)
reg('charge', charge, 2); reg('beam', beam, 3, False)
for cl in 'pmgx': reg('boom_' + cl, lambda v, cl=cl: fin(boom(v, cl), t_out=0.06), 4, False)
reg('die', die, 3, False); reg('bomb', bomb, 2, False); reg('wave', wave, 3, False)
reg('espora', espora, 3); reg('queda', queda, 2); reg('investida', investida, 2); reg('portal', portal, 1, False); reg('furia', furia, 2, False)
reg('ui_move', ui_move, 2); reg('ui_ok', ui_ok, 1, False); reg('ui_back', ui_back, 1, False)
reg('laser_on', laser_on, 2); reg('laser_off', laser_off, 2)

if __name__ == '__main__':
    so = sys.argv[1:]
    quer = lambda nome: not so or any(nome.startswith(s) for s in so)
    for nome, f, nvar, mono, kw in LISTA:
        if not quer(nome): continue
        for v in range(nvar): grava(nome, v, f(v), mono)
    if quer('laser_loop'): grava('laser_loop', None, laser_loop(), True, laco=True)
    for tipo in ['idle', 'fast', 'boost']:
        if quer('engine_' + tipo): grava('engine_' + tipo, None, motor(tipo), False, q=4, laco=True)
