#!/usr/bin/env bash
# Monta o APK do Patrulha Neon só com as ferramentas do Android SDK (sem Gradle).
# Uso: android/patrulha-neon/build.sh <versionCode> <versionName>
set -euo pipefail
export KS_PASS=""
cd "$(dirname "$0")"
VC=${1:-1}; VN=${2:-1.0}
SDK=${ANDROID_HOME:-${ANDROID_SDK_ROOT:?defina ANDROID_HOME}}
BT=$(ls -d "$SDK"/build-tools/* | sort -V | tail -1)
PLAT=$(ls -d "$SDK"/platforms/android-* | sort -V | tail -1)
echo "build-tools: $BT"; echo "plataforma: $PLAT"
rm -rf build && mkdir -p build/assets build/gen build/classes
# o jogo: a mesma página do site, sem as partes que só valem na web (<!--web-->…<!--/web-->)
perl -0pe 's/<!--web-->.*?<!--\/web-->//gs' ../../patrulha-neon/index.html > build/assets/index.html
cp ../../patrulha-neon/audiowide.woff2 build/assets/
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$PLAT/android.jar" --manifest AndroidManifest.xml -A build/assets \
  --java build/gen --min-sdk-version 21 --target-sdk-version 30 --version-code "$VC" --version-name "$VN" build/res.zip
javac -nowarn -source 8 -target 8 -bootclasspath "$PLAT/android.jar" -classpath "$PLAT/android.jar" -d build/classes \
  $(find src build/gen -name '*.java')
"$BT/d8" --min-api 21 --lib "$PLAT/android.jar" --output build $(find build/classes -name '*.class')
(cd build && zip -q base.apk classes.dex)
"$BT/zipalign" -f -p 4 build/base.apk build/aligned.apk
# assinatura: chave do segredo APK_KEYSTORE_B64 / APK_KEYSTORE_PASS (GitHub) se existir;
# senão uma chave provisória gerada agora (aí cada versão nova pede desinstalar a anterior)
if [ -n "${APK_KEYSTORE_B64:-}" ]; then
  echo "$APK_KEYSTORE_B64" | base64 -d > build/chave.keystore; KS_PASS="$APK_KEYSTORE_PASS"
else
  echo "aviso: sem segredo APK_KEYSTORE_B64, usando chave provisória"
  KS_PASS=$(head -c 18 /dev/urandom | base64 | tr -dc 'A-Za-z0-9')
  keytool -genkeypair -keystore build/chave.keystore -storepass "$KS_PASS" -keypass "$KS_PASS" -alias patrulha \
    -keyalg RSA -keysize 2048 -validity 20000 -dname "CN=Patrulha Neon, C=BR" >/dev/null 2>&1
fi
"$BT/apksigner" sign --ks build/chave.keystore --ks-pass env:KS_PASS --ks-key-alias patrulha \
  --out ../../patrulha-neon/patrulha-neon.apk build/aligned.apk
"$BT/apksigner" verify ../../patrulha-neon/patrulha-neon.apk && ls -la ../../patrulha-neon/patrulha-neon.apk
