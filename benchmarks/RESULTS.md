# Nitro UI versus the native apps before adding shaders

English | [日本語](RESULTS.ja.md)

This comparison used Release builds of Nitro UI 0.3.0 and the [SwiftUI and Jetpack Compose apps from reflex-native-app-demo](https://github.com/kazutoyo/reflex-native-app-demo/tree/e5d9595d9db112dc30948b96b84015e440f19baf). Measurements were taken on December 2–3, 2026, on an Apple M2 Max Mac. Both apps used the same iPhone 17 simulator (iOS 27.2) or Pixel 9 emulator (Android API 36) on their respective platforms.

## Startup time and memory

Each value is the median of ten trials per app. Before each launch, the app process was terminated and location access was denied. This setup excludes time spent waiting for weather API and reverse-geocoding responses.

| Platform | Metric | Native app | Nitro UI |
| --- | --- | ---: | ---: |
| iOS | First responsive frame (XCTest) | 2,624 ms | 2,366 ms |
| Android | First display (`am start -W` TotalTime) | 1,243 ms | 1,723 ms |
| Android | PSS 2 seconds after first display | 27.67 MiB | 54.58 MiB |

On iOS, the range was 2,509–4,813 ms for SwiftUI and 2,292–3,369 ms for Nitro UI. Nitro UI's median startup time was 9.8% shorter in this run.

On Android, the range was 617–1,894 ms for Compose and 634–1,826 ms for Nitro UI. Nitro UI's median startup time was 38.6% longer and its median PSS was 97.3% higher. These results reflect the variation observed in the simulator and emulator trials.

## Build size

| Platform and format | Native app | Nitro UI |
| --- | ---: | ---: |
| iOS Simulator `.app` (arm64 + x86_64) | 2.13 MB | 45.49 MB |
| Android signed APK (arm64, R8 and resource shrinking enabled for both apps) | 2.31 MB | 28.52 MB |

The iOS figure sums the file sizes within the `.app` bundle. Nitro UI's runtime, Cronet, and Hermes native libraries accounted for most of the Android APK size. The Compose APK built with the upstream defaults was 45.47 MB. Those defaults disable R8 and resource shrinking and include multiple ABIs.

## Feature verification

All 21 shared behavior tests passed against the Nitro UI screen logic using saved Open-Meteo responses. The iOS and Android Release apps were also verified with the live API for current-location weather, city search, seven-day forecasts, opening city details by URL, and saving, restoring after relaunch, and removing favorites.

See the [benchmark procedure](README.md), [iOS trials](results/ios-startup.csv), [Android trials](results/android-startup.csv), and [build sizes in bytes](results/build-sizes.csv).
