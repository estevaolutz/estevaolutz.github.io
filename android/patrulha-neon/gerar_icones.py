# Gera os ícones do Patrulha Neon (web e Android) com a nave e a chama inteiras
# dentro da zona segura dos ícones "maskable" (círculo de 80% do lado).
# Uso: python3 android/patrulha-neon/gerar_icones.py  (na raiz do repositório)
from PIL import Image, ImageDraw, ImageFilter
import os

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NAVE = [[(0,-1),(0.3,-0.25),(0.95,0.45),(0.95,0.8),(0.32,0.55),(0.22,0.85),(-0.22,0.85),
         (-0.32,0.55),(-0.95,0.8),(-0.95,0.45),(-0.3,-0.25)],
        [(0,-0.5),(0.14,0.05),(-0.14,0.05)]]
CHAMA = [(-0.17,0.85),(0,1.45),(0.17,0.85)]   # ponta da chama em y = 1,45
CIANO, LARANJA = (41,243,255), (255,154,60)

def icone(lado):
    ss = 4; L = lado*ss
    cy = 0.225                      # meio da altura total (−1 … 1,45)
    u = 0.36*L/1.23                 # ponto mais distante (~1,23 u) fica a 36% do lado do centro
    pt = lambda x,y: (L/2 + x*u, L/2 + (y-cy)*u)
    w = max(2, round(0.045*u))      # espessura do traço
    def camada(largura, alfa_cor):
        im = Image.new('RGBA',(L,L),(0,0,0,0)); d = ImageDraw.Draw(im)
        for forma, cor, fechar in [(NAVE[0],CIANO,True),(NAVE[1],CIANO,True),(CHAMA,LARANJA,False)]:
            p = [pt(*q) for q in forma] + ([pt(*forma[0])] if fechar else [])
            d.line(p, fill=alfa_cor(cor), width=largura, joint='curve')
            for q in p: d.ellipse([q[0]-largura/2,q[1]-largura/2,q[0]+largura/2,q[1]+largura/2], fill=alfa_cor(cor))
        return im
    fundo = Image.new('RGBA',(L,L),(0,0,0,255))
    halo = camada(w*6, lambda c: c+(150,)).filter(ImageFilter.GaussianBlur(w*2.2))
    brilho = camada(w*2, lambda c: c+(255,)).filter(ImageFilter.GaussianBlur(w*0.8))
    traco = camada(w, lambda c: c+(255,))
    nucleo = camada(max(1,w//3), lambda c: (255,255,255,230))
    for c in (halo, brilho, brilho, traco, nucleo): fundo = Image.alpha_composite(fundo, c)
    return fundo.resize((lado,lado), Image.LANCZOS)

for caminho, lado in [('patrulha-neon/icon-512.png',512),('patrulha-neon/icon-192.png',192),
                      ('patrulha-neon/apple-touch-icon.png',180),
                      ('android/patrulha-neon/res/mipmap-xxxhdpi/ic_launcher.png',192),
                      ('android/patrulha-neon/res/mipmap-xhdpi/ic_launcher.png',96)]:
    icone(lado).convert('RGB' if 'apple' in caminho else 'RGBA').save(os.path.join(RAIZ,caminho))
    print('ok', caminho, lado)
