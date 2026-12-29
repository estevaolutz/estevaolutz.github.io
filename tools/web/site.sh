#!/bin/bash
# Leva build/web para o site: bash tools/web/site.sh CLONE_DO_MAIN → CLONE/circuito-fantasma-corrida/ (rodar antes tools/web/build.sh)
set -e; cd "$(dirname "$0")/../.."; D="$1/circuito-fantasma-corrida"; mkdir -p "$D"; cp build/web/* "$D/"
python3 - "$D/index.html" <<'P'
import sys
f=sys.argv[1]; h=open(f).read()
def t(a,b):
    global h
    assert h.count(a)==1,a; h=h.replace(a,b)
t('</style></head><body>','body.playing #voltar-inicio{display:none!important}\n</style><script src="/lib/voltar.js" defer></script></head><body data-voltar="embaixo-direita">')
# F é sempre tela cheia; fica na página porque o navegador só aceita o pedido no próprio toque da tecla
t('<script src="index.js"></script>','''<script>
addEventListener('keydown',e=>{
  if(e.code!=='KeyF'||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();p?.catch(console.warn);
},true);
</script>
<script src="index.js"></script>''')
open(f,'w').write(h)
P
