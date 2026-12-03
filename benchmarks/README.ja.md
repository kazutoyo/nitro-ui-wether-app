# Release ビルドの計測

[English](README.md) | 日本語

比較対象は [reflex-native-app-demo](https://github.com/kazutoyo/reflex-native-app-demo/tree/e5d9595d9db112dc30948b96b84015e440f19baf) の SwiftUI・Jetpack Compose 版です。端末はプラットフォームごとに同一の simlock リースを使い、位置情報を拒否した状態で計測します。[シェーダー追加後の起動時間](STARTUP-TGFX.ja.md)と[追加前の比較結果](RESULTS.ja.md)を参照できます。

## iOS

SwiftUI 版と Nitro UI 版の Release アプリを、借用した同じ iOS シミュレータにインストールします。両アプリで位置情報を拒否します。XCTest は拒否画面の表示を確認し、プロセスを終了してからの起動を各10回測定します。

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

simlock のリースに `SIMLOCK_IOS_DEVICE_SET` が含まれる場合は、Xcode 27 の `-DVTSimulatorSetLocation` をリースの値に設定します。起動指標は `XCTApplicationLaunchMetric(waitUntilResponsive: true)` です。

実機では「設定 → デベロッパ」で UI オートメーションを有効にし、端末のロックを解除します。同じ端末向けに署名した両アプリの Release ビルドを simlock でインストールします。計測用の Xcode プロジェクトも同じ端末向けに署名し、上記の起動テストを `-destination "platform=iOS,id=$device"` で実行します。位置情報の初回確認が表示された場合、XCTest は計測前に拒否し、拒否画面が表示されたことを確認します。

## Android

比較用に用意した Compose 版のチェックアウトに [compose-r8.patch](compose-r8.patch) を適用します。ABI を arm64 に絞り、Nitro UI 版と同様に R8 とリソース縮小を有効にします。Compose 版の Release APK をテスト用の鍵で署名し、両方の APK をスクリプトへ渡すと、同じ端末で各10回を交互に計測します。ローカルでは `$device` に simlock のリースが返した `device.address` を設定します。

```sh
ANDROID_SERIAL="$device" benchmarks/android-startup.sh "$lease" /path/to/compose-release-signed.apk \
  /path/to/nitro-ui-release.apk > /tmp/weather-android.csv
```

起動時間は force-stop 後の `am start -W` の `TotalTime`、メモリは起動完了の2秒後の `dumpsys meminfo` の TOTAL PSS です。アプリサイズは署名済み APK のファイルサイズを使います。

## 試行データ

iOS の測定値は `xcrun xcresulttool get test-results metrics --path /tmp/weather-benchmark.xcresult` で取得できます。アプリサイズはシミュレータ用 `.app` 内の通常ファイルのバイト数を合計します。
