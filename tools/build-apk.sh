#!/usr/bin/env bash
# ADDED: builds the debug APK (x86_64, the emulator's ABI) and installs it on the running emulator.
#   bash tools/build-apk.sh [--no-install]
# Windows: the native (CMake/ninja) build of a React Native 0.8x app writes object paths longer than 260
# characters under a normal checkout path ("Filename longer than 260 characters"). A subst drive does not
# help: Node resolves it back to the real path and the codegen tasks then see two roots. So on Windows
# the app is mirrored to a short real folder (QA_BUILD_DIR, default %USERPROFILE%\rnb) and built there;
# the APK is copied back to MyCopilotApp/android/app/build/outputs/apk/debug/.
set -euo pipefail
cd "$(dirname "$0")/.."
HERE="$(pwd)"
APP=MyCopilotApp
OUT="$HERE/$APP/android/app/build/outputs/apk/debug"
if [[ "${OS:-}" == "Windows_NT" ]]; then
  B="$(cygpath -w "${QA_BUILD_DIR:-$USERPROFILE/rnb}")"
  SRC="$(cygpath -w "$HERE/$APP")"
  DST="$B\\$APP"
  # robocopy from PowerShell (Git Bash mangles its /switches); exit codes 0-7 are success.
  powershell -NoProfile -Command "robocopy '$SRC' '$DST' /MIR /MT:16 /NFL /NDL /NJH /NJS /NP /XD '$SRC\\android\\build' '$SRC\\android\\app\\build' '$SRC\\android\\app\\.cxx' '$SRC\\android\\.gradle'; if (\$LASTEXITCODE -ge 8) { exit 1 } else { exit 0 }"
  # Native build output carries absolute paths (autolinking, CMake): never reuse what was built elsewhere.
  M="$(cygpath -u "$B")/$APP"
  rm -rf "$M/android/build" "$M/android/app/build" "$M/android/app/.cxx"
  find "$M/node_modules" -maxdepth 4 -type d \( -path '*/android/build' -o -path '*/android/.cxx' \) -prune -exec rm -rf {} + 2>/dev/null || true
  (cd "$(cygpath -u "$B")/$APP/android" && ./gradlew assembleDebug --no-daemon -PreactNativeArchitectures=x86_64)
  mkdir -p "$OUT"
  cp "$(cygpath -u "$B")/$APP/android/app/build/outputs/apk/debug/app-debug.apk" "$OUT/"
else
  (cd "$APP/android" && ./gradlew assembleDebug --no-daemon -PreactNativeArchitectures=x86_64)
fi
ls -la "$OUT/app-debug.apk"
if [ "${1:-}" != "--no-install" ]; then adb install -r "$OUT/app-debug.apk"; fi
