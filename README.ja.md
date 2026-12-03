# Nitro Weather

[English](README.md) | 日本語

Nitro UI で作った iOS・Android 向けの天気アプリです。[reflex-expo-app](https://github.com/kazutoyo/reflex-expo-app) と [reflex-native-app-demo](https://github.com/kazutoyo/reflex-native-app-demo) と同じ天気・都市検索の画面を実装し、TGFX で動く天気背景を描画します。

- 現在地の天気、都市検索、お気に入りの3つのタブがあります。
- 都市詳細には7日間予報があり、`nitroweather://cities/1850147` のようなリンクでも開けます。
- 天気と都市検索には API キー不要の Open-Meteo を使います。表示は端末の言語設定に合わせて英語と日本語が切り替わります。[Open-Meteo](https://open-meteo.com/)

[![晴れ・雨・雪の予報を表示した Nitro Weather](docs/weather-preview.jpg)](docs/weather-shaders.mp4)

[英語表示の iOS シミュレータ録画](docs/weather-shaders.mp4)では、晴れ、曇り、霧、雨、雪、雷雨の背景を確認できます。

## 設計

| Reflex の考え方 | このアプリでの実装 |
| --- | --- |
| アクションを送り、状態を受け取る | UI から画面へアクションを送り、画面ごとの `update` がメッセージから次の状態を計算します。 |
| 依存を注入する | API、位置情報、お気に入り、ナビゲーションを `Deps` 経由で画面ロジックに渡します。 |
| 振る舞いテストを共有する | TypeScript のアダプターを通じて、ネイティブ版の21件のテストを保存済みの Open-Meteo レスポンスで実行します。 |
| プラットフォームと連携する | タブとスタックは Nitro UI が管理します。アプリ内の Nitro Module が iOS では Core Location と UserDefaults、Android では LocationManager と SharedPreferences を使います。 |

TypeScript の画面ロジックは [reflex-expo-app](https://github.com/kazutoyo/reflex-expo-app/tree/05ada2c6c84b277d75000f9cd7022c1b2304a185) から移植しました。予報画面が表示されている間は、Nitro UI のフレームスケジューラで TGFX シェーダーの時刻 uniform を更新します。更新のたびに React を再レンダリングする必要はありません。

## ディレクトリ構成

```text
src/core/               画面状態、アクション、ルート、Open-Meteo クライアント
src/ui/                 予報画面のコンポーネント、翻訳、シェーダー
Modules/WeatherDevice/  位置情報とお気に入りのネイティブ実装
ios/                    Xcode プロジェクト
android/                Android Gradle プロジェクト
tests/                  振る舞いテスト用アダプターと fixture
benchmarks/             起動時間の計測結果、CSV、再計測手順
docs/                   スクリーンショットと動画
```

## ビルド

Apple Silicon Mac と Bun を使います。iOS には Xcode 27、Android には JDK、Android SDK 36、NDK 29.0.14206865、CMake 3.22.1 が必要です。

```sh
bun install --frozen-lockfile
bun run typecheck
bun run ios --build-only --release
bun run android --build-only --release --abi arm64-v8a
```

iOS シミュレータ用アプリは `.nitro/build/Build/Products/Release-iphonesimulator/NitroUI.app`、Android APK は `android/app/build/outputs/apk/release/` に生成されます。Android ビルドの署名には Nitro UI のひな形に含まれる開発用の鍵を使います。

### 共有の振る舞いテスト

```sh
git clone https://github.com/kazutoyo/reflex-native-app-demo.git ../reflex-native-app-demo
git -C ../reflex-native-app-demo checkout e5d9595d9db112dc30948b96b84015e440f19baf
bun run test ../reflex-native-app-demo
```

端末を使わず、開発マシン上で fixture を使って検証します。上のコマンドでは比較に使ったリビジョンにテストを固定しています。

## 計測結果

Release ビルドのコールド起動時間の中央値です。各行の両アプリを同じ端末で測りました。

| 端末 | ネイティブ版 | Nitro UI |
| --- | ---: | ---: |
| iPhone 15 Pro 実機 | SwiftUI 262.2 ms | 250.3 ms |
| Pixel 7 実機 | Jetpack Compose 150 ms | 121.5 ms |
| iPhone 17 シミュレータ | SwiftUI 2,612 ms | 2,545 ms |
| Pixel 9 エミュレータ | Jetpack Compose 977 ms | 1,191 ms |

位置情報を拒否した状態で起動したため、天気の取得とシェーダーの描画は計測に含まれません。iPhone 15 Pro では10回中 SwiftUI が8件、Nitro UI が7件の測定値を取得できました。Pixel 7 では Nitro UI の1回目が 2.37 秒でした。[計測レポートと試行データ](benchmarks/STARTUP-TGFX.ja.md)、[再計測の手順](benchmarks/README.ja.md)、[シェーダー追加前の計測結果](benchmarks/RESULTS.ja.md)を参照できます。

## 互換性

Nitro UI は 0.3.0、`nitro-ui-tgfx` は 0.4.0 に固定しています。TGFX 0.4.0 が宣言する renderer の peer 範囲は `^0.2.0` です。タブのアイコンには[同梱の Apache 2.0 ライセンス](src/assets/icons/LICENSE)が適用されます。
