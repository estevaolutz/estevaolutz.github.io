"""Trilha do Patrulha Neon: temas originais compostos e sintetizados por código (nenhuma amostra de terceiros).
Uso: python3 tools/audio/musica.py [tema...]   → assets/music/TEMA.ogg  (laço exato: a cauda dobra sobre o começo)
Temas: menu, orbita, cinturao, nebulosa, canion, nave_mae, guardiao, setor3d, chefe3d.
Medir depois: python3 tools/audio/analise.py"""
import sys, os, json
import numpy as np
from nucleo import *
from sint import *

OUT = os.path.join(ROOT, 'assets', 'music')
ALVO = -16.0   # LUFS integrado de cada tema
Q = 4          # qualidade Vorbis (~128 kbit/s)

# ================================================================= ajudantes de arranjo
def prog(txt):
    """'Am F C,G Em' → por compasso: [(acorde, tempo_ini, tempos)]"""
    out = []
    for comp in txt.split():
        cs = comp.split(','); d = 4.0 / len(cs)
        out.append([(c, i * d, d) for i, c in enumerate(cs)])
    return out
def acorde_em(pr, c, passo):
    seg = pr[c % len(pr)]; b = passo * 0.25
    for nome, ini, d in seg:
        if ini <= b < ini + d: return nome
    return seg[-1][0]
INT = {'0': 0, '5': 7, '8': 12, '7': 10, '4': 5, '2': 2, '6': 8, 'b': -2, 'c': -5, '1': 1}
def linha_baixo(f, bus, c0, nc, pr, pat, tipo='serra', oit=2, g=1.0, gate=0.85, vel_acento=1.0):
    pats = pat if isinstance(pat, list) else [pat]
    for c in range(nc):
        pt = pats[c % len(pats)]; i = 0
        while i < 16:
            ch = pt[i]
            if ch in '.-': i += 1; continue
            j = i + 1
            while j < 16 and pt[j] == '-': j += 1
            nome = acorde_em(pr, c, i); r, iv, bx = acorde(nome)
            st = iv[1] if ch == '3' else INT[ch.lower()]
            m = 12 * (oit + 1) + bx + st
            if m > 12 * (oit + 1) + 16: m -= 12
            v = (1.0 if i % 4 == 0 else 0.82) * (vel_acento if ch.isupper() or i % 8 == 0 else 1.0)
            f.poe(bus, (c0 + c) * 4 + i * 0.25, baixo(nota(m), f.seg((j - i) * 0.25) * gate, tipo, v), g)
            i = j
