# Monta maquina-maluca/index.html a partir dos fontes. Rodar da pasta fonte: python3 build.py
# Precisa do matter.min.js 0.20.0 em node_modules (npm i matter-js@0.20.0) ou em ./matter.min.js
import os
here=os.path.dirname(os.path.abspath(__file__))
p=lambda f: os.path.join(here,f)
mpath=p('node_modules/matter-js/build/matter.min.js')
if not os.path.exists(mpath): mpath=p('matter.min.js')
t=open(p('template.html')).read()
m=open(mpath).read(); c=open(p('core.js')).read(); l=open(p('levels.js')).read()
g=open(p('game_ui.js')).read()+"\n"+open(p('draw.js')).read()+"\n"+open(p('music.js')).read()+"\n"+open(p('game_tail.js')).read()
for name,s in [('m',m),('c',c),('l',l),('g',g)]:
    assert '</script' not in s.lower(), name
t=t.replace('/*MATTER*/',m).replace('/*CORE*/',c).replace('/*LEVELS*/',l).replace('/*GAME*/',g)
open(p('../index.html'),'w').write(t)
print('ok', len(t))
