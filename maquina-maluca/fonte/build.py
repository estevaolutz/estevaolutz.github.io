# Monta maquina-maluca/index.html a partir dos fontes. Rodar da pasta fonte: python3 build.py
# Precisa do matter.min.js 0.20.0 em node_modules (npm i matter-js@0.20.0) ou em ./matter.min.js
import os
here=os.path.dirname(os.path.abspath(__file__))
p=lambda f: os.path.join(here,f)
mpath=p('node_modules/matter-js/build/matter.min.js')
if not os.path.exists(mpath): mpath=p('matter.min.js')
t=open(p('template.html')).read()
m=open(mpath).read(); c=open(p('core.js')).read(); l=open(p('levels.js')).read()
g="\n".join(open(p(f)).read() for f in ('game_ui.js','draw.js','som.js','music.js','game_tail.js'))
for name,s in [('m',m),('c',c),('l',l),('g',g)]:
    assert '</script' not in s.lower(), name
t=t.replace('/*MATTER*/',m).replace('/*CORE*/',c).replace('/*LEVELS*/',l).replace('/*GAME*/',g)
# o bloco de metadados (og:) é posto por tools/metadados.py direto no index.html: guardar o que já existe
import re
try:
    og=re.search(r'<!-- og:inicio.*?<!-- og:fim -->\n', open(p('../index.html')).read(), re.S)
    if og and 'og:inicio' not in t: t=t.replace('<script src="/lib/voltar.js"', og.group(0)+'<script src="/lib/voltar.js"',1)
except FileNotFoundError: pass
open(p('../index.html'),'w').write(t)
print('ok', len(t))
