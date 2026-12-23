#!/usr/bin/env python3
"""Efeitos do Circuito Fantasma, sintetizados do zero (sem amostras de terceiros).
python3 tools/audio/sfx.py [nome ...]   → assets/sfx/*.ogg   (sem nomes = todos)
One-shots: camadas transiente + corpo + cauda. Laços: calculados no domínio circular (sem emenda por construção).
Níveis dos arquivos: one-shots até -16 LUFS (janela de 400 ms) com pico real <= -1,5 dBTP; laços a -20 LUFS.
O equilíbrio do jogo está em audio/efx.gd (tabela MIX), não aqui."""
import sys, os, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfx_dsp as D
from sfx_dsp import *
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'sfx')
S = {}; LOOPS = {}
def shot(name, var=1, q=5, lu=-16.0):
    def w(f):
        for v in range(var): S[name + ('_%d' % v if var > 1 else '')] = (f, v, q, lu)
        return f
    return w
def loop(name, q=5, lu=-20.0):
    def w(f): LOOPS[name] = (f, q, lu); return f
    return w

# ============ explosões ============
def _boom(s, v, big):
    seed('boom%d%d' % (big, v)); k = [1, .88, 1.13][v]; t = T(s)
    crack = hp(noise(.05), 700) * env(.05, .0004, .006) + modal([310 * k, 523 * k, 811 * k], [.012, .009, .006], [.5, .35, .25], .05)
    w = noise(s)
    body = lp(w, (5200 if big else 3800) * k * np.exp(-t / (.16 if big else .09)) + 130, .8) * env(s, .001, .30 if big else .16, .05)          # massa de ar: brilho some rápido
    body = sat(body * 3.2, 2.2)
    f = (44 if big else 58) * k; sub = sine(f * .62 + (f * 2.6) * np.exp(-t / .055) + f * .38 * np.exp(-t / .5)) * env(s, .002, .62 if big else .28, .06); sub = sat(sub, 1.8)
    second = lp(noise(s), 700 * np.exp(-t / .5) + 90) * env(s, .05, .42 if big else .2) * (1 + .5 * lp(noise(s), 14) * 6)       # segunda onda, revolvida
    mid = bp(noise(s), (900 if big else 1150) * k * np.exp(-t / .35) + 240, .8) * env(s, .0008, .24 if big else .12, .03) * (1 + .6 * lp(noise(s), 50) * 5)          # rasgo médio: é o que se ouve em celular
    deb = crackle(s, (260 if big else 130) * np.exp(-t / (.5 if big else .25)) * (t > .04), 240 * k, 1900 * k, .007) * np.exp(-t / (.7 if big else .35))
    rum = lp(pink(s), 150) * env(s, .12, .9 if big else .35) * (1 + .6 * np.interp(t, np.linspace(0, s, 40), RNG.random(40) * 2 - 1))
    x = sat(mix((crack, .9), (body, 1.0), (mid, .95), (sub, .36), (second, .34 if big else .2), (deb, .4), (rum, .2 if big else .08)), 2.2)
    return verb(x, 3.2 if big else 1.7, .42 if big else .3, .018, 1500, 260, stereo=big, tail=3.0 if big else 1.6)
@shot('boom', 3)
def f(v): return _boom(1.1, v, 0)
@shot('boom_big', 3)
def f(v): return _boom(2.6, v, 1)

# ============ armas ============
@shot('laser', 3)
def f(v):
    seed('laser%d' % v); s = .55; t = T(s); k = [1, .93, 1.08][v]
    click = hp(noise(.02), 900) * env(.02, .0003, .0022)
    fc = k * (150 + 1900 * np.exp(-t / .022) + 520 * np.exp(-t / .11))
    a = saw(fc) + saw(fc * 1.011) + .7 * saw(fc * .5)
    a = lp(sat(a, 1.6), 900 + 5200 * np.exp(-t / .05), 1.6) * env(s, .0008, .085)
    ring = sine(fc * 1.52) * sine(fc * .37 + 60) * env(s, .001, .13)                              # plasma: anel inarmônico
    air = bp(noise(s), 500 + 2600 * np.exp(-t / .09), 1.1) * env(s, .001, .1)
    sub = sine(48 + 130 * np.exp(-t / .03)) * env(s, .001, .11, .02)
    siz = crackle(s, 500 * np.exp(-t / .12), 700, 2600, .002) * env(s, .01, .16)
    x = sat(mix((click, .7), (a, .9), (ring, .4), (air, .5), (sub, .5), (siz, .22)), 2.0)
    return verb(x, 1.1, .3, .02, 1600, 300, tail=.9)
@shot('missile', 2)
def f(v):
    seed('missile%d' % v); s = 1.5; t = T(s); k = [1, .92][v]
    thump = sine(52 * k + 120 * np.exp(-t / .03)) * env(s, .001, .13, .02)
    lat = modal([190 * k, 437 * k, 702 * k, 1130 * k], [.05, .035, .02, .012], [.7, .5, .3, .15], .3)              # trava do lançador
    ign = hp(noise(.08), 400) * env(.08, .001, .015)
    r = pink(s) * (1 + .7 * lp(noise(s), 45) * 5)
    away = pts(s, [(0, 0), (.05, 1), (.35, .9), (1.5, 0)]) ** 1.4
    roar = lp(sat(r * 2.2, 2), pts(s, [(0, 900), (.09, 4200), (.5, 2300), (1.5, 420)]), .9) * away
    ton = lp(saw(k * pts(s, [(0, 70), (.12, 185), (.5, 150), (1.5, 88)])) * (1 + .5 * lp(noise(s), 60) * 4), 800) * away
    x = sat(mix((thump, .6), (lat, .45), (ign, .5, .012), (roar, 1.0, .015), (ton, .4, .015)), 1.8)
    return verb(x, 1.5, .28, .02, 1500, 280, tail=1.0)
@shot('mine')
def f(v):
    seed('mine'); s = .9; t = T(s)
    clunk = modal([96, 171, 303, 488, 760, 1190], [.11, .1, .07, .05, .03, .015], [1, .7, .55, .35, .2, .1], .6)
    rel = hp(noise(.03), 500) * env(.03, .0005, .005)
    serv = lp(saw(sweep(95, 210, .22), None, .3), 900, 2) * env(.22, .02, .3) * pts(.22, [(0, 1), (.18, 1), (.22, 0)])
    arm = lp(mix((sine(233, .3), 1), (sine(349.5, .3), .5), (sine(466.5, .3), .25)), 1500) * env(.3, .004, .075)
    hum = sat(sine(58, s) + .5 * sine(116.7, s), 2) * env(s, .15, .22) * (1 + .4 * sine(11, s))
    x = mix((rel, .45), (clunk, 1), (bp(noise(s), 750, .8) * env(s, .001, .025), .6), (serv, .4, .1), (arm, .5, .33), (hum, .3, .1))
    return verb(sat(x, 1.4), 1.0, .22, .012, 1500, 300, tail=.8)
