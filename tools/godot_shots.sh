#!/bin/bash
# Capturas do Godot das mesmas cenas de tools/web_shots.py e montagem lado a lado (web | godot).
# Uso: bash tools/godot_shots.sh [pasta] [cena...]
cd "$(dirname "$0")/.."
OUT=${1:-/tmp/cmp}; shift
mkdir -p "$OUT"
declare -A FR=([select]=60 [help]=60 [ctl]=60 [builder]=90 [builder0]=60 [pause]=230 [results]=60 [menu]=240 [largada]=140 [reta]=600 [loop]=150 [tubo]=90 [cockpit]=400 [espiral]=120)
NAMES=${@:-${!FR[@]}}
for n in $NAMES; do
  timeout 300 xvfb-run -a -s "-screen 0 1600x900x24" godot --rendering-method gl_compatibility --path . --resolution 1600x900 -- --test=$n --shot=$OUT/godot_$n.png --frames=${FR[$n]} 2>&1 | grep -E "SCRIPT ERROR|res://" | head -5
  python3 - "$OUT" "$n" <<'PY'
import sys
from PIL import Image
o,n=sys.argv[1],sys.argv[2]
try:
  a=Image.open(f'{o}/web_{n}.png').convert('RGB'); b=Image.open(f'{o}/godot_{n}.png').convert('RGB').resize(a.size)
  c=Image.new('RGB',(a.width*2+8,a.height),(255,255,255)); c.paste(a,(0,0)); c.paste(b,(a.width+8,0)); c=c.resize((c.width//2,c.height//2)); c.save(f'{o}/lado_{n}.png')
except Exception as e: print(e)
PY
done
