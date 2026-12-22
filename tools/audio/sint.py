"""Instrumentos e mesa de mixagem da trilha do Patrulha Neon (usado por musica.py). Tudo sintetizado; nenhum som de terceiros."""
import numpy as np
from nucleo import *

# ================================================================= teoria
NOMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
MODOS = {'menor': [0, 2, 3, 5, 7, 8, 10], 'maior': [0, 2, 4, 5, 7, 9, 11], 'dorico': [0, 2, 3, 5, 7, 9, 10], 'frigio': [0, 1, 3, 5, 7, 8, 10],
         'lidio': [0, 2, 4, 6, 7, 9, 11], 'harm': [0, 2, 3, 5, 7, 8, 11], 'frigdom': [0, 1, 4, 5, 7, 8, 10], 'mixo': [0, 2, 4, 5, 7, 9, 10]}
QUAL = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'maj7': [0, 4, 7, 11], 'sus2': [0, 2, 7], 'sus4': [0, 5, 7],
        'dim': [0, 3, 6], '5': [0, 7], 'add9': [0, 4, 7, 14], 'madd9': [0, 3, 7, 14], 'm9': [0, 3, 7, 10, 14], 'maj9': [0, 4, 7, 11, 14],
        '7sus4': [0, 5, 7, 10], 'aug': [0, 4, 8], 'm6': [0, 3, 7, 9], '6': [0, 4, 7, 9], '9': [0, 4, 7, 10, 14]}

def pc(nome):
    v = NOMES[nome[0]]
    for c in nome[1:]: v += 1 if c == '#' else -1
    return v % 12
def midi(nome):
    """'A2' → 45 ; 'F#3'"""
    i = 1
    while i < len(nome) and nome[i] in '#b': i += 1
    return 12 * (int(nome[i:]) + 1) + pc(nome[:i])
def acorde(nome):
    """'Am7', 'F', 'Bb/D' → (classe da fundamental, intervalos, classe do baixo)"""
    baixo = None
    if '/' in nome: nome, b = nome.split('/'); baixo = pc(b)
    i = 1
    while i < len(nome) and nome[i] in '#b': i += 1
    r = pc(nome[:i]); return r, QUAL[nome[i:]], (r if baixo is None else baixo)
def abertura(nome, centro=60, n=4, ant=None):
    """notas MIDI do acorde perto de `centro` (e perto da abertura anterior: condução de vozes)"""
    r, iv, _ = acorde(nome); pcs = [(r + i) % 12 for i in iv]
    alvo = centro if ant is None else float(np.mean(ant))
    cand = sorted({m for m in range(int(alvo) - 14, int(alvo) + 15) if m % 12 in pcs}, key=lambda m: abs(m - alvo))
    out = []
    for m in cand:
        if all(abs(m - o) > 1 for o in out): out.append(m)
        if len(out) == n: break
    return sorted(out)