@shot('emp')
def f(v):
    seed('emp'); s = 1.9; t = T(s)
    suck = lp(noise(.07), sweep(300, 4000, .07)) * np.linspace(0, 1, N(.07)) ** 2.5
    hit = sine(36 + 150 * np.exp(-t / .05)) * env(s, .001, .45, .05)
    # onda de energia: ruído com pente varrido (flanger) que abre e afunda
    w = pink(s); d = (.0006 + .0065 * (1 - np.exp(-t / .5))) * SR; i = np.arange(len(w)) - d; i0 = np.clip(i.astype(int), 0, None); fr = i - np.floor(i)
    fl = w + .85 * (w[i0] * (1 - fr) + w[np.minimum(i0 + 1, len(w) - 1)] * fr)
    wave = lp(fl, 260 + 3600 * np.exp(-t / .26), 1.0) * env(s, .004, .42)
    ton = sum(saw(f * (1 + .55 * np.exp(-t / .12)) * 2 ** (-t * .22)) for f in (73.4, 74.1, 110.4, 147.6)); ton = lp(sat(ton, 1.2), 240 + 1900 * np.exp(-t / .22), 2) * env(s, .003, .4)
    arc = crackle(s, 420 * np.exp(-t / .5), 500, 2600, .003) * (.4 + .6 * (sine(23, s) > 0)) * env(s, .02, .5)
    x = sat(mix((suck, .4), (hit, .42, .055), (wave, 1.0, .055), (ton, .6, .055), (arc, .35, .07)), 1.8)
    return verb(x, 2.4, .35, .02, 1600, 260, stereo=True, tail=1.9)
@shot('shield')
def f(v):
    seed('shield'); s = 1.3; t = T(s); e = pts(s, [(0, 0), (.03, .5), (.38, 1), (.55, .75), (1.3, 0)]) ** 1.5
    fs = [98, 146.8, 196.4, 293.9, 441.2]; g = 1 - .45 * np.exp(-t / .1)
    p = sum((saw(f * g) + saw(f * g * 1.006) + saw(f * g * .9945)) * a for f, a in zip(fs, [1, .8, .7, .45, .25]))
    p = lp(p, pts(s, [(0, 200), (.36, 2100), (.7, 900), (1.3, 260)]), 1.8) * e
    fld = bp(pink(s), pts(s, [(0, 250), (.36, 1500), (1.3, 420)]), 1.6) * e * (1 + .35 * sine(pts(s, [(0, 9), (.4, 26), (1.3, 14)])))
    lock = mix((sine(70 + 90 * np.exp(-T(.4) / .02)) * env(.4, .001, .09), 1), (modal([587, 881, 1177, 1764], [.16, .12, .08, .04], [.3, .22, .12, .05], .4), .5))
    x = sat(mix((p, .7), (fld, .5), (lock, .75, .37)), 1.4)
    return verb(x, 1.8, .34, .015, 2200, 300, tail=1.3)
@shot('shieldHit', 2)
def f(v):
    seed('shieldHit%d' % v); s = .9; t = T(s); k = [1, 1.09][v]
    imp = hp(noise(.03), 500) * env(.03, .0004, .004); sub = sine(55 + 160 * np.exp(-t / .025)) * env(s, .001, .13, .02)
    bell = modal(k * np.array([221, 343, 517, 688, 951, 1310, 1720]), [.34, .28, .22, .17, .11, .07, .04], [1, .8, .7, .5, .35, .2, .12], s) * (1 + .5 * sine(31 * k, s) * np.exp(-t / .2))
    zap = bp(noise(s), 700 + 2600 * np.exp(-t / .06), 1.4) * env(s, .001, .09) ; arc = crackle(s, 380 * np.exp(-t / .16), 600, 2600, .0025)
    x = sat(mix((imp, .6), (sub, .55), (bell, .75), (zap, .6), (arc, .3)), 1.7)
    return verb(x, 1.4, .3, .012, 1900, 300, tail=1.0)

# ============ propulsão ============
@shot('turbo', 2)
def f(v):
    seed('turbo%d' % v); s = 2.0; t = T(s); k = [1, .94][v]
    kick = sat(sine(40 * k + 120 * np.exp(-t / .04)) * env(s, .001, .22, .03), 1.5); ign = hp(noise(.1), 250) * env(.1, .0008, .014)
    r = pink(s) * (1 + .55 * lp(noise(s), 70) * 5); e = pts(s, [(0, 0), (.02, .7), (.13, 1), (.6, .7), (2, 0)]) ** 1.5
    roar = lp(sat(r * 2.4, 2.2), pts(s, [(0, 700), (.1, 4300), (.7, 2000), (2, 350)]), .8) * e
    tb = pts(s, [(0, 48), (.22, 112), (.9, 122), (2, 84)]) * k; tur = sum(saw(tb * m) for m in (1, 1.009, 1.503, 2.011)); tur = lp(sat(tur * .6 * (1 + .5 * lp(noise(s), 40) * 4), 1.6), pts(s, [(0, 300), (.2, 1700), (2, 260)]), 1.5) * e
    spool = sine(pts(s, [(0, 380), (.45, 1050), (1.1, 1160), (2, 700)]) * k) * e * (.6 + .4 * lp(noise(s), 30) * 5)
    pop = crackle(s, 60 * np.exp(-t / .5), 150, 900, .009)
    x = sat(mix((kick, .7), (ign, .5), (roar, 1.0), (tur, .55), (spool, .12), (pop, .3)), 1.8)
    return verb(x, 1.6, .25, .02, 1500, 260, tail=1.0)
@shot('boostPad')
def f(v):
    seed('boostPad'); s = 1.0; t = T(s); e = pts(s, [(0, 0), (.012, .8), (.12, 1), (1, 0)]) ** 1.8
    f0 = pts(s, [(0, 62), (.2, 165), (1, 190)]); coil = sum(saw(f0 * m) for m in (1, 1.007, 2.003)); coil = lp(coil * (.55 + .45 * sine(pts(s, [(0, 18), (.3, 52), (1, 60)]))), pts(s, [(0, 350), (.16, 2300), (1, 300)]), 2.2) * e   # bobinas magnéticas em sequência
    kick = sine(46 + 130 * np.exp(-t / .03)) * env(s, .001, .12, .02); air = bp(pink(s), pts(s, [(0, 400), (.18, 2100), (1, 500)]), .9) * e
    x = sat(mix((hp(noise(.02), 600) * env(.02, .0004, .003), .5), (kick, .5), (coil, .8), (air, .6)), 1.6)
    return verb(x, 1.1, .24, .015, 1700, 300, tail=.8)
@shot('thr', 3, lu=-17)
def f(v):   # acelerar: a câmara acende, o jato enche e a turbina sobe de giro (22/12/2026)
    seed('thr%d' % v); s = 1.25; t = T(s); k = [1, .92, 1.07][v]
    kick = sat(sine(k * (46 + 95 * np.exp(-t / .035))) * env(s, .001, .13, .02), 1.6)
    tick = modal([180 * k, 395 * k, 730 * k], [.03, .018, .01], [.8, .5, .3], .12)                       # válvula abrindo
    e = pts(s, [(0, 0), (.03, .55), (.16, 1), (.5, .62), (1.25, 0)]) ** 1.4
    roar = lp(sat(pink(s) * (1 + .5 * lp(noise(s), 60) * 5) * 2.2, 2.0), pts(s, [(0, 420), (.16, 3100), (.55, 1500), (1.25, 300)]), .85) * e
    tb = pts(s, [(0, 44), (.3, 92), (1.25, 108)]) * k; tur = lp(sat(sum(saw(tb * m) for m in (1, 1.0085, 1.503)) * .7, 1.5), pts(s, [(0, 260), (.22, 1500), (1.25, 300)]), 1.6) * e
    spool = (sine(pts(s, [(0, 260), (.5, 760), (1.25, 900)]) * k) + .4 * sine(pts(s, [(0, 392), (.5, 1144), (1.25, 1350)]) * k)) * pts(s, [(0, 0), (.12, .7), (.5, 1), (1.25, 0)])
    return verb(sat(mix((kick, .75), (tick, .35), (roar, 1.0), (tur, .7), (spool, .13), (crackle(s, 50 * np.exp(-t / .25), 160, 1000, .007), .22)), 1.7), 1.0, .2, .012, 1600, 280, tail=.7)
