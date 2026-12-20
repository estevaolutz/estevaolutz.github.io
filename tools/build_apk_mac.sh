#!/bin/bash
# Gera o APK de teste do Patrulha Neon no Mac (Godot 4.8 + Android SDK já instalado).
# Uso: cd <pasta do projeto> && bash tools/build_apk_mac.sh
set -e
cd "$(dirname "$0")/.."
GV=4.8
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
[ -d "$SDK" ] || { echo "Android SDK não encontrado em $SDK — defina ANDROID_HOME"; exit 1; }
JAVA_HOME="${JAVA_HOME:-$(/usr/libexec/java_home -v 17 2>/dev/null || /usr/libexec/java_home 2>/dev/null)}"
[ -n "$JAVA_HOME" ] || { echo "JDK não encontrado (precisa do JDK 17)"; exit 1; }
export JAVA_HOME
W="$HOME/.godot-build"; mkdir -p "$W"
GODOT="$W/Godot.app/Contents/MacOS/Godot"
if [ ! -x "$GODOT" ]; then
  curl -L -o "$W/godot.zip" "https://github.com/godotengine/godot/releases/download/${GV}-stable/Godot_v${GV}-stable_macos.universal.zip"
  (cd "$W" && unzip -q -o godot.zip)
fi
TPL="$HOME/Library/Application Support/Godot/export_templates/${GV}.stable"
if [ ! -f "$TPL/android_debug.apk" ]; then
  curl -L -o "$W/tpl.tpz" "https://github.com/godotengine/godot/releases/download/${GV}-stable/Godot_v${GV}-stable_export_templates.tpz"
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
"$GODOT" --headless --path . --export-debug "Android" build/PatrulhaNeon.apk
ls -la build/PatrulhaNeon.apk && echo "APK pronto: $(pwd)/build/PatrulhaNeon.apk"
