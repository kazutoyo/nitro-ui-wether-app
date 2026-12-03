# Nitro Weather

English | [日本語](README.ja.md)

A weather app for iOS and Android built with Nitro UI. It uses the same weather and city-search flows as [reflex-expo-app](https://github.com/kazutoyo/reflex-expo-app) and [reflex-native-app-demo](https://github.com/kazutoyo/reflex-native-app-demo), with animated weather backgrounds rendered using TGFX.

- Three tabs cover current-location weather, city search, and favorites.
- City details show a seven-day forecast and can open from a link such as `nitroweather://cities/1850147`.
- Forecasts and city search use Open-Meteo without an API key. The app follows the device language in English and Japanese. [Open-Meteo](https://open-meteo.com/)

[![Sunny, rainy, and snowy forecasts in Nitro Weather](docs/weather-preview.jpg)](docs/weather-shaders.mp4)

[Watch the English iOS simulator recording](docs/weather-shaders.mp4) featuring sun, clouds, fog, rain, snow, and thunderstorms.

## Overview

| Reflex pattern | In this app |
| --- | --- |
| Actions in, state out | The UI sends actions to a screen. Its `update` function computes the next state from incoming messages. |
| Injected dependencies | Screen logic receives API, location, favorites, and navigation dependencies through `Deps`. |
| Shared behavior tests | A TypeScript adapter runs the 21 tests from the native demo against the Nitro UI screen logic using saved Open-Meteo responses. |
| Platform integration | Nitro UI owns the tabs and stacks. An app-local Nitro Module uses Core Location and UserDefaults on iOS, and LocationManager and SharedPreferences on Android. |

The TypeScript screen logic was ported from [reflex-expo-app](https://github.com/kazutoyo/reflex-expo-app/tree/05ada2c6c84b277d75000f9cd7022c1b2304a185). Nitro UI schedules a per-frame time uniform for the TGFX shader while the forecast screen is in focus. These uniform updates do not rerender the React tree.

## Structure

```text
src/core/               Screen state, actions, routes, and Open-Meteo client
src/ui/                 Forecast components, translations, and shader
Modules/WeatherDevice/  Native location and favorites implementations
ios/                    Xcode project
android/                Android Gradle project
tests/                  Behavior-test adapter and fixtures
benchmarks/             Startup measurements, raw CSVs, and reproduction steps
docs/                   Screenshots and demo recording
```

## Running

Use an Apple silicon Mac with Bun. For iOS, install Xcode 27. For Android, install a JDK, Android SDK 36, NDK 29.0.14206865, and CMake 3.22.1.

```sh
bun install --frozen-lockfile
bun run typecheck
bun run ios --build-only --release
bun run android --build-only --release --abi arm64-v8a
```

The iOS simulator build is written to `.nitro/build/Build/Products/Release-iphonesimulator/NitroUI.app`. The Android APK is written to `android/app/build/outputs/apk/release/`. Android builds use the sample debug key included in the Nitro UI scaffold.

### Shared behavior tests

```sh
git clone https://github.com/kazutoyo/reflex-native-app-demo.git ../reflex-native-app-demo
git -C ../reflex-native-app-demo checkout e5d9595d9db112dc30948b96b84015e440f19baf
bun run test ../reflex-native-app-demo
```

The tests run on the host using fixtures. The checkout above pins the test suite to the revision used for the comparison.

## Findings

Median cold startup times for the Release builds, measured on the same device within each row.

| Device | Native demo | Nitro UI |
| --- | ---: | ---: |
| iPhone 15 Pro | SwiftUI 262.2 ms | 250.3 ms |
| Pixel 7 | Jetpack Compose 150 ms | 121.5 ms |
| iPhone 17 simulator | SwiftUI 2,612 ms | 2,545 ms |
| Pixel 9 emulator | Jetpack Compose 977 ms | 1,191 ms |

Both apps were launched with location access denied, so network requests and shader rendering were outside the measurements. On the iPhone 15 Pro, XCTest returned values for 8 of 10 SwiftUI launches and 7 of 10 Nitro UI launches in the reported run. On the Pixel 7, one Nitro UI launch took 2.37 s. See the [benchmark report and raw data](benchmarks/STARTUP-TGFX.md), [reproduction steps](benchmarks/README.md), and [results before adding shaders](benchmarks/RESULTS.md).

## Compatibility

This sample pins Nitro UI to 0.3.0 and `nitro-ui-tgfx` to 0.4.0. TGFX 0.4.0 declares `^0.2.0` as its renderer peer range. The tab icons are distributed under the [included Apache 2.0 license](src/assets/icons/LICENSE).
