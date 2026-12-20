#!/bin/bash
# Gera o APK de teste do Patrulha Neon (versão Godot) neste Mac.
# Baixa a branch patrulha-neon-godot do GitHub e roda tools/build_apk_mac.sh,
# que usa o Android SDK já instalado. No fim abre a pasta com o APK.
set -e
DEST="$HOME/Projetos/patrulha-neon-godot"
echo "== Patrulha Neon: gerando o APK de teste =="
if [ -d "$DEST/.git" ]; then
  git -C "$DEST" pull --ff-only
else
  mkdir -p "$HOME/Projetos"
  git clone --depth 1 --branch patrulha-neon-godot https://github.com/estevaolutz/estevaolutz.github.io "$DEST"
fi
cd "$DEST"
set -o pipefail
if bash tools/build_apk_mac.sh 2>&1 | tee build.log; then
  if [ -f build/PatrulhaNeon.apk ]; then
    echo; echo "APK pronto: $DEST/build/PatrulhaNeon.apk"
    open build
  else
    echo; echo "O build terminou mas o APK não apareceu. Veja $DEST/build.log"
  fi
else
  echo; echo "Deu erro. O registro completo está em $DEST/build.log"
fi
echo; read -n 1 -s -r -p "Aperte qualquer tecla para fechar."
