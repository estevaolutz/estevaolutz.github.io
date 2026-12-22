"""Confere o áudio final (os OGG que o jogo toca). Uso: python3 tools/audio/analise.py [musica|sfx] [--img pasta]
Música: LUFS integrado, pico real, faixa dinâmica curta (LRA aprox.), oitavas, grave no lado (S), emenda do laço
        (salto entre a última e a primeira amostra comparado aos saltos normais + energia aguda na emenda), trechos mudos.
Efeitos: duração, LUFS (400 ms), pico real, começo e fim (as 3 primeiras/últimas amostras têm de estar perto de zero),
         DC, e nos laços a emenda. Variações do mesmo efeito: correlação máxima entre elas (têm de ser diferentes)."""
import sys, os, glob, re, json
import numpy as np
from nucleo import *

def emenda(x):
    N = min(2400, len(x) // 4); y = np.concatenate([x[-N:], x[:N]])
    d2 = np.abs(np.diff(y, 2, axis=0)).sum(1); w = 96; e = np.convolve(d2, np.ones(w) / w, 'valid')
    tudo = np.convolve(np.abs(np.diff(x, 2, axis=0)).sum(1), np.ones(w) / w, 'valid')
    # descontinuidade de verdade: 2ª diferença nas 4 amostras em volta da emenda contra a distribuição do arquivo
    viz = np.concatenate([x[-3:], x[:3]]); d2s = float(np.abs(np.diff(viz, 2, axis=0)).max()); d2t = float(np.percentile(np.abs(np.diff(x, 2, axis=0)), 99.9))
    salto = float(np.max(np.abs(x[-1] - x[0]))); tip = float(np.percentile(np.abs(np.diff(x, axis=0)), 99.9))
    a = np.sqrt((x[-960:] ** 2).mean()); b = np.sqrt((x[:960] ** 2).mean())
    return dict(d2_emenda=round(d2s, 4), d2_p999=round(d2t, 4), razao_p99=round(float(e[N - 150:N + 50].max() / (np.percentile(tudo, 99) + 1e-12)), 2), salto=round(salto, 4), salto_tipico=round(tip, 4),
                degrau_rms_db=round(float(20 * np.log10((b + 1e-9) / (a + 1e-9))), 2))

def musica(img=None):
    tot = 0; ruim = []
    for p in sorted(glob.glob(os.path.join(ROOT, 'assets', 'music', '*.ogg'))):
        x = le(p); nome = os.path.basename(p)[:-4]; tot += os.path.getsize(p)
        L = lufs(x); pk = pico_real(np.concatenate([x[-2000:], x, x[:2000]]))
        # loudness de 3 s a cada 1 s: variação (p95 − p10) e trechos quase mudos
        b = secs(3.0); cur = np.array([lufs(x[i:i + b], portao=False) for i in range(0, len(x) - b, secs(1.0))])
        lra = float(np.percentile(cur, 95) - np.percentile(cur, 10))
        m = (x[:, 0] + x[:, 1]) / 2; s = (x[:, 0] - x[:, 1]) / 2
        gs = float(db(np.sqrt(np.mean(lp(s, 150, 4) ** 2)) / (np.sqrt(np.mean(lp(m, 150, 4) ** 2)) + 1e-12)))
        larg = float(db(np.sqrt(np.mean(s ** 2)) / np.sqrt(np.mean(m ** 2))))
        o = oitavas(x); em = emenda(x)
        crista = pk - float(db(np.sqrt(np.mean(x ** 2))))
        print('%-9s %5.1fs %5.0fkB | %.1f LUFS  pico %.2f dBTP  crista %.1f dB  variação %.1f LU (mín %.1f)  lado/meio %.1f dB (grave %.1f)' % (
            nome, len(x) / SR, os.path.getsize(p) / 1024, L, pk, crista, lra, cur.min() - L, larg, gs))
        print('          oitavas ' + ' '.join('%s:%.0f' % (('%g' % k), v) for k, v in o.items()))
        print('          emenda ' + str(em))
        # emenda: sem salto nem quina maior que os do próprio arquivo (razao_p99 > 1 só diz que há um ataque de bumbo/prato no compasso 1)
        if pk > -1.0 or abs(L + 16) > 0.6 or em['d2_emenda'] > em['d2_p999'] or em['salto'] > em['salto_tipico'] or gs > -15: ruim.append(nome)
        if img:
            os.makedirs(img, exist_ok=True)
            os.system('ffmpeg -v error -y -i "%s" -lavfi showspectrumpic=s=1600x500:legend=0:scale=log:fscale=log:start=30:stop=16000 "%s/%s.png"' % (p, img, nome))
    print('total música: %.2f MB; fora do alvo: %s' % (tot / 1e6, ruim or 'nenhum'))

def sfx():
    ruim = []; grupos = {}; tot = 0
    for p in sorted(glob.glob(os.path.join(ROOT, 'assets', 'sfx', '*.ogg'))):
        x = le_jogo(p); nome = os.path.basename(p)[:-4]; tot += os.path.getsize(p)
        laco = nome.endswith('_loop') or nome.startswith('engine_')
        pk = pico_real(x); L = lufs(np.concatenate([x] * 3), portao=False) if laco else lufs_curto(x)
        ini = float(np.max(np.abs(x[:3]))); fim = float(np.max(np.abs(x[-3:]))); dc = float(np.abs(x.mean()))
        linha = '%-16s %5.0f ms  %6.1f LUFS  pico %6.2f dBTP  início %.4f  fim %.4f  dc %.5f' % (nome, len(x) / SR * 1000, L, pk, ini, fim, dc)
        if laco:
            em = emenda(x); linha += '  emenda ' + str(em)
            if em['d2_emenda'] > em['d2_p999'] or em['salto'] > em['salto_tipico']: ruim.append(nome + ':emenda')
        elif ini > 0.06 or fim > 0.01: ruim.append(nome + ':estalo')   # começo: o Vorbis espalha um pouco o ataque dos sons percussivos (o som original parte de zero)
        if pk > -1.0: ruim.append(nome + ':pico')
        if dc > 0.003: ruim.append(nome + ':dc')
        print(linha)
        m = re.match(r'(.+)_(\d+)$', nome)
        if m and not laco: grupos.setdefault(m.group(1), []).append(x.mean(1))
    print('--- variações (correlação máxima entre duas variações do mesmo efeito; 1,0 = idênticas)')
    for g, xs in sorted(grupos.items()):
        if len(xs) < 2: continue
        mx = 0
        for i in range(len(xs)):
            for j in range(i + 1, len(xs)):
                n = min(len(xs[i]), len(xs[j])); a = xs[i][:n]; b = xs[j][:n]
                mx = max(mx, abs(float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-12))))
        print('  %-12s %d variações  corr máx %.2f' % (g, len(xs), mx))
        if mx > 0.9: ruim.append(g + ':variações iguais')
    print('total efeitos: %.2f MB em %d arquivos; problemas: %s' % (tot / 1e6, len(glob.glob(os.path.join(ROOT, 'assets', 'sfx', '*.ogg'))), ruim or 'nenhum'))

if __name__ == '__main__':
    a = [v for v in sys.argv[1:] if not v.startswith('--')]; img = None
    if '--img' in sys.argv: img = sys.argv[sys.argv.index('--img') + 1]; a = [v for v in a if v != img]
    if not a or 'musica' in a: musica(img)
    if not a or 'sfx' in a: sfx()
