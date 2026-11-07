# Bitburner JA — Steam版 日本語化パッチ（プレビュー）

Windows用Steam版Bitburnerの表示を日本語にする、非公式の開発プレビューです。**完全日本語化版ではありません。実ゲームでの起動・表示・セーブ・Steam連携は未検証です。一般公開前の確認が必要です。**

## 対応バージョン・OS

| 項目 | 対応 |
| --- | --- |
| ゲーム | Windows Steam版 Bitburner 3.0.1 |
| Steam App ID | 1812820 |
| Steam Build ID | 23272653 |
| Electron | 41.4.0 |
| OS | Windows 10 / 11、Windows PowerShell 5.1（OS別の実機確認は未実施） |
| 判定 | 上記に加え、同梱プロファイルの24ファイルのSHA-256が一致すること |

同じ「3.0.1」でもファイルが異なる場合は適用しません。他のMODとの併用、Steamのベータブランチ、macOS/Linuxには対応していません。対応パッチは現在1種類のみで、自動選択されます。

## 日本語化の範囲と対応状況

翻訳辞書は190項目です。初期チュートリアルの説明、主なメニュー、Netscriptの基本API（hack/grow/weaken/sleep/scanなど）の説明の一部を収録しています。実行可能なコード、API名、コマンド、サーバー名は保持します。

静的JSX抽出候補では、全体1,951件中116件（約5.95%）、チュートリアル97件中97件に対応しています。これはソース中の候補と辞書の一致率です。式で組み立てる文章、API文書、実ゲームでの表示成功率を含まないため、**ゲーム全体の翻訳率ではありません**。集計は[docs/coverage.json](docs/coverage.json)にあります。

未翻訳：ストーリー、イベント、アイテム説明の大半、設定の詳細、多くのAPI仕様・エラー、ターミナルの出力、スクリプトログ。コード・入力欄・エディター・ドラッグ可能なログ画面は意図的に保護し、翻訳しません。未収録の文章は英語のまま表示します。

## 入手方法

この作業で生成した `release/bitburner-ja-0.1.0-preview.zip` が配布候補です。GitHub Releasesには未公開で、ダウンロードURLはまだありません。ZIPと同じフォルダーの `.sha256` で破損を確認できます。署名付きインストーラーではありません。

## インストール方法

本番Steamファイルへの適用は、開発依頼者の承認後に行ってください。今回の開発作業では本番には適用していません。

1. Bitburnerを終了します。
2. ZIPを右クリックし、「すべて展開」で任意のフォルダーに展開します。ZIP内から直接実行しないでください。
3. 展開した `Start.cmd` をダブルクリックします。追加のNode.jsやnpmは不要です。
4. `1` を入力してEnterを押し、互換性を確認します。ゲームの場所の質問では、そのままEnterを押すとSteamから検索します。
5. `Compatible (not applied)` が表示されたら、再度 `Start.cmd` を開き、`2` を選んで適用します。
6. `Applied and verified` が表示されたらファイルの適用は完了です。ゲームを起動して表示を確認してください。

自動検出できない場合は、SteamのライブラリでBitburnerを右クリックし、「管理」→「ローカルファイルを閲覧」で開くフォルダーのパスを入力します。例：`C:\Program Files (x86)\Steam\steamapps\common\Bitburner`。入力欄では引用符を付けません。

管理者権限は要求しません。アクセス拒否が出る環境では適用を中止します。組織の実行ポリシーが禁止している場合、その設定の変更は行わないでください。`Start.cmd` は起動したPowerShellプロセスだけに `ExecutionPolicy Bypass` を指定し、システム設定は変更しません。

## 日本語・英語の切り替え

画面右上に追加される `English` / `日本語` ボタンで切り替えます。選択は翻訳専用のlocalStorageキー `bitburner-ja.locale.v1` に保存します。ゲームのセーブ形式には追加しません。保存できない環境では次回起動時に日本語になります。

## アンインストール方法

Bitburnerを終了し、`Start.cmd` の `3` を選びます。`Restored (backup retained)` と表示されれば、元のHTMLを復元し、追加した翻訳リソースを取り除いています。バックアップは安全のため残します。セーブデータには触れません。

## バックアップ・復元

適用前にゲームフォルダーの `.bitburner-ja-backup/original.html` に元のHTMLを保存します。`state.json` は元のファイル・適用後のファイル・翻訳リソースのハッシュを記録する復旧用情報です。このフォルダーを削除・編集しないでください。