@shot('lift', 2, lu=-19)
def f(v):   # soltar o acelerador: o ar represado escapa em sopros cada vez mais lentos e a turbina cai
    seed('lift%d' % v); s = 1.0; t = T(s); k = [1, .9][v]
    fl = np.cumsum(pts(s, [(0, 31), (.35, 19), (1, 11)]) * k) / SR; puff = np.maximum(0, np.sin(2 * np.pi * fl)) ** 1.6 * np.exp(-t / .26)
    air = bp(noise(s), pts(s, [(0, 1500), (.3, 900), (1, 480)]) * k, .8) * (puff + .22 * np.exp(-t / .16)); body = lp(pink(s), pts(s, [(0, 700), (1, 160)])) * env(s, .004, .22, .02) * (.5 + puff)
    fall = sine(pts(s, [(0, 820), (.6, 430), (1, 330)]) * k) * env(s, .01, .26, .03)
    return verb(mix((air, 1.0), (body, .7), (fall, .1)), .8, .18, .01, 1700, 300, tail=.5)
@shot('brk', 2, lu=-17)
def f(v):   # freio: as conchas do reversor batem e o jato vira para a frente
    seed('brk%d' % v); s = .95; t = T(s); k = [1, .91][v]
    clunk = modal([96 * k, 171 * k, 288 * k, 447 * k], [.07, .05, .035, .02], [1, .7, .45, .25], .35); clk = np.zeros(N(s)); clk[:len(clunk)] += clunk; o = N(.055); clk[o:o + len(clunk)] += clunk * .6
    e = pts(s, [(0, 0), (.05, .5), (.13, 1), (.45, .5), (.95, 0)]) ** 1.3
    rev = bp(sat(noise(s) * (1 + .6 * np.sin(2 * np.pi * np.cumsum(pts(s, [(0, 46), (.95, 24)])) / SR)) * 2, 1.8), pts(s, [(0, 1700), (.2, 820), (.95, 330)]) * k, .7) * e
    low = lp(pink(s), pts(s, [(0, 420), (.95, 120)])) * e; mag = lp(saw(pts(s, [(0, 210), (.95, 88)]) * k, None, .3), pts(s, [(0, 1100), (.95, 260)]), 2.0) * e
    return verb(sat(mix((clk, .8), (rev, 1.0), (low, .7), (mag, .32)), 1.6), .9, .2, .012, 1600, 280, tail=.6)
def _whoosh(s, pk, f1, f2, f3, q=.9, low=.4):
    e = pts(s, [(0, 0), (pk * s, 1), (s, 0)]); e = np.sin(e * np.pi / 2) ** 2.4; c = pts(s, [(0, f1), (pk * s, f2), (s, f3)])
    n = pink(s); return mix((bp(n, c, q) * e, 1.0), (hp(lp(pink(s), c * .5), 60) * e, low), (bp(noise(s), c * 1.7, 1.2) * e ** 2, .12))
@shot('knife', 3)
def f(v):   # giro de 90 graus: o ar cortado pela asa, com o servo do casco
    seed('knife%d' % v); s = .42; k = [1, .9, 1.1][v]; w = _whoosh(s, .3, 330 * k, 1750 * k, 420 * k, 1.0, .55)
    serv = lp(saw(pts(s, [(0, 80), (.12, 175), (.42, 120)]) * k, None, .25), 700, 1.5) * pts(s, [(0, 0), (.03, 1), (.16, .6), (.3, 0)])
    lock = modal([128 * k, 251 * k, 417 * k], [.04, .03, .018], [1, .6, .3], .2)
    return verb(mix((w, 1.0), (serv, .22), (lock, .35, .15)), .7, .18, .01, 1500, 300, tail=.45)
@shot('pass', 3)
def f(v):   # nave rival cruzando: sopro com queda Doppler
    seed('pass%d' % v); s = 1.0; k = [1, .88, 1.12][v]; t = T(s); dop = 1 + .22 * np.tanh((.36 - t) / .09)
    e = 1 / (1 + ((t - .36) / .085) ** 2); e *= pts(s, [(0, 0), (.06, 1), (.8, 1), (1, 0)])
    j = lp(bp(pink(s) * (1 + .5 * lp(noise(s), 60) * 4), 900 * k * dop, .6), 3200) * e; en = lp(sat(sum(saw(m * 118 * k * dop) for m in (1, 1.012, 1.5)), 1.2), 1100 * dop, 1.2) * e
    return verb(mix((j, 1.0), (en, .6)), 1.0, .2, .012, 1500, 300, tail=.6)
@shot('tun', 2)
def f(v):   # boca do túnel (0 entra, 1 sai)
    seed('tun%d' % v); s = .7; w = _whoosh(s, .22 if v == 0 else .3, 700 if v == 0 else 260, 900 if v == 0 else 1500, 180 if v == 0 else 600, .8, .9)
    return verb(mix((w, 1), (sine(sweep(88, 44, s)) * env(s, .02, .16), .7 if v == 0 else .3)), 1.6 if v == 0 else .6, .45 if v == 0 else .15, .01, 1300, 300, tail=1.0)

# ============ contato ============
@shot('scrape', 3)
def f(v):
    seed('scrape%d' % v); s = .5; t = T(s); k = [1, .89, 1.12][v]
    n = noise(s); st = np.clip(lp(noise(s), 55) * 7, -.6, 1.4) + .6                               # agarra e solta
    met = sum(bp(n * st, f * k * (1 + .02 * lp(noise(s), 12) * 5), 14) * a for f, a in ((187, 1), (311, 1), (523, .9), (842, .7), (1320, .45), (1870, .25)))
    grit = lp(hp(n * st, 500), 2400) * .35; imp = sine(60 + 110 * np.exp(-t / .02)) * env(s, .001, .06, .01) + modal([143 * k, 262 * k, 431 * k], [.07, .05, .03], [.6, .5, .3], s)
    x = sat(mix((met * env(s, .003, .12, .08), 1), (grit * env(s, .002, .09, .05), .5), (imp, .6), (crackle(s, 200 * np.exp(-t / .12), 500, 2300, .002), .3)), 1.9)
    return verb(x, .9, .2, .01, 1600, 300, tail=.6)
@shot('field', 2)
def f(v):   # pouso no colchão magnético: compressão grave, sem pancada
    seed('field%d' % v); s = 1.1; t = T(s); k = [1, .92][v]
    c = sat(sine(k * (44 + 62 * np.exp(-t / .07) + 7 * np.sin(2 * np.pi * 6.5 * t) * np.exp(-t / .3))) * env(s, .012, .3, .05), 1.6)
    hum = lp(saw(k * 88, s) + saw(k * 88.9, s) + .6 * saw(k * 132.4, s), 200 + 900 * np.exp(-t / .1), 1.6) * env(s, .015, .24) * (1 + .45 * np.sin(2 * np.pi * 6.5 * t + 1))
    air = lp(pink(s), 250 + 1700 * np.exp(-t / .08)) * env(s, .01, .13)
    return verb(mix((c, .5), (hum, .9), (air, .8)), 1.1, .22, .012, 1300, 280, tail=.7)