def arpejo(f, bus, c0, nc, pr, pat, centro=64, fn=None, g=1.0, dur16=0.9, larg=0.5, brilho=1.0):
    pats = pat if isinstance(pat, list) else [pat]; ant = None; ult = None
    for c in range(nc):
        pt = pats[c % len(pats)]
        for i, ch in enumerate(pt):
            if ch == '.': continue
            nome = acorde_em(pr, c, i)
            if nome != ult: ant = abertura(nome, centro, 4, ant); ult = nome
            notas = ant + [m + 12 for m in ant]
            m = notas[int(ch, 16) % len(notas)]
            v = 1.0 if i % 4 == 0 else (0.8 if i % 2 == 0 else 0.65)
            x = (fn or dedo)(nota(m), f.seg(0.25) * dur16, v * (0.9 + 0.2 * f.rng.random()), brilho)
            f.poe(bus, (c0 + c) * 4 + i * 0.25, x, g, larg * (1 if (i // 2) % 2 else -1) * (0.5 + 0.5 * f.rng.random()))
def tapete(f, bus, c0, nc, pr, centro=60, tipo='super', brilho=1.0, g=1.0, ataque=0.2, n=4, corta=0.0):
    """um acorde sustentado por trecho da progressão (vozes conduzidas); corta = tempos de silêncio antes da troca"""
    ant = None
    for c in range(nc):
        for nome, ini, d in pr[c % len(pr)]:
            ant = abertura(nome, centro, n, ant)
            for m in ant:
                f.poe(bus, (c0 + c) * 4 + ini, pad(nota(m), f.seg(d - corta), f.rng, tipo, brilho, ataque, 0.5), g / n)
def golpes(f, bus, c0, nc, pr, pat, centro=64, g=1.0, dur16=1.5, brilho=1.0):
    pats = pat if isinstance(pat, list) else [pat]
    for c in range(nc):
        pt = pats[c % len(pats)]
        for i, ch in enumerate(pt):
            if ch not in f.VEL: continue
            ab = abertura(acorde_em(pr, c, i), centro, 4)
            f.poe(bus, (c0 + c) * 4 + i * 0.25, golpe([nota(m) for m in ab], f.seg(0.25) * dur16, f.rng, brilho * f.VEL[ch]), g * f.VEL[ch])
def melodia(f, bus, c0, txt, tonica, modo, tipo='serra', g=1.0, brilho=1.0, desliza=0.03, legato=0.92, transp=0):
    ev, tot = frase(txt, tonica + transp, modo)
    assert abs(tot % 16) < 1e-6, 'frase não fecha compasso: %s (%s)' % (tot, txt[:40])
    notas = [(f.seg(p * 0.25), f.seg(d * 0.25) * legato, nota(m), 1.0 if p % 4 == 0 else 0.86) for p, d, m in ev]
    x, t0 = solo(notas, f.rng, tipo, brilho, desliza)
    f.poe(bus, c0 * 4 + t0 * f.bpm / 60.0, x, g)
    return int(tot // 16)
def sinos(f, bus, c0, txt, tonica, modo, g=1.0, fn=None, larg=0.4, transp=0):
    ev, tot = frase(txt, tonica + transp, modo)
    assert abs(tot % 16) < 1e-6, 'frase não fecha compasso: %s (%s)' % (tot, txt[:40])
    for k, (p, d, m) in enumerate(ev):
        f.poe(bus, c0 * 4 + p * 0.25, (fn or sino_fm)(nota(m), f.seg(d * 0.25), 1.0 if p % 4 == 0 else 0.8), g, larg * (1 if k % 2 else -1))
    return int(tot // 16)
def virada(f, c, tipo='toms', g=1.0):
    """virada no último compasso `c` de uma parte"""
    r = f.rng
    if tipo == 'toms':
        for i, fq in [(8, 150), (10, 150), (11, 125), (12, 125), (13, 100), (14, 100), (15, 82)]:
            f.poe('bat', c * 4 + i * 0.25, tom(r, fq), g * (0.7 + 0.03 * i), (i - 11.5) / 6)
    elif tipo == 'caixa':
        for i in [8, 10, 12, 13, 14, 15]:
            f.poe('bat', c * 4 + i * 0.25, caixa(r, 'seca'), g * (0.45 + 0.04 * i))
    elif tipo == 'curta':
        for i, fq in [(12, 140), (13, 140), (14, 105), (15, 90)]:
            f.poe('bat', c * 4 + i * 0.25, tom(r, fq), g * 0.8, (i - 13.5) / 3)
def entrada(f, c, crash=True, imp=False, sub=1.0, g=1.0):
    """marca o começo do compasso c: subida de ruído antes, prato e/ou impacto em cima"""
    r = f.rng
    if sub > 0: f.poe('fx', c * 4 - 4 * sub, subida(r, f.seg(4 * sub)), 0.8 * g)
    if crash: f.poe('fx', c * 4, prato(r), 0.9 * g, 0.2)
    if imp: f.poe('fx', c * 4, impacto(r), 1.0 * g)

def mesa(f, **mud):
    """canais padrão; mud = ajustes por canal"""
    base = dict(
        kick=dict(alvo=-9.5, mono=True, pa=28),
        bat=dict(alvo=-12.0, rev=0.07, pa=120),
        pratos=dict(alvo=-19.0, rev=0.05, pa=3000, larg=1.2),
        baixo=dict(alvo=-10.5, mono=True, duck=0.55, pa=30, pb=5000),
        pad=dict(alvo=-15.0, rev=0.25, duck=0.4, pa=180, larg=1.25),
        arp=dict(alvo=-15.5, rev=0.15, eco=0.32, eco_t=0.75, eco_fb=0.38, duck=0.2, pa=250),
        lead=dict(alvo=-12.5, rev=0.2, eco=0.22, eco_t=0.75, eco_fb=0.3, pa=220, duck=0.1),
        sino=dict(alvo=-16.0, rev=0.3, eco=0.25, eco_t=1.0, eco_fb=0.35, pa=300),
        golpe=dict(alvo=-14.5, rev=0.2, duck=0.2, pa=200),
        fx=dict(alvo=-17.0, rev=0.25, pa=60))
    for k, v in mud.items(): base.setdefault(k, {}).update(v)
    for k, v in base.items(): f.canal(k, **v)

# ================================================================= TEMAS
# Motivo da Patrulha (graus da escala): quinta que sobe à tônica e desce por graus. Aparece no menu, na Órbita (voz principal),
# no Cânion (heroico), no setor 3D (em arpejo) e, invertido/escurecido, nas naves-mãe.
MOTIVO = '5:3 8:3 7:2 5:4 3:2 4:2 | 5:6 _:2 3:2 2:2 1:4'

def orbita():
    """Zona 1 — Órbita. Synthwave de estrada, Lá menor, 118 bpm, 40 compassos."""
    f = Faixa('orbita', 118, 40, 11); r = f.rng; mesa(f)
    A = midi('A4'); md = 'menor'
    V = prog('Am F C G'); C = prog('F G Am Em F G Am Am,E'); P = prog('Dm Am Bb E')
    K = lambda: kick(r); S = lambda: caixa(r, '80'); Hc = lambda: chimbal(r); Ho = lambda: chimbal(r, True)
    # --- I (0–3): arpejo abrindo, sem bumbo
    arpejo(f, 'arp', 0, 4, V, '0.2.3.2.4.2.3.2.', 64, g=1.0, brilho=0.6)
    tapete(f, 'pad', 0, 4, V, 57, 'vidro', 0.8)
    f.bat('pratos', Hc, 2, 2, '..o...o...o...o-', humano=0.2)
    virada(f, 3, 'curta'); entrada(f, 4, sub=1.0)
    # --- A (4–11): bateria + baixo em colcheias, arpejo
    f.bat('kick', K, 4, 16, 'x...x...x...x...', kick=True)
    f.bat('bat', S, 4, 16, '....x.......x...')
    f.bat('pratos', Hc, 4, 16, ['o.-.o.-.o.-.o.-.', 'o.-.o.-.o.-.o-o-'], humano=0.25)
    f.bat('pratos', Ho, 4, 16, '..x...x...x...x.', g=0.6)
    linha_baixo(f, 'baixo', 4, 8, V, ['0.0.0.0.0.0.0.8.', '0.0.0.0.0.0.5.8.'], 'serra')
    arpejo(f, 'arp', 4, 8, V, ['0.2.3.2.4.2.3.2.', '0.2.3.2.4.3.5.3.'], 64, brilho=0.8)
    tapete(f, 'pad', 4, 8, V, 57, 'vidro', 0.9)
    # --- A2 (12–19): o motivo entra
    linha_baixo(f, 'baixo', 12, 8, V, ['0.0.0.080.0.0.8.', '0.0.0.0.0.050.80'], 'serra')
    arpejo(f, 'arp', 12, 8, V, ['0.2.3.2.4.2.3.2.', '0.2.3.2.4.3.5.3.'], 64, brilho=0.9, g=0.85)
    tapete(f, 'pad', 12, 8, V, 57, 'super', 0.5, ataque=0.4)
    melodia(f, 'lead', 12, MOTIVO + ' | 3:3 5:3 8:2 7:4 5:2 3:2 | 2:6 _:2 l7:2 2:2 5:4', A, md, 'serra', brilho=0.8)
    melodia(f, 'lead', 16, MOTIVO.replace('5:6 _:2 3:2 2:2 1:4', '5:4 6:2 5:2 3:2 2:2 1:4') + ' | 3:3 5:3 8:2 9:4 8:2 7:2 | 9:8 _:2 7:2 8:2 9:2', A, md, 'serra', brilho=0.9)
    virada(f, 19, 'toms'); entrada(f, 20, imp=True)
    # --- B (20–27): refrão cheio
    f.bat('kick', K, 20, 8, 'x...x...x...x...', kick=True)
    f.bat('bat', S, 20, 8, '....x.......x...')
    f.bat('bat', lambda: palma(r), 20, 8, '....x.......x...', g=0.5)
    f.bat('pratos', Hc, 20, 8, 'o-o-o-o-o-o-o-o-', humano=0.3)
    f.bat('pratos', Ho, 20, 8, '..x...x...x...x.', g=0.7)
    linha_baixo(f, 'baixo', 20, 8, C, ['0.000.000.000.80', '0.000.000.050.80'], 'serra')
    tapete(f, 'pad', 20, 8, C, 60, 'super', 1.0, ataque=0.06)
    arpejo(f, 'arp', 20, 8, C, '4.2.5.2.4.2.6.2.', 67, brilho=1.0, g=0.7)
    melodia(f, 'lead', 20, '8:4 10:4 9:2 8:2 6:4 | 9:4 11:4 10:2 9:2 7:4 | 10:6 12:2 11:2 10:2 8:4 | 9:8 _:2 7:2 8:2 9:2 | '
                           '10:4 12:4 13:2 12:2 10:4 | 11:4 12:2 11:2 9:4 7:4 | 8:3 10:3 12:10 | _:4 12:2 11:2 10:2 9:2 #7:4', A, md, 'serra', brilho=1.1)
    virada(f, 27, 'caixa'); f.poe('fx', 28 * 4, descida(r, f.seg(6)), 0.8)
    # --- P (28–31): ponte sem bumbo, baixo longo, sino com o motivo
    linha_baixo(f, 'baixo', 28, 4, P, '0---------------', 'sub', gate=0.95)
    tapete(f, 'pad', 28, 4, P, 60, 'vidro', 1.0)
    sinos(f, 'sino', 28, '5:3 8:3 7:2 5:4 4:4 | 3:6 _:2 1:4 2:4 | 4:3 6:3 8:2 6:4 4:4 | #7:8 9:4 11:4', A, md)
    f.bat('pratos', Hc, 28, 4, '..o...o...o...o.', humano=0.2)
    f.bat('bat', lambda: aro(r), 30, 2, '....x..x....x...', g=0.6)
    virada(f, 31, 'toms'); entrada(f, 32, imp=True)
    # --- B2 (32–39): refrão com contracanto e condução
    f.bat('kick', K, 32, 8, 'x...x...x...x...', kick=True)
    f.bat('bat', S, 32, 8, '....x.......x...')
    f.bat('bat', lambda: palma(r), 32, 8, '....x.......x...', g=0.5)
    f.bat('pratos', Hc, 32, 8, 'o-o-o-o-o-o-o-o-', humano=0.3)
    f.bat('pratos', lambda: prato(r, 'conducao'), 32, 8, 'x...x...x...x...', g=0.5)
    linha_baixo(f, 'baixo', 32, 8, C, ['0.000.000.000.80', '0.080.000.050.80'], 'serra')
    tapete(f, 'pad', 32, 8, C, 60, 'super', 1.0, ataque=0.06)
    melodia(f, 'lead', 32, '8:4 10:4 9:2 8:2 6:4 | 9:4 11:4 10:2 9:2 7:4 | 10:6 12:2 11:2 10:2 8:4 | 9:6 11:2 12:4 14:4 | '
                           '13:4 12:4 10:2 12:2 13:4 | 12:4 11:2 9:2 11:4 14:4 | 15:6 14:2 12:2 10:2 12:4 | 12:8 11:4 #7:4', A, md, 'serra', brilho=1.15)
    sinos(f, 'sino', 32, '_:8 5:4 6:4 | _:8 7:4 9:4 | _:8 8:4 5:4 | _:8 5:4 7:4 | _:8 8:4 10:4 | _:8 9:4 7:4 | _:8 5:4 8:4 | _:16', A, md, transp=12, g=0.8)
    virada(f, 39, 'toms'); entrada(f, 40, crash=False, sub=1.0)   # sobe para a volta ao começo
    return f

def menu():
    """Menu — Hangar. Ré menor, 92 bpm, 24 compassos. Calmo, sem bumbo marcado no começo; o motivo aparece em sinos."""
    f = Faixa('menu', 92, 24, 21); r = f.rng
    mesa(f, arp=dict(alvo=-14.0, eco=0.4), sino=dict(alvo=-14.0), pad=dict(alvo=-14.5), kick=dict(alvo=-13.0), bat=dict(alvo=-17.0), baixo=dict(alvo=-12.0, duck=0.3))
    f.rev_t60 = 2.4
    T = midi('D5'); md = 'menor'
    A = prog('Dm9 Bbmaj7 Gm7 A7sus4,A'); B = prog('Bbmaj7 C Dm7 F/C Gm7 Am7 Bbmaj7 A7sus4,A')
    Q = lambda fr, d, v, b: dedo(fr, d, v, b, 'quad')
    # A (0–7)
    arpejo(f, 'arp', 0, 8, A, ['0.2.4.2.3.2.4.2.', '0.2.4.2.5.2.4.1.'], 62, Q, brilho=0.45, dur16=1.2)
    tapete(f, 'pad', 0, 8, A, 57, 'vidro', 0.8)
    linha_baixo(f, 'baixo', 0, 8, A, '0---------------', 'sub', gate=0.95)
    sinos(f, 'sino', 4, MOTIVO + ' | 3:3 5:3 8:2 7:4 5:4 | 5:8 #7:8', T, md)
    f.bat('pratos', lambda: chocalho(r), 4, 4, '..-...-...-...-.', humano=0.3)
    entrada(f, 8, crash=False, sub=0.5, g=0.6)
    # B (8–15): pulso leve e melodia
    f.bat('kick', lambda: kick(r, 'fundo'), 8, 16, 'x.........x.....', kick=True)
    f.bat('bat', lambda: aro(r), 8, 16, ['....x.......x...', '....x..x....x...'])
    f.bat('pratos', lambda: chocalho(r), 8, 16, '-.o.-.o.-.o.-.o.', humano=0.3)
    arpejo(f, 'arp', 8, 8, B, '0.2.4.2.3.2.4.2.', 62, Q, brilho=0.6, dur16=1.2, g=0.85)
    tapete(f, 'pad', 8, 8, B, 58, 'vidro', 0.9)
    linha_baixo(f, 'baixo', 8, 8, B, '0---------0---5-', 'sub', gate=0.9)
    melodia(f, 'lead', 8, '3:6 5:2 8:4 7:4 | 7:6 5:2 4:4 5:4 | 5:8 _:2 3:2 4:2 5:2 | 8:6 7:2 5:8 | 6:6 5:2 4:4 3:4 | 5:6 7:2 9:4 8:4 | 10:8 9:4 8:4 | 9:8 #7:8',
            T, md, 'tri', brilho=0.7, desliza=0.05)
    entrada(f, 16, crash=False, sub=0.5, g=0.6)
    # A' (16–23): tudo junto, motivo uma oitava acima com resposta
    arpejo(f, 'arp', 16, 8, A, ['0.2.4.2.3.2.4.2.', '0.2.4.2.5.2.4.1.'], 62, Q, brilho=0.7, dur16=1.2)
    tapete(f, 'pad', 16, 8, A, 57, 'super', 0.45, ataque=0.5)
    linha_baixo(f, 'baixo', 16, 8, A, '0---------0---8-', 'sub', gate=0.9)
    sinos(f, 'sino', 16, MOTIVO + ' | 3:3 5:3 8:2 9:4 8:4 | 9:8 #7:8 | ' + '5:3 8:3 7:2 5:4 3:2 4:2 | 5:4 6:2 5:2 3:2 2:2 1:4 | 3:3 5:3 8:2 7:4 5:4 | 2:8 #l7:8', T, md)
    melodia(f, 'lead', 20, '_:8 8:4 9:4 | 10:8 8:8 | 7:8 5:8 | 4:8 2:8', T, md, 'tri', brilho=0.6, desliza=0.06, g=0.7)
    return f

def cinturao():
    """Zona 2 — Cinturão de Asteroides. Darksynth em meio-tempo, Mi frígio, 104 bpm, 32 compassos."""
    f = Faixa('cinturao', 104, 32, 31); r = f.rng
    mesa(f, baixo=dict(alvo=-9.5, duck=0.5), kick=dict(alvo=-9.0), bat=dict(alvo=-11.5, rev=0.1), lead=dict(alvo=-13.0))
    T = midi('E4'); md = 'frigio'
    A = prog('E5 E5 F5 E5 E5 E5 G5 F5'); B = prog('Em Em F F G G F Em'); C = prog('Am Am C C F F Dm E5')
    K = lambda: kick(r, 'duro'); S = lambda: caixa(r, '80'); Hc = lambda: chimbal(r); CL = lambda: clangor(r, 700 + 400 * r.random())
    RIFF = ['0.00.0.0..0.00.1', '0.00.0.0..0.7.8.']
    def base(c0, nc, cheio=True):
        f.bat('kick', K, c0, nc, ['x.....x...x.....', 'x.....x..xx.....'], kick=True)
        f.bat('bat', S, c0, nc, '........x.......')
        f.bat('pratos', Hc, c0, nc, 'o.-.o.-.o.-.o.-.' if not cheio else 'o-o-o.o-o-o.o-o-', humano=0.3)
        f.bat('bat', CL, c0, nc, ['...x......x..x..', '...x.........x..'], g=0.45, p=0.4)
    # A (0–7): riff
    base(0, 8, False); linha_baixo(f, 'baixo', 0, 8, A, RIFF, 'dist')
    tapete(f, 'pad', 0, 8, A, 52, 'vidro', 0.6, g=0.7)
    sinos(f, 'sino', 4, '_:8 8:8 | _:8 9:8 | _:8 8:4 7:4 | _:16', T, md, transp=12, g=0.7)
    virada(f, 7, 'toms'); entrada(f, 8, imp=True)
    # B (8–15): golpes e melodia
    base(8, 8); linha_baixo(f, 'baixo', 8, 8, B, RIFF, 'dist')
    golpes(f, 'golpe', 8, 8, B, ['....x.....x.....', '....x.....x..x..'], 60)
    melodia(f, 'lead', 8, '5:6 6:2 5:4 3:4 | 4:3 3:3 1:10 | 6:6 8:2 6:4 4:4 | 4:3 6:3 4:10 | 7:6 9:2 7:4 5:4 | 5:3 7:3 9:2 10:8 | 8:4 6:4 4:4 2:4 | 3:4 2:4 1:8',
            T, md, 'quad', brilho=0.9, desliza=0.045)
    virada(f, 15, 'caixa'); f.poe('fx', 16 * 4, descida(r, f.seg(8)), 0.8); f.poe('fx', 16 * 4, impacto(r), 1.0)
    # C (16–23): respiro (sem bumbo nos 4 primeiros), motivo escurecido em sinos, depois a subida
    linha_baixo(f, 'baixo', 16, 8, C, '0---------------', 'reese', gate=0.95)
    tapete(f, 'pad', 16, 8, C, 57, 'vidro', 1.0)
    sinos(f, 'sino', 16, MOTIVO + ' | 3:3 5:3 8:2 7:4 5:4 | 4:8 6:8', T, md, transp=12)
    f.bat('bat', CL, 16, 8, '......x.......x.', g=0.4, p=-0.4)
    f.bat('kick', K, 20, 4, 'x.....x...x.....', kick=True)
    f.bat('pratos', Hc, 20, 4, 'o-o-o-o-o-o-o-o-', humano=0.3)
    melodia(f, 'lead', 20, '4:8 6:8 | 8:8 6:4 4:4 | 4:8 6:4 9:4 | 8:16', T, md, 'quad', brilho=0.8, desliza=0.05, g=0.8)
    f.bat('bat', lambda: caixa(r, 'seca'), 23, 1, '-.-.-.-.o.o.oooo')
    entrada(f, 24, imp=True, sub=2.0)
    # A' (24–31): riff com a voz aguda sustentada
    base(24, 8); linha_baixo(f, 'baixo', 24, 8, A, RIFF, 'dist')
    golpes(f, 'golpe', 24, 8, A, ['x.....x.........', 'x.....x...x.....'], 59, brilho=0.9)
    melodia(f, 'lead', 24, '8:8 9:8 | 8:4 7:4 5:8 | 10:8 9:8 | 8:16 | 8:8 9:8 | 10:4 12:4 11:8 | 9:8 8:4 7:4 | 8:16', T, md, 'quad', brilho=1.0, desliza=0.05)
    virada(f, 31, 'toms'); entrada(f, 32, crash=False, sub=1.0)
    return f

def nebulosa():
    """Zona 3 — Nebulosa. Si bemol lídio, 96 bpm, batida quebrada, 32 compassos. Flutua, mas anda: os acordes mudam a cada compasso."""
    f = Faixa('nebulosa', 96, 32, 41); r = f.rng
    mesa(f, arp=dict(alvo=-14.0, eco=0.45, eco_t=0.75, eco_fb=0.45), pad=dict(alvo=-14.0, rev=0.3), kick=dict(alvo=-11.0), bat=dict(alvo=-13.5, rev=0.12),
         lead=dict(alvo=-12.5, rev=0.3, eco=0.3), baixo=dict(alvo=-11.0, duck=0.4), sino=dict(alvo=-14.5))
    f.rev_t60 = 2.6
    T = midi('Bb4'); md = 'lidio'
    A = prog('Bbmaj7 C/Bb Am7 Gm9'); B = prog('Dm9 C/E F Csus4,C'); C = prog('Gm9 Am7 Bbmaj7 C Gm9 Am7 Dm9 Dm9')
    K = lambda: kick(r, 'fundo'); S = lambda: caixa(r, 'seca'); Hc = lambda: chimbal(r)
    Q = lambda fr, d, v, b: sino_fm(fr, d * 0.5, v * 0.9, 2.0, 1.2)
    def quebra(c0, nc):
        f.bat('kick', K, c0, nc, ['x.....x...x.....', 'x..x......x...x.'], kick=True)
        f.bat('bat', S, c0, nc, ['....x.......x...', '....x..-....x..-'])
        f.bat('pratos', Hc, c0, nc, '-o-o-o-o-o-o-o-o', humano=0.35, balanco=0.3)
        f.bat('pratos', lambda: chocalho(r), c0, nc, 'o...o...o...o...', g=0.6)
    # A (0–7)
    arpejo(f, 'arp', 0, 8, A, ['0..3..4..2..3.1.', '0..3..5..2..4.1.'], 65, Q, larg=0.7)
    tapete(f, 'pad', 0, 8, A, 58, 'vidro', 0.9)
    linha_baixo(f, 'baixo', 0, 8, A, ['0.....0..0......', '0.....0..0...5..'], 'fm')
    quebra(4, 4); entrada(f, 4, crash=False, sub=0.5, g=0.6); virada(f, 7, 'curta'); entrada(f, 8, sub=0)
    # B (8–15): melodia
    quebra(8, 8)
    arpejo(f, 'arp', 8, 8, B, '0..3..4..2..3.1.', 65, Q, larg=0.7, g=0.8)
    tapete(f, 'pad', 8, 8, B, 60, 'super', 0.6, ataque=0.3)
    linha_baixo(f, 'baixo', 8, 8, B, ['0.....0..0......', '0..0......0..5..'], 'fm')
    melodia(f, 'lead', 8, '3:6 5:2 7:4 6:4 | 4:6 2:2 6:4 4:4 | 5:8 7:4 9:4 | 9:4 8:4 7:4 4:4 | 10:6 12:2 14:4 13:4 | 11:6 9:2 13:4 11:4 | 12:8 14:4 16:4 | 16:4 15:4 14:4 11:4',
            T, md, 'tri', brilho=0.9, desliza=0.07)
    f.poe('fx', 16 * 4, impacto(r, 36), 1.0); f.poe('fx', 16 * 4, descida(r, f.seg(8)), 0.7)
    # C (16–23): suspenso, motivo em sinos; a batida volta aos poucos
    tapete(f, 'pad', 16, 8, C, 60, 'vidro', 1.0)
    linha_baixo(f, 'baixo', 16, 8, C, '0---------------', 'sub', gate=0.95)
    sinos(f, 'sino', 16, MOTIVO + ' | 3:3 5:3 8:2 7:4 5:4 | 4:8 5:8 | _:16 | 5:3 8:3 7:2 5:4 3:4 | 2:8 3:8 | _:16', T, md)
    f.bat('kick', K, 16, 8, 'x.........x.....', kick=True)
    f.bat('bat', lambda: aro(r), 16, 8, '....x.......x..x', g=0.7)
    f.bat('pratos', Hc, 20, 4, '-o-o-o-o-o-o-o-o', humano=0.35, balanco=0.3)
    arpejo(f, 'arp', 20, 4, C[4:], '0..3..4..2..3.1.', 65, Q, larg=0.7, g=0.7)
    f.poe('fx', 20 * 4, impacto(r, 36), 0.8); virada(f, 23, 'toms'); entrada(f, 24, sub=1.0)
    # A' (24–31): cheio
    quebra(24, 8)
    arpejo(f, 'arp', 24, 8, A, ['0..3..4..2..3.1.', '0..3..5..2..4.1.'], 65, Q, larg=0.7, g=0.85)
    tapete(f, 'pad', 24, 8, A, 60, 'super', 0.7, ataque=0.25)
    linha_baixo(f, 'baixo', 24, 8, A, ['0.....0..0......', '0..0......0..5..'], 'fm')
    melodia(f, 'lead', 24, '3:6 5:2 7:4 5:4 | 4:6 2:2 6:4 4:4 | 4:8 6:4 7:4 | 5:6 3:2 1:8 | 10:6 12:2 14:4 12:4 | 11:6 9:2 13:4 11:4 | 11:8 13:4 14:4 | 12:6 10:2 9:8',
            T, md, 'tri', brilho=1.0, desliza=0.07)
    virada(f, 31, 'curta')
    return f

def canion():
    """Zona 4 — Cânion. Galope em Ré dórico, 138 bpm, 48 compassos. O motivo vira tema heroico."""
    f = Faixa('canion', 138, 48, 51); r = f.rng; mesa(f, golpe=dict(alvo=-15.5))
    T = midi('D5'); md = 'dorico'
    V = prog('Dm Dm C G'); R = prog('F C Dm Am F C G A'); P = prog('Bb C Dm Dm Bb C A7sus4 A')
    K = lambda: kick(r); S = lambda: caixa(r, '80'); Hc = lambda: chimbal(r); Ho = lambda: chimbal(r, True)
    GAL = ['0.000.000.000.00', '0.000.000.080.50']
    def base(c0, nc, cond=False):
        f.bat('kick', K, c0, nc, 'x...x...x...x...', kick=True)
        f.bat('bat', S, c0, nc, '....x.......x...')
        f.bat('pratos', Hc, c0, nc, 'o.--o.--o.--o.--', humano=0.3)
        f.bat('pratos', (lambda: prato(r, 'conducao')) if cond else Ho, c0, nc, 'x...x...x...x...' if cond else '..x...x...x...x.', g=0.55)
    # I (0–3)
    linha_baixo(f, 'baixo', 0, 4, V, GAL, 'fm', g=0.8)
    f.bat('pratos', Hc, 0, 4, 'o.--o.--o.--o.--', humano=0.3)
    f.bat('kick', K, 2, 2, 'x...x...x...x...', kick=True)
    virada(f, 3, 'toms'); entrada(f, 4, sub=1.0)
    # A (4–11)
    base(4, 8); linha_baixo(f, 'baixo', 4, 8, V, GAL, 'fm')
    golpes(f, 'golpe', 4, 8, V, ['x.....x...x.....', 'x.....x.....x...'], 62)
    arpejo(f, 'arp', 8, 4, V, '0.3.4.3.5.3.4.3.', 66, brilho=0.8, g=0.8)
    virada(f, 11, 'curta'); entrada(f, 12, sub=0.5)
    # A2 (12–19): tema
    base(12, 8); linha_baixo(f, 'baixo', 12, 8, V, GAL, 'fm')
    arpejo(f, 'arp', 12, 8, V, '0.3.4.3.5.3.4.3.', 66, brilho=0.8, g=0.7)
    tapete(f, 'pad', 12, 8, V, 58, 'super', 0.5, ataque=0.3)
    melodia(f, 'lead', 12, MOTIVO + ' | 7:3 9:3 10:2 9:4 7:2 5:2 | 6:6 _:2 4:2 6:2 8:4 | 5:3 8:3 10:2 9:4 8:2 7:2 | 8:6 _:2 5:2 7:2 8:4 | 9:3 10:3 12:2 11:4 9:2 7:2 | 9:6 8:2 6:4 5:4',
            T, md, 'serra', brilho=0.9)
    virada(f, 19, 'toms'); entrada(f, 20, imp=True)
    # R (20–27): refrão
    base(20, 8, True); f.bat('bat', lambda: palma(r), 20, 8, '....x.......x...', g=0.5)
    linha_baixo(f, 'baixo', 20, 8, R, GAL, 'fm')
    tapete(f, 'pad', 20, 8, R, 60, 'super', 1.0, ataque=0.05)
    REF = '10:4 12:4 11:2 10:2 8:4 | 9:4 11:4 10:2 9:2 7:4 | 8:6 10:2 12:4 10:4 | 9:8 _:2 7:2 8:2 9:2 | 10:4 12:4 14:2 12:2 10:4 | 11:4 12:2 11:2 9:4 7:4 | 8:3 9:3 11:10 | '
    melodia(f, 'lead', 20, REF + '_:4 12:2 11:2 9:2 8:2 #7:4', T, md, 'serra', brilho=1.1)
    virada(f, 27, 'caixa'); f.poe('fx', 28 * 4, descida(r, f.seg(8)), 0.8)
    # P (28–35): ponte em meio-tempo, cordas em ostinato e sinos
    f.bat('kick', K, 28, 8, 'x.........x.....', kick=True)
    f.bat('bat', S, 28, 8, '........x.......')
    f.bat('pratos', Hc, 28, 8, 'o...o...o...o...', humano=0.3)
    linha_baixo(f, 'baixo', 28, 8, P, '0-------0---0---', 'serra', gate=0.9)
    arpejo(f, 'arp', 28, 8, P, '0.2.3.2.0.2.3.2.', 62, lambda fr, d, v, b: cordas(fr, d, r, v), dur16=1.6, g=0.9)
    sinos(f, 'sino', 28, '3:8 5:8 | 4:8 7:8 | 5:6 4:2 3:4 1:4 | _:16 | 3:8 8:8 | 7:8 9:8 | 8:8 9:8 | #7:16', T, md)
    virada(f, 35, 'toms'); entrada(f, 36, imp=True, sub=2.0)
    # R2 (36–43): refrão com contracanto
    base(36, 8, True); f.bat('bat', lambda: palma(r), 36, 8, '....x.......x...', g=0.5)
    linha_baixo(f, 'baixo', 36, 8, R, GAL, 'fm')
    tapete(f, 'pad', 36, 8, R, 60, 'super', 1.0, ataque=0.05)
    melodia(f, 'lead', 36, REF + '12:4 11:4 9:4 #7:4', T, md, 'serra', brilho=1.15)
    sinos(f, 'sino', 36, '_:8 5:4 6:4 | _:8 7:4 9:4 | _:8 8:4 5:4 | _:8 5:4 7:4 | _:8 8:4 10:4 | _:8 9:4 7:4 | _:8 6:4 9:4 | _:16', T, md, transp=12, g=0.8)
    virada(f, 43, 'curta'); entrada(f, 44, sub=0.5)
    # Coda (44–47): volta ao galope com o motivo, e sobe para o começo
    base(44, 4); linha_baixo(f, 'baixo', 44, 4, V, GAL, 'fm')
    golpes(f, 'golpe', 44, 4, V, 'x.....x...x.....', 62)
    melodia(f, 'lead', 44, MOTIVO + ' | 7:3 9:3 10:2 9:4 7:4 | 6:8 9:8', T, md, 'serra', brilho=1.0)
    virada(f, 47, 'toms')
    return f

def nave_mae():
    """Naves-mãe (ondas 5 e 10 de cada zona). Dó menor com cromatismo, 148 bpm, 32 compassos."""
    f = Faixa('nave_mae', 148, 32, 61); r = f.rng
    mesa(f, baixo=dict(alvo=-9.5, duck=0.5), kick=dict(alvo=-9.0), bat=dict(alvo=-11.0), lead=dict(alvo=-12.5), golpe=dict(alvo=-13.5))
    T = midi('C4'); md = 'menor'
    A = prog('Cm Cm Cm Cm Ab Ab G G'); C = prog('Fm Fm Cm Cm Fm Fm G G'); Dp = prog('Cm Cm Ab Ab Fm Fm G G')
    K = lambda: kick(r, 'duro'); S = lambda: caixa(r, 'seca'); Hc = lambda: chimbal(r)
    RIFF = ['0.00.0.01.00.6.5', '0.00.0.01.00.7.8']
    def base(c0, nc, forte=False):
        f.bat('kick', K, c0, nc, ['x...x...x...x...', 'x...x..xx...x.x.'] if forte else 'x...x...x...x...', kick=True)
        f.bat('bat', S, c0, nc, ['....x.......x...', '....x.......x.-o'])
        f.bat('pratos', Hc, c0, nc, 'o-o-o-o-o-o-o-o-', humano=0.3)
    # A (0–7)
    base(0, 8); linha_baixo(f, 'baixo', 0, 8, A, RIFF, 'dist')
    f.poe('fx', 0, prato(r), 0.9); f.poe('fx', 0, impacto(r), 0.9)
    golpes(f, 'golpe', 4, 4, A[4:], 'x..x..x.........', 60)
    virada(f, 7, 'curta'); entrada(f, 8, sub=0.5)
    # B (8–15): alarme
    base(8, 8); linha_baixo(f, 'baixo', 8, 8, A, RIFF, 'dist')
    golpes(f, 'golpe', 8, 8, A, ['x..x..x.........', 'x..x..x...x.....'], 60)
    melodia(f, 'lead', 8, '8:3 8:3 7:2 8:3 8:3 10:2 | 8:3 8:3 7:2 5:8 | 8:3 8:3 7:2 8:3 8:3 10:2 | 11:3 10:3 8:2 7:4 5:4 | 10:6 8:2 6:4 8:4 | 10:3 11:3 13:2 12:8 | 9:6 #7:2 5:4 #7:4 | 9:3 #7:3 9:2 12:8',
            T, md, 'quad', brilho=1.0, transp=12)
    virada(f, 15, 'toms'); f.poe('fx', 16 * 4, impacto(r), 1.0); f.poe('fx', 16 * 4, prato(r), 0.8)
    # C (16–23): meio-tempo ameaçador, tambores
    f.bat('kick', K, 16, 8, 'x.........x.....', kick=True)
    f.bat('bat', S, 16, 8, '........x.......')
    f.bat('bat', lambda: tom(r, 82), 16, 8, 'o..o..o..o..o.o.', g=0.6, p=-0.3)
    f.bat('pratos', Hc, 16, 8, 'o...o...o...o...', humano=0.3)
    linha_baixo(f, 'baixo', 16, 8, C, '0-----0-0-----5-', 'reese', gate=0.95)
    tapete(f, 'pad', 16, 8, C, 55, 'super', 0.45, ataque=0.3)
    melodia(f, 'lead', 16, '4:6 6:2 8:4 6:4 | 7:3 6:3 4:10 | 5:6 3:2 1:4 3:4 | 2:3 3:3 5:10 | 4:6 6:2 8:4 11:4 | 10:3 9:3 8:10 | #7:6 9:2 12:4 9:4 | 12:4 11:4 9:4 #7:4',
            T, md, 'serra', brilho=0.8, desliza=0.05)
    f.bat('bat', S, 23, 1, '........o.o.oooo', g=0.8); entrada(f, 24, imp=True, sub=2.0)
    # D (24–31): tudo, voz no agudo
    base(24, 8, True); linha_baixo(f, 'baixo', 24, 8, Dp, RIFF, 'dist')
    golpes(f, 'golpe', 24, 8, Dp, ['x..x..x.........', 'x..x..x...x..x..'], 60)
    melodia(f, 'lead', 24, '12:4 10:4 8:4 12:4 | 14:6 12:2 10:8 | 13:4 10:4 8:4 13:4 | 15:6 13:2 12:8 | 11:4 13:4 15:4 13:4 | 12:6 11:2 8:8 | 16:4 12:4 9:4 12:4 | #14:8 16:8',
            T, md, 'quad', brilho=1.1)
    virada(f, 31, 'toms'); entrada(f, 32, crash=False, sub=1.0)
    return f

def guardiao():
    """Nave-mãe guardiã do portal (onda 15 de cada zona). Fá sustenido frígio dominante, 156 bpm, 32 compassos. Cordas em ostinato e tambores."""
    f = Faixa('guardiao', 156, 32, 71); r = f.rng
    mesa(f, arp=dict(alvo=-13.0, eco=0.0, rev=0.2), kick=dict(alvo=-9.5), bat=dict(alvo=-11.0, rev=0.12), lead=dict(alvo=-12.0), pad=dict(alvo=-15.5))
    T = midi('F#4'); md = 'frigdom'
    A = prog('F# F# G G F# F# Em D'); B = prog('Bm Bm G G Em Em F# F#')
    K = lambda: kick(r, 'duro'); S = lambda: caixa(r, '80'); Hc = lambda: chimbal(r)
    CO = lambda fr, d, v, b: cordas(fr, d, r, v)
    OST = ['0.0.2.0.3.0.2.0.', '0.0.2.0.3.0.4.2.']
    def base(c0, nc):
        f.bat('kick', K, c0, nc, 'x...x...x...x...', kick=True)
        f.bat('bat', S, c0, nc, '....x.......x...')
        f.bat('bat', lambda: tom(r, 95), c0, nc, ['..o...o...o..o..', '..o...o..o.o.oo.'], g=0.55, p=0.35)
        f.bat('pratos', Hc, c0, nc, 'o-o-o-o-o-o-o-o-', humano=0.3)
    # A (0–7)
    base(0, 8); f.poe('fx', 0, prato(r), 0.9); f.poe('fx', 0, impacto(r), 0.9)
    arpejo(f, 'arp', 0, 8, A, OST, 59, CO, dur16=0.8, larg=0.3)
    linha_baixo(f, 'baixo', 0, 8, A, '0.0.0.0.0.0.0.8.', 'serra')
    virada(f, 7, 'toms'); entrada(f, 8, sub=0.5)
    # A2 (8–15)
    base(8, 8)
    arpejo(f, 'arp', 8, 8, A, OST, 59, CO, dur16=0.8, larg=0.3)
    linha_baixo(f, 'baixo', 8, 8, A, ['0.0.0.0.0.0.0.8.', '0.0.0.080.0.0.8.'], 'serra')
    tapete(f, 'pad', 8, 8, A, 61, 'super', 0.6, ataque=0.1)
    TEMA = '1:4 3:4 5:4 6:2 5:2 | 3:3 2:3 1:10 | 2:4 4:4 6:4 7:2 6:2 | 4:3 6:3 4:10 | 5:4 6:4 5:4 3:4 | 5:3 6:3 8:10 | 7:6 9:2 11:4 9:4 | 8:8 6:8'
    melodia(f, 'lead', 8, TEMA, T, md, 'fm', brilho=1.0, transp=12)
    virada(f, 15, 'caixa'); f.poe('fx', 16 * 4, impacto(r), 1.0); f.poe('fx', 16 * 4, descida(r, f.seg(8)), 0.7)
    # B (16–23): meio-tempo, cresce
    f.bat('kick', K, 16, 8, 'x.........x.....', kick=True)
    f.bat('bat', lambda: tom(r, 78), 16, 8, ['x..x..x.....x...', 'x..x..x...x.x.x.'], g=0.8, p=-0.2)
    f.bat('pratos', Hc, 20, 4, 'o-o-o-o-o-o-o-o-', humano=0.3)
    linha_baixo(f, 'baixo', 16, 8, B, '0-------0-----5-', 'reese', gate=0.95)
    tapete(f, 'pad', 16, 8, B, 61, 'super', 0.8, ataque=0.2)
    arpejo(f, 'arp', 20, 4, B[4:], OST, 59, CO, dur16=0.8, larg=0.3, g=0.8)
    melodia(f, 'lead', 16, '4:8 6:8 | 8:8 6:4 4:4 | 2:8 4:8 | 6:8 4:8 | 7:8 9:8 | 11:8 9:4 7:4 | 8:8 10:8 | 12:16', T, md, 'fm', brilho=0.8, transp=12, desliza=0.05)
    f.bat('bat', S, 23, 1, '........o.o.oooo', g=0.8); entrada(f, 24, imp=True, sub=2.0)
    # A3 (24–31)
    base(24, 8)
    arpejo(f, 'arp', 24, 8, A, OST, 59, CO, dur16=0.8, larg=0.3)
    linha_baixo(f, 'baixo', 24, 8, A, ['0.0.0.080.0.0.8.', '0.000.000.000.80'], 'serra')
    tapete(f, 'pad', 24, 8, A, 61, 'super', 0.9, ataque=0.05)
    melodia(f, 'lead', 24, TEMA.replace('5:4 6:4 5:4 3:4 | 5:3 6:3 8:10', '8:4 9:4 8:4 5:4 | 8:3 9:3 10:10'), T, md, 'fm', brilho=1.1, transp=12)
    golpes(f, 'golpe', 24, 8, A, 'x.......x.......', 66, brilho=0.8, g=0.8)
    virada(f, 31, 'toms'); entrada(f, 32, crash=False, sub=1.0)
    return f

def setor3d():
    """Setor 3D. Trance em Mi menor, 134 bpm, 40 compassos; o motivo em primeiro plano."""
    f = Faixa('setor3d', 134, 40, 81); r = f.rng
    mesa(f, golpe=dict(alvo=-15.0, eco=0.2, eco_t=0.75), arp=dict(alvo=-15.0), baixo=dict(alvo=-10.5, duck=0.6))
    f.rev_t60 = 2.2
    T = midi('E4'); md = 'menor'
    V = prog('Em C G D'); R = prog('C D Em G C D Bm B')
    K = lambda: kick(r); Hc = lambda: chimbal(r); Ho = lambda: chimbal(r, True)
    BX = ['..0.0.0...0.0.0.', '..0.0.0...0.0.80']
    def base(c0, nc, palmas=True):
        f.bat('kick', K, c0, nc, 'x...x...x...x...', kick=True)
        if palmas: f.bat('bat', lambda: palma(r), c0, nc, '....x.......x...')
        f.bat('pratos', Ho, c0, nc, '..x...x...x...x.', g=0.8)
        f.bat('pratos', Hc, c0, nc, 'o--.o--.o--.o--.', humano=0.3, g=0.7)
    ARP = ['0.3.2.4.3.5.4.3.', '0.3.2.4.3.5.6.4.']
    # I (0–3)
    arpejo(f, 'arp', 0, 4, V, ARP, 64, brilho=0.5)
    tapete(f, 'pad', 0, 4, V, 59, 'super', 0.35, ataque=0.5)
    f.bat('pratos', Hc, 2, 2, 'o--.o--.o--.o--.', humano=0.3, g=0.7)
    virada(f, 3, 'curta'); entrada(f, 4, sub=1.0)
    # A (4–11)
    base(4, 8, False); linha_baixo(f, 'baixo', 4, 8, V, BX, 'fm')
    arpejo(f, 'arp', 4, 8, V, ARP, 64, brilho=0.8)
    tapete(f, 'pad', 4, 8, V, 59, 'vidro', 0.8)
    virada(f, 11, 'caixa'); entrada(f, 12, sub=0.5)
    # A2 (12–19): acordes picotados e o motivo
    base(12, 8); linha_baixo(f, 'baixo', 12, 8, V, BX, 'fm')
    golpes(f, 'golpe', 12, 8, V, 'x.xx.xx.x.xx.xx.', 62, dur16=0.7, brilho=0.8)
    arpejo(f, 'arp', 12, 8, V, ARP, 64, brilho=0.9, g=0.7)
    melodia(f, 'lead', 12, MOTIVO + ' | 3:3 5:3 8:2 7:4 5:2 3:2 | 2:6 _:2 l7:2 2:2 4:4 | 5:3 8:3 10:2 9:4 8:2 7:2 | 8:6 _:2 5:2 7:2 8:4 | 7:3 9:3 10:2 12:4 10:2 9:2 | 9:8 _:2 7:2 9:2 11:2',
            T, md, 'serra', brilho=0.9, transp=12)
    f.poe('fx', 20 * 4, descida(r, f.seg(6)), 0.8); f.poe('fx', 20 * 4, impacto(r), 0.9)
    # Br (20–23): respiro
    tapete(f, 'pad', 20, 4, V, 62, 'super', 0.8, ataque=0.4)
    linha_baixo(f, 'baixo', 20, 4, V, '0---------------', 'sub', gate=0.95)
    sinos(f, 'sino', 20, MOTIVO + ' | 3:3 5:3 8:2 7:4 5:4 | 9:8 11:8', T, md, transp=12)
    f.bat('bat', lambda: caixa(r, 'seca'), 22, 2, ['-...-...-.-.-.-.', '-.-.-.-.o.o.oooo'], g=0.8)
    entrada(f, 24, imp=True, sub=2.0)
    # R (24–31): hino
    base(24, 16); linha_baixo(f, 'baixo', 24, 8, R, BX, 'fm')
    tapete(f, 'pad', 24, 8, R, 62, 'super', 1.0, ataque=0.05)
    golpes(f, 'golpe', 24, 8, R, 'x.xx.xx.x.xx.xx.', 62, dur16=0.7, brilho=1.0, g=0.8)
    HINO = '10:4 12:4 13:2 12:2 10:4 | 9:4 11:4 12:2 11:2 9:4 | 10:6 12:2 15:4 12:4 | 14:8 12:4 10:4 | '
    melodia(f, 'lead', 24, HINO + '13:4 12:4 10:4 8:4 | 11:4 9:4 11:4 14:4 | 12:6 11:2 9:8 | _:4 12:2 11:2 9:2 8:2 #7:4', T, md, 'serra', brilho=1.1)
    virada(f, 31, 'toms'); entrada(f, 32, sub=0.5)
    # R2 (32–39)
    linha_baixo(f, 'baixo', 32, 8, R, ['..0.0.0...0.0.80', '.000.000.000.080'], 'fm')
    tapete(f, 'pad', 32, 8, R, 62, 'super', 1.0, ataque=0.05)
    arpejo(f, 'arp', 32, 8, R, ARP, 69, brilho=1.0, g=0.7)
    melodia(f, 'lead', 32, HINO + '13:4 15:4 17:4 15:4 | 14:4 16:4 18:4 16:4 | 19:8 16:4 12:4 | 12:8 #14:8', T, md, 'serra', brilho=1.15)
    virada(f, 39, 'toms'); entrada(f, 40, crash=False, sub=1.0)
    return f

def chefe3d():
    """Chefe do setor 3D. Mi menor com segundo grau frígio, 142 bpm, 32 compassos; baixo rolante e linha ácida."""
    f = Faixa('chefe3d', 142, 32, 91); r = f.rng
    mesa(f, baixo=dict(alvo=-10.0, duck=0.65), arp=dict(alvo=-14.5, eco=0.25, eco_t=0.75), kick=dict(alvo=-9.0), lead=dict(alvo=-12.5))
    T = midi('E4'); md = 'menor'
    A = prog('Em Em Em Em F F Em Em'); B = prog('Em Em G G Am Am B B')
    K = lambda: kick(r, 'duro'); S = lambda: caixa(r, 'seca'); Hc = lambda: chimbal(r); Ho = lambda: chimbal(r, True)
    AC = lambda fr, d, v, b: baixo(fr, d, 'acido', v)
    ROL = ['.000.000.000.000', '.000.000.000.080']
    ACI = ['0..0.3.0..4.0.3.', '0..0.3.0..5.4.3.']
    def base(c0, nc):
        f.bat('kick', K, c0, nc, 'x...x...x...x...', kick=True)
        f.bat('bat', S, c0, nc, '....x.......x...')
        f.bat('pratos', Ho, c0, nc, '..x...x...x...x.', g=0.8)
        f.bat('pratos', Hc, c0, nc, 'o-.-o-.-o-.-o-.-', humano=0.3, g=0.7)
    # A (0–7)
    base(0, 8); f.poe('fx', 0, prato(r), 0.9); f.poe('fx', 0, impacto(r), 0.9)
    linha_baixo(f, 'baixo', 0, 8, A, ROL, 'fm', gate=0.7)
    arpejo(f, 'arp', 2, 6, A[2:], ACI, 52, AC, dur16=0.8, larg=0.3)
    virada(f, 7, 'curta'); entrada(f, 8, sub=0.5)
    # B (8–15)
    base(8, 8); linha_baixo(f, 'baixo', 8, 8, B, ROL, 'fm', gate=0.7)
    arpejo(f, 'arp', 8, 8, B, ACI, 52, AC, dur16=0.8, larg=0.3, g=0.8)
    golpes(f, 'golpe', 8, 8, B, ['x.....x...x.....', 'x.....x...x..x..'], 62)
    FR = '5:4 8:4 7:4 5:4 | 6:3 5:3 3:10 | 7:4 10:4 9:4 7:4 | 10:3 9:3 7:10 | 8:4 10:4 11:4 8:4 | 13:3 12:3 10:10 | #7:4 9:4 12:4 9:4 | 12:8 #14:8'
    melodia(f, 'lead', 8, FR, T, md, 'quad', brilho=1.0, transp=12)
    virada(f, 15, 'caixa'); f.poe('fx', 16 * 4, descida(r, f.seg(8)), 0.8); f.poe('fx', 16 * 4, impacto(r), 1.0)
    # C (16–23): 4 compassos sem bumbo, depois a queda
    tapete(f, 'pad', 16, 4, A, 59, 'super', 0.5, ataque=0.4)
    arpejo(f, 'arp', 16, 8, A, ACI, 52, AC, dur16=0.8, larg=0.3)
    linha_baixo(f, 'baixo', 16, 4, A, '0---------------', 'reese', gate=0.95)
    f.bat('bat', S, 18, 2, ['-...-...-.-.-.-.', '-.-.-.-.o.o.oooo'], g=0.8)
    entrada(f, 20, imp=True, sub=2.0)
    base(20, 4); linha_baixo(f, 'baixo', 20, 4, A[4:], ROL, 'fm', gate=0.7)
    golpes(f, 'golpe', 20, 4, A[4:], 'x..x..x...x..x..', 62)
    virada(f, 23, 'toms'); entrada(f, 24, sub=0.5)
    # D (24–31)
    base(24, 8); linha_baixo(f, 'baixo', 24, 8, B, ROL, 'fm', gate=0.7)
    arpejo(f, 'arp', 24, 8, B, ACI, 52, AC, dur16=0.8, larg=0.3, g=0.8)
    tapete(f, 'pad', 24, 8, B, 62, 'super', 0.9, ataque=0.05)
    melodia(f, 'lead', 24, '8:2 8:2 _:2 7:2 8:4 10:4 | 12:6 10:2 8:8 | 10:2 10:2 _:2 9:2 10:4 12:4 | 14:6 12:2 10:8 | 11:2 11:2 _:2 10:2 11:4 13:4 | 15:6 13:2 12:8 | 12:4 #14:4 16:4 #14:4 | 16:8 12:8',
            T, md, 'quad', brilho=1.1)
    virada(f, 31, 'toms'); entrada(f, 32, crash=False, sub=1.0)
    return f

TEMAS = {'menu': menu, 'orbita': orbita, 'cinturao': cinturao, 'nebulosa': nebulosa, 'canion': canion, 'nave_mae': nave_mae, 'guardiao': guardiao, 'setor3d': setor3d, 'chefe3d': chefe3d}


def render(nome):
    f = TEMAS[nome](); x = f.mixa(ALVO)
    os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, nome + '.ogg')
    for _ in range(4):   # o Vorbis mexe um pouco no pico: confere no arquivo e abaixa se passar de −1 dBTP
        grava_ogg(p, x, Q); y = le(p); pk = pico_real(np.concatenate([y[-2000:], y, y[:2000]]))
        if pk <= -1.0: break
        x = x * lin(-1.15 - pk)
    assert len(y) == f.N, 'tamanho do OGG diferente do laço: %d x %d' % (len(y), f.N)
    meta = dict(bpm=f.bpm, compassos=f.comp, amostras=f.N, seg=round(f.N / SR, 3), canais={k: [round(v[0], 1), v[1]] for k, v in f.info.items()},
                cola_db=round(f.gr_cola, 1), limitador_db=round(f.gr_lim, 1), limitador_fracao=round(f.lim_frac, 4))
    mp = os.path.join(D, 'temas.json'); tudo = json.load(open(mp)) if os.path.exists(mp) else {}
    tudo[nome] = meta; json.dump(tudo, open(mp, 'w'), indent=1, ensure_ascii=False, sort_keys=True)
    print('%-9s %5.1f s  %4.0f kB  pico %.2f dBTP  cola %.1f dB  limitador %.1f dB em %.1f%% do tempo' % (nome, f.N / SR, os.path.getsize(p) / 1024, pk, f.gr_cola, f.gr_lim, f.lim_frac * 100), flush=True)

if __name__ == '__main__':
    for nome in (sys.argv[1:] or list(TEMAS)): render(nome)
