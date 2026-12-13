#!/usr/bin/env bash
# The e2e tests against the running emulator: the APKs built for the device, installed and set up
# over adb as the user sets them up, then `node --test` over e2e/*.e2e.mts.
#
#   e2e-android.sh [--prebuilt] [--only <name pattern>] [suite ...]
#
# --prebuilt skips the build. A suite is a file of e2e/ without `.e2e.mts`; none runs them all.
set -euo pipefail

cd "$(dirname "$0")"
dialer=io.github.frozik.smartdialer
dialer_apk=app/build/outputs/apk/e2e/app-e2e.apk
testline=io.github.frozik.smartdialer.testline
testline_apk=testline/build/outputs/apk/debug/testline-debug.apk
testline_service="$testline/.TestlineConnectionService"
probe=io.github.frozik.smartdialer.probe
probe_apk=probe/build/outputs/apk/debug/probe-debug.apk
artifacts=e2e-artifacts

# Only an emulator: a phone plugged in for something else is never installed on or called from.
if [[ -z "${ANDROID_SERIAL:-}" ]]; then
  ANDROID_SERIAL=$(adb devices | awk '$1 ~ /^emulator-/ && $2 == "device" { print $1; exit }')
fi
export ANDROID_SERIAL
if [[ "$ANDROID_SERIAL" != emulator-* || "$(adb get-state 2>/dev/null)" != device ]]; then
  echo "No emulator: start one first (a real phone is never used)." >&2
  exit 1
fi

prebuilt=false
only=()
suites=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --prebuilt) prebuilt=true ;;
    --only)
      only=(--test-name-pattern "$2")
      shift
      ;;
    *) suites+=("e2e/$1.e2e.mts") ;;
  esac
  shift
done
if [[ ${#suites[@]} -eq 0 ]]; then
  suites=(e2e/*.e2e.mts)
fi

if [[ "$prebuilt" == false ]]; then
  ./gradlew --max-workers=2 :app:assembleE2e :testline:assembleDebug :probe:assembleDebug
fi

# The dialer with its command channel, holding the dialer role as the user gives it.
adb uninstall "$dialer" >/dev/null 2>&1 || true
adb install -r "$dialer_apk"
# A freshly booted emulator's role controller can time out on the first request: asked again
# until the dialer holds the role.
for attempt in 1 2 3 4 5; do
  adb shell cmd role add-role-holder android.app.role.DIALER "$dialer" || true
  if grep -qx "$dialer" <<<"$(adb shell cmd role get-role-holders android.app.role.DIALER)"; then
    break
  fi
  if [[ $attempt -eq 5 ]]; then
    echo "The dialer did not get the dialer role." >&2
    exit 1
  fi
done
# As the user allows on the first start: no battery limits, so the first start asks nothing more.
adb shell dumpsys deviceidle whitelist "+$dialer" >/dev/null

# The test line, its account registered (and enabled) as a SIM the way only the shell can.
adb uninstall "$testline" >/dev/null 2>&1 || true
adb install -r "$testline_apk"
adb shell telecom register-sim-phone-account "$testline_service" testline 0 Testline +31850000000

adb uninstall "$probe" >/dev/null 2>&1 || true
adb install -r "$probe_apk"
adb shell appops set "$probe" MANAGE_ONGOING_CALLS allow
for permission in READ_CALL_LOG READ_CONTACTS READ_PHONE_STATE; do
  adb shell pm grant "$probe" "android.permission.$permission"
done

# The flows are written for the stand the dialer is built on, a 411x914 dp phone (Medium Phone), and
# run on that screen whatever the emulator: CI's default one is 320x640 dp, where a menu's lower
# items and a card's actions sit below the fold.
adb shell wm size 1080x2400
adb shell wm density 420
restore() {
  adb shell wm size reset
  adb shell wm density reset
  adb shell cmd audio clear-hardening >/dev/null 2>&1 || true
}
trap restore EXIT

# Android 17 silences sound an app plays from where it may not; throwing instead makes a test that
# plays from the wrong place fail where it does it. Older images have no such switch.
if grep -q set-hardening <<<"$(adb shell cmd audio 2>&1)"; then
  adb shell cmd audio set-hardening throw
fi

# No call left over from an earlier run: Telecom keeps a call whose dialer was reinstalled under it.
telecom_calls() { adb shell dumpsys telecom | sed -n '/^  mCalls:/,/^  mCallAudioManager/p' | grep -c "Call id" || true; }
for _ in 1 2 3 4 5; do
  [[ "$(telecom_calls)" == 0 ]] && break
  adb shell input keyevent KEYCODE_ENDCALL
  adb shell am broadcast -n "$testline/.TestlineCommands" -a "$testline.END" --es cause remote >/dev/null
  sleep 1
done

rm -rf "$artifacts"
node --test --test-concurrency=1 ${only[@]+"${only[@]}"} "${suites[@]}"

if grep -q "AudioHardening.*$dialer" <<<"$(adb shell dumpsys audio)"; then
  echo "The dialer played sound from where Android 17 does not allow it (dumpsys audio, AudioHardening)." >&2
  exit 1
fi