@shot('fall')
def f(v):
    seed('fall'); s = 2.0; t = T(s); f0 = 150 * 2 ** (-t * 1.35); a = pts(s, [(0, 0), (.05, 1), (.6, .9), (2, 0)]) ** 1.3
    m = lp(sat(sum(saw(f0 * r) for r in (1, 1.013, 1.498)) * (1 + .5 * lp(noise(s), 25) * 6), 1.5), 250 + 1500 * np.exp(-t / .6), 1.4) * a
    wind = bp(pink(s), 420 + 700 * np.sin(np.pi * np.minimum(1, t / 1.6)), .9) * pts(s, [(0, 0), (.7, 1), (1.5, .7), (2, 0)]); trip = mix((hp(noise(.03), 400) * env(.03, .0006, .006), .5), (sine(48 + 110 * np.exp(-T(.4) / .03)) * env(.4, .001, .1), 1))
    return verb(mix((trip, .7), (m, 1.0), (wind, .7)), 2.4, .38, .03, 1300, 260, tail=1.6)

# ============ itens, avisos e placar ============
@shot('pickup')
def f(v):   # coleta + roleta: engate e o seletor girando e freando em 0,8 s
    seed('pickup'); s = .82; L = [(sine(62 + 100 * np.exp(-T(.3) / .02)) * env(.3, .001, .07), .8), (hp(noise(.02), 500) * env(.02, .0004, .003), .4), (_whoosh(.35, .25, 350, 1300, 500), .5)]
    tt = .09; dt = .042; i = 0
    while tt < .78:
        f = [392, 440, 523][i % 3]; L.append((mix((modal([f * .5, f, f * 1.51, f * 2.76], [.02, .016, .01, .006], [.7, 1, .4, .2], .08), 1), (hp(noise(.01), 800) * env(.01, .0003, .001), .35)), .3, tt)); tt += dt; dt *= 1.16; i += 1
    return verb(mix(*L), .7, .15, .01, 1700, 300, tail=.4)
@shot('itemReady')
def f(v):
    seed('itemReady'); s = .7
    lock = mix((modal([147, 293.7, 440.5, 588, 882], [.14, .2, .18, .1, .05], [.6, 1, .7, .3, .12], s), .6), (sine(66 + 90 * np.exp(-T(s) / .018)) * env(s, .001, .07), .8), (hp(noise(.02), 600) * env(.02, .0003, .003), .5))
    pad = lp(sum(saw(f, s) for f in (146.8, 147.6, 220.2, 293.9)), 300 + 1500 * np.exp(-T(s) / .09), 1.5) * env(s, .004, .13)
    return verb(mix((lock, .8), (pad, .4)), 1.1, .25, .012, 2000, 300, tail=.7)
def _tone(f, s, d, br=900, a=.004):
    t = T(s); return lp(sat(saw(f, s) + saw(f * 1.004, s) + .8 * saw(f * .5, s), 1.2), br * (.4 + np.exp(-t / d)), 1.5) * env(s, a, d)
@shot('alert')
def f(v):   # radar: alguém colado atrás (dois pulsos graves)
    seed('alert'); p = lambda: mix((_tone(311, .22, .05, 1300), .5), (_tone(208, .22, .06, 900), .5), (sine(311, .22) * env(.22, .003, .05), .5), (hp(noise(.01), 600) * env(.01, .0004, .002), .2))
    return verb(mix((p(), 1), (p(), .85, .13)), .6, .16, .012, 1500, 300, tail=.4)
@shot('warn')
def f(v):   # energia baixa: três pulsos descendentes, de cabine
    seed('warn'); L = []
    for i in range(3):
        s = .24; f0 = sweep(370, 262, s, .6); b = lp(sat(saw(f0) + .8 * saw(f0 * 1.498), 1.4), 1500, 1.2) * pts(s, [(0, 0), (.008, 1), (.15, .8), (.24, 0)]); L += [(b, .45, i * .27), (sine(f0 * .5) * pts(s, [(0, 0), (.01, 1), (.24, 0)]), .5, i * .27)]
    return verb(mix(*L), .8, .18, .012, 1500, 300, tail=.5)
@shot('lock')
def f(v):   # míssil travado na nave: pulso seco de radar (repete mais rápido conforme ele chega)
    s = .1; b = lp(sat(saw(np.full(N(s), 587.)) + .6 * saw(np.full(N(s), 880.)), 1.3), 2600, 1.2) * pts(s, [(0, 0), (.004, 1), (.05, .8), (.075, 0), (s, 0)])
    return verb(mix((b, .7), (sine(293.7, s) * env(s, .003, .03), .4)), .3, .1, .008, 2200, 400, tail=.12)
@shot('lock2')
def f(v):   # hora de desviar: o mesmo pulso, uma quarta acima e dobrado
    s = .1; b = lp(sat(saw(np.full(N(s), 784.)) + .7 * saw(np.full(N(s), 1174.7)), 1.6), 3600, 1.2) * pts(s, [(0, 0), (.003, 1), (.05, .9), (.07, 0), (s, 0)])
    return verb(mix((b, .8), (sine(392., s) * env(s, .003, .03), .45)), .3, .1, .008, 2600, 400, tail=.12)
@shot('fase')
def f(v):   # virar espectro: o som é sugado para dentro e sobra um coro de vidro
    seed('fase'); s = 1.7; t = T(s)
    r = lp(noise(s), 300 + 5200 * np.exp(-((t - .28) / .1) ** 2)) * np.where(t < .3, (t / .3) ** 2.2, np.exp(-(t - .3) / .07))
    c = sum(sine(f0 * (1 + .003 * np.sin(2 * np.pi * (4.1 + i) * t + i))) * a for i, (f0, a) in enumerate([(293.7, .5), (440., .4), (587.3, .3), (659.3, .26), (987.8, .12)])) * pts(s, [(0, 0), (.24, 0), (.36, 1), (.8, .5), (s, 0)])
    b = sine(sweep(130, 52, .5, .7)) * pts(.5, [(0, 0), (.02, 1), (.5, 0)])
    return verb(mix((r, .9), (c, .45), (b, .7, .26)), 1.4, .4, .02, 3200, 220, tail=1.0)
@shot('zap')
def f(v):   # atingido por laser: descarga elétrica no casco e o motor apagando
    seed('zap'); s = 1.0; t = T(s)
    z = crackle(s, 900 * np.exp(-t / .22) + 40, 900, 6500, .0015); h = sat(saw(np.full(N(s), 98.)) * (np.sin(2 * np.pi * 33 * t) > .1), 2.4)
    h = bp(h, 1500 - 900 * t, 1.0) * np.exp(-t / .26); d = saw(sweep(330, 41, s, .5)) * np.exp(-t / .3)
    return verb(mix((z, 1.1), (h, .8), (lp(d, 900, 1.1), .6), (sine(sweep(92, 38, .4)) * env(.4, .002, .12), .8)), .8, .2, .012, 2600, 250, tail=.6)
