#!/usr/bin/env bash
# Tela estreita (360 dp) e letra do sistema aumentada: o caso mais apertado. A navegação (gestos ou
# três botões) muda o espaço reservado no rodapé; espera o sistema aplicar antes de abrir o app.
adb shell cmd overlay enable-exclusive --category "com.android.internal.systemui.navbar.${NAVEGACAO:-threebutton}"
adb shell wm density 480
adb shell settings put system font_scale 1.15
sleep 15
adb install app.apk
mkdir -p telas
maestro test --test-output-dir telas/maestro apps/app/.maestro/telas.yml
codigo=$?
adb exec-out screencap -p > telas/final.png
adb shell dumpsys activity services com.williambento.gymapp > telas/servicos.txt
adb logcat -d -t 3000 > telas/logcat.txt
exit $codigo
