# Nitro UI とネイティブ版の比較

[English](RESULTS.md) | 日本語

Nitro UI 0.3.0 と [reflex-native-app-demo の SwiftUI・Jetpack Compose 版](https://github.com/kazutoyo/reflex-native-app-demo/tree/e5d9595d9db112dc30948b96b84015e440f19baf) を Release ビルドで比較しました。2026年12月2〜3日に Apple M2 Max の Mac 上で、iPhone 17（iOS 27.2）と Pixel 9（Android API 36）の同一シミュレータ・エミュレータをプラットフォームごとに使いました。

## 起動時間とメモリ

各アプリ10回の中央値です。アプリのプロセスを終了し、位置情報を拒否した状態から起動しました。この条件では天気 API や逆ジオコーディングの応答待ちが入りません。

| プラットフォーム | 指標 | 元のネイティブ版 | Nitro UI |
| --- | --- | ---: | ---: |
| iOS | 操作可能な初回フレーム（XCTest） | 2,624 ms | 2,366 ms |
| Android | 初回表示（`am start -W` の TotalTime） | 1,243 ms | 1,723 ms |
| Android | 初回表示の2秒後の PSS | 27.67 MiB | 54.58 MiB |

iOS の最小〜最大は SwiftUI が 2,509〜4,813 ms、Nitro UI が 2,292〜3,369 ms でした。この試行では Nitro UI の起動中央値が 9.8% 短くなりました。

Android の最小〜最大は Compose が 617〜1,894 ms、Nitro UI が 634〜1,826 ms でした。Nitro UI の起動中央値は 38.6% 長く、PSS の中央値は 97.3% 大きくなりました。起動試行ごとのばらつきと、シミュレータ・エミュレータ上の測定条件を踏まえて読んでください。

## ビルド成果物のサイズ

| プラットフォームと形式 | 元のネイティブ版 | Nitro UI |
| --- | ---: | ---: |
| iOS Simulator の `.app`（arm64 + x86_64） | 2.13 MB | 45.49 MB |
| Android の署名済み APK（arm64、両方とも R8・リソース縮小あり） | 2.31 MB | 28.52 MB |

iOS は `.app` 内のファイルサイズの合計です。Android の収録ファイルでは Nitro UI のランタイム、Cronet、Hermes VM のネイティブライブラリがサイズの大半を占めました。元リポジトリの既定設定で作った Compose APK は 45.47 MB でした。既定設定では R8・リソース縮小が無効で、複数の ABI を含みます。

## 機能確認

元リポジトリの共通テスト21件を、Nitro UI 版の画面ロジックと保存済みの Open-Meteo レスポンスで実行し、すべて通過しました。iOS と Android の Release アプリでは、実際の API を使った現在地の天気、都市検索、7日間予報、都市詳細への URL 遷移、お気に入りの保存、再起動後の復元、削除を確認しました。

[計測手順](README.ja.md)と [iOS の試行データ](results/ios-startup.csv)、[Android の試行データ](results/android-startup.csv)、[サイズのバイト数](results/build-sizes.csv)を保存しています。
