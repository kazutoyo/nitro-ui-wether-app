#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 3 ]]; then
  echo "Usage: $0 <lease-id> <signed-compose.apk> <nitro-ui.apk>" >&2
  exit 2
fi

lease=$1
compose_apk=$2
nitro_apk=$3
compose=dev.kazutoyo.reflexweather
nitro=dev.kazutoyo.nitroweather
run() { simlock adb --lease "$lease" "$@"; }

run install --no-streaming -r "$compose_apk" >&2
run install --no-streaming -r "$nitro_apk" >&2
for app in "$compose" "$nitro"; do
  for permission in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION; do
    run shell pm revoke "$app" "android.permission.$permission"
    run shell pm set-permission-flags "$app" "android.permission.$permission" user-set user-fixed
  done
done

launch() {
  local app=$1 activity
  case "$app" in
    "$compose") activity=weather.app.MainActivity ;;
    "$nitro") activity=.MainActivity ;;
    *) return 1 ;;
  esac
  run shell am force-stop "$app"
  run shell am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$app/$activity"
}

measure() {
  local app=$1 sample=$2 launch_output start_ms pss
  launch_output=$(launch "$app")
  if [[ $launch_output != *"Status: ok"* || $launch_output != *"LaunchState: COLD"* ]]; then
    echo "$launch_output" >&2
    return 1
  fi
  start_ms=$(awk '/^TotalTime:/ { print $2 }' <<< "$launch_output")
  sleep 2
  pss=$(run shell dumpsys meminfo "$app" | awk '/TOTAL PSS:/ { print $3; exit }')
  if [[ ! $start_ms =~ ^[0-9]+$ || ! $pss =~ ^[0-9]+$ ]]; then
    echo "Missing launch or PSS measurement for $app" >&2
    return 1
  fi
  echo "$app,$sample,$start_ms,$pss"
}

for app in "$compose" "$nitro"; do
  launch "$app" >/dev/null
  run shell uiautomator dump /data/local/tmp/weather-benchmark.xml >/dev/null
  screen=$(run shell cat /data/local/tmp/weather-benchmark.xml)
  if [[ $screen != *"Location Access Is Off"* && $screen != *"位置情報が許可されていません"* ]]; then
    echo "The location-denied screen did not render for $app" >&2
    exit 1
  fi
done

echo 'app,trial,total_time_ms,total_pss_kib'
for ((trial=1; trial<=10; trial++)); do
  if ((trial % 2 == 1)); then
    measure "$compose" "$trial"
    measure "$nitro" "$trial"
  else
    measure "$nitro" "$trial"
    measure "$compose" "$trial"
  fi
done
