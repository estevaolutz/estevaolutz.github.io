#!/usr/bin/env python3
"""Trilha do Circuito Fantasma: composição e arranjo dos 6 temas (tudo sintetizado, sem amostras de terceiros).
uso: python3 tools/audio/musica.py [tema ...] (tema= só a base, tema_x só a camada)     gera assets/music/<tema>.ogg e <tema>_x.ogg (camada da última volta)
     python3 tools/audio/musica_analise.py        mede tudo (LUFS, pico, grave, emenda, oitavas, choques)"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from musica_lib import *
OUT = os.path.join(_root := os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../..'), 'assets/music')
R = range
def rr(fn, n=4, **k): return [fn(seed=20 + i * 7, **k) for i in R(n)]
def frase(S, ch, ini, notas, v=1.0, tr=0, **kw):
    """notas = (passo absoluto na frase, duração, nota[, vel])"""
    for q in notas: S.note(ch, m(q[2]) + tr, ini + q[0] // 16, q[0] % 16, q[1], v * (q[3] if len(q) > 3 else 1), **kw)
def acorde(S, ch, bar, step, dur, notas, v=1.0, **kw):
    for i, n in enumerate(notas): S.note(ch, n, bar, step, dur, v, pan=-.35 + .7 * i / max(1, len(notas) - 1), **kw)

# timbres
PAD = dict(saw=.8, pulse=.25, pw=.4, pwm=.2, pwmr=.21, uni=7, det=16, spread=1, fc=900, fenv=.8, res=.12, fa=1.2, fd=2, fs=.6, fr=1.2, a=.5, d=1, s=.9, r=1.1, hp=160)
STAB = dict(saw=1, uni=7, det=20, spread=1, fc=700, fenv=2.6, res=.22, fa=.002, fd=.16, fs=.05, fr=.1, a=.002, d=.25, s=.25, r=.18, hp=170)
LEAD = dict(saw=.8, pulse=.35, pw=.35, pwm=.12, uni=5, det=11, spread=.75, fc=1500, fenv=1.4, res=.2, fa=.01, fd=.5, fs=.45, fr=.3, a=.012, d=.6, s=.75, r=.22, vib=11, vibr=5.3, vibd=.28, drive=.15, hp=200)
ARP = dict(pulse=.8, saw=.4, pw=.3, pwm=.12, uni=2, det=7, spread=.8, fc=700, fenv=2.2, res=.35, fa=.001, fd=.09, fs=.02, fr=.08, a=.001, d=.16, s=.12, r=.1, hp=220)
SUB = dict(sine=1, a=.006, d=1, s=1, r=.04, prand=0)

# ============================== MENU — "Hangar" · downtempo cinematográfico · ré menor · 96 BPM ==============================
def menu(x=False):
    s = Song(96, 32, 11, swing=.12)
    ch = [['D3', 'F3', 'A3', 'C4', 'E4'], ['Bb2', 'F3', 'A3', 'C4', 'D4'], ['G2', 'F3', 'Bb3', 'D4', 'A4'], ['A2', 'G3', 'A3', 'C4', 'E4']]; rt = ['D2', 'Bb1', 'G1', 'A1']
    for b in R(0, 32, 2):
        i = (b // 2) % 4; sec = b // 8
        acorde(s, 'pad', b, 0, 31, ch[i][1:], .8, **{**PAD, 'fc': [420, 620, 900, 520][sec], 'fenv': 1.1, 'a': 1.3, 'r': 1.8})
        for st, d in ([(0, 14), (16, 6), (22, 8)] if sec else [(0, 30)]): s.note('sub', rt[i], b + st // 16, st % 16, d, 1, **{**SUB, 'a': .03, 'r': .25})
        if sec in (1, 2): 
            for st, d, o in [(0, 5, 0), (10, 2, 12), (14, 2, 7), (16, 4, 0), (22, 3, 7), (26, 2, 12), (29, 3, 10 if i in (0, 3) else 0)]: s.note('baixo', m(rt[i]) + 12 + o - (12 if o > 7 else 0), b + st // 16, st % 16, d, .8 + .2 * (st % 16 == 0), saw=.7, pulse=.4, uni=2, det=6, fc=260, fenv=1.6, fd=.22, fs=.1, res=.3, d=.5, s=.5, r=.08, prand=.2)
        # teclas FM: acorde quebrado, resposta no segundo compasso
        for st, k, v in [(0, 1, .8), (3, 2, .6), (6, 4, .9), (11, 3, .5), (14, 2, .45), (19, 4, .7), (22, 3, .5), (27, 2, .55)]:
            if sec == 0 and st > 14: continue
            s.note('teclas', m(ch[i][k]) + (12 if k < 3 and sec else 0), b + st // 16, st % 16, 5, v, .004, sine=.8, fm1=1.3, r1=1, d1=.35, fm2=.5, r2=14, d2=.05, a=.002, d=.9, s=.0, r=.5, trem=.25, tremr=4.8, pan=.3 * (-1) ** st)
    ap = [[0, 7, 12, 14, 19, 14, 12, 7], [0, 7, 12, 16, 19, 16, 12, 7], [0, 7, 10, 14, 19, 14, 10, 7], [0, 7, 12, 15, 19, 15, 10, 7]]; rs = ['D4', 'Bb3', 'G3', 'A3']
    for b in R(32):
        for st in R(16):
            if s.rng.random() < (.92 if b % 8 > 1 else .75): s.note('arp', m(rs[(b // 2) % 4]) + ap[(b // 2) % 4][(st * 3 + b) % 8], b, st, .8, .55 + .45 * (st % 3 == 0), .003, **{**ARP, 'fc': 380 * 2 ** (.9 * np.sin(b / 32 * 2 * np.pi * 2)), 'pan': .5 * np.sin(st * .8)})
    k = kick(47, 110, .36, .15, 1.5); rim = rr(wood, f=1650, dec=.02, q=1.9); sn = snare(172, .5, .16, .8, 900, 7500, .1, .25); hh = rr(hat, dec=.022, f=8200, mix=.25); sh = rr(shaker); ohh = hat(.14, 7600, 9, .3)
    for b in R(6, 32):
        if b >= 30: s.kick('bum', k, b, 0, .8); continue
        for st, v in ([(0, 1), (7, .55), (10, .85)] if b % 2 == 0 else [(0, .95), (3, .4), (10, .8), (13, .45)]): s.kick('bum', k, b, st, v)
        s.hit('cx', sn, b, 8, .9); s.pat('rim', rim, [b], '...4..3.....2..5' if b % 2 else '......4....3..2.', 1, .3, .003)
        if b >= 8: s.pat('hh', hh, [b], '6.3.7.4.6.3.72.4', 1, -.15, .003, .15); s.pat('hh', sh, [b], '4152415241524152', .8, .3, .004, .1); s.hit('hh', ohh, b, 14, .3)
    L = [(0, 10, 'A4'), (10, 6, 'F4'), (16, 12, 'E4'), (28, 4, 'G4'), (32, 10, 'F4'), (42, 6, 'D4'), (48, 14, 'C4'), (64, 8, 'D4'), (72, 8, 'F4'), (80, 10, 'A4'), (90, 6, 'Bb4'), (96, 20, 'G4'), (116, 6, 'E4'), (122, 6, 'C5')]
    frase(s, 'solo', 16, L, .8, 12, **{**LEAD, 'fc': 900, 'frm': None, 'a': .05, 'r': .5, 'drive': .05}); frase(s, 'solo', 24, L[:8], .5, 12, **{**LEAD, 'fc': 600, 'a': .08, 'r': .6})
    s.hit('fx', sweep(5, True, 250, 6000), 8, 0, .5, end=True); s.hit('fx', sweep(5, True, 250, 7000), 16, 0, .7, end=True); s.hit('fx', cym(2.2, 3000), 16, 0, .5); s.hit('fx', cym(2.2, 3400, 8), 8, 0, .4); s.hit('fx', sweep(4, False, 200, 5000, 5), 24, 0, .5); s.hit('fx', impact(3, 37), 0, 0, .7); s.hit('fx', impact(3, 37), 24, 0, .5)
    s.ch('bum', -23); s.ch('sub', -29, duck=.7); s.ch('baixo', -27, [('hp', 70), ('pk', 320, -3, 1)], duck=.5, sat=.3); s.ch('cx', -26, [('hp', 130)], rev=.35); s.ch('rim', -36, rev=.4, dly=.3); s.ch('hh', -33, [('hp', 400)], rev=.1)
    s.ch('pad', -23.5, [('hp', 170), ('pk', 380, -4, .7), ('hs', 2500, 5)], duck=.25, rev=.5, width=1.25); s.ch('teclas', -25, [('hp', 180)], rev=.4, dly=.3, sat=.2); s.ch('arp', -28.5, [('hp', 260)], duck=.2, rev=.3, dly=.5, width=1.2); s.ch('solo', -26.5, [('pk', 1200, -2, .8)], rev=.5, dly=.5, sat=.2); s.ch('fx', -31, rev=.4)
    return s, s.master(-16, dict(rt=3.4, pre=.03, dark=1.1, size=1.4), ((s.sec16 * 3, s.sec16 * 3), dict(fb=.5)), bands=[('pk', 340, -3, .6), ('hs', 2200, 3.5, .6)])

# ============================== METRÓPOLE — "Neon Noturno" · synthwave/techno · fá menor · 128 BPM ==============================
def metropole(x=False):
    s = Song(128, 16 if x else 48, 21)
    ac = [['Ab3', 'C4', 'Eb4', 'G4'], ['Ab3', 'C4', 'F4', 'Ab4'], ['Ab3', 'Db4', 'F4', 'Bb4'], ['G3', 'Bb3', 'C4', 'Eb4']]; rt = ['F1', 'Db2', 'Bb1', 'C2']
    tons = [['F4', 'G4', 'Ab4', 'C5', 'Eb5'], ['F4', 'Ab4', 'C5', 'Db5', 'F5'], ['F4', 'Ab4', 'Bb4', 'C5', 'Db5'], ['Eb4', 'G4', 'Bb4', 'C5', 'Eb5']]
    k = kick(43.7, 190, .3, .5, 2.4); cl = clap(.12); sn = snare(196, .5, .15, 1, 1200, 9500, .08, .4); hh = rr(hat, dec=.028, f=8000); oh = [hat(.11, 7200, 31 + i, .55) for i in R(3)]; sh = rr(shaker, dec=.03, att=.012); rd = [cym(.5, 4200, 41 + i, 60, .001, .35, .5) for i in R(3)]
    Ld = [(0, 6, 'C5'), (6, 6, 'Eb5'), (12, 4, 'C5'), (16, 10, 'G4'), (26, 3, 'Ab4'), (29, 3, 'Bb4'), (32, 6, 'C5'), (38, 6, 'Ab4'), (44, 4, 'F4'), (48, 12, 'Ab4'), (60, 4, 'Bb4'), (64, 6, 'Db5'), (70, 6, 'C5'), (76, 4, 'Bb4'), (80, 10, 'F5'), (90, 6, 'Eb5'), (96, 16, 'Eb5'), (112, 13, 'G4')]
    if x:
        for b in R(16):
            i = (b // 2) % 4
            for st in R(16): s.note('arp', m(tons[i][[0, 3, 1, 4, 2, 3][(st + b * 16) % 6]]) + 12, b, st, .7, .5 + .5 * (st % 3 == 0), **{**STAB, 'fc': 900 + 500 * np.sin(b / 16 * 2 * np.pi), 'fd': .1, 'd': .1, 's': .1, 'r': .08, 'uni': 5})
            for st in (2, 3, 6, 7, 10, 11, 14, 15): s.note('ser', m(rt[i]) + 12, b, st, .8, .8 + .2 * (st % 4 == 2), saw=1, uni=3, det=14, spread=.6, fc=420, fenv=2.4, fd=.09, fs=.1, res=.5, d=.2, s=.5, r=.03, drive=.7, hp=150)
            s.pat('perc', rd, [b], '7.4.7.4.7.4.7.4.', 1, .2); s.pat('perc', oh, [b], '..8...8...8...8.', .9, -.2); s.pat('perc', sh, [b], '3535353535353535', .7, .4, .002)
            s.pat('perc', rr(tom, f=130, dec=.09), [b], '...5..4....5.4..' if b % 2 else '...5..4...5..3.4', .8, -.4)
            for q in R(4): s.kicks.append((b, q * 4, 1))
        frase(s, 'solo', 0, Ld, .8, 12, **{**LEAD, 'uni': 7, 'det': 18, 'spread': 1, 'fc': 1900}); frase(s, 'solo', 8, Ld, .8, 12, **{**LEAD, 'uni': 7, 'det': 18, 'spread': 1, 'fc': 2400})
        for b in (7, 15): 
            for st, v in [(8, .5), (10, .6), (12, .7), (13, .6), (14, .85), (15, 1)]: s.hit('cx', sn, b, st, v)
        s.hit('fx', cym(1.8, 3200), 0, 0, .8); s.hit('fx', cym(1.8, 3400, 9), 8, 0, .7); s.hit('fx', sweep(3.6), 0, 0, .7, end=True)
        s.ch('arp', -27, [('hp', 500), ('pk', 2000, -2, .8)], duck=.5, rev=.25, dly=.3, width=1.2); s.ch('ser', -26, [('hp', 150), ('pk', 500, -2, .8)], duck=.75, sat=.5); s.ch('perc', -26, [('hp', 200)], duck=.25, rev=.06); s.ch('solo', -25.5, [('hp', 400), ('pk', 1500, -2, .7)], duck=.3, rev=.3, dly=.35); s.ch('cx', -31, rev=.3); s.ch('fx', -33, rev=.3)
        return s, s.master(-19.5, dict(rt=1.9, pre=.02), ((s.sec16 * 3, s.sec16 * 3), dict(fb=.4)), drv=0)
    for b in R(48):
        i = (b // 2) % 4; sec = b // 8; e = b % 8; brk = sec == 3
        # bumbo e percussão
        if not brk or e >= 6:
            for q in R(4):
                if e == 7 and sec in (1, 2, 4) and q == 3: continue
                if brk and e == 7 and q > 1: continue
                s.kick('bum', k, b, q * 4)
            if sec in (4, 5) and e in (3, 7): s.kick('bum', k, b, 14, .6)
        if not brk:
            if sec or e >= 4: s.pat('hh', oh, [b], '..7...8...7...8.', 1, .12)
            s.pat('hh', hh, [b], '6385638563856387' if sec else '3.5.3.5.3.5.3.52', 1, -.18, .001, .12); s.pat('hh', sh, [b], '2424242424242424', .8, .35, .003)
            if sec: s.hit('cx', cl, b, 4, .9); s.hit('cx', cl, b, 12, .9); s.hit('cx', sn, b, 4, .7); s.hit('cx', sn, b, 12, .75)
            if e == 7 and sec in (1, 2, 4):
                for st, v in [(10, .35), (13, .5), (14, .65), (15, .85)]: s.hit('cx', sn, b, st, v)
        elif e >= 4:
            for st in R(0, 16, 4 if e < 6 else 2 if e < 7 else 1): s.hit('cx', sn, b, st, .15 + .5 * ((e - 4) * 16 + st) / 64)
        # baixo corrido; na segunda metade ganha saltos de oitava
        r = m(rt[i])
        if not brk:
            pt = [(1, 0), (2, 0), (3, 0), (5, 0), (6, 0), (7, 12), (9, 0), (10, 0), (11, 0), (13, 0), (14, 12), (15, 0)] if sec in (0, 1, 2) else [(1, 0), (2, 0), (3, 12), (6, 0), (7, 0), (8, 7 if i in (0, 2) else 0), (10, 0), (11, 12), (13, 0), (14, 10 if i in (0, 3) else 12), (15, 0)]
            for st, o in pt:
                s.note('baixo', r + o, b, st, .85, .75 + .25 * (st % 4 == 2), saw=.8, pulse=.5, pw=.4, uni=1, fc=190 * 2 ** (.0 if sec else e / 9), fenv=2.3 if sec else 1.5, fd=.11, fs=.05, res=.38, d=.3, s=.6, r=.02, prand=0, drive=.35)
                s.note('sub', r + (0 if o != 7 else 0), b, st, .85, .8, **{**SUB, 'r': .02})
        else: s.note('sub', r, b, 0, 15.5, .6, **{**SUB, 'a': .1, 'r': .15})
        # arpejo de 6 contra 16
        if sec != 4 or e % 2:
            for st in R(16): s.note('arp', tons[i][[0, 2, 3, 1, 4, 2][(st + (b % 2) * 16) % 6]], b, st, .75, .5 + .5 * (st % 3 == 0), **{**ARP, 'fc': 330 * 2 ** ([.2 + e / 5, .8, 1.2, .3 + e / 4, 1.3, 1.6 - e / 6][sec]), 'pan': .55 * (-1) ** st})
        if b % 2 == 0: acorde(s, 'pad', b, 0, 31, ac[i], .8, **{**PAD, 'fc': [350, 450, 600, 900, 750, 500][sec], 'fenv': 1.0})
        if sec in (1, 4, 5):
            for st, v in ([(3, .9), (6, .8), (11, .9)] if b % 2 == 0 else [(3, .9), (6, .7), (9, .6), (14, .9)]): acorde(s, 'stab', b, st, 1.2, ac[i], v, **{**STAB, 'fc': 420 + 60 * e})
    frase(s, 'solo', 16, Ld, .9, 0, **{**LEAD, 'glide': .03}); frase(s, 'solo', 32, Ld, .9, 0, **LEAD); frase(s, 'solo2', 32, [(a, d, {'C5': 'G5', 'Eb5': 'C6', 'G4': 'Eb5', 'Ab4': 'C5', 'Bb4': 'F5', 'F4': 'Db5', 'Db5': 'F5', 'F5': 'Ab5'}[n]) for a, d, n in Ld], .6, 0, **{**LEAD, 'fc': 1100})
    frase(s, 'teclas', 24, [(0, 6, 'G5'), (6, 6, 'Eb5'), (12, 12, 'C5'), (32, 6, 'F5'), (38, 6, 'C5'), (44, 12, 'Ab4'), (64, 6, 'F5'), (70, 6, 'Db5'), (76, 12, 'C5'), (96, 6, 'Eb5'), (102, 6, 'C5'), (108, 8, 'G4'), (116, 12, 'Bb4')], .8, 0, sine=.8, fm1=1.8, r1=2, d1=.4, fm2=.6, r2=7, d2=.08, a=.003, d=1.2, s=.1, r=.8)
    for b, v in ((0, .7), (8, .8), (16, .8), (32, 1), (40, .7)): s.hit('fx', cym(1.8, 3000, 60 + b), b, 0, v)
    for b, sc in ((8, 3.6), (16, 3.6), (32, 7.2), (48, 3.6)): s.hit('fx', sweep(sc, True, 300, 9000, b), b, 0, .8, end=True)
    s.hit('fx', sweep(4, False, 200, 6000, 5), 24, 0, .8); s.hit('fx', impact(3, 43.6), 24, 0, .9); s.hit('fx', impact(2.5, 43.6), 32, 0, .5)
    s.ch('bum', -19.5); s.ch('sub', -26, [('lp', 110)], duck=.85, rel=.17); s.ch('baixo', -23, [('hp', 75), ('pk', 350, -3, .8)], duck=.75, rel=.17, sat=.3); s.ch('cx', -24.5, [('hp', 150)], rev=.22); s.ch('hh', -28.5, [('hp', 500)], rev=.04)
    s.ch('arp', -27, [('hp', 280), ('pk', 900, -2, .8)], duck=.45, rev=.2, dly=.4, width=1.2); s.ch('pad', -25.5, [('hp', 200), ('pk', 500, -3, .8), ('hs', 6000, 3)], duck=.55, rev=.35, width=1.3); s.ch('stab', -25.5, [('hp', 200), ('pk', 700, -2, .8)], duck=.4, rev=.25, dly=.3)
    s.ch('solo', -23.5, [('pk', 1300, -2, .7)], duck=.2, rev=.28, dly=.32, sat=.2); s.ch('solo2', -28.5, [('hp', 400)], duck=.2, rev=.4, dly=.4, width=1.4); s.ch('teclas', -26.5, rev=.45, dly=.5); s.ch('fx', -29, rev=.25)
    return s, s.master(-16, dict(rt=2.3, pre=.024), ((s.sec16 * 3, s.sec16 * 3), dict(fb=.45)), bands=[('pk', 420, -1.5, .7), ('hs', 3000, 1.5, .6)])

# ============================== CÂNION EM BRASA — "Pólvora" · big beat/breakbeat · mi menor/frígio · 138 BPM ==============================
def canion(x=False):
    s = Song(138, 16 if x else 48, 31, swing=.1)
    rt = ['E1', 'E1', 'F1', 'F1', 'E1', 'G1', 'F1', 'E1']; pw = [['E3', 'B3', 'E4'], ['E3', 'B3', 'E4'], ['F3', 'C4', 'F4'], ['F3', 'C4', 'F4'], ['E3', 'B3', 'E4'], ['G3', 'D4', 'G4'], ['F3', 'C4', 'F4'], ['E3', 'B3', 'E4']]
    k = kick(46, 150, .22, .7, 2.6); k2 = kick(46, 130, .16, .4, 2.0); sn = rr(snare, 3, f=205, tone=.75, dec=.1, noise=.9, lo=900, hi=9500, body=.1, crack=.7); gh = rr(snare, 4, f=225, tone=.5, dec=.05, noise=.7, lo=1200, hi=7000, body=.05, crack=.2)
    hh = rr(hat, dec=.03, f=6200, mix=.35); oh = hat(.16, 5800, 3, .4); rd = [cym(.45, 3300, 41 + i, 60, .001, .3, .7) for i in R(3)]; tb = rr(shaker, dec=.05, att=.006, lo=6000); toms = {n: rr(tom, 2, f=f, dec=.24, skin=.5) for n, f in (('g', 82), ('m', 110), ('a', 147))}; cl = clap(.09, 900, 5000); wd = rr(wood, 3, f=1100, dec=.03)
    TW = [(0, 6, 'B4'), (6, 2, 'A4'), (8, 4, 'G4'), (12, 4, 'A4'), (16, 10, 'B4'), (26, 2, 'D5'), (28, 4, 'B4'), (32, 6, 'C5'), (38, 2, 'A4'), (40, 4, 'A4'), (44, 4, 'F4'), (48, 14, 'A4'), (64, 6, 'G4'), (70, 2, 'A4'), (72, 4, 'B4'), (76, 4, 'E5'), (80, 8, 'D5'), (88, 4, 'B4'), (92, 4, 'G4'), (96, 6, 'A4'), (102, 2, 'C5'), (104, 4, 'A4'), (108, 4, 'F4'), (112, 14, 'E4')]
    def riff(ch, b, e, v=1, oc=0, **kw):
        r = m(rt[e]) + oc
        ns = [(0, 2, 0), (3, 1, 0), (4, 1, 12), (6, 2, 3 if rt[e] == 'E1' else 7), (8, 1, 0), (10, 2, 10 if rt[e] != 'F1' else 7), (12, 1, 12), (14, 2, 7)] if e % 2 == 0 else [(0, 2, 0), (3, 1, 0), (6, 1, 12), (7, 1, 0), (8, 2, 7), (11, 1, 0), (12, 2, 3 if rt[e] == 'E1' else 0), (14, 1, 7 if rt[e] != 'E1' else 5), (15, 1, 0)]
        for st, d, o in ns: s.note(ch, r + o, b, st, d * .85, v * (.8 + .2 * (st % 8 == 0)), **kw)
    GR = dict(saw=.9, pulse=.5, pw=.45, uni=2, det=8, spread=0, fc=330, fenv=2.2, fd=.16, fs=.2, res=.42, d=.4, s=.7, r=.03, drive=.8, prand=.1)
    if x:
        for b in R(16):
            e = b % 8; riff('fuzz', b, e, 1, 24, **{**GR, 'uni': 4, 'spread': .8, 'det': 16, 'fc': 700, 'drive': 1, 'hp': 220})
            s.pat('perc', rd, [b], '8.5.8.5.8.5.8.5.', 1, .25); s.pat('perc', tb, [b], '3636363636363636', .9, -.35, .002)
            s.pat('tom', toms['g'], [b], '7..5..7...5.7...' if b % 2 == 0 else '7..5..7...5.7.55', 1, -.2); s.pat('tom', toms['m'], [b], '.....5.....4..5.', .9, .1); s.pat('tom', toms['a'], [b], '........5......4', .8, .4); s.pat('perc', cl, [b], '....8.......8..4', .8)
            for st in (0, 10): s.kicks.append((b, st, 1))
            s.kicks.append((b, 4, .7)); s.kicks.append((b, 12, .7))
            for st in R(0, 16, 2): s.pluck('corda', m(pw[e][[0, 1, 2, 1][st // 2 % 4]]) + 12, b, st, 2.4, .7 + .3 * (st % 8 == 0), 1.2, .75, .12, .5 * (-1) ** (st // 2))
        for z in (0, 8): frase(s, 'metal', z, [(0, 14, 'B4'), (16, 14, 'B4'), (32, 14, 'C5'), (48, 14, 'A4'), (64, 14, 'G4'), (80, 14, 'D5'), (96, 14, 'C5'), (112, 14, 'B4')], .9, 0, **{**LEAD, 'uni': 6, 'det': 14, 'fc': 700, 'fenv': 1.9, 'fa': .09, 'a': .03, 'spread': 1})
        s.hit('fx', cym(1.8, 2800), 0, 0, .9); s.hit('fx', cym(1.8, 3000, 9), 8, 0, .8); s.hit('fx', sweep(3.4), 0, 0, .7, end=True)
        s.ch('fuzz', -25.5, [('hp', 200), ('pk', 600, -2, .8)], duck=.4, sat=.8); s.ch('perc', -26, [('hp', 250)], rev=.08); s.ch('tom', -26, [('hp', 105)], rev=.18, sat=.3); s.ch('corda', -28, [('hp', 250)], rev=.3, dly=.25); s.ch('metal', -26.5, [('hp', 300), ('pk', 1200, -2, .7)], duck=.2, rev=.35, sat=.3); s.ch('fx', -33, rev=.3)
        return s, s.master(-19.5, dict(rt=1.6, pre=.018), ((s.sec16 * 3, s.sec16 * 4), dict(fb=.35)), drv=0)
    KB = ['9.....5...9.....', '9..5......9..6..', '9.....5...9.....', '9.9.......94....']; SB = ['....9.......9...', '....9.......9..4', '....9.......9...', '....9..4.4..9.55']; GB = ['.......4.3.....3', '..3....4.3.4....', '.......4.3.....3', '..3.......3...4.']; HB = ['7.5.7.5.7.5.7.5.', '7.5.7.5.7.5.7.4.']
    for b in R(48):
        e = b % 8; sec = b // 8; brk = sec == 3
        if (sec == 0 and e < 4):
            s.pat('tom', toms['g'], [b], '9..6..7...6.7...', 1, -.15); s.pat('tom', toms['m'], [b], '.....5.....5..5.', 1, .2); s.pat('bum', k, [b], '9.......7.......', 1, fn=lambda c, q, bb, st, v: s.kick(c, q, bb, st, v)); s.pat('hh', tb, [b], '3636363636363636', .8, .3, .002)
        elif not brk:
            s.pat('bum', k, [b], KB[b % 4], 1, fn=lambda c, q, bb, st, v: s.kick(c, q, bb, st, v)); s.pat('cx', sn, [b], SB[b % 4] if e != 7 else '....9..4.5.65689', 1, 0, .001); s.pat('cx', gh, [b], GB[b % 4], .75, .1, .002)
            s.pat('hh', hh, [b], HB[b % 2] if sec < 4 else '7363736373637363', 1, -.2, .002, .15); s.pat('hh', tb, [b], '..5...5...5...5.' if sec < 2 else '3636363636363636', .7, .35, .002)
            if b % 2: s.hit('hh', oh, b, 14, .6, -.2)
            if sec in (2, 4): s.pat('hh', rd, [b], '6...6...6...6...', .8, .3)
            if sec in (1, 4, 5): s.pat('tom', toms['g'], [b], '......6......5..', .8, -.3); s.pat('tom', toms['a'], [b], '...4......5.....' if b % 2 else '.....4.........5', .7, .3)
        else:
            s.pat('cx', cl, [b], '....7.......7...', .8, .2); s.pat('hh', tb, [b], '3.6.3.6.3.6.3.63', .8, .3, .002); s.pat('tom', toms['g'], [b], '9.........6.....' if e < 6 else '9..6..7..67.7.77', 1)
            if e == 7: s.pat('cx', sn, [b], '........5.6.7889', .8)
        if sec == 0 and e < 4: s.note('sub', rt[e], b, 0, 15, .7, **{**SUB, 'a': .02, 'r': .1})
        elif not brk: riff('baixo', b, e, 1, 12, **{**GR, 'fc': 300 if sec != 5 else 200 + 60 * e}); riff('sub', b, e, .9, 0, **{**SUB, 'sine': .9, 'r': .02})
        else: s.note('sub', rt[e], b, 0, 15, .8, **{**SUB, 'a': .02, 'r': .1})
        # cama: quintas abertas com filtro respirando
        acorde(s, 'pad', b, 0, 15.5, pw[e], .8, **{**PAD, 'fc': [500, 420, 500, 800, 600, 450][sec], 'a': .15, 'r': .5, 'fa': .6, 'lfod': .5, 'lfob': .5})
        # guitarra em colcheias abafadas / ostinato
        if sec in (0, 1, 4, 5) and not (sec == 0 and e < 2):
            for st in (0, 3, 6, 8, 11, 14): s.pluck('corda', m(pw[e][{0: 0, 3: 1, 6: 2, 8: 0, 11: 1, 14: 2}[st]]), b, st, 2.2, .75 + .25 * (st % 8 == 0), .7, .55, .12, .35 * (-1) ** st)
        if brk:
            for st, q in ((0, 0), (4, 1), (8, 2), (12, 1)): s.pluck('corda', m(pw[e][q]), b, st, 7, .8, 3.5, .7, .2, -.3 + .2 * q)
        if sec in (2, 4) and e in (3, 7): acorde(s, 'stab', b, 6, 1.5, pw[e], .9, **{**STAB, 'fc': 600, 'drive': .5}); acorde(s, 'stab', b, 10, 2.5, pw[e], 1, **{**STAB, 'fc': 700, 'drive': .5})
    # solo de corda metálica com alavanca (entra na 2ª e na 5ª parte; na quebra, sozinho e mais grave)
    for z, tr, v in ((16, 0, 1), (24, -12, .85), (32, 0, 1)):
        for a, d, n in TW:
            if z == 24 and 64 <= a < 96: continue
            for dt, pn in ((0, -.12), (.06, .12)): s.pluck('solo', m(n) + tr + dt, z + a // 16, a % 16, d + 1.5, v * (.85 + .15 * (a % 16 == 0)), 4.5, .8, .1, pn, -.45 if d >= 6 else -.15, .035, .16 if d >= 6 else .05, 5.6)
    frase(s, 'metal', 40, [(0, 28, 'B3'), (32, 28, 'C4'), (64, 14, 'B3'), (80, 14, 'D4'), (96, 14, 'C4'), (112, 14, 'B3')], .8, 0, **{**LEAD, 'uni': 6, 'fc': 420, 'fenv': 1.8, 'fa': .15, 'a': .05, 'spread': 1})
    for b, v in ((4, .8), (8, .7), (16, .9), (32, 1), (40, .7)): s.hit('fx', cym(1.7, 2700, 60 + b), b, 0, v)
    for b, q in ((4, 1.7), (16, 3.4), (32, 5), (48, 3)): s.hit('fx', sweep(q, True, 300, 7500, b), b, 0, .7, end=True)
    s.hit('fx', impact(3, 41), 0, 0, .8); s.hit('fx', impact(3, 41), 24, 0, .9)
    s.ch('bum', -21); s.ch('cx', -22, [('hp', 130), ('pk', 210, 1.5, 1)], rev=.12, cmp=dict(thr=-20, ratio=3, att=.012, rel=.09)); s.ch('hh', -27.5, [('hp', 400)], rev=.05); s.ch('tom', -25.5, [('hp', 50)], rev=.2, sat=.3); s.ch('sub', -26, [('lp', 120)], duck=.7, rel=.11); s.ch('baixo', -22, [('hp', 80), ('pk', 420, -3, .8)], duck=.45, rel=.11, sat=.5)
    s.ch('pad', -28, [('hp', 200), ('pk', 500, -2, .8), ('hs', 5000, 3)], duck=.3, rev=.3, width=1.3); s.ch('corda', -26, [('hp', 150), ('hs', 4000, 3)], rev=.25, dly=.2, sat=.4); s.ch('solo', -22, [('hp', 180), ('pk', 2600, 2.5, .9)], rev=.38, dly=.3, sat=.6); s.ch('stab', -27, [('hp', 200)], rev=.3); s.ch('metal', -25.5, [('hp', 180), ('pk', 700, -2, .8)], rev=.35, sat=.3); s.ch('fx', -29, rev=.25)
    return s, s.master(-16, dict(rt=2.0, pre=.03, dark=.8, lo=260, seed=8), ((s.sec16 * 3, s.sec16 * 4), dict(fb=.4)), bands=[('pk', 400, -1, .7), ('hs', 9000, 1)], ceil=-2.4)

# ============================== SELVA DE AURORA — "Dossel" · electro orgânico · lá dórico · 124 BPM ==============================
def selva(x=False):
    s = Song(124, 16 if x else 48, 41, swing=.14)
    ac = [['G3', 'C4', 'E4', 'G4'], ['F#3', 'A3', 'D4', 'E4'], ['G3', 'B3', 'D4', 'E4'], ['G3', 'B3', 'D4', 'A4']]; rt = ['A1', 'D2', 'E1', 'G1']
    es = [['A4', 'C5', 'E5', 'G5', 'A5'], ['A4', 'D5', 'E5', 'F#5', 'A5'], ['G4', 'B4', 'D5', 'E5', 'G5'], ['G4', 'B4', 'D5', 'E5', 'G5']]
    KAL = dict(sine=.9, fm1=1.1, r1=5.4, d1=.035, fm2=.35, r2=2, d2=.12, a=.001, d=.34, s=0, r=.25); MAR = dict(sine=.9, fm1=.9, r1=4, d1=.05, a=.001, d=.22, s=0, r=.18)
    k = kick(50, 105, .24, .2, 1.6); cn = {n: rr(tom, 3, f=f, dec=d, skin=.55, bend=.25) for n, f, d in (('g', 110, .16), ('m', 165, .11), ('a', 220, .08), ('s', 330, .05))}; wd = {n: rr(wood, 3, f=f, dec=.028) for n, f in (('a', 1320), ('b', 880), ('c', 1760))}
    sh = rr(shaker, 5, dec=.05, att=.022); hh = rr(hat, dec=.024, f=8600, mix=.2); cl = clap(.08, 1000, 6000); sn = snare(240, .5, .06, .7, 1500, 8000, .05, .2); oh = hat(.12, 8000, 3, .25)
    FL = dict(sine=.75, saw=.12, noise=.05, uni=2, det=5, spread=.4, fc=2600, fenv=.3, a=.06, d=.8, s=.85, r=.3, fm1=.25, r1=2, d1=3, vib=16, vibr=5.1, vibd=.3, glide=.045)
    MEL = [(0, 8, 'E5'), (8, 3, 'D5'), (11, 3, 'C5'), (14, 2, 'A4'), (16, 11, 'B4'), (28, 4, 'C5'), (32, 8, 'D5'), (40, 4, 'F#5'), (44, 4, 'E5'), (48, 15, 'A4'), (64, 6, 'G4'), (70, 6, 'B4'), (76, 4, 'D5'), (80, 11, 'E5'), (92, 4, 'G5'), (96, 8, 'F#5'), (104, 8, 'D5'), (112, 12, 'B4'), (124, 4, 'D5')]
    def mel(ch, z, v, tr=0, **kw):
        ant = None
        for a, d, n in MEL: s.note(ch, m(n) + tr, z + a // 16, a % 16, d, v, **{**FL, **kw}, **({'frm': m(ant) + tr} if ant else {})); ant = n
    if x:
        for b in R(16):
            i = (b // 2) % 4
            for st in R(16): s.note('sino', m(es[i][[4, 2, 3, 1, 2][(st + b * 16) % 5]]) + 12, b, st, 1, .5 + .5 * (st % 4 == 2), .001, **{**KAL, 'fm1': 1.6, 'd': .2, 'pan': .6 * (-1) ** st})
            s.pat('perc', cn['g'], [b], '7.....5.7..5....', 1, -.3, .002); s.pat('perc', cn['m'], [b], '...6..4..6.4..6.', .9, .1, .002); s.pat('perc', cn['a'], [b], '.5..5..4....5..5', .8, .35, .002); s.pat('perc', cn['s'], [b], '..4...3...4..34.', .7, -.45, .002)
            s.pat('agu', sh, [b], '7474747474747474', .9, .2, .002); s.pat('agu', oh, [b], '..7...7...7...7.', .9, -.2); s.pat('agu', cl, [b], '....8..4....8.4.', .7)
            for st in (0, 3, 6, 10, 12, 14): s.note('acid', m(rt[i]) + 12, b, st, 1.4, .7 + .3 * (st == 0), saw=1, uni=3, det=12, spread=.7, fc=380, fenv=2.4, fd=.12, res=.55, d=.25, s=.4, r=.05, drive=.4, hp=150)
            for q in R(4): s.kicks.append((b, q * 4, 1))
        for z in (0, 8): mel('solo', z, .8, 12, saw=.5, uni=5, det=14, spread=1, fc=2200)
        s.hit('fx', cym(1.8, 3600), 0, 0, .8); s.hit('fx', cym(1.8, 3900, 9), 8, 0, .7); s.hit('fx', sweep(3.6), 0, 0, .7, end=True)
        s.ch('sino', -27.5, [('hp', 500)], duck=.2, rev=.3, dly=.3); s.ch('perc', -23.5, [('hp', 90)], rev=.15, sat=.2); s.ch('agu', -27, [('hp', 500)], duck=.2, rev=.08); s.ch('acid', -26.5, [('hp', 150), ('pk', 600, -2, .8)], duck=.6, sat=.3); s.ch('solo', -27, [('hp', 500)], rev=.4, dly=.4); s.ch('fx', -33, rev=.3)
        return s, s.master(-19.5, dict(rt=2.0, pre=.02), ((s.sec16 * 3, s.sec16 * 3), dict(fb=.4)), drv=0)
    for b in R(48):
        i = (b // 2) % 4; e = b % 8; sec = b // 8; brk = sec == 3; r = m(rt[i])
        if not brk or e >= 6:
            for q in R(4):
                if e == 7 and q == 3 and sec in (1, 2, 4): continue
                s.kick('bum', k, b, q * 4)
        s.pat('perc', cn['g'], [b], '......7....5....' if b % 2 == 0 else '......7....5..6.', 1, -.25, .002, .1); s.pat('perc', cn['m'], [b], '...6......6...4.' if b % 2 == 0 else '...6..4...6..4.5', .85, .15, .002, .1)
        if sec: s.pat('perc', cn['a'], [b], '.4..5..4.4..5...' if b % 2 else '....5..4....5.3.', .75, .4, .002, .1)
        s.pat('mad', wd['a'], [b], '7..5..6...5.4...', .8, -.45, .002); s.pat('mad', wd['b'], [b], '..4...4..5....5.' if b % 2 else '......4..5......', .7, .45, .002)
        s.pat('agu', sh, [b], '4274427442744274' if not brk else '3152315231523152', 1, .22, .003, .1)
        if not brk:
            if sec: s.pat('agu', hh, [b], '..6...6...6...63', .9, -.2, .002); s.pat('cx', cl, [b], '....8.......8...', .8); s.pat('cx', sn, [b], '....6.......6..3', .7)
            if sec in (2, 4, 5): s.pat('agu', oh, [b], '..5...5...5...5.', .7, -.15)
        # kalimba 3-3-4-3-3 e marimba em ciclo de 12 (polimetria)
        for st, q in ((0, 0), (3, 2), (6, 4), (8, 1), (10, 3), (13, 2)): s.note('kal', m(es[i][q]) + (12 if q < 2 and sec in (2, 4) else 0), b, st, 1.5, .7 + .3 * (st in (0, 6, 10)), .002, **{**KAL, 'pan': -.35 + .15 * q})
        if sec:
            for st in R(16):
                c = (st + b * 16) % 12
                if c in (0, 2, 5, 7, 9): s.note('mar', m(es[i][{0: 0, 2: 3, 5: 1, 7: 2, 9: 4}[c]]) - 12, b, st, 1.2, .65 + .35 * (c == 0), .002, **{**MAR, 'pan': .4 - .1 * (c % 5)})
        # baixo quente sincopado
        if not brk:
            for st, d, o in ([(0, 2, 0), (3, 1.5, 0), (6, 2, 12), (10, 1.5, 0), (13, 1, 7), (14, 2, 12)] if b % 2 == 0 else [(0, 2, 0), (3, 1.5, 0), (6, 1.5, 7), (8, 1, 12), (10, 2, 0), (14, 1.5, -2 if i == 0 else 0)]):
                o2 = o if r + o < 52 else o - 12
                if r + o2 < 28: o2 += 12
                s.note('baixo', r + o2, b, st, d, .8 + .2 * (st == 0), saw=.5, pulse=.35, pw=.5, sub=0, uni=1, fc=210 * (1.0 if sec else .8), fenv=2.0, fd=.14, fs=.08, res=.28, d=.4, s=.55, r=.05, prand=0, drive=.2); s.note('sub', r + o2, b, st, d, .8, **{**SUB, 'r': .04})
        else: s.note('sub', r, b, 0, 15.5, .6, **{**SUB, 'a': .08, 'r': .15})
        if b % 2 == 0: acorde(s, 'pad', b, 0, 31, ac[i], .8, **{**PAD, 'fc': [500, 520, 700, 1000, 800, 560][sec], 'fenv': .9, 'a': .9, 'lfod': .35, 'lfob': .25, 'saw': .6})
    mel('solo', 16, .85); mel('solo', 32, .85); mel('solo2', 32, .5, 12, fc=1800)
    frase(s, 'solo', 24, [(0, 14, 'B4'), (16, 14, 'E4'), (32, 14, 'A4'), (48, 14, 'F#4'), (64, 14, 'G4'), (80, 14, 'B4'), (96, 14, 'D5'), (112, 14, 'B4')], .7, 0, **{**FL, 'a': .2, 'r': .8, 'glide': 0})
    for b, v in ((0, .6), (8, .7), (16, .8), (32, .9), (40, .6)): s.hit('fx', cym(2, 3800, 60 + b, att=.004), b, 0, v)
    for b, q in ((8, 3.8), (16, 3.8), (32, 7), (48, 3)): s.hit('fx', sweep(q, True, 400, 8000, b, .3), b, 0, .6, end=True)
    s.hit('fx', impact(3, 46), 24, 0, .8)
    s.ch('bum', -20.5); s.ch('sub', -26, [('lp', 140)], duck=.8, rel=.16); s.ch('baixo', -23.5, [('hp', 80), ('pk', 380, -2, .8)], duck=.6, rel=.16, sat=.3); s.ch('perc', -23.5, [('hp', 80)], rev=.18, sat=.2); s.ch('mad', -31, [('hp', 400)], rev=.35, dly=.3); s.ch('agu', -28, [('hp', 600)], rev=.06); s.ch('cx', -27, [('hp', 250)], rev=.3)
    s.ch('kal', -24, [('hp', 250)], duck=.15, rev=.28, dly=.32); s.ch('mar', -26, [('hp', 180)], duck=.2, rev=.25, dly=.15); s.ch('pad', -25, [('hp', 200), ('pk', 500, -3, .8), ('hs', 6000, 4)], duck=.45, rev=.4, width=1.3); s.ch('solo', -23, [('hp', 250)], duck=.1, rev=.42, dly=.35, sat=.15); s.ch('solo2', -30, [('hp', 500)], rev=.6, dly=.5, width=1.4); s.ch('fx', -30, rev=.3)
    return s, s.master(-16, dict(rt=2.8, pre=.026, dark=.9, size=1.2, seed=5), ((s.sec16 * 3, s.sec16 * 3), dict(fb=.45, hi=5500)), bands=[('pk', 480, -2, .6), ('hs', 2400, 3, .6)])

# ============================== ABISMO — "Pressão" · techno escuro em meio-tempo · fá# frígio · 140 BPM ==============================
def abismo(x=False):
    s = Song(140, 16 if x else 48, 51)
    rt = ['F#1', 'F#1', 'G1', 'G1', 'F#1', 'F#1', 'E1', 'D2']; ac = [['F#3', 'A3', 'C#4'], ['F#3', 'A3', 'C#4'], ['G3', 'B3', 'D4'], ['G3', 'B3', 'D4'], ['F#3', 'A3', 'C#4'], ['F#3', 'B3', 'C#4'], ['G3', 'B3', 'E4'], ['F#3', 'A3', 'D4']]
    k = kick(46.2, 170, .42, .5, 3.0, .07); k4 = kick(46.2, 170, .24, .5, 2.6); sn = snare(158, .7, .2, 1, 700, 8000, .14, .5); cl = clap(.2, 600, 5500); hh = rr(hat, dec=.02, f=8800, mix=.6); oh = [hat(.1, 7000, 31 + i, .7) for i in R(3)]; rd = [cym(.5, 3600, 41 + i, 60, .001, .3, .8) for i in R(3)]; mt = [wood(f, .06, 9 + i, 1.47) for i, f in enumerate((410, 587, 733))]; tm = rr(tom, 3, f=73, dec=.3, skin=.3)
    def seq(ch, b, e, fc, v=1, oc=12, **kw):  # pulso hipnótico em semicolcheias: tônica com a 2ª menor e a 5ª como desvio
        r = m(rt[e]) + oc
        for st in R(16):
            o = {3: 12, 6: 0, 7: 12, 10: 7, 13: 12, 14: 7 if e % 2 else 0}.get(st, 0); s.note(ch, r + o, b, st, .7, .55 + .45 * (st % 4 != 0) * (st % 2 == 0 or st in (3, 7, 13)), **{**dict(saw=.9, pulse=.3, uni=2, det=7, spread=.25, fc=fc, fenv=1.8, fd=.085, fs=.04, res=.5, d=.2, s=.4, r=.03, drive=.5, prand=.3), **kw})
    def ronco(ch, b, e, v=1, dens=0):  # grave com movimento de vogal, preso ao tempo
        r = m(rt[e]) + 12
        for st, d, c, o in [[(0, 6, 1, 0), (6, 2, 4, 0), (10, 6, 2, 0)], [(0, 3, 4, 0), (3, 3, 2, 12), (6, 2, 8, 0), (10, 4, 4, 0), (14, 2, 8, 7)]][(e + dens) % 2]:
            s.note(ch, r + o, b, st, d * .94, v, saw=1, uni=4, det=22, spread=.5, sine=.5, fm1=2.2, r1=1, d1=.4, fc=520, lfob=c * 2, lfod=1.35, lfoph=-.25, res=.45, a=.004, d=1, s=1, r=.03, drive=1, hp=90)
    SI = [(0, 12, 'C#5'), (12, 4, 'D5'), (16, 16, 'C#5'), (32, 12, 'B4'), (44, 4, 'D5'), (48, 16, 'G4'), (64, 12, 'A4'), (76, 4, 'B4'), (80, 16, 'C#5'), (96, 8, 'E5'), (104, 8, 'D5'), (112, 16, 'A4')]
    if x:
        for b in R(16):
            e = b % 8; seq('seq', b, e, 700, 1, 24, uni=4, spread=.9, det=14, hp=200)
            for q in R(4): s.hit('perc', oh, b, q * 4 + 2, .8, .15); s.kicks.append((b, q * 4, 1)); s.hit('bum', k4, b, q * 4, .9)
            s.pat('perc', rd, [b], '7.4.7.4.7.4.7.4.', .9, .25); s.pat('perc', hh, [b], '4646464646464646', .9, -.3, .001); s.pat('met', mt[0], [b], '...7......6.....', 1, -.5); s.pat('met', mt[1], [b], '......6......5..', .9, .5); s.pat('met', mt[2], [b], '.........4.....6', .8, .2); s.pat('cx', cl, [b], '....7.......7...', .8)
        for z in (0, 8): frase(s, 'solo', z, SI, .9, 0, **{**LEAD, 'uni': 7, 'det': 17, 'spread': 1, 'fc': 1000, 'fenv': 1.6, 'fa': .05, 'a': .02, 'drive': .4})
        s.hit('fx', cym(2, 2600), 0, 0, .9); s.hit('fx', cym(2, 2900, 9), 8, 0, .8); s.hit('fx', sweep(3.4), 0, 0, .7, end=True)
        s.ch('bum', -25, [('hp', 90)]); s.ch('seq', -25.5, [('hp', 200), ('pk', 600, -2, .8)], duck=.6, sat=.5, rev=.1, dly=.15); s.ch('perc', -25.5, [('hp', 300)], duck=.25, rev=.06); s.ch('met', -29, [('hp', 250)], rev=.35, dly=.3); s.ch('cx', -29, rev=.25); s.ch('solo', -25.5, [('hp', 300), ('pk', 1200, -2, .7)], duck=.3, rev=.4, dly=.3, sat=.3); s.ch('fx', -33, rev=.3)
        return s, s.master(-19.5, dict(rt=2.4, pre=.02, dark=1.3), ((s.sec16 * 3, s.sec16 * 5), dict(fb=.45)), drv=0)
    SINO = dict(sine=.8, fm1=2.6, r1=3.51, d1=.5, fm2=.8, r2=1.41, d2=1.4, a=.002, d=1.9, s=0, r=1.6)
    for b in R(48):
        e = b % 8; sec = b // 8; brk = sec == 3; techno = sec == 4
        if techno:
            for q in R(4):
                if not (e == 7 and q == 3): s.kick('bum', k4, b, q * 4)
        elif not brk:
            for st, v in [[(0, 1), (10, .8)], [(0, 1), (3, .6), (13, .8)], [(0, 1), (10, .8), (14, .5)], [(0, 1), (6, .7), (11, .8)]][b % 4]: s.kick('bum', k, b, st, v)
        elif e in (0, 2, 4, 6): s.kick('bum', k, b, 0, .8)
        if not brk and (sec or e >= 2): s.hit('cx', sn, b, 8, 1); s.hit('cx', cl, b, 8, .7)
        if brk and e >= 6: s.pat('cx', sn, [b], '4...5...5...6...' if e == 6 else '5.5.6.6.77778899', .7)
        if e == 7 and not brk: s.pat('cx', sn, [b], '.............468', .8); s.pat('tom', tm, [b], '..........7.6.75', 1, -.2)
        if not brk: s.pat('hh', hh, [b], '4264426442644264' if sec else '..4...4...4...4.', 1, -.15, .001, .15)
        if sec in (1, 2, 4, 5): s.pat('hh', oh, [b], '..6...6...6...6.' if techno else '......6.......5.', .9, .15)
        if techno or sec == 2: s.pat('hh', rd, [b], '5...5...5...5...', .8, .3)
        s.pat('met', mt[0], [b], '...6............' if b % 2 else '......5.........', 1, -.5); s.pat('met', mt[1], [b], '...........5....' if b % 2 else '.............6..', .9, .5)
        if b % 4 == 3: s.pat('met', mt[2], [b], '..6..5..4..3..2.', .8, .2)
        seq('seq', b, e, 190 * 2 ** ([e / 8, .7, .9, .2 + e / 5, 1.5, 1.2 - e / 10][sec]), .9)
        s.note('sub', rt[e], b, 0, 15.6 if not techno else 15.6, .9, **{**SUB, 'a': .02, 'r': .05})
        if sec in (1, 2, 5) or (sec == 4 and e % 4 == 3): ronco('ronco', b, e, 1, sec == 2)
        # coro sintético: serra densa por filtros de vogal
        acorde(s, 'coro', b, 0, 16, ac[e], .8, **{**PAD, 'pulse': 0, 'saw': 1, 'uni': 9, 'det': 26, 'fc': 1800, 'fenv': 0, 'a': .35, 'r': .7, 'vib': 9, 'vibd': 0, 'hp': 180})
    for z in (0, 24, 32, 40):
        for st, n in ((0, 'C#6'), (38, 'D6'), (70, 'C#6'), (100, 'E6')) if z != 24 else ((0, 'F#5'), (12, 'C#6'), (32, 'G5'), (44, 'D6'), (64, 'F#5'), (76, 'C#6'), (96, 'E5'), (108, 'B5'), (112, 'D6')): s.note('sino', n, z + st // 16, st % 16, 3, .8, **{**SINO, 'pan': .4 * (-1) ** (st // 4)})
    frase(s, 'solo', 16, SI, .9, 0, **{**LEAD, 'saw': .5, 'pulse': .6, 'uni': 4, 'fc': 750, 'fenv': 1.5, 'fa': .06, 'fd': .8, 'a': .03, 'glide': .05, 'drive': .3}); frase(s, 'solo', 32, SI, .9, 0, **{**LEAD, 'uni': 6, 'fc': 900, 'fa': .05, 'a': .02})
    for b, v in ((0, .7), (8, .8), (16, .8), (32, 1), (40, .7)): s.hit('fx', cym(2.2, 2300, 60 + b), b, 0, v)
    for b, q in ((8, 3.3), (16, 3.3), (32, 6.6), (48, 3.3)): s.hit('fx', sweep(q, True, 200, 7000, b, .6), b, 0, .8, end=True)
    for b in (0, 8, 24, 40): s.hit('fx', impact(4, 46.2), b, 0, .9)
    t = np.arange(s.N) / s.N; v1 = 620 * 2 ** (.35 * np.sin(2 * np.pi * 6 * t)); v2 = 1250 * 2 ** (.45 * np.sin(2 * np.pi * 9 * t + 1)); co = s.b['coro']; s.b['coro'] = svf(co.copy(), v1, .72, 2) + .7 * svf(co.copy(), v2, .75, 2) + .35 * svf(co.copy(), np.full(s.N, 2700.), .7, 2) + .08 * co
    s.ch('bum', -19.5); s.ch('cx', -23.5, [('hp', 110)], rev=.3); s.ch('sub', -24, [('lp', 100)], duck=.8, rel=.2); s.ch('ronco', -24, [('hp', 95), ('pk', 450, -2, .8)], duck=.6, rel=.16, sat=.4); s.ch('seq', -24.5, [('hp', 85), ('pk', 400, -2, .8)], duck=.55, rel=.13, sat=.4, rev=.06, dly=.12); s.ch('hh', -28.5, [('hp', 600)], rev=.05); s.ch('met', -30, [('hp', 200)], rev=.5, dly=.4); s.ch('tom', -29, rev=.25)
    s.ch('coro', -26, [('hp', 220), ('hs', 5000, 3)], duck=.35, rev=.55, width=1.3); s.ch('sino', -28, [('hp', 400)], rev=.6, dly=.5); s.ch('solo', -24, [('hp', 250), ('pk', 1200, -2, .7)], duck=.2, rev=.4, dly=.35, sat=.3); s.ch('fx', -28, rev=.3)
    return s, s.master(-16, dict(rt=3.6, pre=.03, dark=1.4, size=1.5, seed=6), ((s.sec16 * 3, s.sec16 * 5), dict(fb=.5, hi=3500)), bands=[('ls', 62, -2), ('pk', 500, -1.5, .7), ('hs', 2400, 3, .6)])

# ============================== TEMPESTADE — "Frente Fria" · drum'n'bass · sol menor · 174 BPM ==============================
def tempestade(x=False):
    s = Song(174, 16 if x else 48, 61)
    rt = ['G1', 'Eb2', 'C2', 'D2']; ac = [['G3', 'Bb3', 'D4', 'F4'], ['G3', 'Bb3', 'D4', 'G4'], ['G3', 'Bb3', 'C4', 'Eb4'], ['F3', 'A3', 'C4', 'D4']]
    tons = [['G4', 'Bb4', 'D5', 'F5', 'G5'], ['G4', 'Bb4', 'D5', 'Eb5', 'G5'], ['G4', 'Bb4', 'C5', 'Eb5', 'G5'], ['F4', 'A4', 'C5', 'D5', 'F5']]
    k = kick(49, 190, .16, .7, 2.6, .03); sn = rr(snare, 3, f=208, tone=.8, dec=.1, noise=1, lo=1000, hi=11000, body=.075, crack=.9); gh = rr(snare, 5, f=235, tone=.45, dec=.04, noise=.6, lo=1500, hi=8000, body=.04, crack=.25); hh = rr(hat, 5, dec=.025, f=7000, mix=.45); oh = [hat(.09, 6500, 31 + i, .5) for i in R(3)]; rd = [cym(.4, 3700, 41 + i, 60, .001, .3, .7) for i in R(4)]; sh = rr(shaker, 5, dec=.03, att=.01)
    KB = ['9.........9.....', '9.........9.....', '9.....5...9.....', '9..6......9.....']; SB = ['....9.......9...', '....9.......9...', '....9.......9..5', '....9.....5.9.6.']; GB = ['.......4.3.....4', '..3....4.3.4....', '.......4.3....3.', '..3....4......3.']
    ME = [(0, 16, 'D5'), (16, 8, 'C5'), (24, 8, 'Bb4'), (32, 20, 'G4'), (52, 12, 'Bb4'), (64, 16, 'C5'), (80, 8, 'Eb5'), (88, 8, 'D5'), (96, 20, 'A4'), (116, 6, 'C5'), (122, 6, 'D5')]
    if x:
        for b in R(16):
            i = (b // 2) % 4
            for st in R(16): s.note('arp', m(tons[i][[0, 2, 4, 1, 3][(st + b * 16) % 5]]) + 12, b, st, .7, .5 + .5 * (st % 4 == 0), **{**STAB, 'uni': 5, 'fc': 1000 + 500 * np.sin(b / 8 * np.pi), 'fd': .08, 'd': .1, 's': .1, 'r': .07})
            s.pat('perc', rd, [b], '8.5.8.5.8.5.8.5.', 1, .2); s.pat('perc', oh, [b], '..6...6...6...6.', .9, -.2); s.pat('perc', sh, [b], '4646464646464646', .8, -.4, .001); s.pat('cx', gh, [b], '..5..4.5.5..4.55', .9, .15, .001); s.pat('cx', sn, [b], '....7.......7...' if b % 8 != 7 else '....7..5.6.67789', .9)
            for st, v in ((0, 1), (4, .8), (10, 1), (12, .8)): s.kicks.append((b, st, v))
            for st, d in ((0, 3), (3, 3), (6, 4), (10, 2), (12, 4)): s.note('ser', m(rt[i]) + 12, b, st, d * .8, 1, saw=1, uni=5, det=26, spread=.9, fc=620, lfod=1.2, lfob=4, res=.45, d=1, s=1, r=.03, drive=.9, hp=180)
        for z in (0, 8): frase(s, 'solo', z, ME, .9, 12, **{**LEAD, 'uni': 7, 'det': 19, 'spread': 1, 'fc': 1700, 'a': .02}); frase(s, 'solo', z, ME, .7, 0, **{**LEAD, 'uni': 7, 'det': 19, 'spread': 1, 'fc': 1500, 'a': .02})
        s.hit('fx', cym(1.6, 2800), 0, 0, .9); s.hit('fx', cym(1.6, 3100, 9), 8, 0, .8); s.hit('fx', sweep(2.7), 0, 0, .7, end=True)
        s.ch('arp', -27, [('hp', 500), ('pk', 2000, -2, .8)], duck=.35, rev=.22, dly=.3, width=1.2); s.ch('perc', -25.5, [('hp', 300)], duck=.2, rev=.05); s.ch('cx', -26.5, [('hp', 200)], rev=.12); s.ch('ser', -25.5, [('hp', 180), ('pk', 600, -2, .8)], duck=.6, sat=.5); s.ch('solo', -25, [('hp', 350), ('pk', 1400, -2, .7)], duck=.2, rev=.35, dly=.3); s.ch('fx', -33, rev=.3)
        return s, s.master(-19.5, dict(rt=1.8, pre=.018), ((s.sec16 * 6, s.sec16 * 6), dict(fb=.35)), drv=0)
    for b in R(48):
        i = (b // 2) % 4; e = b % 8; sec = b // 8; brk = sec == 3; r = m(rt[i])
        intro = sec == 0 and e < 4
        if intro: s.pat('hh', hh, [b], '7.5.7.5.7.5.7.54', 1, -.15, .001); s.pat('cx', gh, [b], GB[b % 4], .8, .1, .001); s.kick('bum', k, b, 0)
        elif not brk:
            s.pat('bum', k, [b], KB[b % 4], 1, fn=lambda c, q, bb, st, v: s.kick(c, q, bb, st, v)); s.pat('cx', sn, [b], SB[b % 4] if e != 7 else '....9..5.6.59567', 1, 0, .0005)
            for st in (4, 12): s.kicks.append((b, st, .55))
            s.pat('cx', gh, [b], GB[b % 4], .85, .1, .0015, .15); s.pat('hh', hh, [b], '7.5.7.5.7.5.7.53', 1, -.15, .001, .12); s.pat('hh', sh, [b], '2424242424242424', .8, .3, .002)
            if sec in (2, 4): s.pat('hh', rd, [b], '6.4.6.4.6.4.6.4.', .8, .25)
            elif b % 2: s.hit('hh', oh, b, 14, .7, .2)
        else:
            s.pat('hh', hh, [b], '5...4...5...4...', .9, -.15); s.pat('hh', rd, [b], '6.......4.......', .8, .3)
            if e >= 4: s.pat('cx', sn, [b], {4: '4.......4.......', 5: '4...4...5...5...', 6: '5.5.5.5.6.6.6.6.', 7: '6666777788888999'}[e], .7)
            if e < 6: s.kick('bum', k, b, 0, .8)
        # baixo reese: duas metades com movimento de filtro diferente; subgrave em seno puro
        if not brk and not intro:
            pt = [[(0, 6, 1), (6, 4, 2), (10, 6, 1)], [(0, 3, 2), (3, 3, 2), (6, 6, 4), (12, 4, 2)], [(0, 10, 2), (10, 6, 4)], [(0, 6, 1), (6, 2, 8), (8, 2, 8), (10, 6, 3)]][b % 4]
            for st, d, c in pt: s.note('reese', r + 12 * (sec == 4 and st == 6), b, st, d * .96, 1, saw=1, uni=4, det=28, spread=.55, fc=330 if sec < 4 else 420, lfod=1.1, lfob=c, lfoph=-.25, res=.3, a=.006, d=1, s=1, r=.03, drive=.7, hp=70)
            for st, d, c in pt: s.note('sub', r - (12 if r > 40 else 0), b, st, d * .96, .9, **{**SUB, 'r': .03})
        else: s.note('sub', r - (12 if r > 40 else 0), b, 0, 15.7, .7, **{**SUB, 'a': .04, 'r': .08})
        if b % 2 == 0: acorde(s, 'pad', b, 0, 31.5, ac[i], .8, **{**PAD, 'fc': [700, 500, 700, 1100, 900, 600][sec], 'a': .25, 'r': .7, 'fa': 1.4})
        if sec in (0, 1, 3, 5):
            for st in R(16): s.note('arp', tons[i][[0, 2, 4, 1, 3][(st + b * 16) % 5]], b, st, .7, .5 + .5 * (st % 4 == 0), **{**ARP, 'fc': 420 * 2 ** ([.2 + e / 5, .5, 0, .3 + e / 4, 0, 1.4 - e / 8][sec]), 'pan': .5 * (-1) ** st})
        if sec in (1, 2, 4, 5) and b % 4 in (0, 3):
            for st, v in (((0, 1), (3, .7), (6, .8)) if b % 4 == 0 else ((6, .8), (10, 1))): acorde(s, 'stab', b, st, 1.6, ac[i], v, **{**STAB, 'fc': 800, 'drive': .3})
    frase(s, 'solo', 16, ME, .9, 0, **{**LEAD, 'glide': .04}); frase(s, 'solo', 32, ME, .9, 0, **{**LEAD, 'uni': 7, 'det': 16, 'fc': 1700}); frase(s, 'solo2', 32, [(a, d, {'D5': 'Bb4', 'C5': 'A4', 'Bb4': 'G4', 'G4': 'D4', 'Eb5': 'C5', 'A4': 'F4'}[n]) for a, d, n in ME if not (64 <= a < 80)], .6, 0, **{**LEAD, 'fc': 900, 'spread': 1})
    frase(s, 'cordas', 24, [(0, 32, 'D5'), (32, 32, 'G5'), (64, 16, 'F5'), (80, 16, 'Eb5'), (96, 16, 'F5'), (112, 16, 'A5')], .8, 0, **{**PAD, 'uni': 9, 'det': 20, 'fc': 1400, 'a': .3, 'r': .5, 'vib': 10}); frase(s, 'cordas', 24, [(0, 32, 'Bb4'), (32, 32, 'G4'), (64, 32, 'C5'), (96, 32, 'D5')], .7, 0, **{**PAD, 'uni': 9, 'det': 20, 'fc': 1100, 'a': .3, 'r': .5})
    for b, v in ((0, .7), (4, .8), (16, .9), (32, 1), (40, .7)): s.hit('fx', cym(1.7, 2700, 60 + b), b, 0, v)
    for b, q in ((4, 1.3), (16, 2.7), (32, 8), (48, 2.7)): s.hit('fx', sweep(q, True, 300, 9000, b), b, 0, .8, end=True)
    for b in (0, 24, 32): s.hit('fx', impact(3.4, 49), b, 0, .9)
    s.ch('bum', -21.5); s.ch('cx', -20.5, [('hp', 130), ('hs', 8000, 1.5)], rev=.12, cmp=dict(thr=-20, ratio=3, att=.012, rel=.07)); s.ch('hh', -26.5, [('hp', 450)], rev=.04); s.ch('sub', -24.5, [('lp', 110)], duck=.75, rel=.1); s.ch('reese', -23, [('hp', 90), ('pk', 420, -2.5, .8)], duck=.5, rel=.1, sat=.4)
    s.ch('pad', -26.5, [('hp', 220), ('pk', 500, -3, .8), ('hs', 6000, 3)], duck=.3, rev=.35, width=1.3); s.ch('arp', -28, [('hp', 300)], duck=.2, rev=.22, dly=.4, width=1.2); s.ch('stab', -27.5, [('hp', 220)], duck=.2, rev=.35, dly=.3); s.ch('solo', -23.5, [('hp', 250), ('pk', 1300, -2, .7)], duck=.1, rev=.32, dly=.3, sat=.2); s.ch('solo2', -29, [('hp', 250)], rev=.4, dly=.3); s.ch('cordas', -26.5, [('hp', 250), ('pk', 900, -2, .8)], rev=.45); s.ch('fx', -29, rev=.25)
    return s, s.master(-16, dict(rt=2.4, pre=.022, seed=7), ((s.sec16 * 6, s.sec16 * 6), dict(fb=.4)), bands=[('pk', 400, -1.5, .7)], ceil=-3.2)

# ============================== CORAÇÃO DE FOGO — "Dar Corda" · maracatu/baião · sol lídio-mixolídio · 120 BPM ==============================
# 120 BPM. Feitas para o quinto mundo, hoje Coração de Fogo (23/12/2026: saíram os relógios do cenário e o tique-taque da percussão).
# Tema principal (MOT) compartilhado com "Doze Badaladas" (pistas 23 e 24): salto de quarta + terça e a escada 3-3-4-2-4.
GON = dict(sine=.9, fm1=1.9, r1=1.483, d1=.09, fm2=.9, r2=2.71, d2=.03, a=.001, d=.12, s=0, r=.07)
TUB = dict(sine=.75, fm1=1.5, r1=2.76, d1=.9, fm2=.7, r2=5.4, d2=.25, a=.002, d=2.2, s=0, r=1.8)
CXM = dict(sine=.8, fm1=.8, r1=6.27, d1=.05, fm2=.4, r2=3, d2=.2, a=.001, d=.55, s=0, r=.5)
PIF = dict(sine=.8, pulse=.10, pw=.35, noise=.07, uni=2, det=6, spread=.35, fc=3400, fenv=.9, fa=.004, fd=.07, fs=.35, a=.018, d=.5, s=.8, r=.1, fm1=.5, r1=2, d1=.12, vib=13, vibr=5.6, vibd=.22, glide=.018)
ARC = dict(saw=1, uni=7, det=17, spread=.9, fc=1300, fenv=1.5, res=.08, fa=.004, fd=.12, fs=.25, fr=.1, a=.004, d=.18, s=.3, r=.1, hp=190)
MET = dict(saw=1, uni=5, det=12, spread=.8, fc=480, fenv=2.2, res=.1, fa=.05, fd=.35, fs=.55, fr=.25, a=.02, d=.6, s=.8, r=.2, drive=.25, vib=7, vibr=5, vibd=.35, hp=170)
def brasas(s, ch, b, v=1, dobra=False):   # chocalho de sementes com a madeira respondendo (23/12/2026: era o tique-taque de relógio)
    for st, a, p in ((0, .9, -.4), (3, .45, .3), (6, .75, .45), (8, .4, -.3), (11, .7, -.45), (14, .55, .35)): s.hit(ch, BRA[st % 2], b, st, v * a, p)
    if dobra:
        for st, p in ((2, .2), (10, -.2)): s.hit(ch, BRA[2], b, st, v * .5, p)
BRA = [shaker(.05, .03, 21, 3200), shaker(.07, .04, 22, 2600), wood(620, .05, 23, 2.3)]
def viola(s, ch, n, b, st, d, v=1, pan=0, br=.72, t=2.6):   # par de cordas de aço: fundamental e oitava, levemente desafinadas
    s.pluck(ch, m(n), b, st, d, v, t, br, .14, pan - .18); s.pluck(ch, m(n) + 12.05, b, st + .06, d, v * .5, t * .8, br, .11, pan + .22)
def terca(n, esc):                          # terça diatônica abaixo
    v = m(n); k = 0
    while k < 2: v -= 1; k += (v % 12) in esc
    return v
def brasa(x=False):
    s = Song(120, 16 if x else 48, 71, swing=.08)
    LD = {7, 9, 11, 1, 2, 4, 5}; EM = {4, 6, 7, 9, 11, 1, 2}; FA = {5, 7, 9, 11, 0, 2, 4}; esc = [LD, LD, EM, FA]
    tr = [['G3', 'B3', 'D4', 'A4'], ['A3', 'C#4', 'E4', 'A4'], ['G3', 'B3', 'E4', 'G4'], ['A3', 'C4', 'F4', 'A4']]
    rA = ['G1', 'G1', 'E1', 'F1']; rB = ['E1', 'A1', 'C2', 'F1']
    VI = [['G3', 'B3', 'D4', 'G4', 'F4', 'E4'], ['A3', 'C#4', 'E4', 'A4', 'G4', 'E4'], ['E3', 'B3', 'E4', 'G4', 'F#4', 'D4'], ['F3', 'C4', 'F4', 'A4', 'G4', 'E4']]
    al = rr(tom, 4, f=61, dec=.30, skin=.42, bend=.7); al2 = rr(tom, 4, f=86, dec=.2, skin=.5, bend=.5); bz = kick(49, 120, .3, .25, 1.7); cx = rr(snare, 5, f=232, tone=.35, dec=.055, noise=.85, lo=1300, hi=9000, body=.05, crack=.45); cxa = rr(snare, 3, f=205, tone=.55, dec=.11, noise=.95, lo=1000, hi=9500, body=.08, crack=.6)
    ag = rr(shaker, 5, dec=.055, att=.02, lo=4200); hh = rr(hat, dec=.024, f=8200, mix=.3); cl = clap(.1, 900, 6000); oh = hat(.12, 7600, 3, .35)
    AL = ['9..6..8.....5.7.', '9..6..8...6.7...', '9..6..8.....5.7.', '9..6..8.6.7.8.6.']; A2 = ['......5...6...5.', '...5......5.6...', '......5...6...5.', '..5.5...6..6.5.7']; CX = '7224227242274226'; GO = ['8...6.8...6.8.6.', '8.6...8.6.8...6.']
    MOT = [(0, 3, 'D5'), (3, 3, 'G5'), (6, 4, 'B5'), (10, 2, 'A5'), (12, 4, 'G5'), (16, 3, 'F5'), (19, 3, 'E5'), (22, 8, 'D5'), (32, 3, 'E5'), (35, 3, 'A5'), (38, 4, 'C#6'), (42, 2, 'B5'), (44, 4, 'A5'), (48, 3, 'G5'), (51, 3, 'E5'), (54, 8, 'C#5'),
           (64, 3, 'E5'), (67, 3, 'G5'), (70, 6, 'B5'), (76, 4, 'A5'), (80, 3, 'B5'), (83, 3, 'G5'), (86, 8, 'E5'), (96, 3, 'F5'), (99, 3, 'A5'), (102, 4, 'C6'), (106, 2, 'B5'), (108, 4, 'A5'), (112, 3, 'G5'), (115, 3, 'A5'), (118, 6, 'F5'), (124, 4, 'C5')]
    SB = [(0, 6, 'G5'), (6, 2, 'E5'), (8, 4, 'G5'), (12, 4, 'B5'), (16, 6, 'D6'), (22, 2, 'B5'), (24, 7, 'G5'), (32, 6, 'A5'), (38, 2, 'E5'), (40, 4, 'A5'), (44, 4, 'C#6'), (48, 6, 'E6'), (54, 2, 'C#6'), (56, 7, 'A5'),
          (64, 6, 'G5'), (70, 2, 'E5'), (72, 4, 'G5'), (76, 4, 'B5'), (80, 6, 'D6'), (86, 2, 'B5'), (88, 7, 'G5'), (96, 6, 'A5'), (102, 2, 'F5'), (104, 4, 'A5'), (108, 4, 'C6'), (112, 6, 'E6'), (118, 2, 'D6'), (120, 7, 'C6')]
    def pifes(z, v=1, tr_=0, um=False):
        for a, d, n in MOT:
            i = a // 32; k = dict(PIF)
            s.note('pife', m(n) + tr_, z + a // 16, a % 16, d * .92, v, .003, **{**k, 'pan': -.28})
            if not um: s.note('pife', terca(n, esc[i]) + tr_, z + a // 16, a % 16, d * .92, v * .8, .005, **{**k, 'pan': .3})
    def arcos(ch, b, e, fc, v=1, oc=0, **kw):   # cordas curtas no 3-3-2 dobrado
        i = (b // 2) % 4; o = [0, 1, 2, 3, 2, 1]
        for st in R(16):
            f = st in (0, 3, 6, 8, 11, 14); s.note(ch, m(tr[i][o[(st + (b % 2) * 16) % 6]]) + 12 + oc, b, st, .8, v * (1 if f else .42), .002, **{**ARC, 'fc': fc, **kw})
    if x:
        tb = rr(snare, 5, f=520, tone=.8, dec=.02, noise=.45, lo=2500, hi=9000, body=.025, crack=.6)
        for b in R(16):
            i = (b // 2) % 4; e = b % 8
            arcos('arco', b, e, 2100, 1, 12)
            s.pat('tamb', tb, [b], '8.86.8.68.86.8.8' if b % 2 == 0 else '.86.8.86.8.86.86', .9, .3, .002, .1); s.pat('agu', ag, [b], '7353735373537353', 1, -.25, .002); s.pat('agu', oh, [b], '..7...7...7...7.', .8, .1)
            for st, n, v in ((0, 'D6', 1), (3, 'G5', .7), (6, 'D6', .9), (8, 'G5', .6), (10, 'D6', .8), (12, 'D6', .9), (14, 'G5', .7), (15, 'G5', .6)): s.note('agogo', m([('D6', 'G5'), ('E6', 'A5'), ('E6', 'G5'), ('C6', 'A5')][i][n != 'D6']), b, st, 1, v, .002, **{**GON, 'd': .09, 'pan': -.4})
            brasas(s, 'relo', b, 1, True)
            s.pat('alf', al2, [b], '7..5..7.5..5..7.' if e != 7 else '7..5..7.5.667788', 1, -.15)
            for st in (0, 8): s.kicks.append((b, st, 1))
            for st in (3, 6, 11, 14): s.kicks.append((b, st, .4))
        for z in (0, 8):     # metais em notas longas da tríade: servem por cima das duas harmonias
            for a, d, n in ((0, 14, 'B4'), (16, 14, 'D5'), (32, 14, 'E5'), (48, 14, 'C#5'), (64, 14, 'B4'), (80, 14, 'E5'), (96, 14, 'F5'), (112, 14, 'C5')):
                s.note('metal', n, z + a // 16, a % 16, d, .9, **{**MET, 'uni': 7, 'fc': 800}); s.note('metal', m(n) + 12, z + a // 16, a % 16, d, .45, **{**MET, 'uni': 7, 'fc': 1100, 'fa': .2})
        s.hit('fx', cym(1.8, 3300), 0, 0, .8); s.hit('fx', cym(1.8, 3600, 9), 8, 0, .7); s.hit('fx', sweep(3.8), 0, 0, .7, end=True)
        s.ch('arco', -26, [('hp', 450), ('pk', 2200, -2, .8)], duck=.3, rev=.25, dly=.15, width=1.2); s.ch('tamb', -28, [('hp', 400)], rev=.12); s.ch('agu', -27, [('hp', 500)], duck=.15, rev=.06); s.ch('agogo', -29, [('hp', 350)], rev=.25); s.ch('relo', -33, rev=.2); s.ch('alf', -27, [('hp', 110)], rev=.15, sat=.3); s.ch('metal', -26, [('hp', 260), ('pk', 900, -2, .7)], duck=.3, rev=.35, sat=.2); s.ch('fx', -33, rev=.3)
        return s, s.master(-19.5, dict(rt=2.0, pre=.02), ((s.sec16 * 3, s.sec16 * 3), dict(fb=.35)), drv=0)
    for b in R(48):
        i = (b // 2) % 4; e = b % 8; sec = b // 8; brk = sec == 3; liv = sec == 4; r = m((rB if liv else rA)[i]); cheio = not brk and (sec or e >= 4)
        # ---- percussão: alfaias, caixa, gonguê, agbê
        if cheio:
            for st, v in ((0, 1), (6, .55)) if not liv else ((0, 1), (4, .85), (8, .95), (12, .85)):
                if not (e == 7 and st >= 8 and sec in (1, 2, 4)): s.kick('bum', bz, b, st, v)
            s.pat('alf', al, [b], AL[b % 4], 1, -.12, .002, .08); s.pat('alf', al2, [b], A2[b % 4], .9, .28, .003, .1)
            for st, c in enumerate(GO[b % 2]):
                if c != '.': s.note('gon', [('D5', 'G4'), ('E5', 'A4'), ('E5', 'G4'), ('C5', 'A4')][i][c != '8'], b, st, 1, int(c) / 9, .002, **{**GON, 'pan': .38})
            s.pat('agu', ag, [b], '6352635263526352' if sec else '5241524152415241', 1, .3, .003, .12)
            if sec:
                s.pat('cx', cx, [b], CX, .75, -.06, .002, .15)
                s.pat('cx', cxa, [b], '....7.......8...' if e != 7 else '....7..5.6.67889', .85)
            if liv or sec == 5: s.pat('agu', hh, [b], '..6...6...6...64', .9, -.25, .001); s.hit('cx', cl, b, 4, .55); s.hit('cx', cl, b, 12, .6)
        elif brk:
            s.pat('agu', ag, [b], '3.2.3.2.3.2.3.2.', 1, .3, .003)
            if e in (0, 4): s.kick('bum', bz, b, 0, .8)
            if e >= 4: s.pat('alf', al, [b], {4: '7...............', 5: '7.......5...6...', 6: '7...5...6...6.7.', 7: '7.5.6.6.77778899'}[e], 1, -.1)
            if e >= 6: s.pat('cx', cx, [b], '3333444455556666' if e == 6 else '5555666677778899', .8, 0, .001)
        brasas(s, 'relo', b, 1 if (brk or sec == 0) else .7, brk or sec == 0)
        # ---- baixo de baião: tônica que antecipa o tempo, quinta e oitava
        if cheio:
            for st, d, o in ([(0, 2.6, 0), (3, 2.7, 0), (6, 1.7, 7), (8, 2.4, 0), (11, 2.6, 0), (14, 1.8, 12)] if b % 2 == 0 else [(0, 2.6, 0), (3, 2.7, 0), (6, 1.7, 12), (8, 2, 0), (11, 1, 7), (12, 1.6, 12), (14, 1.8, 7)]):
                if r + o > 47: o -= 12 if o == 12 else 0
                s.note('baixo', r + o + 12, b, st, d, .78 + .22 * (st in (0, 8)), saw=.75, pulse=.3, pw=.4, uni=2, det=5, spread=.1, fc=230 * (1 if sec != 4 else 1.35), fenv=2.0, fd=.16, fs=.12, res=.26, d=.5, s=.6, r=.04, prand=.1, drive=.35)
                s.note('sub', r + o if r + o < 45 else r, b, st, d, .85, **{**SUB, 'r': .035})
        else: s.note('sub', r, b, 0, 15.6, .6, **{**SUB, 'a': .08, 'r': .15})
        # ---- viola: ponteado em 16 avos com a nota pedal (seções 0, 1, 2 e 5); no refrão só arpeja
        pt = [(0, 0, 1), (2, 1, .55), (3, 2, .85), (5, 1, .5), (6, 3, .95), (8, 4, .8), (10, 2, .55), (11, 3, .85), (13, 1, .5), (14, 5, .8)] if b % 2 == 0 else [(0, 2, .9), (2, 0, .5), (3, 3, .9), (5, 2, .5), (6, 4, .85), (8, 5, .8), (9, 2, .5), (11, 1, .8), (12, 2, .6), (14, 0, .75)]
        if (sec in (1, 2, 5)) or (sec == 0 and e >= 2):
            for st, q, v in pt: viola(s, 'viola', VI[i][q], b, st, 2.6, v * (.8 if sec == 2 else 1), -.3)
        elif brk:
            for st, q in ((0, 0), (3, 1), (6, 2), (10, 3)): viola(s, 'viola', VI[i][q], b, st, 7, .75, -.3, .55, 4)
        # ---- caixinha de música: roda de 5 contra 16 (como engrenagens de dentes diferentes)
        if sec in (0, 3, 5) or (sec == 1 and e >= 4):
            for st in R(0, 16, 2):
                k = (st // 2 + b * 8) % 5; s.note('caixinha', m(tr[i][[0, 2, 1, 3, 2][k]]) + 24, b, st, 2, .5 + .5 * (k == 0), .003, **{**CXM, 'pan': .5 * (-1) ** (st // 2)})
        # ---- cordas: cama longa e o escapamento em staccato
        if b % 2 == 0: acorde(s, 'cama', b, 0, 31.5, tr[i] if not liv else tr[i][1:], .8, **{**PAD, 'pulse': 0, 'saw': 1, 'uni': 9, 'det': 18, 'fc': [500, 620, 800, 1300, 1200, 800][sec], 'fenv': .7, 'a': .35, 'r': .8, 'vib': 6, 'vibd': .1})
        if sec in (2, 4, 5) or (sec == 1 and e >= 4) or (brk and e >= 4): arcos('arco', b, e, {1: 700 + 90 * e, 2: 1000, 3: 500 * 2 ** ((e - 4) / 2.2), 4: 1500, 5: 1300 - 70 * e}[sec], 1 if not brk else .8)
        # ---- metais: respostas curtas
        if sec in (1, 5) and b % 4 == 3 or liv and b % 2:
            for st, d, v in ((6, 1.6, .8), (9, 1.6, .7), (12, 3.2, 1)): acorde(s, 'metal', b, st, d, tr[i][:3], v, **{**MET, 'fa': .012, 'fd': .16, 'fc': 620, 'a': .006, 'vib': 0})
    pifes(16, .95); pifes(40, .8, 0, True)
    for a, d, n in SB:                       # refrão: metais em oitavas com sino por cima
        z = 32 + a // 16; s.note('solo', n, z, a % 16, d * .95, .95, **{**LEAD, 'uni': 6, 'det': 13, 'fc': 1250, 'fenv': 1.5, 'fa': .03, 'a': .012, 'drive': .3, 'vib': 9}); s.note('solo', m(n) - 12, z, a % 16, d * .95, .75, **{**MET, 'fc': 750, 'pan': -.15})
        if d >= 4: s.note('sino', m(n), z, a % 16, 3, .5 + .05 * d, **{**TUB, 'pan': .25})
    for a, d, n in ((0, 12, 'D5'), (12, 12, 'G5'), (24, 8, 'B5'), (32, 12, 'E5'), (44, 12, 'A5'), (56, 8, 'C#6'), (64, 12, 'E5'), (76, 12, 'G5'), (88, 8, 'B5'), (96, 12, 'F5'), (108, 8, 'A5'), (116, 12, 'C6')):   # quebra: o tema no carrilhão, no dobro do tempo
        s.note('sino', n, 24 + a // 16, a % 16, 4, .95, **{**TUB, 'pan': -.2 + .02 * (a % 20)}); s.note('sino', m(n) - 12, 24 + a // 16, a % 16, 4, .4, **{**TUB, 'pan': .2})
    frase(s, 'rabeca', 24, [(0, 30, 'B4'), (32, 30, 'C#5'), (64, 30, 'D5'), (96, 14, 'C5'), (112, 14, 'F5')], .8, 0, **{**LEAD, 'saw': 1, 'pulse': 0, 'uni': 4, 'det': 8, 'spread': .5, 'fc': 1500, 'fenv': .4, 'a': .18, 'r': .35, 'vib': 15, 'drive': 0})
    for b in (0, 24): s.note('sino', 'G3', b, 0, 6, 1, **{**TUB, 'd': 3.5, 'r': 3}); s.note('sino', 'G2', b, 0, 6, .7, **{**TUB, 'd': 3.5, 'r': 3})
    for b, v in ((4, .5), (8, .7), (16, .8), (32, 1), (40, .7)): s.hit('fx', cym(2, 3300, 60 + b), b, 0, v)
    for b, q in ((8, 1.9), (16, 3.8), (32, 7.4), (48, 3)): s.hit('fx', sweep(q, True, 350, 8000, b, .35), b, 0, .7, end=True)
    s.hit('fx', impact(3, 49), 24, 0, .8); s.hit('fx', impact(2.6, 49), 32, 0, .6)
    s.ch('bum', -22); s.ch('alf', -20.5, [('hp', 42), ('pk', 260, -2.5, .9), ('pk', 2600, 2, .8)], rev=.14, sat=.25, cmp=dict(thr=-19, ratio=2.5, att=.015, rel=.12)); s.ch('cx', -25.5, [('hp', 180)], rev=.14, cmp=dict(thr=-20, ratio=2.5, att=.01, rel=.08)); s.ch('gon', -29.5, [('hp', 300)], rev=.22); s.ch('agu', -29, [('hp', 600)], rev=.06); s.ch('relo', -34, [('hp', 500)], rev=.35, dly=.1)
    s.ch('sub', -25.5, [('lp', 120)], duck=.6, rel=.14); s.ch('baixo', -23, [('hp', 80), ('pk', 330, -2.5, .8)], duck=.35, rel=.13, sat=.35)
    s.ch('viola', -23.5, [('hp', 150), ('pk', 420, -2, .9), ('hs', 5000, 2)], rev=.2, dly=.12, cmp=dict(thr=-20, ratio=2.2, att=.012, rel=.12)); s.ch('caixinha', -29.5, [('hp', 500)], rev=.4, dly=.35); s.ch('cama', -26.5, [('hp', 210), ('pk', 480, -3, .7), ('hs', 5000, 3)], duck=.2, rev=.45, width=1.3); s.ch('arco', -26.5, [('hp', 260), ('pk', 1100, -1.5, .8)], duck=.2, rev=.25, dly=.08, width=1.15)
    s.ch('metal', -26, [('hp', 180), ('pk', 700, -2, .8)], rev=.3, sat=.2); s.ch('pife', -22.5, [('hp', 380), ('pk', 2600, -1.5, .8)], rev=.32, dly=.2, sat=.1); s.ch('solo', -23, [('hp', 200), ('pk', 1300, -2, .7)], duck=.12, rev=.28, dly=.25, sat=.2); s.ch('sino', -26.5, [('hp', 120)], rev=.5, dly=.2); s.ch('rabeca', -27, [('hp', 280), ('pk', 1200, -2, .8)], rev=.5); s.ch('fx', -30, rev=.3)
    return s, s.master(-16, dict(rt=2.6, pre=.028, dark=.9, size=1.25, seed=9), ((s.sec16 * 3, s.sec16 * 3), dict(fb=.4, hi=5000)), bands=[('pk', 420, -1.5, .7), ('hs', 3200, 2, .6)], ceil=-2.4)

# ============================== MEIA-NOITE — "Doze Badaladas" · o tema de "Dar Corda" em si menor harmônico, 12/8 · 120 BPM (semínima pontuada) ==============================
# O compasso tem 12 colcheias: o pulso continua em meio segundo, mas tudo gira em três. Na introdução o sino bate doze vezes, uma por segundo.
def magma(x=False):
    s = Song(120, 16 if x else 48, 81); T = 4 / 3
    tr = [['B3', 'D4', 'F#4', 'B4'], ['B3', 'D4', 'G4', 'B4'], ['B3', 'E4', 'G4', 'B4'], ['A#3', 'C#4', 'F#4', 'A#4']]; rt = ['B1', 'G1', 'E1', 'F#1']
    MOT = [(0, 2, 'F#4'), (2, 2, 'B4'), (4, 3, 'D5'), (7, 2, 'C#5'), (9, 3, 'B4'), (12, 2, 'A4'), (14, 2, 'G4'), (16, 7, 'F#4'), (24, 2, 'G4'), (26, 2, 'B4'), (28, 3, 'D5'), (31, 2, 'E5'), (33, 3, 'D5'), (36, 2, 'C#5'), (38, 2, 'D5'), (40, 7, 'B4'),
           (48, 2, 'B4'), (50, 2, 'E5'), (52, 3, 'G5'), (55, 2, 'F#5'), (57, 3, 'E5'), (60, 2, 'D5'), (62, 2, 'C#5'), (64, 7, 'B4'), (72, 2, 'C#5'), (74, 2, 'F#5'), (76, 3, 'A#5'), (79, 2, 'G5'), (81, 3, 'F#5'), (84, 2, 'E5'), (86, 2, 'C#5'), (88, 5, 'A#4'), (93, 3, 'C#5')]
    def n12(ch, n, b, t, d, v=1, hum=0., /, **kw): s.note(ch, n, b + t // 12, (t % 12) * T, d * T, v, hum, **kw)
    def p12(ch, smp, b, pat, v=1, pan=0., hum=0., acc=0.):
        for t, c in enumerate(pat):
            if c != '.': s.hit(ch, smp, b, t * T, v * (int(c) / 9) ** 1.35 * (1 + acc * s.rng.uniform(-1, 1)), pan, hum)
    def melo(ch, z, v, oc=0, **kw):
        for a, d, n in MOT: n12(ch, m(n) + oc, z, a, d * .94, v * (1 if a % 12 in (0, 4) else .88), .002, **kw)
    k = kick(49, 185, .27, .5, 2.6); al = rr(tom, 4, f=61.7, dec=.34, skin=.42, bend=.7); al2 = rr(tom, 4, f=92.5, dec=.2, skin=.5, bend=.5); sn = snare(176, .6, .17, 1, 800, 9000, .11, .5); cl = clap(.15, 700, 6000); cx = rr(snare, 5, f=228, tone=.35, dec=.05, noise=.8, lo=1300, hi=8500, body=.045, crack=.4)
    hh = rr(hat, dec=.022, f=8400, mix=.45); oh = [hat(.1, 7000, 31 + i, .6) for i in R(3)]; ag = rr(shaker, 5, dec=.05, att=.016, lo=4400); rd = [cym(.5, 3700, 41 + i, 60, .001, .3, .7) for i in R(3)]
    GN = [('F#5', 'B4'), ('D5', 'B4'), ('E5', 'B4'), ('F#5', 'C#5')]      # o gonguê acompanha o acorde
    BEL = [(0, 1, 1), (2, 0, .8), (4, 1, .85), (5, 0, .7), (7, 1, .9), (9, 0, .75), (11, 0, .7)]                   # clave de 12/8 (x.x.xx.x.x.x)
    def motor(ch, b, e, fc, v=1, oc=12, **kw):  # baixo em colcheias: três contra dois
        r = m(rt[(b // 2) % 4]) + oc; o = [0, 0, 12, 0, 7, 0, 12, 0, 0, 12, 0, 7] if b % 2 == 0 else [0, 0, 12, 0, 7, 0, 12, 0, 13 if (b // 2) % 4 == 3 else 14, 12, 0, 7]
        if (b // 2) % 4 == 1 and b % 2: o[8] = 12
        if (b // 2) % 4 == 2 and b % 2: o[8] = 12
        for t in R(12): s.note(ch, r + o[t], b, t * T, .78 * T, v * (.62 + .38 * (t % 3 != 1)), **{**dict(saw=.9, pulse=.35, pw=.42, uni=2, det=7, spread=.2, fc=fc, fenv=1.9, fd=.1, fs=.05, res=.42, d=.25, s=.45, r=.03, drive=.5, prand=.3), **kw})
    def arcos(ch, b, fc, v=1, oc=12, **kw):     # em 12: acento de duas em duas contra o bumbo de três em três
        i = (b // 2) % 4; o = [0, 2, 1, 3, 2, 1]
        for t in R(12): s.note(ch, m(tr[i][o[(t + b * 12) % 6]]) + oc, b, t * T, .8 * T, v * (1 if t % 2 == 0 else .5), .002, **{**ARC, 'fc': fc, **kw})
    if x:
        for b in R(16):
            i = (b // 2) % 4; e = b % 8; arcos('arco', b, 1900, 1, 24)
            p12('perc', rd, b, '8.58.58.58.5', 1, .25); p12('perc', ag, b, '735735735735', .9, -.3, .002); p12('perc', oh, b, '.7..7..7..7.', .8, .1); p12('cx', cx, b, '..5.57..5.57' if e != 7 else '..5.57667889', .9, .1, .001)
            p12('alf', al2, b, '7.5.6.7..5.6' if b % 2 == 0 else '7.5.6.7.5.67', 1, -.2, .002)
            for t, hi, v in BEL: s.note('gon', m(GN[i][1 - hi]) + 12, b, t * T, 1, v, .002, **{**GON, 'pan': -.42, 'd': .08})
            for t in R(0, 12, 3): s.kicks.append((b, t * T, 1))
            brasas(s, 'relo', b, 1)
        for z in (0, 8):
            for a, n, q in ((0, 'B4', 'F#5'), (24, 'D5', 'G5'), (48, 'E5', 'B5'), (72, 'C#5', 'A#5')):
                n12('metal', n, z, a, 22, .9, **{**MET, 'uni': 7, 'fc': 750}); n12('metal', q, z, a, 22, .55, **{**MET, 'uni': 7, 'fc': 1000, 'fa': .3})
        s.hit('fx', cym(1.8, 2900), 0, 0, .8); s.hit('fx', cym(1.8, 3200, 9), 8, 0, .7); s.hit('fx', sweep(3.8), 0, 0, .7, end=True)
        s.ch('arco', -26, [('hp', 500), ('pk', 2200, -2, .8)], duck=.35, rev=.28, dly=.15, width=1.2); s.ch('perc', -26.5, [('hp', 350)], duck=.2, rev=.06); s.ch('cx', -29, [('hp', 250)], rev=.15); s.ch('alf', -26.5, [('hp', 110)], rev=.18, sat=.3); s.ch('gon', -31, [('hp', 500)], rev=.3); s.ch('relo', -33, rev=.25); s.ch('metal', -25.5, [('hp', 260), ('pk', 900, -2, .7)], duck=.3, rev=.4, sat=.3); s.ch('fx', -33, rev=.3)
        return s, s.master(-19.5, dict(rt=2.4, pre=.02, dark=1.2), ((s.sec16 * 4, s.sec16 * 8 / 3), dict(fb=.35)), drv=0)
    for b in R(48):
        i = (b // 2) % 4; e = b % 8; sec = b // 8; brk = sec == 3; intro = sec == 0; r = m(rt[i]); tr[3][0] = 'B3' if intro else 'A#3'; tr[3][3] = 'B4' if intro else 'A#4'; forte = not brk and not intro
        if forte:
            for t in R(0, 12, 3):
                if not (e == 7 and t >= 6 and sec in (1, 2, 4)): s.kick('bum', k, b, t * T)
            s.hit('cx', cl, b, 3 * T, .75); s.hit('cx', cl, b, 9 * T, .8); s.hit('cx', sn, b, 3 * T, .6); s.hit('cx', sn, b, 9 * T, .7)
            if e == 7: p12('cx', cx, b, '....45.67889', .9)
            else: p12('cx', cx, b, '2.42.52.42.4', .7, -.1, .002, .15)
            p12('hh', hh, b, '526526526526', 1, -.2, .001, .12); p12('hh', ag, b, '353353353353', .8, .3, .002)
            if sec in (2, 4, 5): p12('hh', oh, b, '..6..6..6..6', .8, .15)
            if sec == 4: p12('hh', rd, b, '6..6..6..6..', .8, .3)
        if forte or (intro and e >= 4) or (brk and e >= 4):
            p12('alf', al, b, (['9.6.7..8.6..', '9.6.7..8.6.7'][b % 2]) if not brk else {4: '7...........', 5: '7.....6.....', 6: '7..5..6..6..', 7: '7.56.6777889'}[e], 1 if forte else .8, -.12, .002, .08)
            if forte: p12('alf', al2, b, '...5..6...5.' if b % 2 == 0 else '.5...6..5.56', .9, .3, .003, .1)
        if forte or (intro and e >= 2):
            for t, hi, v in BEL: s.note('gon', GN[i][1 - hi], b, t * T, 1, v, .002, **{**GON, 'pan': .4})
        brasas(s, 'relo', b, .7 if forte else 1)
        if brk and e >= 6: p12('cx', cx, b, '334455566677' if e == 6 else '566677788999', .8)
        # ---- grave
        if forte: s.note('sub', r, b, 0, 15.7, .9, **{**SUB, 'a': .01, 'r': .04}); motor('baixo', b, e, 230 * 2 ** [0, .1, .5, 0, .9, .6 - e / 12][sec])
        else:
            s.note('sub', r, b, 0, 15.7, .65, **{**SUB, 'a': .06, 'r': .12})
            if intro and e >= 4 or brk and e >= 6: motor('baixo', b, e, 90 * 2 ** ((e - 4) / 3), .7)
        # ---- cama de cordas graves e escapamento
        if b % 2 == 0: acorde(s, 'cama', b, 0, 31.5, tr[i][:3], .8, **{**PAD, 'pulse': 0, 'saw': 1, 'uni': 9, 'det': 20, 'fc': [420, 480, 700, 1100, 1000, 600][sec], 'fenv': .8, 'a': .4, 'r': .8, 'vib': 7, 'vibd': .1})
        if sec in (1, 2, 4, 5) or (brk and e >= 4): arcos('arco', b, {1: 700 + 60 * e, 2: 1000, 3: 480 * 2 ** ((e - 4) / 2.2), 4: 1400, 5: 1300 - 80 * e}[sec], .9, 0 if sec == 2 else 12)
        if sec in (1, 5) and b % 2: 
            for t, d, v in ((7, 1, .8), (9, 1, .75), (10, 2, 1)): acorde(s, 'stab', b, t * T, d * T, tr[i][:3], v, **{**MET, 'fa': .012, 'fd': .16, 'fc': 520, 'a': .006, 'vib': 0, 'drive': .4})
        if brk or (intro and e >= 2) or sec == 5:
            for t in R(0, 12, 1 if brk else 2): s.note('caixinha', m(tr[i][[0, 2, 1, 3][(t + b * 12) % 4]]) + 24, b, t * T, 2, .45 + .45 * (t % 3 == 0), .003, **{**CXM, 'pan': .5 * (-1) ** t})
    for q in R(12):          # as doze badaladas: compassos 2 a 7, uma por segundo
        b, st = 2 + q // 2, 8 * (q % 2)
        for n, v in (('B3', 1), ('B2', .7), ('F#4', .25)): s.note('sino', n, b, st, 5, v * (.75 + .02 * q), **{**TUB, 'd': 2.6, 'r': 2.4, 'fm1': 1.9})
    CEL = dict(saw=1, uni=5, det=10, spread=.5, fc=820, fenv=1.0, res=.08, fa=.05, fd=.5, fs=.6, fr=.3, a=.03, d=1, s=.9, r=.18, vib=13, vibr=5.4, vibd=.25, hp=110)
    melo('solo', 16, .9, 0, **CEL); melo('solo', 16, .6, -12, **{**CEL, 'fc': 600})
    melo('solo', 32, .9, 0, **{**MET, 'uni': 7, 'fc': 900, 'spread': .9, 'drive': .4}); melo('solo', 32, .65, 12, **{**LEAD, 'uni': 6, 'det': 13, 'fc': 1300, 'fa': .03, 'a': .012}); melo('sino', 32, .32, 12, **{**TUB, 'pan': .25, 'd': 1.3})
    for a, d, n in MOT:      # quebra: o tema sozinho na caixinha de música, bem de longe
        if a % 12 in (0, 2, 4, 9): n12('teclas', m(n) + 12, 24, a, 4, .95, .003, **{**CXM, 'd': 1.1, 'pan': -.1})
    for b, n in ((24, 'F#5'), (26, 'G5'), (28, 'G5'), (30, 'F#5'), (40, 'D5'), (42, 'B4'), (44, 'E5'), (46, 'C#5')): s.note('coro', n, b, 0, 30, .8, **{**LEAD, 'saw': 1, 'pulse': 0, 'uni': 7, 'det': 14, 'spread': .9, 'fc': 1200, 'fenv': .4, 'a': .3, 'r': .5, 'vib': 13, 'drive': 0})
    for b, v in ((8, .9), (16, .8), (32, 1), (40, .7)): s.hit('fx', cym(2.1, 2700, 60 + b), b, 0, v)
    for b, q in ((8, 3.8), (16, 3.8), (32, 7.4), (48, 3.5)): s.hit('fx', sweep(q, True, 280, 7500, b, .45), b, 0, .7, end=True)
    for b in (0, 8, 24, 32): s.hit('fx', impact(3.4, 49), b, 0, .9)
    s.ch('bum', -19.8); s.ch('alf', -22.5, [('hp', 45), ('pk', 260, -2.5, .9), ('pk', 2600, 2, .8)], duck=.25, rev=.18, sat=.3, cmp=dict(thr=-19, ratio=2.5, att=.015, rel=.12)); s.ch('cx', -25, [('hp', 150)], rev=.25); s.ch('hh', -28.5, [('hp', 500)], rev=.05); s.ch('gon', -30.5, [('hp', 300)], rev=.3, dly=.1); s.ch('relo', -34.5, [('hp', 500)], rev=.4, dly=.15)
    s.ch('sub', -25.5, [('lp', 110)], duck=.8, rel=.17); s.ch('baixo', -23.5, [('hp', 85), ('pk', 380, -2.5, .8)], duck=.6, rel=.14, sat=.4); s.ch('cama', -25, [('hp', 190), ('pk', 480, -3, .7), ('hs', 5000, 3)], duck=.35, rev=.5, width=1.3); s.ch('arco', -25.5, [('hp', 240), ('pk', 1100, -1.5, .8)], duck=.3, rev=.28, dly=.08, width=1.15)
    s.ch('stab', -26.5, [('hp', 180), ('pk', 650, -2, .8)], rev=.35, sat=.3); s.ch('caixinha', -30, [('hp', 500)], duck=.1, rev=.45, dly=.35); s.ch('teclas', -25, [('hp', 350)], rev=.5, dly=.4); s.ch('sino', -28.5, [('hp', 90)], rev=.5, dly=.12); s.ch('solo', -22.5, [('hp', 150), ('pk', 1200, -2, .7)], duck=.15, rev=.32, dly=.2, sat=.2); s.ch('coro', -28, [('hp', 280), ('pk', 1200, -2, .8)], duck=.15, rev=.55); s.ch('fx', -29, rev=.3)
    return s, s.master(-16, dict(rt=3.2, pre=.03, dark=1.15, size=1.4, seed=12), ((s.sec16 * 4, s.sec16 * 8 / 3), dict(fb=.4, hi=4200)), bands=[('pk', 420, -1.5, .7), ('hs', 2800, 2.5, .6)], ceil=-2.4)

TEMAS = dict(menu=menu, metropole=metropole, canion=canion, selva=selva, abismo=abismo, tempestade=tempestade, brasa=brasa, magma=magma)
def separa(y):      # grave (mono, 11025 Hz) e o resto, em fase: somados dão a música inteira. O jogo tira o grave no ar (23/12/2026)
    n = y.shape[1]; f = np.fft.rfftfreq(n, 1 / SR); w = np.where(f < 130, 1., np.where(f > 230, 0., .5 + .5 * np.cos(np.pi * (np.maximum(f, 130) - 130) / 100)))
    G = np.fft.rfft(y.mean(0).astype(float)) * w; g = np.fft.irfft(G, n); h = (y - g).astype(np.float32)      # n é múltiplo de 128: a reamostragem circular é exata
    assert n % 4 == 0; return h, (np.fft.irfft(G[:n // 8 + 1], n // 4) / 4).astype(np.float32)
def grava(f, y, q, x):      # a base de corrida sai em dois arquivos: <tema>.ogg (sem o grave) e <tema>_g.ogg (só ele)
    if not x and f != 'menu':
        y, g = separa(y); p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '11025', '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libvorbis', '-q:a', '5', OUT + '/' + f + '_g.ogg'], stdin=subprocess.PIPE); p.communicate(g.astype('<f4').tobytes()); assert p.returncode == 0
    ogg(y, OUT + '/' + f + '.ogg', q)

if __name__ == '__main__':
    import time, json
    Q, QX = 3.0, 1.5
    for a in sys.argv[1:] or list(TEMAS):
        nome, so_x = a.split('_x')[0], a.endswith('_x')
        if a.endswith('='):      # 'tema=': só a base; usa a mixagem guardada em /tmp/mus se houver
            nome = a[:-1]; z = '/tmp/mus/' + nome + '.npy'
            if os.path.exists(z): grava(nome, np.load(z), Q, False); print(nome, 'separada', flush=True); continue
        for x in ([False] if a.endswith('=') else [True] if so_x else [False] if nome == 'menu' else [False, True]):
            t = time.time(); s, y = TEMAS[nome](x); f = nome + ('_x' if x else ''); os.makedirs('/tmp/mus', exist_ok=True); np.save('/tmp/mus/' + f + '.npy', y)
            json.dump(dict(bpm=s.bpm, bar=s.bar, bars=s.bars, log=s.log), open('/tmp/mus/' + f + '.json', 'w')); grava(f, y, QX if x else Q, x)
            print('%-14s %5.1fs  %.1f BPM  %d kB  %s  (%.0fs)' % (f, s.N / SR, s.bpm, os.path.getsize(OUT + '/' + f + '.ogg') // 1000, s.info, time.time() - t), flush=True)
