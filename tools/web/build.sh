#!/bin/bash
# Versão de navegador (WebGL 2): bash tools/web/build.sh → build/web/ (index.html próprio, em tools/web)
set -e; cd "$(dirname "$0")/../.."
rm -rf build/web; mkdir -p build/web; godot --headless --path . --export-release Web build/web/index.html >/dev/null 2>&1
python3 - <<'P'
import re
c=re.search(r'GODOT_CONFIG = (\{.*?\});',open('build/web/index.html').read()).group(1)
open('build/web/index.html','w').write(open('tools/web/index.html').read().replace('__CFG__',c))
# celular em pé (o app do Claude não gira): a página deita o canvas (window.__rot) e o motor precisa saber disso
j=open('build/web/index.js').read()
for a,b in [("const x=(evt.clientX-rect.x)*rw;const y=(evt.clientY-rect.y)*rh;return[x,y]","if(window.__rot)return[(evt.clientY-rect.y)*canvas.width/rect.height,(rect.right-evt.clientX)*canvas.height/rect.width];const x=(evt.clientX-rect.x)*rw;const y=(evt.clientY-rect.y)*rh;return[x,y]"),
  ("width=Math.floor(window.innerWidth*scale);height=Math.floor(window.innerHeight*scale)","const r=window.__rot;width=Math.floor((r?window.innerHeight:window.innerWidth)*scale);height=Math.floor((r?window.innerWidth:window.innerHeight)*scale)")]:
  assert j.count(a)==1,a; j=j.replace(a,b)
open('build/web/index.js','w').write(j)
P
cp tools/web/capa.jpg build/web/; rm -f build/web/index.png; ls -la build/web
