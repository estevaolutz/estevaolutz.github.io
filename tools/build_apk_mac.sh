#!/bin/bash
# Gera o APK de teste do Circuito Fantasma no Mac (Godot 4.8 + Android SDK já instalado).
# Uso: cd <pasta do projeto> && bash tools/build_apk_mac.sh
set -e
echo "== build_apk_mac.sh =="
GV=4.8
# Android SDK: variável de ambiente ou lugares de costume
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
for d in "$SDK" "$HOME/Library/Android/sdk" "/opt/homebrew/share/android-commandlinetools" "/usr/local/share/android-commandlinetools" "$HOME/Android/sdk" "$HOME/android-sdk"; do
  if [ -n "$d" ] && [ -d "$d/platform-tools" -o -d "$d/build-tools" ]; then SDK="$d"; break; fi
done
echo "Android SDK: ${SDK:-NÃO ENCONTRADO}"
[ -n "$SDK" ] && [ -d "$SDK" ] || { echo "ERRO: Android SDK não encontrado. Procurei em ~/Library/Android/sdk e nas pastas do Homebrew."; exit 1; }
ls "$SDK" || true
# Java (JDK 17): java_home, Android Studio, Homebrew
JAVA_HOME="${JAVA_HOME:-}"
[ -n "$JAVA_HOME" ] || JAVA_HOME="$(/usr/libexec/java_home -v 17 2>/dev/null || true)"
for d in "/Applications/Android Studio.app/Contents/jbr/Contents/Home" "/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home" "/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home" "/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home"; do
  [ -n "$JAVA_HOME" ] && break
  [ -x "$d/bin/java" ] && JAVA_HOME="$d"
done
[ -n "$JAVA_HOME" ] || JAVA_HOME="$(/usr/libexec/java_home 2>/dev/null || true)"
# JDKs baixados pelo Gradle/IntelliJ
if [ -z "$JAVA_HOME" ]; then
  for d in "$HOME"/.gradle/jdks/*17* "$HOME"/Library/Java/JavaVirtualMachines/*17*/Contents/Home "$HOME"/.godot-build/jdk/*/Contents/Home; do
    [ -x "$d/bin/java" ] && { JAVA_HOME="$d"; break; }
  done
fi
# nenhum JDK no Mac: baixa o Temurin 17 (portátil, só nesta pasta, sem instalar nada no sistema)
if [ -z "$JAVA_HOME" ]; then
  ARCH=$([ "$(uname -m)" = "arm64" ] && echo aarch64 || echo x64)
  echo "Nenhum JDK encontrado: baixando o Temurin 17 ($ARCH) para ~/.godot-build/jdk ..."
  mkdir -p "$HOME/.godot-build/jdk"
  curl -L -o "$HOME/.godot-build/jdk.tar.gz" "https://api.adoptium.net/v3/binary/latest/17/ga/mac/$ARCH/jdk/hotspot/normal/eclipse"
  tar -xzf "$HOME/.godot-build/jdk.tar.gz" -C "$HOME/.godot-build/jdk"
  for d in "$HOME"/.godot-build/jdk/*/Contents/Home; do [ -x "$d/bin/java" ] && JAVA_HOME="$d"; done
fi
echo "Java: ${JAVA_HOME:-NÃO ENCONTRADO}"
[ -n "$JAVA_HOME" ] || { echo "ERRO: JDK não encontrado (precisa do JDK 17)."; exit 1; }
"$JAVA_HOME/bin/java" -version 2>&1 | head -1
export JAVA_HOME PATH="$JAVA_HOME/bin:$PATH"
W="$HOME/.godot-build"; mkdir -p "$W"
GODOT="$W/Godot.app/Contents/MacOS/Godot"
if [ ! -x "$GODOT" ]; then
  GA=$([ "$(uname -m)" = "arm64" ] && echo arm64 || echo x86_64)
  curl -fL -o "$W/godot.zip" "https://github.com/godotengine/godot/releases/download/${GV}-stable/Godot_v${GV}-stable_macos.${GA}.zip"
  (cd "$W" && unzip -q -o godot.zip)
  [ -x "$GODOT" ] || { APP="$(ls -d "$W"/*.app | head -1)"; [ -n "$APP" ] && [ "$APP" != "$W/Godot.app" ] && mv "$APP" "$W/Godot.app"; }
fi
TPL="$HOME/Library/Application Support/Godot/export_templates/${GV}.stable"
if [ ! -f "$TPL/android_debug.apk" ]; then
  curl -fL -o "$W/tpl.tpz" "https://github.com/godotengine/godot/releases/download/${GV}-stable/Godot_v${GV}-stable_export_templates.tpz"
  mkdir -p "$TPL" && (cd "$W" && rm -rf templates && unzip -q -o tpl.tpz && cp -R templates/* "$TPL/")
fi
KS="$W/debug.keystore"
[ -f "$KS" ] || keytool -genkeypair -v -keystore "$KS" -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
# o nome do arquivo de ajustes do editor mudou entre versões da Godot: grava nos dois
for ES in "$HOME/Library/Application Support/Godot/editor_settings-4.tres" "$HOME/Library/Application Support/Godot/editor_settings-${GV}.tres"; do
  if ! grep -q android_sdk_path "$ES" 2>/dev/null; then
    mkdir -p "$(dirname "$ES")"
    [ -f "$ES" ] || printf '[gd_resource type="EditorSettings" format=3]\n\n[resource]\n' > "$ES"
    printf 'export/android/android_sdk_path = "%s"\nexport/android/java_sdk_path = "%s"\n' "$SDK" "$JAVA_HOME" >> "$ES"
  fi
done
export GODOT_ANDROID_KEYSTORE_DEBUG_PATH="$KS" GODOT_ANDROID_KEYSTORE_DEBUG_USER=androiddebugkey GODOT_ANDROID_KEYSTORE_DEBUG_PASSWORD=android
mkdir -p build
"$GODOT" --headless --path . --import || true
"$GODOT" --headless --path . --export-debug "Android" build/CircuitoFantasmaCorrida.apk
ls -la build/CircuitoFantasmaCorrida.apk && echo "APK pronto: $(pwd)/build/CircuitoFantasmaCorrida.apk"
