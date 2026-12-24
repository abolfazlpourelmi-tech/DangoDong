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
  if grep -q 'ad_opened video' events; then
    for frame in 1 2 3 4 5 6 7; do
      sleep 4
      adb exec-out screencap -p > "evidence/video-$frame.png"
      adb shell dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity' | head -2 || true
      adb shell dumpsys media.metrics | grep -Ei 'video/(avc|mp4v|hevc)|frames.rendered|framesRendered|frames.rendered' | grep -Eo 'video/[a-z0-9]+|frames[.]?[rR]endered[^, ]{1,15}' | head -5 || true
    done
    adb logcat -d | grep -Eo 'net::ERR_[A-Z_]+|Cleartext HTTP traffic|SSLHandshakeException|UnknownHostException|[a-zA-Z0-9.]+Exception: .{0,55}|No video formats found|MediaCodecVideoRenderer error' | sed -E 's#(https?://|eyJ|[a-zA-Z0-9]{24,}).*#[redacted]#g' | sort | uniq -c | head -20 || true
    adb logcat -d --pid="$(adb shell pidof "$pkg" | tr -d '\r')" | grep -Ei 'chromium|WebView|tapsell|ERR_|exception|127[.]0[.]0[.]1|localhost' | grep -Eo 'net::ERR_[A-Z_]+|[a-zA-Z]+Exception|[a-zA-Z]+Error|https?://[a-zA-Z0-9.-]{1,60}|[A-Za-z]+Player|[A-Za-z]+Codec|[A-Za-z]+Activity' | sort | uniq -c | head -55 || true
    adb shell dumpsys window windows | grep -E 'mCurrentFocus' | head -1 || true
    if adb shell dumpsys activity activities | grep -E '(topResumedActivity|mResumedActivity).*TapsellAdActivity' >/dev/null; then
      adb shell input keyevent KEYCODE_BACK
      sleep 2
    fi
    adb exec-out screencap -p > evidence/return.png
    adb logcat -d -v brief ReactNativeJS:V '*:S' | grep -o 'CHECK55 .*' > events || true
    break
  fi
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
test -s evidence/video-5.png
grep -q 'ad_closed video' events
adb shell dumpsys activity activities | grep -E '(topResumedActivity|mResumedActivity).*com.dong.mobile/.MainActivity'
python3 - <<'PYCODE'
import pathlib,struct,zlib
frames = list(pathlib.Path("evidence").glob("video-*.png"))
sizes=[f.stat().st_size for f in frames]
print('Frame byte counts', sizes)
assert max(sizes)>45000, 'Suspected empty ad. Require visual verification'
PYCODE
test "$(grep -c 'ad_opened video' events)" = 1
test "$(grep -c 'ad_cta' events || true)" = 0
echo 'PASS: cards, settlement exclusion, saved expense and SDK video open'
