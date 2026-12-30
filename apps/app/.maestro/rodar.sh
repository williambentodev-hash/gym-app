#!/usr/bin/env bash
# Tela estreita (360 dp) e letra do sistema aumentada: o caso mais apertado. A navegação (gestos ou
# três botões) muda o espaço reservado no rodapé; espera o sistema aplicar antes de abrir o app.
adb shell cmd overlay enable-exclusive --category "com.android.internal.systemui.navbar.${NAVEGACAO:-threebutton}"
adb shell wm density 480
adb shell settings put system font_scale 1.15
adb shell settings put global hide_error_dialogs 1 # avisos do próprio emulador tapam a tela
# Reinicia: trocar navegação e densidade com o sistema ligado deixa a barra de botões com a cor errada.
sleep 5
adb reboot
adb wait-for-device
until [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ]; do sleep 2; done
sleep 20
adb shell input keyevent 82
adb install app.apk
mkdir -p telas
codigo=0
maestro test --test-output-dir telas/maestro apps/app/.maestro/telas.yml || codigo=1
adb exec-out screencap -p > telas/final-1.png
adb shell dumpsys window windows | grep -A45 'com.williambento.gymapp/' > telas/janela.txt

# Corrida com a tela apagada: 3 m por segundo para o norte, durante 90 s, fora da tomada.
adb shell dumpsys battery unplug
adb shell input keyevent KEYCODE_SLEEP
for i in $(seq 1 90); do
  adb emu geo fix -46.6570 "$(LC_ALL=C awk -v i="$i" 'BEGIN { printf "%.6f", -23.5870 + i * 0.000027 }')" > /dev/null
  [ "$i" = 45 ] && adb shell dumpsys power | grep -E "mWakefulness=" | tee telas/tela-apagada.txt
  sleep 1
done
adb shell dumpsys activity services com.williambento.gymapp > telas/servicos.txt
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
sleep 3
maestro test --test-output-dir telas/maestro2 apps/app/.maestro/depois.yml || codigo=1
adb exec-out screencap -p > telas/final-2.png
adb logcat -d -t 3000 > telas/logcat.txt
exit $codigo
