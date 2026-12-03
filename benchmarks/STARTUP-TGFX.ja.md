# Nitro UI とネイティブ版のコールド起動比較

[English](STARTUP-TGFX.md) | 日本語

2026年12月3日に、天気シェーダー追加後の Nitro UI 0.3.0（`nitro-ui-tgfx@0.4.0`）と、[元の SwiftUI・Jetpack Compose 版](https://github.com/kazutoyo/reflex-native-app-demo/tree/e5d9595d9db112dc30948b96b84015e440f19baf) の Release ビルドを比較しました。

## 起動時間の中央値

| 計測環境 | ネイティブ版 | Nitro UI | Nitro UI の差 |
| --- | ---: | ---: | ---: |
| iPhone 15 Pro 実機（再計測） | SwiftUI 262.2 ms | 250.3 ms | 4.5%短い |
| Pixel 7 実機 | Compose 150 ms | 121.5 ms | 19%短い |
| iPhone 17 シミュレータ | SwiftUI 2,612 ms | 2,545 ms | 2.5%短い |
| Pixel 9 エミュレータ | Compose 977 ms | 1,191 ms | 21.9%長い |

iPhone 15 Pro の再計測では SwiftUI で8件、Nitro UI で7件の値を取得できました。Pixel 7 では Nitro UI の初回が 2,371 ms、残り9回が 114〜131 ms でした。

## 共通の計測条件

各環境で両アプリに同じ端末を使いました。位置情報を拒否し、アプリのプロセスを終了した状態から1計測につき各アプリを10回起動しました。端末の再起動や OS のキャッシュ消去は行っていません。この条件では天気の取得や背景シェーダーの描画は実行されません。iOS と Android では起動指標が異なるため、差は同じ行のアプリ間で比較します。

## iOS

### iPhone 15 Pro 実機

iOS 27.2.1 で、操作可能な初回フレームまでを XCTest の `XCTApplicationLaunchMetric(waitUntilResponsive: true)` で測りました。どちらの回も、Nitro UI、SwiftUI の順で各10回を起動しました。再計測では、計測を停止してからアプリを終了するようテストを変更しました。

| 計測 | SwiftUI 中央値 | Nitro UI 中央値 |
| --- | ---: | ---: |
| 初回 | 246.0 ms（5件） | 229.8 ms（4件） |
| 再計測 | 262.2 ms（8件） | 250.3 ms（7件） |

再計測の中央値では Nitro UI が 11.9 ms（4.5%）短く、範囲は SwiftUI が 248.1〜307.7 ms、Nitro UI が 243.8〜295.7 ms でした。XCTest が値を返した試行を集計し、値のなかった試行は CSV に空欄で残しています。試行の欠測があるため、この差は参考値です。 [iPhone 15 Pro の試行データ](results/ios-startup-tgfx-iphone15-pro.csv)

### iPhone 17 シミュレータ

Apple M2 Max 搭載 Mac の iPhone 17 シミュレータ（iOS 27.2）で、操作可能な初回フレームまでを XCTest の `XCTApplicationLaunchMetric(waitUntilResponsive: true)` で測りました。Nitro UI、SwiftUI の順で各10回を測定しました。

| アプリ | 中央値 | 最小〜最大 |
| --- | ---: | ---: |
| SwiftUI | 2,612 ms | 2,536〜2,748 ms |
| Nitro UI | 2,545 ms | 2,273〜3,268 ms |

この計測では Nitro UI の中央値が約66 ms（2.5%）短く、試行間のばらつきは SwiftUI より大きくなりました。 [iOS の試行データ](results/ios-startup-tgfx.csv)

## Android

Pixel 7 実機と、同じ Mac 上の Pixel 9 エミュレータで測定しました。どちらも Android 16（API 36）です。両アプリの arm64 Release APK で R8 とリソース縮小を有効にしました。起動時間は `am start -W` の `TotalTime`、PSS は初回表示の2秒後に取得しました。各端末で両アプリを交互に起動し、試行ごとに起動順を入れ替えました。

### Pixel 7 実機

| アプリ | 起動中央値 | 最小〜最大 | PSS 中央値 |
| --- | ---: | ---: | ---: |
| Jetpack Compose | 150 ms | 130〜163 ms | 64.48 MiB |
| Nitro UI | 121.5 ms | 114〜2,371 ms | 117.15 MiB |

Nitro UI の起動中央値は 28.5 ms（19%）短く、PSS は約82%大きくなりました。Nitro UI は1回目が 2,371 ms、残り9回は 114〜131 ms でした。表には有効な10回すべてを含めています。計測をやり直す前に、Android がコールド起動を確認できず `TotalTime` を返さなかった試行が1回ありました。 [Pixel 7 の試行データ](results/android-startup-tgfx-pixel7.csv)

### Pixel 9 エミュレータ

| アプリ | 起動中央値 | 最小〜最大 | PSS 中央値 |
| --- | ---: | ---: | ---: |
| Jetpack Compose | 977 ms | 161〜2,891 ms | 26.63 MiB |
| Nitro UI | 1,191 ms | 178〜14,583 ms | 60.54 MiB |

エミュレータでは試行間のばらつきが大きく、Nitro UI の最大値は約14.6秒でした。全試行を集計に含めています。 [Pixel 9 の試行データ](results/android-startup-tgfx-pixel9-emulator.csv)

[計測手順](README.ja.md)と[シェーダー追加前の比較結果](RESULTS.ja.md)も参照できます。