@shot('evade')
def f(v):   # parafuso da evasão: o ar enrolado na asa e o míssil passando reto
    seed('evade'); s = .9; t = T(s)
    a = bp(noise(s), 500 + 1700 * np.sin(np.pi * np.minimum(1, t / .5)) ** 2, 1.1) * pts(s, [(0, 0), (.12, 1), (.35, .7), (.6, .1), (s, 0)]) * (1 + .5 * np.sin(2 * np.pi * 7 * t))
    m = lp(noise(s), 900 + 2600 * np.exp(-((t - .38) / .07) ** 2)) * np.exp(-((t - .4) / .11) ** 2)
    c = sine(sweep(220, 660, .3, .5)) * pts(.3, [(0, 0), (.03, 1), (.3, 0)])
    return verb(mix((a, 1.2), (m, 1.1, .05), (c, .22, .12)), .7, .2, .012, 2200, 250, tail=.5)
@shot('charge', 3, lu=-18)
def f(v):
    seed('charge%d' % v); s = .3; k = [1, 1.122, 1.335][v]; t = T(s)
    a = modal([220 * k, 331 * k, 553 * k], [.05, .04, .02], [1, .6, .25], s); z = crackle(s, 420 * np.exp(-t / .07), 500, 2200, .002)
    return verb(mix((a, .8), (z, .4), (sine(110 * k, s) * env(s, .004, .06), .3)), .6, .18, .01, 1700, 300, tail=.35)
def _hit(root, s, big):
    t = T(s); L = [(sat(sine(root * .5 + root * 1.6 * np.exp(-t / .03)) * env(s, .001, .2 if big else .11, .03), 1.6), .6), (hp(noise(.03), 500) * env(.03, .0004, .005), .45),
        (modal(np.array([2, 3.01, 4.76, 7.2]) * root, [.2, .14, .08, .04], [.8, .5, .25, .1], s), .45)]
    st = sum(saw(root * m, s) for m in (1, 1.006, 1.5, 2, 2.008, 3)); L.append((lp(sat(st * .5, 1.2), 300 + (3200 if big else 1300) * np.exp(-t / (.22 if big else .09)), 1.4) * env(s, .003, .42 if big else .12), .85)); return mix(*L)
@shot('count')
def f(v): seed('count'); return verb(_hit(98, .7, 0), 1.6, .32, .02, 1500, 280, tail=1.1)
@shot('go')
def f(v):
    seed('go'); s = 1.9; r = lp(sat(pink(s) * 2.2, 2), pts(s, [(0, 700), (.12, 3800), (1.9, 300)]), .8) * pts(s, [(0, 0), (.06, 1), (.5, .6), (1.9, 0)]) ** 1.5
    return verb(mix((_hit(146.8, s, 1), 1), (_hit(73.4, s, 1), .6), (r, .6)), 2.2, .32, .02, 1700, 280, stereo=True, tail=1.6)
@shot('lap')
def f(v):   # cruza a linha: portal de energia + acorde curto em quinta
    seed('lap'); s = 1.1; t = T(s)
    ch = lp(sat(sum(saw(f, s) for f in (146.8, 147.7, 220.2, 293.6, 294.9, 440.4)) * .4, 1.2), 350 + 2100 * np.exp(-t / .16), 1.4) * env(s, .006, .26)
    return verb(mix((_whoosh(.7, .16, 300, 1300, 350), .6), (sine(55 + 110 * np.exp(-t / .03)) * env(s, .001, .14, .02), .5), (ch, .9)), 1.7, .32, .018, 1900, 280, tail=1.3)
@shot('finish')
def f(v):
    seed('finish'); s = 3.2; t = T(s); L = [(_hit(73.4, 1.6, 1), .9)]
    def ch(F, a, d, s): u = T(s); return lp(sat(sum(saw(f * m, s) for f in F for m in (1, 1.005, .9955)) * .22, 1.3), 300 + 2600 * np.minimum(1, u / a) * np.exp(-u / d), 1.2) * env(s, .01, d)
    L += [(ch((146.8, 220.2, 293.7), .02, .35, 1.0), .5), (_hit(110, .9, 0), .55, .42), (ch((164.8, 247.1, 329.6), .02, .35, 1.0), .5, .42), (_hit(73.4, 2.2, 1), 1.0, .84), (ch((146.8, 220.2, 293.7, 370, 440.5), .05, 1.0, 2.3), .7, .84)]
    r = lp(pink(s), pts(s, [(0, 300), (.84, 3000), (3.2, 200)])) * pts(s, [(0, 0), (.8, .8), (.9, 1), (3.2, 0)]) ** 1.6; L.append((r, .5))
    return verb(mix(*L), 2.8, .34, .02, 2000, 280, stereo=True, tail=2.2)

# ============ menu (discretos) ============
@shot('uiMove', 2, lu=-26)
def f(v):
    seed('uiMove%d' % v); k = [1, 1.06][v]; s = .09
    return mix((modal([330 * k, 662 * k, 1210 * k], [.014, .009, .004], [1, .4, .15], s), .6), (lp(noise(s), 1800) * env(s, .0006, .003), .4))
@shot('uiOk', lu=-22)
def f(v):
    seed('uiOk'); s = .3
    return verb(mix((modal([220, 440.6, 661], [.05, .035, .015], [1, .5, .2], s), .5), (modal([330, 661, 990], [.07, .045, .02], [1, .4, .12], s), .5, .055), (sine(70 + 70 * np.exp(-T(s) / .015)) * env(s, .001, .04), .6), (lp(noise(s), 2200) * env(s, .0006, .004), .35)), .6, .14, .01, 1600, 300, tail=.35)
@shot('uiBack', lu=-23)
def f(v):
    seed('uiBack'); s = .28
    return verb(mix((modal([294, 588], [.04, .025], [1, .35], s), .5), (modal([196, 392.5], [.07, .04], [1, .35], s), .6, .055), (lp(noise(s), 1500) * env(s, .0008, .005), .35)), .6, .12, .01, 1400, 300, tail=.3)
@shot('thunder', 3, q=2)
def f(v):   # trovão ao longe
    seed('thunder%d' % v); s = 5.0; t = T(s); e = np.zeros(N(s))
    for i in range(7 + v * 2): t0 = RNG.random() ** 1.4 * 2.6; e += np.where(t > t0, (1 - np.exp(-(t - t0) / .09)) * np.exp(-(t - t0) / (.35 + RNG.random() * .7)), 0) * (.3 + RNG.random())
    e *= pts(s, [(0, 0), (.15, 1), (3.5, .8), (5, 0)])
    return verb(sat(mix((lp(pink(s), 150 + 420 * np.exp(-t / .8)), 1.6), (bp(noise(s), 60, 1.2), 1)) * e, 1.3), 4, .4, .05, 700, 200, stereo=True, tail=2.0)

