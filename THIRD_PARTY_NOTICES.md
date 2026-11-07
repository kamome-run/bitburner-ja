# 第三者の著作物・ライセンス表示

## Bitburner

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
