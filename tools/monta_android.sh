#!/bin/bash
# Gera em saida/: APK de teste (assinatura de depuração) e AAB SEM assinatura. Quem assina para a loja é tools/assina_mac.command.
# Precisa de Node 22+, JDK 21, ImageMagick e ANDROID_HOME com platforms;android-36 e build-tools;36.0.0.
set -euo pipefail; cd "$(dirname "$0")/.."; : "${ANDROID_HOME:?defina ANDROID_HOME}"
[ -d node_modules ] || npm install --no-audit --no-fund
rm -rf android saida; mkdir saida; npx cap add android >/dev/null; python3 tools/prepara_android.py; npx cap sync android >/dev/null
cd android; ./gradlew --no-daemon -q -I ../tools/gradle-espelho-maven.init.gradle assembleDebug bundleRelease; cd ..   # o espelho evita o erro 429 do Maven Central
cp android/app/build/outputs/apk/debug/app-debug.apk saida/BatalhaNaval-teste.apk; cp android/app/build/outputs/bundle/release/app-release.aab saida/BatalhaNaval-sem-assinatura.aab; ls -la saida
