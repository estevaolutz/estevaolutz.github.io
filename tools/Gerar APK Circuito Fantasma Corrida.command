#!/bin/bash
# Gera o APK de teste do Circuito Fantasma (versão Godot) neste Mac.
# Baixa a branch circuito-fantasma-corrida do GitHub e roda tools/build_apk_mac.sh,
# que usa o Android SDK já instalado. No fim abre a pasta com o APK.
set -e
DEST="$HOME/Projetos/circuito-fantasma-corrida"
echo "== Circuito Fantasma: gerando o APK de teste =="
if [ -d "$DEST/.git" ]; then
  git -C "$DEST" pull --ff-only
else
  mkdir -p "$HOME/Projetos"
  git clone --depth 1 --branch circuito-fantasma-corrida https://github.com/estevaolutz/estevaolutz.github.io "$DEST"
fi
cd "$DEST"
set -o pipefail
if bash tools/build_apk_mac.sh 2>&1 | tee build.log; then
  if [ -f build/CircuitoFantasmaCorrida.apk ]; then
    echo; echo "APK pronto: $DEST/build/CircuitoFantasmaCorrida.apk"
    open build
  else
    echo; echo "O build terminou mas o APK não apareceu. Veja $DEST/build.log"
  fi
else
  echo; echo "Deu erro. O registro completo está em $DEST/build.log"
fi
echo; read -n 1 -s -r -p "Aperte qualquer tecla para fechar."