# ============ LAÇOS DO MOTOR ============
# núcleo: f0 de referência 60 Hz. Cada modelo tem seu desenho de harmônicos, batimento e aspereza.
REF = 60.0
CORE = [  # vozes (razão, ganho), inclinação, sub, aspereza, formantes (Hz, oitavas, ganho), par/ímpar
    dict(v=[(1, 1), (1.0085, .8), (1.503, .35)], tilt=1.0, sub=.9, rough=.35, fm=[(240, .5, 1.2), (780, .35, .8)], odd=0, am=11),       # 0 Flecha: jato equilibrado
    dict(v=[(1, 1), (.9925, .9), (2.006, .5)], tilt=1.1, sub=1.0, rough=.25, fm=[(190, .5, 1.4), (620, .4, 1.0)], odd=0, am=8),            # 1 Catamarã: dois motores em batimento
    dict(v=[(1, 1), (1.0125, .7), (2.996, .22)], tilt=.95, sub=.55, rough=.2, fm=[(340, .45, 1.2), (1050, .35, .9)], odd=.6, am=17),       # 2 Agulha: oco, ágil
    dict(v=[(1, 1), (1.4983, .7), (2.0045, .5), (1.006, .6)], tilt=1.05, sub=.8, rough=.18, fm=[(280, .4, 1.5), (900, .3, 1.1)], odd=.3, am=6),   # 3 Manta: quintas, elétrico
    dict(v=[(1, 1), (1.016, 1), (.7515, .6)], tilt=1.0, sub=1.25, rough=.6, fm=[(150, .5, 1.5), (480, .4, 1.3)], odd=0, am=13)]            # 4 Martelo: bruto, subarmônicos