def grau(tok, tonica, modo):
    """'5', 'h3' (oitava acima), 'l7' (abaixo), '#4', 'b2', números > 7 seguem subindo → MIDI"""
    o = 0; ac = 0
    while tok[0] in 'hl#b':
        if tok[0] in 'hl': o += 12 if tok[0] == 'h' else -12
        else: ac += 1 if tok[0] == '#' else -1
        tok = tok[1:]
    d = int(tok) - 1; esc = MODOS[modo]
    return tonica + o + ac + 12 * (d // 7) + esc[d % 7]
def frase(txt, tonica, modo):
    """'5:3 8:3 _:2' → [(pos16, dur16, midi)]; ':' separa a duração em semicolcheias; '_' é pausa"""
    out = []; p = 0
    for tok in txt.split():
        if tok == '|': continue
        a, d = tok.split(':'); d = float(d)
        if a != '_': out.append((p, d, grau(a, tonica, modo)))
        p += d
    return out, p

# ================================================================= bateria
def kick(rng, tipo='soco'):
    n = secs(0.5); t = tempo(n)
    if tipo == 'fundo':
        f = 41 + 95 * np.exp(-t / 0.045) + 300 * np.exp(-t / 0.004); x = seno(f, n) * np.exp(-t / 0.2)
    elif tipo == 'duro':
        f = 50 + 170 * np.exp(-t / 0.024) + 500 * np.exp(-t / 0.003); x = satura(seno(f, n) * np.exp(-t / 0.13) * 2.5, 2.0)
    else:
        f = 47 + 150 * np.exp(-t / 0.028) + 380 * np.exp(-t / 0.004); x = seno(f, n) * np.exp(-t / 0.15)
    x = satura(x * 1.5, 1.2) + hp(ruido(n, rng), 3500) * decai(n, 0.003) * 0.25
    return janela_fim(x, 0.0003, 0.05)
def caixa(rng, tipo='80'):
    n = secs(0.42 if tipo == '80' else 0.26); t = tempo(n)
    corpo = seno(165 + 60 * np.exp(-t / 0.02), n) * decai(n, 0.07) + 0.5 * seno(328, n) * decai(n, 0.04)
    chi = bp(ruido(n, rng), 1100, 9000) * decai(n, 0.10 if tipo == '80' else 0.07)
    x = corpo * 0.8 + chi + hp(ruido(n, rng), 5000) * decai(n, 0.004) * 0.6
    if tipo == '80':   # cauda de sala cortada (reverb com portão)
        cauda = reverb(x, t60=1.0, pre=0.005, brilho=6500, semente=3)[:n].mean(1)
        x = x + cauda * 0.5 * np.minimum(1, np.maximum(0, (0.30 - t) / 0.05))
    return janela_fim(satura(x, 1.2), 0.0003, 0.03)
def palma(rng):
    n = secs(0.3); t = tempo(n); x = np.zeros(n)
    for a in [0, 0.011, 0.022, 0.031]:
        i = secs(a); m = n - i; x[i:] += bp(ruido(m, rng), 900, 3800) * decai(m, 0.009 if a < 0.03 else 0.07)
    return janela_fim(x, 0.0003, 0.03)
def _metal(n, rng, base=320.0):
    x = np.zeros(n)
    for r in [2.0, 3.01, 4.16, 5.43, 6.79, 8.21]: x += quadrada(base * r * (1 + rng.random() * 0.01), n, 0.5, rng.random())
    return x / 6
def chimbal(rng, aberto=False):
    n = secs(0.32 if aberto else 0.07); t = tempo(n)
    x = hp(_metal(n, rng) * 0.7 + ruido(n, rng) * 0.6, 7000, 4) * decai(n, 0.09 if aberto else 0.016)
    return janela_fim(x, 0.0003, 0.02 if aberto else 0.008)
def prato(rng, tipo='crash'):
    n = secs(1.9 if tipo == 'crash' else 0.7); t = tempo(n)
    x = hp(_metal(n, rng, 410) * 0.5 + ruido(n, rng) * 0.8, 3500 if tipo == 'crash' else 6000, 2) * (decai(n, 0.5 if tipo == 'crash' else 0.22) + 0.6 * decai(n, 0.03))
    return janela_fim(x, 0.0005, 0.2)
def prato_rev(rng, dur=1.2):
    n = secs(dur); x = hp(ruido(n, rng), 3000) * np.linspace(0, 1, n) ** 3
    return janela_fim(x, 0.01, 0.004)
def tom(rng, f=110.0):
    n = secs(0.4); t = tempo(n)
    x = seno(f * (1 + 0.7 * np.exp(-t / 0.035)), n) * decai(n, 0.15) + lp(ruido(n, rng), 1500) * decai(n, 0.02) * 0.4
    return janela_fim(satura(x * 1.3, 1.0), 0.0003, 0.05)
def aro(rng):
    n = secs(0.06); x = seno(1750, n) * decai(n, 0.008) + seno(520, n) * decai(n, 0.012) * 0.6 + hp(ruido(n, rng), 4000) * decai(n, 0.002) * 0.5
    return janela_fim(x, 0.0002, 0.01)
def chocalho(rng):
    n = secs(0.07); t = tempo(n)
    return janela_fim(bp(ruido(n, rng), 5500, 11000) * np.minimum(t / 0.012, 1) * decai(n, 0.02), 0.001, 0.01)
def clangor(rng, f=820.0):
    """batida metálica (rocha/casco)"""
    n = secs(0.3); t = tempo(n); x = np.zeros(n)
    for r, a in [(1, 1), (1.52, 0.7), (2.41, 0.5), (3.73, 0.3)]: x += seno(f * r, n, rng.random()) * decai(n, 0.06 / r ** 0.5) * a
    return janela_fim(x + bp(ruido(n, rng), 2000, 6000) * decai(n, 0.005), 0.0003, 0.03)

# ================================================================= baixos
def baixo(f, dur, tipo='serra', vel=1.0, desliza=None):
    n = secs(dur + 0.06); t = tempo(n)
    ff = f if desliza is None else f + (desliza - f) * np.exp(-t / 0.035)
    if tipo == 'serra':
        x = serra(ff, n) + serra(ff * 1.006, n, 0.37) + 0.8 * seno(ff, n)
        x = escada(x, 180 + 2400 * vel * np.exp(-t / 0.09), 0.22, 1.3) * 1.6
    elif tipo == 'fm':
        x = fm(ff, n, 1.0, 3.2 * vel * np.exp(-t / 0.07)) + 0.7 * seno(ff, n) + 0.25 * fm(ff * 2, n, 1.0, 1.5 * np.exp(-t / 0.04))
    elif tipo == 'reese':
        x = serra(ff, n) + serra(ff * 1.011, n, 0.3) + serra(ff * 0.989, n, 0.7) + seno(ff, n)
        x = svf(x, 420 + 500 * vel + 250 * np.sin(2 * np.pi * 0.7 * t), 0.9) * 0.9
    elif tipo == 'acido':
        x = escada(serra(ff, n) + 0.5 * quadrada(ff, n, 0.4), 220 + 2600 * vel * np.exp(-t / 0.12), 0.72, 1.8) * 1.8
    elif tipo == 'dist':
        x = serra(ff, n) + quadrada(ff * 0.5, n, 0.35) + serra(ff * 2.003, n) * 0.5
        x = satura(escada(x, 300 + 1900 * vel * np.exp(-t / 0.11), 0.3, 2.2) * 2.5, 2.0)
    else:   # sub
        x = seno(ff, n) + 0.15 * triang(ff * 2, n)
    return janela_fim(x * adsr(n, 0.003, 0.12, 0.75, 0.05, dur) * vel, 0.0005, 0.01)

# ================================================================= harmonia e melodia
def pad(f, dur, rng, tipo='super', brilho=1.0, ataque=0.25, solta=0.6):
    """→ estéreo"""
    n = secs(dur + solta); t = tempo(n); out = np.zeros((n, 2))
    if tipo == 'vidro':
        for d, p in [(-0.07, -0.6), (0.07, 0.6), (0.0, 0.0)]:
            ff = f * 2 ** (d / 12)
            out += pan(fm(ff, n, 2.0, 0.9 * brilho * (0.5 + 0.5 * np.exp(-t / 1.2)), rng.random()) + 0.4 * seno(ff * 2, n, rng.random()), p)
        out = lp(out, 5000) * 0.5
    else:
        det = [-0.19, -0.11, -0.04, 0.05, 0.12, 0.2] if tipo == 'super' else [-0.08, 0.0, 0.09]
        for k, d in enumerate(det):
            out += pan(serra(f * 2 ** (d / 12) * (1 + 0.002 * np.sin(2 * np.pi * (0.3 + 0.1 * k) * t + k)), n, rng.random()), (k / (len(det) - 1) * 2 - 1) * 0.85)
        fc = (500 + 3200 * brilho * (0.4 + 0.6 * np.minimum(t / max(ataque * 2, 0.05), 1))) if tipo == 'super' else 700 + 2600 * brilho
        out = np.stack([svf(out[:, c], fc, 0.8) for c in range(2)], 1) / len(det) * 2.2
    return out * adsr(n, ataque, 0.3, 0.85, solta, dur)[:, None]
def dedo(f, dur, vel=1.0, brilho=1.0, tipo='serra'):
    """nota curta dedilhada (arpejo)"""
    n = secs(dur + 0.25); t = tempo(n)
    x = (serra(f, n) + 0.6 * quadrada(f * 1.003, n, 0.3)) if tipo == 'serra' else (quadrada(f, n, 0.25) + 0.5 * triang(f * 2, n))
    x = svf(x, 350 + 5200 * brilho * vel * np.exp(-t / 0.07), 1.8)
    return janela_fim(x * adsr(n, 0.002, 0.16, 0.25, 0.2, dur) * vel, 0.0005, 0.02)
def sino_fm(f, dur, vel=1.0, razao=3.01, ind=1.8):
    n = secs(dur + 0.9); t = tempo(n)
    x = fm(f, n, razao, ind * vel * np.exp(-t / 0.35)) * np.exp(-t / (0.5 + dur * 0.5)) + 0.3 * seno(f * 2.0, n) * np.exp(-t / 0.15)
    return janela_fim(x * vel, 0.001, 0.1)
def piano_e(f, dur, vel=1.0):
    n = secs(dur + 0.4); t = tempo(n)
    x = fm(f, n, 1.0, 1.4 * vel * np.exp(-t / 0.25)) + 0.35 * fm(f, n, 14.0, 0.5 * np.exp(-t / 0.03)) * np.exp(-t / 0.08)
    return janela_fim(x * adsr(n, 0.002, 0.5, 0.35, 0.35, dur) * vel, 0.0005, 0.05)
def solo(notas, rng, tipo='serra', brilho=1.0, desliza=0.03, vib=0.006):
    """linha melódica mono com portamento: notas = [(t_ini_s, dur_s, freq, vel)] → (x, t_ini)"""
    if not notas: return np.zeros(1), 0.0
    t0 = notas[0][0]; fim = max(a + d for a, d, _, _ in notas) + 0.35; n = secs(fim - t0); t = tempo(n)
    f = np.full(n, notas[0][2]); amp = np.zeros(n); fe = np.zeros(n)
    for a, d, fr, v in notas:
        i = secs(a - t0); m = secs(d + 0.3); m = min(m, n - i)
        f[i:] = fr
        e = adsr(m, 0.012, 0.25, 0.8, 0.25, d) * v
        amp[i:i + m] = np.maximum(amp[i:i + m], e); fe[i:i + m] = np.maximum(fe[i:i + m], np.exp(-tempo(m) / 0.35) * v)
    # portamento = passa-baixas de um polo no log da frequência
    lf = np.log(f); k = 1 - np.exp(-1 / (desliza * SR)); lf = signal.lfilter([k], [1, k - 1], lf, zi=[lf[0] * (1 - k)])[0]
    vibr = 1 + vib * np.sin(2 * np.pi * 5.3 * t) * np.minimum(1, np.maximum(0, signal.lfilter([0.0004], [1, -0.9996], (amp > 0.3).astype(float)) * 1.5))
    ff = np.exp(lf) * vibr
    if tipo == 'serra': x = serra(ff, n) + 0.7 * serra(ff * 1.007, n, 0.4) + 0.5 * quadrada(ff * 0.5, n, 0.4)
    elif tipo == 'quad': x = quadrada(ff, n, 0.3 + 0.15 * np.sin(2 * np.pi * 0.8 * t)) + 0.4 * serra(ff * 2.005, n)
    elif tipo == 'fm': x = fm(ff, n, 2.0, 1.2 + 1.8 * fe) + 0.5 * seno(ff, n)
    else: x = triang(ff, n) + 0.35 * seno(ff * 2, n) + 0.1 * serra(ff, n)
    x = svf(x, 700 + 3800 * brilho * (0.35 + 0.65 * fe), 1.3)
    return janela_fim(x * amp, 0.001, 0.02), t0
def golpe(freqs, dur, rng, brilho=1.0):
    """acorde curto e brilhante (metais sintéticos) → estéreo"""
    n = secs(dur + 0.25); t = tempo(n); out = np.zeros((n, 2))
    for k, f in enumerate(freqs):
        for d, p in [(-0.09, -0.5), (0.09, 0.5)]:
            out += pan(serra(f * 2 ** (d / 12), n, rng.random()), p * (1 if k % 2 else -1))
    fc = 500 + 5200 * brilho * np.exp(-t / 0.12)
    out = np.stack([svf(out[:, c], fc, 1.1) for c in range(2)], 1) / (len(freqs) + 1)
    return out * adsr(n, 0.004, 0.2, 0.5, 0.2, dur)[:, None]
def cordas(f, dur, rng, vel=1.0):
    """arcada curta (ostinato)"""
    n = secs(dur + 0.12); t = tempo(n)
    x = serra(f, n, rng.random()) + serra(f * 1.005, n, rng.random()) + serra(f * 0.995, n, rng.random())
    x = svf(x, 900 + 2600 * vel * np.exp(-t / 0.2), 0.9) / 2
    return janela_fim(x * adsr(n, 0.018, 0.15, 0.7, 0.1, dur) * vel, 0.001, 0.02)
def subida(rng, dur, f0=300, f1=6000, tom_=True):
    n = secs(dur); u = np.linspace(0, 1, n)
    x = svf(ruido(n, rng), expo(n, f0, f1), 3.0, 'bp') * u ** 2
    if tom_: x += lp(serra(expo(n, 110, 440), n), 2500) * u ** 2.5 * 0.25
    return janela_fim(x, 0.02, 0.006)
def descida(rng, dur=1.5):
    n = secs(dur); u = np.linspace(0, 1, n)
    x = svf(ruido(n, rng), expo(n, 7000, 300), 2.0, 'bp') * (1 - u) ** 2
    return janela_fim(x, 0.004, 0.1)
def impacto(rng, grave=42.0):
    n = secs(1.6); t = tempo(n)
    x = seno(grave + 70 * np.exp(-t / 0.06), n) * np.exp(-t / 0.4) * 1.2 + lp(ruido(n, rng), 2200) * np.exp(-t / 0.12) * 0.6
    return janela_fim(satura(x, 1.3), 0.0005, 0.2)

# ================================================================= faixa (sequenciador + mesa)
class Faixa:
    """Linha do tempo em tempos (1 compasso = 4). Cada barramento acumula estéreo; no fim tudo o que passou do fim do laço
    (caudas, ecos, reverb) é dobrado sobre o começo: o laço fecha sem emenda."""
    def __init__(s, nome, bpm, compassos, semente=1):
        s.nome = nome; s.bpm = bpm; s.spb = 60.0 / bpm * SR; s.comp = compassos
        s.N = int(round(compassos * 4 * s.spb)); s.T = s.N + secs(9.0)
        s.bus = {}; s.cfg = {}; s.rng = np.random.default_rng(semente); s.kicks = []
    def seg(s, tempos): return tempos * 60.0 / s.bpm
    def canal(s, nome, **cfg):
        """cfg: alvo (LUFS relativo), rev, eco (envio), eco_t (tempos), eco_fb, duck, pa (passa-altas), pb (passa-baixas), larg"""
        s.cfg[nome] = dict(dict(alvo=-12.0, rev=0.0, eco=0.0, eco_t=0.75, eco_fb=0.35, duck=0.0, pa=30.0, pb=None, larg=1.0, mono=False), **cfg)
        s.bus[nome] = np.zeros((s.T, 2))
    def poe(s, bus, tempos, x, g=1.0, p=0.0):
        i = int(round(tempos * s.spb))
        if i < 0 or i >= s.T: return
        if x.ndim == 1: x = pan(x, p)
        m = min(len(x), s.T - i); s.bus[bus][i:i + m] += x[:m] * g
    # ---- ajudantes de padrão: string de 16 passos por compasso; 'x' forte, 'o' médio, '-' fraco, '.' nada
    VEL = {'x': 1.0, 'o': 0.72, '-': 0.45, 'X': 1.15}
    def bat(s, bus, fn, comp0, ncomp, pat, g=1.0, p=0.0, humano=0.0, balanco=0.0, kick=False):
        pats = pat if isinstance(pat, list) else [pat]
        for c in range(ncomp):
            pt = pats[c % len(pats)]
            for i, ch in enumerate(pt):
                if ch not in s.VEL: continue
                v = s.VEL[ch] * (1 + (s.rng.random() - 0.5) * humano)
                tb = (comp0 + c) * 4 + i * 0.25 + (balanco * 0.25 if i % 2 else 0.0)
                s.poe(bus, tb, fn(), g * v, p)
                if kick: s.kicks.append(tb)
    # ---- mixagem
    def _duck(s, amt, tc=0.16):
        imp = np.zeros(s.N)
        for tb in s.kicks:
            i = int(round(tb * s.spb)) % s.N; imp[i] = 1.0
        k = np.zeros(s.N); m = secs(0.6); tt = tempo(m); k[:m] = np.exp(-tt / tc) * np.minimum(1, tt / 0.004 + 0.3)
        env = np.clip(np.fft.irfft(np.fft.rfft(imp) * np.fft.rfft(k), s.N), 0, 1)
        g = 1 - amt * env
        return np.concatenate([g, g[:s.T - s.N]]) if s.T - s.N <= s.N else np.resize(g, s.T)
    def dobra(s, x):
        y = x[:s.N].copy(); cauda = x[s.N:]; m = min(len(cauda), s.N); y[:m] += cauda[:m]; return y
    def mixa(s, alvo_lufs=-16.0, teto=-1.3, cola_thr=-12.0, relat=True):
        soma = np.zeros((s.N, 2)); rev_in = np.zeros((s.T, 2)); info = {}
        for nome, x in s.bus.items():
            c = s.cfg[nome]
            if not np.any(x): continue
            x = hp(x, c['pa'], 2)
            if c['pb']: x = lp(x, c['pb'], 2)
            if c['mono']: x = np.repeat(x.mean(1, keepdims=True), 2, 1)
            elif c['larg'] != 1.0: x = largura(x, c['larg'])
            if c['duck'] > 0 and s.kicks: x = x * s._duck(c['duck'])[:, None]
            # volume do canal: loudness do canal dobrado, medido só onde ele toca (portão), levado ao alvo
            d = s.dobra(x); l = lufs(np.concatenate([d, d]))
            g = lin(c['alvo'] - l); x = x * g; info[nome] = (l, c['alvo'])
            if c['eco'] > 0:
                e = eco(x.mean(1), s.seg(c['eco_t']), s.seg(c['eco_t']) * 1.0, c['eco_fb'], 5000.0, 300.0)
                # 2º canal do eco atrasado meio tempo de eco: pingue-pongue
                e[:, 1] = np.roll(e[:, 1], secs(s.seg(c['eco_t']) * 0.5)); e[:secs(s.seg(c['eco_t']) * 0.5), 1] = 0
                x = x + e * c['eco']
            if c['rev'] > 0: rev_in += x * c['rev']
            soma += s.dobra(x)
        if np.any(rev_in):
            r = reverb(rev_in, t60=s.rev_t60, pre=0.022, brilho=s.rev_brilho, grave=280.0)
            r = np.concatenate([r, np.zeros((max(0, s.T - len(r)), 2))])
            y = r[:s.N].copy(); cauda = r[s.N:]
            while len(cauda):
                m = min(len(cauda), s.N); y[:m] += cauda[:m]; cauda = cauda[m:]
            soma += y
        # ---- masterização: grave mono, cola suave, volume, limitador (tudo circular)
        soma = mono_grave(soma, 160.0)
        # corta o subgrave que nenhum alto-falante do jogo reproduz (só gasta folga); duas voltas para o filtro fechar o laço
        soma = hp(np.concatenate([soma, soma]), 38.0, 2)[s.N:]
        soma *= lin(-18.0 - lufs(np.concatenate([soma, soma])))
        soma, gc = cola(soma, cola_thr - 6.0, 2.0, 0.03, 0.25, circular=True)
        for _ in range(3):
            soma *= lin(alvo_lufs - lufs(np.concatenate([soma, soma])))
            soma, gl = limitador(soma, teto, circular=True)
        s.info = info; s.gr_cola = float(db(gc.min())); s.gr_lim = float(db(gl.min())); s.lim_frac = float(np.mean(gl < 0.98))
        return soma
    rev_t60 = 1.8; rev_brilho = 6500.0
