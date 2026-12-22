"""Ensaio seco: monta todos os temas com instrumentos mudos (só confere frases, acordes e padrões). Uso: python3 tools/audio/seco.py"""
import numpy as np, sint, musica
z1 = lambda *a, **k: np.zeros(8); z2 = lambda *a, **k: np.zeros((8, 2))
for n in ['kick', 'caixa', 'palma', 'chimbal', 'prato', 'prato_rev', 'tom', 'aro', 'chocalho', 'clangor', 'baixo', 'dedo', 'sino_fm', 'piano_e', 'cordas', 'subida', 'descida', 'impacto']:
    setattr(sint, n, z1); setattr(musica, n, z1)
for n in ['pad', 'golpe']: setattr(sint, n, z2); setattr(musica, n, z2)
musica.solo = lambda notas, *a, **k: (np.zeros(8), notas[0][0] if notas else 0.0)
for nome, fn in musica.TEMAS.items():
    f = fn(); print('%-9s ok  %d compassos  %.1f s  canais usados: %s' % (nome, f.comp, f.N / 48000, ' '.join(k for k, v in f.bus.items())))