途中で電源が切れたなどの場合は、ゲームを閉じ、`Start.cmd` の `4`（Recover）を選びます。記録済みのハッシュを検証して元に戻します。通常のエラーでは自動ロールバックします。バックアップ破損や不明な変更を検出した場合は上書きせず停止します。

本ツールは**セーブデータのバックアップを作成しません**。必要な場合は、利用者自身がゲームのエクスポート機能を使ってください。

## Steam更新時の注意

可能なら更新前にパッチを解除してください。更新後は必ず `1` で互換性を確認します。不一致の場合は再適用できません。プロファイルのハッシュを手で書き換えて適用しないでください。

更新でHTMLが変わった場合、旧バックアップの復元を拒否します。Steamの「プロパティ」→「インストール済みファイル」→「ゲームファイルの整合性を確認」で公式ファイルへ戻してください。Steamの検証は追加ファイルを削除しないことがありますが、公式HTMLから参照されなければ翻訳リソースは実行されません。

## 不具合への対処

- `SHA-256 mismatch` / `Unsupported Steam build ID`：非対応版か、変更済みファイルです。強制適用せず、対応版を待ってください。
- `Close Bitburner`：ゲームを閉じてから実行します。
- `Interrupted`：`4` で復旧します。
- `Backup SHA-256 mismatch`：バックアップを上書きせず保管し、Steamの整合性確認を使ってください。
- 画面がおかしい：ゲームを閉じて `3` で解除します。原因が分からない場合は整合性を確認してください。
- `Unmanaged translation resource exists`：同名の他のファイルがあります。勝手に削除せず出所を確認してください。

ログは `%LOCALAPPDATA%\BitburnerJa\logs\patch-YYYYMMDD.log` にあります。ログを共有する場合、エラー内のユーザー名やパスを確認して伏せてください。自動送信はありません。

## よくある質問

**英語が残るのはなぜ？** 未翻訳、保護対象、またはDOMの分割が辞書と一致しないためです。完全版ではありません。

**Steam実績やセーブは使えますか？** それらのコードは変更しませんが、実ゲームでの動作は未検証です。

**安全性を確認済みですか？** 合成テストと実ファイルのコピーで適用・復元を確認しました。本番での起動や表示の保証ではありません。

**なぜGUIがないのですか？** まずバックアップと復元の安全性を優先し、番号を選ぶCLIを実装しています。

## 開発・ビルド・テスト

開発にはNode.js 24以上、npm、Windows PowerShell 5.1を使います。外部npm依存はありません。PowerShellで実行する場合は `npm.cmd` を使うとnpm.ps1の実行ポリシー問題を避けられます。

```powershell
npm.cmd ci --ignore-scripts
npm.cmd run check
npm.cmd run build
npm.cmd test
npm.cmd run release
```

`npm.cmd run build` は翻訳リソース、ハッシュ付きプロファイル、キーの型宣言を生成します。ゲーム本体の再ビルドではありません。`npm.cmd test` は自動テスト、`npm.cmd run test:browser` は独立した画面用フィクスチャをChromiumで検証する任意テストです。後者は開発環境の制限により失敗しており、成功扱いにはしていません。

```powershell
npm.cmd run extract -- 'C:\Program Files (x86)\Steam\steamapps\common\Bitburner'
node scripts/read-docs.mjs 'C:\Program Files (x86)\Steam\steamapps\common\Bitburner'
node scripts/verify-copy.mjs 'C:\Program Files (x86)\Steam\steamapps\common\Bitburner'
```

抽出は読み取り専用です。コピー検証は `test-output/` 内に24ファイルのコピーを作って操作し、ゲームは起動しません。`scripts/inspect.mjs` は保守者用の互換性プロファイル作成ツールで、対応版の追加検証の代わりにはなりません。

## 翻訳への貢献

[CONTRIBUTING.md](CONTRIBUTING.md)と[用語集](docs/GLOSSARY.md)を読んで、`translations/ja.tsv` をUTF-8で編集してください。キーの重複、未翻訳、プレースホルダー、バッククォート内コードを自動検証します。新規候補は `docs/new-strings.tsv` に抽出されます。自動翻訳・自動反映は行いません。

## ライセンス・免責

独自のツールと表示アダプターは[MIT License](LICENSE)。Bitburner由来の原文と翻訳には、原作のApache 2.0 with Commons Clauseの条件が適用されます。[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)と[原作のライセンス全文](licenses/Bitburner.txt)を確認してください。

本プロジェクトは公式とは無関係です。無保証の開発プレビューであり、損害・データ損失への保証はありません。ゲーム本体、Electron、Steamのファイル、セーブ、個人情報は配布ZIPに含めません。外部公開は承認後に行います。
