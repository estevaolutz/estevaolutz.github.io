"""Confere as emendas dos laços nos OGG finais: monta 'fim do arquivo → ponto de laço' e compara a energia de alta
frequência (2ª diferença, janela de 2 ms) na emenda com a distribuição dessa mesma medida no arquivo inteiro.
razão ≤ 1 = a emenda não se destaca de nenhum trecho normal da música (sem clique)."""
import json, os, subprocess, sys
import numpy as np
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(D, '..', '..')); SR = 48000
niv = json.load(open(os.path.join(D, 'niveis.json')))
def decode(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).reshape(-1, 2).astype(np.float64)
def hf(sig, w=96):
    d2 = np.abs(np.diff(sig, 2, axis=0)).sum(1); return np.convolve(d2, np.ones(w)/w, 'valid')
res = {}
for name, v in sorted(niv.items()):
    if not (name.startswith('mus_') or name.endswith('_loop') or name.startswith('engine_')): continue
    p = os.path.join(ROOT, 'assets', 'music' if name.startswith('mus_') else 'sfx', name + '.ogg')
    x = decode(p); lo = int(round(v.get('loop_offset', 0)*SR)); N = 2400
    y = np.concatenate([x[-N:], x[lo:lo+N]])
    e_seam = hf(y)[N-150:N+50].max()
    e_all = hf(x[lo:]); p99 = np.percentile(e_all, 99); p50 = np.percentile(e_all, 50)
    # salto de nível: RMS 20 ms antes x depois
    a = np.sqrt((x[-960:]**2).mean()); b = np.sqrt((x[lo:lo+960]**2).mean())
    res[name] = dict(razao_p99=round(e_seam/p99, 3), razao_mediana=round(e_seam/p50, 2), salto_rms_db=round(20*np.log10((b+1e-9)/(a+1e-9)), 2))
    print(name, res[name], flush=True)
bad = [k for k, r in res.items() if r['razao_p99'] > 1.0]
print('emendas acima do p99:', bad or 'nenhuma')
