#!/bin/bash
# Dois cliques no Mac: assina o AAB para a Google Play com a SUA chave de envio.
# Na primeira vez cria a chave e pede uma senha (só você a digita). Guarde o arquivo e a senha: ninguém mais tem cópia.
set -e; cd "$(dirname "$0")"
AAB="$(ls -t ./*sem-assinatura.aab ../saida/*sem-assinatura.aab "$HOME"/Downloads/*sem-assinatura*.aab 2>/dev/null | head -1 || true)"
[ -n "$AAB" ] || { echo "Não achei o arquivo *sem-assinatura.aab nesta pasta nem em Downloads."; read -r -p "Enter para fechar"; exit 1; }
JB=""; for d in "$(/usr/libexec/java_home 2>/dev/null || true)" "/Applications/Android Studio.app/Contents/jbr/Contents/Home" $(find "$HOME/.godot-build" -type d -path '*Contents/Home' -maxdepth 6 2>/dev/null); do [ -x "$d/bin/jarsigner" ] && { JB="$d/bin"; break; }; done
[ -n "$JB" ] || { echo "Falta o Java (JDK) neste Mac."; read -r -p "Enter para fechar"; exit 1; }
K="$HOME/Documents/Lutz Lab chaves/envio-google-play.jks"
if [ ! -f "$K" ]; then mkdir -p "$(dirname "$K")"; echo "Criando a sua chave de envio em: $K"; "$JB/keytool" -genkeypair -keystore "$K" -storetype PKCS12 -alias envio -keyalg RSA -keysize 4096 -validity 10950 -dname "CN=Lutz Lab, C=BR"; echo "Faça uma cópia desse arquivo em outro lugar."; fi
OUT="${AAB/sem-assinatura/assinado}"; cp "$AAB" "$OUT"; "$JB/jarsigner" -keystore "$K" -sigalg SHA256withRSA -digestalg SHA-256 "$OUT" envio
"$JB/jarsigner" -verify "$OUT" | head -3; echo "Pronto: $OUT"; read -r -p "Enter para fechar"
