# NitroUI アプリでの作業

[English](AGENTS.md) | 日本語

シミュレータ、エミュレータ、テスト端末を操作する前に simlock スキルを確認し、simlock で端末を借りてください。

作業を始める前に `bun run nitro-ui upgrade --json` を実行し、SDK の更新に伴うネイティブプロジェクトの変更が必要か確認してください。未適用の移行がある場合は、コマンドが示すスキルとガイドを読んでください。依頼の範囲で移行を適用し、残るものがあれば報告してください。ネイティブ側の変更を検証してから移行を完了扱いにしてください。

作業に関係する SDK パッケージのドキュメントは、[nitro-ui スキル](.agents/skills/nitro-ui/SKILL.md)に従って探し、確認してください。

既存の React Native または Expo アプリをソースから移植するときは、[nitro-ui-migrate-react-native](.agents/skills/nitro-ui-migrate-react-native/SKILL.md) を使ってください。

リモート画像の追加、機能のパフォーマンスレビュー、アプリのプロファイリングには、[nitro-ui-performance](.agents/skills/nitro-ui-performance/SKILL.md) を使ってください。

`ios/` と `android/` は利用者が管理する恒久的なネイティブプロジェクトです。ネイティブアプリの設定やデリゲートのカスタマイズは、これらのプロジェクトで行います。アプリ内の Nitro Module は、仕様、Swift・Kotlin の実装、ネイティブビルドのマニフェストとともに `Modules/` に置きます。`.nitro/` には再生成可能なビルド情報とソースへのリンクが入ります。モジュールの設定や仕様を変更したら `bun run nitro-ui prepare` を実行し、生成ファイルは直接編集せず再生成してください。

必要な機能、プロパティ、API が NitroUI に見当たらない場合は、[nitro-ui-missing-api](.agents/skills/nitro-ui-missing-api/SKILL.md) を確認してください。アプリ固有のネイティブ機能を実装するときは、[nitro-ui-native-code](.agents/skills/nitro-ui-native-code/SKILL.md) に従ってアプリ内のモジュールやビューを作成・拡張してください。`bun run nitro-ui module FeatureName` でモジュールのひな形を作成できます。
