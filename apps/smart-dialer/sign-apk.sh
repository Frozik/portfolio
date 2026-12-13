#!/usr/bin/env bash
# Signs a built Smart Dialer APK with Calls Filter's release key. Calls Filter shares its rules only
# with an app signed with the same key, so the dialer on a phone where Calls Filter is installed
# from its release build must carry that key too. Without the key the APK keeps its own signature.
#
#   sign-apk.sh [apk]
#
# The key: $CALLS_FILTER_KEYSTORE, else ~/calls-filter-release.keystore. Its password:
# $CALLS_FILTER_KEYSTORE_PASSWORD, else the macOS Keychain item «calls-filter-keystore».
set -euo pipefail
cd "$(dirname "$0")"
apk="${1:-app/build/outputs/apk/debug/app-debug.apk}"
keystore="${CALLS_FILTER_KEYSTORE:-$HOME/calls-filter-release.keystore}"
alias_name=calls-filter
if [[ ! -f "$keystore" ]]; then
  echo "No release key at $keystore: the APK keeps its own signature."
  exit 0
fi
if [[ -z "${CALLS_FILTER_KEYSTORE_PASSWORD:-}" ]]; then
  if ! CALLS_FILTER_KEYSTORE_PASSWORD="$(security find-generic-password -a "$USER" -s calls-filter-keystore -w 2>/dev/null)"; then
    echo "Set CALLS_FILTER_KEYSTORE_PASSWORD or add the Keychain item «calls-filter-keystore»." >&2
    exit 1
  fi
fi
export CALLS_FILTER_KEYSTORE_PASSWORD
build_tools="$(find "${ANDROID_HOME:?ANDROID_HOME is not set}/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)"
"$build_tools/apksigner" sign \
  --ks "$keystore" \
  --ks-key-alias "$alias_name" \
  --ks-pass env:CALLS_FILTER_KEYSTORE_PASSWORD \
  "$apk"
"$build_tools/apksigner" verify --print-certs "$apk" | grep 'SHA-256 digest'
