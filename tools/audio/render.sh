#!/bin/bash
# Renderiza todo o áudio do Patrulha Neon a partir do código original (Chrome headless + OfflineAudioContext)
# Uso: tools/audio/render.sh [regex-de-nomes]   (ex.: render.sh '^shot|^boom')

D="$(cd "$(dirname "$0")" && pwd)"
PORT=${PORT:-8765}
node "$D/server.mjs" "$1" & SV=$!
sleep 1
google-chrome --headless=new --no-sandbox --disable-gpu --autoplay-policy=no-user-gesture-required \
  --user-data-dir=/tmp/pn-chrome --no-first-run "http://127.0.0.1:$PORT/" >/tmp/pn-chrome.log 2>&1 & CH=$!
wait $SV || true; kill $CH 2>/dev/null || true; pkill -f pn-chrome || true
python3 -I "$D/post.py" "$1"
