#!/bin/bash
# The emulator is running. The app hosts a game for two players on this computer, then joins a game that this computer hosts.
set -e
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
APP=com.bobsquiznight.game
start() {
  adb shell pm clear $APP >/dev/null; adb shell am start -W -n $APP/.MainActivity; sleep 8
  PID=$(adb shell pidof $APP | tr -d '\r'); adb forward tcp:9333 localabstract:webview_devtools_remote_$PID
}
start; adb forward tcp:47800 tcp:47800; adb forward tcp:47801 tcp:47801
node test/webview.mjs 9333 "$(node test/smoke.mjs script-host)"; sleep 3
curl -sf http://127.0.0.1:47801/ | grep -q "Κουίζ" && echo "OK: the guest page is served"
node test/smoke.mjs guests 47800
adb exec-out screencap -p > final.png
adb forward --remove tcp:47800; start
node test/smoke.mjs host 47900 & H=$!
sleep 1; node test/webview.mjs 9333 "$(node test/smoke.mjs script-join ws://10.0.2.2:47900)"
wait $H
