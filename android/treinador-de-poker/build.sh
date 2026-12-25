#!/usr/bin/env bash
# Monta o APK com as ferramentas do Android SDK, sem Gradle.
# Uso: build.sh <pasta do site> <pasta da chave> <apk de saída>
set -euo pipefail
SITE=$(cd "$1" && pwd); mkdir -p "$2"; CH=$(cd "$2" && pwd); OUT="$(cd "$(dirname "$3")" && pwd)/$(basename "$3")"
cd "$(dirname "$0")"
VC=$(cat versao.txt)
SDK=${ANDROID_HOME:-${ANDROID_SDK_ROOT:?defina ANDROID_HOME}}
BT=$(ls -d "$SDK"/build-tools/* | sort -V | tail -1); PLAT=$(ls -d "$SDK"/platforms/android-* | sort -V | tail -1)
B=$(mktemp -d); trap 'rm -rf "$B"' EXIT
mkdir -p "$B/assets/site" "$B/gen" "$B/classes"
cp -R "$SITE/." "$B/assets/site/"
# ficam fora: o código-fonte do solver (público no site), a versão de vários núcleos e o que só serve à web
rm -rf "$B/assets/site/solver/fonte" "$B/assets/site/solver/mt" "$B/assets/site/CLAUDE.md" "$B/assets/site/sw.js"
"$BT/aapt2" compile --dir res -o "$B/res.zip"
"$BT/aapt2" link -o "$B/base.apk" -I "$PLAT/android.jar" --manifest AndroidManifest.xml -A "$B/assets" --java "$B/gen" \
  --min-sdk-version 24 --target-sdk-version 34 --version-code "$VC" --version-name "1.$VC" "$B/res.zip"
find src "$B/gen" -name '*.java' > "$B/fontes.txt"
javac -nowarn -encoding UTF-8 -source 8 -target 8 -bootclasspath "$PLAT/android.jar" -d "$B/classes" @"$B/fontes.txt" 2>&1 | grep -v "^Note:\|warning" || true
"$BT/d8" --release --min-api 24 --lib "$PLAT/android.jar" --output "$B" $(find "$B/classes" -name '*.class')
(cd "$B" && zip -q base.apk classes.dex)
"$BT/zipalign" -f -p 4 "$B/base.apk" "$B/alinhado.apk"
# a chave nasce uma vez; sem ela uma versão nova não instala por cima da antiga
if [ ! -f "$CH/treinador.keystore" ]; then
  (umask 077; head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' > "$CH/senha.txt")
  KS_PASS=$(cat "$CH/senha.txt") keytool -genkeypair -keystore "$CH/treinador.keystore" -storepass:env KS_PASS -keypass:env KS_PASS \
    -alias treinador -keyalg RSA -keysize 2048 -validity 20000 -dname "CN=Treinador de Poker, C=BR"
  chmod 600 "$CH/treinador.keystore"
fi
"$BT/apksigner" sign --ks "$CH/treinador.keystore" --ks-pass "file:$CH/senha.txt" --ks-key-alias treinador --out "$OUT" "$B/alinhado.apk"
"$BT/apksigner" verify "$OUT"; rm -f "$OUT.idsig"; ls -la "$OUT"
