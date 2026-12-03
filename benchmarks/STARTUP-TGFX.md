# Nitro UI versus native cold startup after adding weather shaders

English | [日本語](STARTUP-TGFX.ja.md)

On December 3, 2026, we compared Release builds of Nitro UI 0.3.0 with `nitro-ui-tgfx@0.4.0` against the [original SwiftUI and Jetpack Compose apps](https://github.com/kazutoyo/reflex-native-app-demo/tree/e5d9595d9db112dc30948b96b84015e440f19baf).

## Median startup time

| Environment | Native app | Nitro UI | Nitro UI difference |
| --- | ---: | ---: | ---: |
| iPhone 15 Pro (repeat run) | SwiftUI 262.2 ms | 250.3 ms | 4.5% shorter |
| Pixel 7 | Compose 150 ms | 121.5 ms | 19% shorter |
| iPhone 17 simulator | SwiftUI 2,612 ms | 2,545 ms | 2.5% shorter |
| Pixel 9 emulator | Compose 977 ms | 1,191 ms | 21.9% longer |

XCTest returned eight SwiftUI values and seven Nitro UI values in the repeat run on the iPhone 15 Pro. On the Pixel 7, the first Nitro UI trial took 2,371 ms and the remaining nine took 114–131 ms.

## Measurement conditions

Both apps ran on the same device within each environment. Each run attempted ten launches per app with location access denied and the app process terminated between trials. The operating system caches stayed in place and the devices stayed powered on. These conditions exclude weather fetches and background shader rendering. iOS and Android use different startup metrics, so compare apps within each row.

## iOS

### iPhone 15 Pro

On iOS 27.2.1, XCTest measured the time to the first responsive frame using `XCTApplicationLaunchMetric(waitUntilResponsive: true)`. Both runs attempted ten launches for Nitro UI, then ten for SwiftUI. For the repeat run, the test stopped measuring before terminating the app.

| Run | SwiftUI median | Nitro UI median |
| --- | ---: | ---: |
| Initial | 246.0 ms (5 values) | 229.8 ms (4 values) |
| Repeat | 262.2 ms (8 values) | 250.3 ms (7 values) |

The Nitro UI median was 11.9 ms (4.5%) shorter in the repeat run. SwiftUI ranged from 248.1 to 307.7 ms and Nitro UI from 243.8 to 295.7 ms. The medians use the timings returned by XCTest. Blank cells in the CSV mark trials with missing values, so treat the difference as indicative. [iPhone 15 Pro trial data](results/ios-startup-tgfx-iphone15-pro.csv)

### iPhone 17 simulator

On an Apple M2 Max Mac, XCTest measured the time to the first responsive frame in the iPhone 17 simulator (iOS 27.2) using `XCTApplicationLaunchMetric(waitUntilResponsive: true)`. The test measured ten Nitro UI launches, then ten SwiftUI launches.

| App | Median | Range |
| --- | ---: | ---: |
| SwiftUI | 2,612 ms | 2,536–2,748 ms |
| Nitro UI | 2,545 ms | 2,273–3,268 ms |

Nitro UI's median was about 66 ms (2.5%) shorter, with more variation between trials. [iPhone 17 trial data](results/ios-startup-tgfx.csv)

## Android

Measurements used a physical Pixel 7 and a Pixel 9 emulator on the same Mac, both running Android 16 (API 36). Both arm64 Release APKs used R8 and resource shrinking. Startup time is `TotalTime` from `am start -W`. PSS was sampled two seconds after first display. The test alternated between apps on each device and reversed the launch order for each successive pair.

### Pixel 7

| App | Median startup | Range | Median PSS |
| --- | ---: | ---: | ---: |
| Jetpack Compose | 150 ms | 130–163 ms | 64.48 MiB |
| Nitro UI | 121.5 ms | 114–2,371 ms | 117.15 MiB |

Nitro UI's median startup was 28.5 ms (19%) shorter and its median PSS was about 82% higher. Its first trial took 2,371 ms and the other nine took 114–131 ms. The table includes all ten valid trials. Before restarting the benchmark, one attempt returned no `TotalTime` because Android could not confirm a cold launch. [Pixel 7 trial data](results/android-startup-tgfx-pixel7.csv)

### Pixel 9 emulator

| App | Median startup | Range | Median PSS |
| --- | ---: | ---: | ---: |
| Jetpack Compose | 977 ms | 161–2,891 ms | 26.63 MiB |
| Nitro UI | 1,191 ms | 178–14,583 ms | 60.54 MiB |

Emulator timings varied widely across trials. The longest Nitro UI trial took about 14.6 seconds. The table includes every trial. [Pixel 9 trial data](results/android-startup-tgfx-pixel9-emulator.csv)

See the [benchmark procedure](README.md) and the [comparison before adding shaders](RESULTS.md).