def core(m, load):
    seed('core%d%d' % (m, load)); L = 5.0; C = CORE[m]; n = N(L); t = np.arange(n) / SR; x = np.zeros(n); X = np.zeros(n // 2 + 1, complex)
    for r, g in C['v']:
        f0 = REF * r; ph0 = RNG.random() * 6.28
        for h in range(1, int((4200 if load else 2200) / f0)):
            f = cfreq(f0 * h, L); a = g / h ** (C['tilt'] * (.72 if load else .85)) * (.5 if h == 1 else 1) * ((1 - C['odd']) if h % 2 == 0 else 1)
            for fc, o, G in C['fm']: a *= 1 + G * np.exp(-.5 * (np.log2(f / fc) / o) ** 2)
            i = int(round(f * L)); p = ph0 * h + (RNG.random() - .5) * 1.6
            X[i] += a * np.exp(1j * p) * n / 2
            for sb in (1, 2):                                                                 # bandas laterais lentas = vida em cada harmônico
                q = .22 / sb * a * np.exp(1j * RNG.random() * 6.28) * n / 2; X[i + sb] += q; X[max(1, i - sb)] += q * np.exp(1j * RNG.random() * 6.28)
    x = np.fft.irfft(X, n); x /= np.abs(x).max()
    x *= 1 + C['rough'] * (1.0 if load else .55) * clfo(L, 6, 70) * .6 + .12 * np.sin(2 * np.pi * cfreq(C['am'], L) * t)
    sub = np.sin(2 * np.pi * cfreq(REF / 2, L) * t + .6 * np.sin(2 * np.pi * cfreq(REF / 2 * 1.02, L) * t)) * C['sub'] * .2 * (1 + .25 * clfo(L, .3, 3))
    x = np.tanh((x + sub) * (3.0 if load else 1.4) + .12)
    air = cnoise(L, MUL(BUMP(500, .8, 2.5), LPs(900), HPs(120))) * (1 + .4 * clfo(L, 4, 50)); x = x + air * (.10 if load else .07)
    return cfilt(x, MUL(LPs(3400 if load else 1700, 6), HPs(20)))
for _m in range(5):
    for _l in (0, 1): LOOPS['eng_%s%d' % (('lo', 'hi')[_l], _m)] = ((lambda m=_m, l=_l: core(m, l)), 5, -20.0)
WH = [(1.5, .4), (2.0, .55), (1.5, .3), (1.335, .6), (2.5, .28)]
def whine(m):   # turbina: tom de passagem das pás com bandas laterais do eixo e ar em volta (ref. 1000 Hz)
    seed('whine%d' % m); L = 4.0; t = np.arange(N(L)) / SR; h, gh = WH[m]; w = lambda f, d=0.0: np.sin(2 * np.pi * cfreq(f, L) * t + RNG.random() * 6.28 + d)
    j = 1.6 * np.cumsum(clfo(L, .5, 6)) * 0 ; vib = 2.2 * np.sin(2 * np.pi * cfreq(.75, L) * t) + .9 * clfo(L, .5, 5)
    x = w(1000, vib) + .55 * w(1006.5, vib) + gh * w(1000 * h, vib * h) * (1 + .3 * clfo(L, 1, 8)) + .35 * w(500, vib * .5) + .3 * w(250, vib * .25)
    for k in (1, 2, 3): x += .2 / k * (w(1000 + 61.5 * k, vib) + w(1000 - 61.5 * k, vib))
    x *= 1 + .22 * clfo(L, 2, 25); nb = cnoise(L, lambda f: np.exp(-.5 * (np.log2(f / 1000) / .12) ** 2) + .4 * np.exp(-.5 * (np.log2(f / (1000 * h)) / .1) ** 2))
    return x + nb * .55
for _m in range(5): LOOPS['eng_wh%d' % _m] = ((lambda m=_m: whine(m)), 5, -20.0)
def turb(L, d=.5, lo=5, hi=60): return np.maximum(.1, 1 + d * clfo(L, lo, hi) + .3 * clfo(L, .4, 4))
@loop('eng_jet')
def f():   # rugido do jato com carga: coluna grave, corpo rasgado e estalos de combustão (refeito em 22/12/2026)
    seed('jet2'); L = 6.0; n = N(L); x = cnoise(L, MUL(lambda f: f ** -.45, HPs(48), LPs(1700, 3), BUMP(95, .45, 1.3), BUMP(230, .4, 1.0), BUMP(690, .4, .9))) * turb(L, .42, 8, 90)
    x = np.tanh(x * 1.05); c = np.roll(crackle(L, 26, 170, 1300, .006), 901); fd = N(.1); c[:fd] *= np.linspace(0, 1, fd); c[-fd:] *= np.linspace(1, 0, fd)
    t = t_(L); b = sum(a * np.sin(2 * np.pi * cfreq(f, L) * t + RNG.random() * 6) for f, a in ((58, 1), (58.8, .8), (87, .55), (116.5, .4))) * .14 * (1 + .35 * clfo(L, 2, 14))
    return cfilt(x + c * .3 + b, LPs(4200, 6))
@loop('eng_brk')
def f():   # retropropulsor: jato virado para a frente, batendo no ar em pulsos
    seed('ebrk'); L = 5.0; t = t_(L); p = 1 + .5 * np.sin(2 * np.pi * cfreq(27, L) * t + .9 * clfo(L, .5, 4)) + .25 * np.sin(2 * np.pi * cfreq(54, L) * t)
    x = cnoise(L, MUL(lambda f: f ** -.35, HPs(70), LPs(1900, 4), BUMP(150, .5, 1.6), BUMP(520, .35, 1.8), BUMP(1150, .3, .8))) * np.maximum(.1, p) * turb(L, .28, 5, 45)
    m = sum(a * np.sin(2 * np.pi * cfreq(f, L) * t + .7 * clfo(L, .5, 5)) for f, a in ((118, 1), (118.8, .8), (236.6, .5), (355, .28))) * .2 * (.6 + .4 * p)
    return cfilt(np.tanh((x + m) * 1.1), LPs(3800, 6))
@loop('eng_off')
def f():   # sem acelerar: ar passando pelas entradas, turbina rodando solta
    seed('off'); L = 5.0; x = cnoise(L, MUL(lambda f: f ** -.3, HPs(180), BUMP(420, .3, 2.2), BUMP(980, .25, 1.6), LPs(1500, 4))) * turb(L, .22, 3, 18); return x
@loop('eng_ab')
def f():   # pós-combustor: rasgado, com estouros irregulares
    seed('ab'); L = 6.0; x = cnoise(L, MUL(lambda f: f ** -.6, HPs(34), LPs(1900, 3), BUMP(75, .5, 2), BUMP(420, .5, .8))) * turb(L, .55, 14, 110); x = np.tanh(x * 1.5)
    n = N(L); c = crackle(L, 38, 120, 1100, .008); c = np.roll(c, 777); fd = N(.1); c[:fd] *= np.linspace(0, 1, fd); c[-fd:] *= np.linspace(1, 0, fd)
    t = np.arange(n) / SR; b = sum(np.sin(2 * np.pi * cfreq(f, L) * t + RNG.random() * 6) for f in (46, 47.2, 69.5, 93)) * .22 * (1 + .4 * clfo(L, 3, 20)); return cfilt(x + c * .5 + b, LPs(4200, 6))
@loop('eng_drift')
def f():   # derrapagem: campo magnético sendo rasgado de lado
    seed('drift'); L = 5.0; t = np.arange(N(L)) / SR; st = np.maximum(0, .6 + .75 * clfo(L, 12, 48)); n = cnoise(L, MUL(HPs(200), LPs(2300, 4), lambda f: f ** -.2))
    x = n * st * .8 + sum(cnoise(L, lambda f, c=c: np.exp(-.5 * (np.log2(f / c) / .035) ** 2)) * a for c, a in ((262, .6), (413, .55), (655, .4), (1090, .25))) * st
    return cfilt(np.tanh(x * .9), LPs(3400, 6))
@loop('eng_wind')
def f():   # vento de alta velocidade na carenagem
    seed('wind'); L = 6.0; a = .5 + .5 * np.sin(2 * np.pi * t_(L) / L * 2 + 1.2 * clfo(L, .3, 1)); g = lambda c, o: cnoise(L, MUL(lambda f: f ** -.35, lambda f: np.exp(-.5 * (np.log2(f / c) / o) ** 2)))
    return (g(520, .55) * (1 - a * .6) + g(1050, .45) * (.35 + a * .55) + g(210, .6) * .8) * turb(L, .15, 2, 14)
def t_(L): return np.arange(N(L)) / SR
@loop('eng_cab')
def f():   # dentro da cabine (23/12/2026): casco vibrando grave, ar da ventilação e o painel tremendo de leve
    seed('cab'); L = 7.0; t = t_(L); lento = 1 + .22 * clfo(L, .3, 2)
    b = sum(a * np.sin(2 * np.pi * cfreq(f, L) * t + RNG.random() * 6 + .5 * clfo(L, .3, 3)) for f, a in ((41, .7), (55, 1), (55.6, .8), (82.5, .55), (110.4, .4), (165, .22), (221, .12))) * .3 * lento
    r = sum(cnoise(L, lambda f, c=c: np.exp(-.5 * (np.log2(f / c) / .09) ** 2)) * a for c, a in ((74, 1), (128, .9), (196, .6), (287, .4))) * .55 * turb(L, .25, 4, 22)
    ar = cnoise(L, MUL(lambda f: f ** -.55, HPs(240), LPs(1100, 4), BUMP(430, .35, 1.4))) * .35
    tr = cnoise(L, lambda f: np.exp(-.5 * (np.log2(f / 640) / .12) ** 2)) * np.maximum(0, clfo(L, 9, 28) - .55) * .5
    return cfilt(np.tanh(b + r + ar + tr), LPs(1500, 5))
@loop('eng_tun')
def f():   # ressonância do túnel: o ronco devolvido pelas paredes
    seed('tunl'); L = 6.0; x = cnoise(L, MUL(lambda f: f ** -.5, HPs(40), LPs(900, 4)))
    x = x * .35 + sum(cnoise(L, lambda f, c=c: np.exp(-.5 * (np.log2(f / c) / .11) ** 2)) * a for c, a in ((62, .8), (93, .9), (124, .7), (186, .6), (248, .4), (372, .3), (558, .18))); return x * turb(L, .15, 3, 14)
@loop('riv')
def f():   # nave rival (ref. 90 Hz): turbina + jato, já com distância
    seed('riv'); L = 5.0; t = t_(L); X = 0
    for r, g in ((1, 1), (1.011, .8), (1.497, .5)):
        for h in range(1, 24): X = X + g / h ** .95 * (1 + 1.2 * np.exp(-.5 * (np.log2(90 * r * h / 420) / .5) ** 2)) * np.sin(2 * np.pi * cfreq(90 * r * h, L) * t + RNG.random() * 2 + h)
    x = np.tanh(X / np.abs(X).max() * 2.4) * turb(L, .22, 6, 50); j = cnoise(L, MUL(lambda f: f ** -.35, HPs(120), LPs(1700, 4), BUMP(700, .5, 1))) * turb(L, .3, 8, 60)
    return cfilt(x * .8 + j * .5, LPs(3600, 6))
@loop('msl')
def f():   # míssil em voo
    seed('msl'); L = 4.0; t = t_(L); X = sum(1 / h ** .8 * np.sin(2 * np.pi * cfreq(142 * h, L) * t + RNG.random() * 6.28 + 1.5 * np.sin(2 * np.pi * cfreq(7, L) * t)) for h in range(1, 14))
    return cfilt(np.tanh(X * .6) * .6 * turb(L, .3, 10, 60) + cnoise(L, MUL(lambda f: f ** -.3, HPs(160), LPs(2000, 4), BUMP(900, .4, 1.4))) * turb(L, .4, 18, 90) * .7, LPs(3800, 6))
@loop('scr')
def f():   # raspada contínua na mureta
    seed('scr'); L = 4.0; st = np.maximum(0, .55 + .8 * clfo(L, 9, 60)); n = 0
    for c, a in ((187, .9), (311, 1), (523, .9), (842, .7), (1320, .4), (1870, .2)): n = n + a * cnoise(L, lambda f, c=c: np.exp(-.5 * (np.log2(f / c) / .045) ** 2)) * (1 + .4 * clfo(L, 1, 9))
    return cfilt(np.tanh((n * .7 + cnoise(L, MUL(HPs(350), LPs(2200, 4), lambda f: f ** -.3)) * .7) * st), LPs(3200, 6))
@loop('chg')
def f():   # faixa de recarga (a altura sobe com a energia)
    seed('chg'); L = 4.0; t = t_(L); x = sum(a * np.sin(2 * np.pi * cfreq(f, L) * t + RNG.random() * 6 + .8 * np.sin(2 * np.pi * cfreq(.5 + i * .25, L) * t)) for i, (f, a) in enumerate(((110, 1), (110.75, .9), (165, .7), (220.5, .6), (331, .35), (441.5, .22), (662, .1))))
    return np.tanh(x * .6) * (1 + .3 * np.sin(2 * np.pi * cfreq(12, L) * t)) + cnoise(L, MUL(BUMP(700, .3, 5), LPs(1200), HPs(300))) * .12 * turb(L, .5, 10, 60)

# ============ LAÇOS DE AMBIÊNCIA (estéreo, 10 s) ============
def st2(f): return np.stack([f(), f()], 1)
def gust(L, d, lo=.1, hi=.5): return np.maximum(.08, 1 + d * clfo(L, lo, hi))
def _hum(L, F, a=1.0):
    t = t_(L); return sum(g * np.sin(2 * np.pi * cfreq(f + RNG.random() * .3, L) * t + RNG.random() * 6.28) * (1 + .4 * clfo(L, .1, .6)) for f, g in F) * a
@loop('amb_0', 2, -24)
def f():   # Metrópole: tráfego distante e rede elétrica
    seed('amb0'); L = 10.0; return st2(lambda: cnoise(L, MUL(lambda f: f ** -.8, HPs(45), LPs(500, 3), BUMP(230, .5, 1.5))) * gust(L, .3) + _hum(L, [(60, .5), (120, .45), (180.4, .2), (240, .16), (361, .07)]) * .6)
@loop('amb_1', 2, -24)
def f():   # Cânion em Brasa: vento quente nas paredes e brasa profunda
    seed('amb1'); L = 10.0; return st2(lambda: cnoise(L, MUL(lambda f: f ** -.7, HPs(40), LPs(420, 4))) * gust(L, .45) + cnoise(L, lambda f: np.exp(-.5 * (np.log2(f / 480) / .22) ** 2)) * .28 * gust(L, .8) + cnoise(L, lambda f: np.exp(-.5 * (np.log2(f / 730) / .14) ** 2)) * .12 * gust(L, .9, .1, .7) + np.roll(crackle(L, 5, 150, 900, .01), 99) * .5)
@loop('amb_2', 2, -24)
def f():   # Selva de Aurora: brisa e o canto lento da aurora
    seed('amb2'); L = 10.0; return st2(lambda: cnoise(L, MUL(lambda f: f ** -.5, HPs(150), LPs(1100, 4))) * .7 * gust(L, .5) + _hum(L, [(110, .5), (164.8, .45), (220, .35), (329.6, .22), (493.9, .1), (659, .05)]) * .75 * gust(L, .3))
@loop('amb_3', 2, -24)
def f():   # Abismo: vazio, casco gemendo ao longe
    seed('amb3'); L = 10.0; return st2(lambda: cnoise(L, MUL(lambda f: f ** -1.0, HPs(35), LPs(260, 4))) + _hum(L, [(49, .7), (73.6, .6), (98, .4), (138.6, .22), (196, .15), (277, .08)]) * .9 * gust(L, .4))
@loop('amb_4', 2, -24)
def f():   # Tempestade: vendaval e chuva fina longe
    seed('amb4'); L = 10.0; return st2(lambda: cnoise(L, MUL(lambda f: f ** -.7, HPs(50), LPs(600, 4), BUMP(300, .4, 1.5))) * gust(L, .55, .15, .9) + cnoise(L, lambda f: np.exp(-.5 * (np.log2(f / 620) / .16) ** 2)) * .25 * gust(L, .9, .15, .9) + cnoise(L, MUL(HPs(900), LPs(3000, 4), lambda f: f ** -.5)) * .16)

@loop('amb_5', 2, -24)
def f():   # Coração de Fogo (campo de lava): ronco fundo, sopro quente e bolhas lentas estourando
    seed("amb5"); L = 10.0; bo = []; g = np.random.default_rng(5)
    for c in 0, 1:
        y = np.zeros(int(L * SR)); 
        for q in range(26):
            p = g.integers(0, len(y)); d = g.uniform(.10, .30); f0 = g.uniform(70, 190); t = np.arange(int(d * SR)) / SR
            b = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.4 * (t / d) ** 3)) / SR) * np.sin(np.pi * np.minimum(1, t / d)) ** 1.5 * g.uniform(.25, 1); y[(p + np.arange(len(b))) % len(y)] += b
        bo.append(y)
    return st2(lambda: cnoise(L, MUL(lambda f: f ** -1.0, HPs(32), LPs(300, 4))) * gust(L, .4) + cnoise(L, MUL(lambda f: f ** -.6, HPs(400), LPs(2200, 3))) * .10 * gust(L, .8) + _hum(L, [(41.2, .6), (61.7, .4), (87.3, .2)]) * .6 * gust(L, .4)) + np.stack(bo, 1) * .32
