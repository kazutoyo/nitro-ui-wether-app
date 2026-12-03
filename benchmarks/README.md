# Benchmarking Release builds

English | [日本語](README.ja.md)

The baseline is the SwiftUI and Jetpack Compose apps from [reflex-native-app-demo](https://github.com/kazutoyo/reflex-native-app-demo/tree/e5d9595d9db112dc30948b96b84015e440f19baf). Use the same simlock device lease for both apps on each platform and deny location access before measuring. See the [startup results after adding shaders](STARTUP-TGFX.md) and the [earlier comparison](RESULTS.md).

## iOS

Install both Release apps on the same leased iOS simulator. Deny location access for both apps. XCTest checks for the location-denied screen, then measures ten launches per app after terminating the process between trials.

```sh
simlock simctl privacy "$device" revoke location dev.kazutoyo.reflexweather
simlock simctl privacy "$device" revoke location dev.kazutoyo.nitroweather
xcodegen generate --spec benchmarks/ios/project.yml
xcodebuild -project benchmarks/ios/WeatherBenchmark.xcodeproj \
  -scheme WeatherBenchmark -destination "platform=iOS Simulator,id=$device" \
  -parallel-testing-enabled NO -resultBundlePath /tmp/weather-benchmark.xcresult \
  -only-testing:WeatherBenchmark/WeatherBenchmark/testSwiftUILaunch \
  -only-testing:WeatherBenchmark/WeatherBenchmark/testNitroUILaunch test
```

If the simlock lease includes `SIMLOCK_IOS_DEVICE_SET`, pass that value to Xcode 27 with `-DVTSimulatorSetLocation`. The startup metric is `XCTApplicationLaunchMetric(waitUntilResponsive: true)`.

On a physical device, enable UI Automation under Settings → Developer and unlock the device. Use simlock to install the two Release builds signed for that device. Sign the benchmark Xcode project for the same device and run the launch tests above with `-destination "platform=iOS,id=$device"`. If a location prompt appears on first launch, XCTest denies the request and verifies the location-denied screen before measuring.

## Android

Apply [compose-r8.patch](compose-r8.patch) to the Compose baseline checkout. Build for arm64 with R8 and resource shrinking enabled to match the Nitro UI build. Sign the Compose Release APK with a test key and pass both APKs to the script. It alternates the two apps for ten trials each on the same device. For a local run, set `$device` to the `device.address` from the simlock lease.

```sh
ANDROID_SERIAL="$device" benchmarks/android-startup.sh "$lease" /path/to/compose-release-signed.apk \
  /path/to/nitro-ui-release.apk > /tmp/weather-android.csv
```

Startup time is `TotalTime` from `am start -W` after a force-stop. Memory is TOTAL PSS from `dumpsys meminfo`, sampled two seconds after startup. Android build size is the size of the signed APK.

## Raw data

Export iOS measurements with `xcrun xcresulttool get test-results metrics --path /tmp/weather-benchmark.xcresult`. The iOS build size is the sum of the sizes of regular files in the simulator `.app` bundle.
