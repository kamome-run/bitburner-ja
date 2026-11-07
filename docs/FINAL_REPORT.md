# 開発結果

## 0.3.0の今回の成果

1. **実装**：AA等幅化、世界・街の補助SVG地図、チュートリアル保護範囲修正、辞書850件、型付き動的文8種、入力値を変更しない案内翻訳、既知0.2.2からの検証付き更新。
2. **主なファイル**：`runtime/maps-core.js`・`maps-browser.js`、`translations/maps.json`・`patterns.json`・`achievement-reference.json`を追加。`runtime/browser.js`・`core.js`、`ja.tsv`、インストーラー、ビルド・抽出・検証・パッケージ処理、自動テスト、READMEと開発文書を更新。
3. **対象翻訳**：エディター周辺、実行中のスクリプト、Create Program、ステータス、Hacknet、マイルストーン、ドキュメント入口、実績、設定。実績108件すべての達成条件を収録。API補助ヘルプ12件・説明95行、エラー15種も継続。
4. **カバレッジ**：固定842＋動的8＝850件。静的JSX候補309/1,951、チュートリアル97/97。実表示率・全文書翻訳率ではない。`SCREEN_COVERAGE.md`に画面別集計。
5. **テスト**：50件成功・失敗0。翻訳、DOMモデル、地図の構造と操作委譲、適用・解除・更新・復旧・改変拒否・起動中拒否。読み取り専用で原作API・エラー・実績・地図ソースに照合。実ゲームの表示・移動・進行・セーブ・Steam連携は未検証。
6. **対応版**：Windows Steam 3.0.1 / Build23272653 / App1812820、24ファイルのSHA-256固定。
7. **未完了**：ドキュメント本文の多く、全API、Monaco内部、ストーリー等。世界の陸地は概略。実画面レイアウト、地図からの移動は未検証。
8. **手引き**：ルート`README.md`と`README_EN.md`。
9. **配布候補**：`release/bitburner-ja-0.3.0-preview.zip`、SHA-256サイドカー。同梱`MANIFEST.sha256`。公開は未実施。
10. **利用者の操作**：ゲームを終了し、新版の`Start.cmd`で2を選択。既知0.2.2からは解除不要。右下「見やすい地図」を確認。今回の版は開発環境から本番へ適用していないため、利用者による更新が必要。

以下は旧版の開発履歴。旧件数や本番状態は記録時点のもの。

## 達成した範囲

Windows Steam 3.0.1 / Build 23272653専用の部分翻訳プレビューを実装した。互換性プロファイルは実ファイル24個のSHA-256に固定。表示アダプター、英日切替、言語保存、190項目の翻訳辞書、適用・解除CLI、自動バックアップ・復旧・ロールバック・ログ、翻訳検査・抽出、テスト、日英README、開発ガイド、ライセンス文書、配布候補ZIPを作成した。

0.2.0では、基本API 12件の補助リファレンス（説明文95行）とエラー15種類の解説を追加した。シグネチャとコード例を原文どおり保持し、原文が実Steam版バンドルに一致することを検証。ゲームへ適用せず確認できる `dist/help-preview.html` も生成する。ゲーム本体のドキュメントやエラーは置き換えない。

**依頼全体は未達成。完全日本語化と実ゲームQAは完了していない。** GitHubへの公開も行っていない。

その後、依頼者から本番適用・動作確認の承認を受領して適用を試みたが、本実行環境ではSteamフォルダー内のバックアップ作成がアクセス拒否となった。書き換えは行われず、元ファイル24個のハッシュが不変であることを確認。承認待ちではなく、書き込み権限制限による停止である。詳細と利用者側の実行手順は `PRODUCTION_ATTEMPT.md`。

## 翻訳カバレッジ

| 指標 | 結果 |
| --- | --- |
| 辞書総数 | 190（開発用補間サンプル1件を含む） |
| 静的JSX候補一致 | 116 / 1,951、約5.95% |
| 初期チュートリアルの静的候補一致 | 97 / 97 |
| 補助APIリファレンス | 選定した12ページの説明文95行を翻訳。全APIの分母ではない |
| エラー解説 | 実バンドルに一致する固定文言15種類。原文表示は変更しない |
| 全ゲーム・全APIの翻訳率 | 分母を網羅できていないため算出不可 |
| 実ゲームで表示検証した翻訳数 | 0 |