@loop('amb_6', 2, -24)
def f():   # Coração de Fogo (forja e centro do vulcão): fornalha enorme e metal gemendo longe
    seed('amb6'); L = 10.0; return st2(lambda: cnoise(L, MUL(lambda f: f ** -.9, HPs(38), LPs(320, 4))) * gust(L, .35) + cnoise(L, lambda f: np.exp(-.5 * (np.log2(f / 410) / .1) ** 2)) * .16 * gust(L, .95) + _hum(L, [(61.7, .7), (92.5, .5), (123.5, .4), (185, .22), (246.9, .12), (370, .06)]) * .8 * gust(L, .4))

# ============ gravação ============
def write(x, path, q):
    ch = 1 if x.ndim == 1 else x.shape[1]
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(OUT), '-ac', str(ch), '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-c:a', 'libvorbis', '-q:a', str(q), path], input=x.astype('<f4').tobytes(), check=True)
def dec(x): return signal.resample_poly(x, OUT, SR, axis=0)
def do_shot(k):
    f, v, q, lu = S[k]; x = f(v); st = x.ndim > 1; X = [x[:, 0], x[:, 1]] if st else [x]
    X = [hp(c, 26) for c in X]; x = np.stack(X, 1) if st else X[0]; x = dec(x)
    p = np.abs(x).max(1) if st else np.abs(x); e = len(p) - 1; th = p.max() * 10 ** (-58 / 20)
    while e > 0 and p[e] < th: e -= 1
    x = x[:min(len(x), e + 400)]; fd = min(len(x) // 4, int(.12 * OUT)); w = np.ones(len(x)); w[-fd:] = np.cos(np.linspace(0, np.pi / 2, fd)) ** 2; x = (x.T * w).T
    g = 10 ** ((lu - lufs(x, OUT)) / 20); x = x * g; c = 10 ** (-1.9 / 20); pk = tpeak(x)
    if pk > c:      # transiente acima do teto: aparo suave (joelho a 60%), até 5 dB; o resto é ganho a menos
        x = x * min(1, c * 10 ** (5 / 20) / pk); xo = signal.resample_poly(x, 4, 1, axis=0); kn = .6 * c; a = np.abs(xo); xo = np.where(a > kn, np.sign(xo) * (kn + (c - kn) * np.tanh((a - kn) / (c - kn))), xo); x = signal.resample_poly(xo, 1, 4, axis=0); x *= min(1, c / tpeak(x))
    write(x, os.path.join(DST, k + '.ogg'), q)
def do_loop(k):
    f, q, lu = LOOPS[k]; x = f(); n = len(x) // 2
    F = np.fft.rfft(x, axis=0)[:n // 2 + 1]; x = np.fft.irfft(F, n, axis=0) / 2                       # decimação circular (não estraga a emenda)
    x = x * 10 ** ((lu - (lufs(np.concatenate([x, x]), OUT, 3.0))) / 20); p = tpeak(x)
    if p > .84: x = x * .84 / p; print('   ', k, 'limitado pelo pico', round(db(.84 / p), 1), 'dB')
    write(x, os.path.join(DST, k + '.ogg'), q)
if __name__ == '__main__':
    os.makedirs(DST, exist_ok=True); A = sys.argv[1:]
    for k in list(S) + list(LOOPS):
        if A and not any(k.startswith(a) for a in A): continue
        (do_shot if k in S else do_loop)(k); print(k, os.path.getsize(os.path.join(DST, k + '.ogg')) // 1024, 'KB', flush=True)
