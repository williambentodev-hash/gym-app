#!/usr/bin/env bash
# Barra de três botões: é a que mais ocupa espaço no rodapé.
adb shell cmd overlay enable com.android.internal.systemui.navbar.threebutton
adb install app.apk
mkdir -p telas
maestro test --test-output-dir telas/maestro apps/app/.maestro/telas.yml
codigo=$?
adb exec-out screencap -p > telas/final.png
adb logcat -d -t 3000 > telas/logcat.txt
exit $codigo
