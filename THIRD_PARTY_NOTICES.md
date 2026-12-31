# 第三者の著作物・ライセンス表示

0.3.0で追加した `translations/achievement-reference.json`、対応する実績の日本語訳、`translations/maps.json`の原作AA・都市位置・名称は、Bitburner v3.0.1の文章・地図に由来します。実績の参照元は同タグの `src/Achievements/AchievementData.json`（収録データのsource欄を参照）、地図は `src/ui/React/WorldMap.tsx` です。原作のApache License 2.0 with Commons Clauseを適用し、著作権表示と全文を下記および `licenses/Bitburner.txt` に保持します。世界の陸地を概略化し、街の道路記号を図形化し、日本語の分類・凡例を追加しています。フォントや原作のゲームバンドルは配布しません。

`translations/steam302.tsv` と生成した翻訳リソースには、Bitburner v3.0.2 の画面テキスト、更新履歴を整理して日本語に翻訳したものが含まれます。原作者と各変更の貢献者に帰属し、下記の原作ライセンスが適用されます。

## Bitburner

`translations/documentation-ja.json` と生成した翻訳リソースには、[Bitburner v3.0.2](https://github.com/bitburner-official/bitburner-src/tree/v3.0.2) のゲーム内ドキュメントから抽出した原文とその日本語訳を含みます。原文を行ごとに整理し、機械翻訳と手作業による翻訳・修正を加えました。原文と派生訳には以下の原作ライセンスが適用されます。

Copyright 2022 Daniel Y Xie. Additional contributions by the Bitburner contributors.

原作：https://github.com/bitburner-official/bitburner-src

参照版：https://github.com/bitburner-official/bitburner-src/tree/v3.0.1

原作のライセンスは **Apache License 2.0 with Commons Clause** です。Commons Clauseの販売に関する条件を含めた全文を `licenses/Bitburner.txt` に保持しています。単純なApache 2.0のみとは扱いません。

`translations/ja.tsv` の原文、対応する日本語訳、生成した翻訳リソース内の当該データ、抽出候補一覧はBitburnerの文章を元にしています。変更内容：原文を翻訳キーへ整理し、日本語訳を追加。原作のコード、API、コマンドの動作を変更するものではありません。翻訳データの利用・再配布には原作の条件も適用されます。

0.2.0の `translations/api-reference.json` は実Steam版の基本API 12件の原文ドキュメントのスナップショットを含みます。`api-ja.tsv` はその説明文の日本語訳です。コード例とシグネチャは原文を保持し、生成文書には日本語訳を追加した旨の表示を付けています。`errors.json` の照合断片も原作エラー文言から採っています。これらの原文と派生訳にも原作ライセンスを保持します。

`tests/fixtures/electron-file-policy.json` は原作3.0.1のmain.jsからfileプロトコルの登録部分を抜粋し、原文ハッシュとともに回帰テスト用データへ整理したものです。抽出・JSON化を行い、判定ロジックは保持しています。原作の著作権と同ライセンスが適用されます。

配布物にはゲーム本体、ゲームのバンドル、source map、Electron、Chromium、Steamworks、React、フォント、画像、npm依存パッケージを含めません。これらは調査または検証に使用する既存環境の構成物です。ローカルの `upstream/` と `test-output/` は配布対象外です。

独立したインストーラー・表示アダプター・開発ツールはMIT（ルートの `LICENSE`）。生成した表示アダプターは翻訳データも内包するため、原作ライセンスの表示と本ファイルを一緒に配布してください。

Bitburnerの名称・商標に関する権利の譲渡や、公式の承認を示すものではありません。本パッチは非公式です。
