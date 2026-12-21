#!/bin/bash
# Versão de navegador (WebGL 2): bash tools/web/build.sh → build/web/ (index.html próprio, em tools/web)
set -e; cd "$(dirname "$0")/../.."
rm -rf build/web; mkdir -p build/web; godot --headless --path . --export-release Web build/web/index.html >/dev/null 2>&1
python3 - <<'P'
import re
c=re.search(r'GODOT_CONFIG = (\{.*?\});',open('build/web/index.html').read()).group(1)
open('build/web/index.html','w').write(open('tools/web/index.html').read().replace('__CFG__',c))
P
cp tools/web/capa.jpg build/web/; rm -f build/web/index.png; ls -la build/web
