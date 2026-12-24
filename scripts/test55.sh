set -eu
pkg=com.dong.mobile
adb shell wm size 1080x2340
adb shell wm density 360
adb shell settings put system screen_off_timeout 600000
adb install -r -t android/app/build/outputs/apk/release/app-release.apk
adb shell dumpsys package "$pkg" | grep 'versionCode=55 '
adb logcat -G 16M
adb logcat -c
adb shell am start -W -n "$pkg/.MainActivity" | grep 'Status: ok'
mkdir -p evidence
for attempt in $(seq 1 36); do
  sleep 3
  adb logcat -d -v brief ReactNativeJS:V '*:S' | grep -o 'CHECK55 .*' > events || true
  if ! adb shell pidof "$pkg" > /dev/null; then echo 'Process ended'; break; fi
  scene=$(awk '/CHECK55 scene/ {s=$3}END{print s}' events)
  if [ -n "$scene" ] && [ ! -f "evidence/$scene.png" ]; then
    if grep -q "ad_visible $scene" events || [ "$scene" = settlement ] || grep -q 'ad_opened video' events; then
      adb exec-out screencap -p > "evidence/$scene.png"
      adb shell uiautomator dump /sdcard/page.xml >/dev/null || true
      adb exec-out cat /sdcard/page.xml > "evidence/$scene.xml" || true
    fi
  fi
  if grep -q 'ad_opened video' events && [ ! -f evidence/player.png ]; then
    sleep 3
    adb exec-out screencap -p > evidence/player.png
    adb shell dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity' | head -2 || true
  fi
  if grep -q 'CHECK55 show-start' events && [ ! -f evidence/after.png ]; then
    adb exec-out screencap -p > evidence/after.png
  fi
  if grep -q 'ad_closed video' events && [ -f evidence/player.png ]; then break; fi
done
cat events | cut -c1-160 | head -100
adb logcat -d -b crash | grep -E 'AndroidRuntime.*(Error|Exception|Caused by)' | head -8 || true
adb logcat -d | grep -Ei 'tapsell.*(failed|network error|exception|unknownhost|denied|timeout|initialize|no ad)' | sed -E 's#(https?://|eyJ|[a-zA-Z0-9]{24,}).*#[redacted]#g' | head -15 | cut -c1-160 || true
adb shell pidof "$pkg"
for slot in groups home expenses; do
  grep -q "ad_visible $slot" events
  echo checking-$slot
  grep -q 'تبلیغ،' "evidence/$slot.xml"
done
! grep -q 'تبلیغ،' evidence/settlement.xml || exit 1
test -s evidence/settlement.xml
grep -q 'expense_added' events
grep -q 'ad_opened video' events
test -s evidence/player.png
test "$(grep -c 'ad_opened video' events)" = 1
test "$(grep -c 'ad_cta' events || true)" = 0
echo 'PASS: cards, settlement exclusion, saved expense and SDK video open'