初期チュートリアルの説明、主なナビゲーション、基本APIの説明の一部を翻訳した。エラー、ストーリー、イベント、アイテム、詳細設定、APIの大半は未対応。保護対象のターミナルやログは翻訳しない。候補一致は実画面での表示保証ではない。

## テスト

基礎自動テスト33件成功、失敗0、スキップ0。辞書・英語フォールバック・補間・DOMモデル、適用・解除・再適用、互換性拒否、SHA不一致、ファイル不足、バックアップ破損、復旧情報改変、junction・パストラバーサル、途中失敗とロールバック、Steam更新を模した変更の保護を検証した。0.2.0ではAPIの原文・コード保持、ヘルプのページ切替・入力破棄・HTML安全性、エラー解説、旧版バックアップの移行も検証した。

実Steamファイル24個のコピーへCLIで適用・再適用・解除し、全ハッシュの復元を確認。元のSteamファイルも不変。実ゲームは起動していない。

Chromiumの任意フィクスチャテストはGPU制限・タイムアウトで失敗した。スクリーンショット、実ゲーム起動、Netscript、セーブ・ロード、Steam連携、全チュートリアル進行、折り返しは未検証。詳しくは `VERIFICATION.md`。

## 主要ファイル

| 目的 | ファイル |
| --- | --- |
| 利用方法 | `README.md`、`README_EN.md` |
| 開発・変更履歴 | `CONTRIBUTING.md`、`CHANGELOG.md` |
| ライセンス | `LICENSE`、`THIRD_PARTY_NOTICES.md`、`licenses/Bitburner.txt` |
| 翻訳 | `translations/ja.tsv`、`translations/keys.d.ts` |
| 補助文書・解説 | `translations/api-reference.json`、`api-ja.tsv`、`errors.json`、`help-ui.json` |
| 表示 | `runtime/core.js`、`runtime/browser.js`、`runtime/core.d.ts` |
| ヘルプ | `runtime/help-core.js`、`help-browser.js`、生成する`dist/help-preview.html` |
| 対応情報 | `patches/steam-3.0.1.json`、生成する`dist/profile.json` |
| 配布リソース | 生成する`dist/bitburner-ja.runtime.js` |
| インストーラー | `Start.cmd`、`installer/menu.ps1`、`patch.ps1`、`PatchCore.psm1` |
| ビルド・翻訳検査 | `scripts/build.mjs`、`catalog.mjs`、`check.mjs` |
| 抽出・コピー検証 | `scripts/extract.mjs`、`read-docs.mjs`、`inspect.mjs`、`verify-copy.mjs` |
| 補助文書検証 | `scripts/api-catalog.mjs`、`api-source.mjs`、`help-catalog.mjs`、`verify-reference.mjs` |
| ZIP作成・監査 | `scripts/package.ps1`、`audit-package.ps1` |
| 自動テスト | `tests/translation.test.mjs`、`adapter.test.mjs`、`installer.test.mjs`、`help.test.mjs` |
| 任意ブラウザーテスト | `tests/browser.spec.mjs` |
| 設計・品質 | `docs/ARCHITECTURE.md`、`GLOSSARY.md`、`TRANSLATION_ISSUES.md`、`VERIFICATION.md` |
| 翻訳漏れ候補 | `docs/coverage.json`、`docs/new-strings.tsv` |
| ヘルプ収録範囲 | `docs/help-coverage.json` |
| 公開準備 | `docs/RELEASE_NOTES.md`、`.github/workflows/ci.yml` |

## 配布物と次の操作

配布候補：`release/bitburner-ja-0.2.2-preview.zip` と `.zip.sha256`。ゲーム本体、Electron、Steamバイナリ、source map、セーブ、個人情報を除外。ドキュメント原文の12ページと派生訳には原作ライセンスを保持する。実ソースと実ファイルの調査コピーはローカルの無視対象だけに保存する。

最終プロジェクトの保管先は `%USERPROFILE%\Documents\bitburner-ja`。最初は権限制限のためTEMPで開発し、Documents内へソースと配布ZIP、検証記録を移した。調査用の原作ソースやゲームファイルのコピーは無視対象に保存し、Gitと配布ZIPには含めない。

次に必要なのは、翻訳残件の実装と別環境でのブラウザー検証、承認を得た上での本番ゲーム内QA、必要な修正、公開承認である。承認前の本番適用・セーブ操作・GitHub公開は実施しない。
