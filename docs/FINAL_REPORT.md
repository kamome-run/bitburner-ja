# 開発結果

## 達成した範囲

Windows Steam 3.0.1 / Build 23272653専用の部分翻訳プレビューを実装した。互換性プロファイルは実ファイル24個のSHA-256に固定。表示アダプター、英日切替、言語保存、190項目の翻訳辞書、適用・解除CLI、自動バックアップ・復旧・ロールバック・ログ、翻訳検査・抽出、テスト、日英README、開発ガイド、ライセンス文書、配布候補ZIPを作成した。

**依頼全体は未達成。完全日本語化と実ゲームQAは完了していない。** GitHubへの公開も行っていない。

## 翻訳カバレッジ

| 指標 | 結果 |
| --- | --- |
| 辞書総数 | 190（開発用補間サンプル1件を含む） |
| 静的JSX候補一致 | 116 / 1,951、約5.95% |
| 初期チュートリアルの静的候補一致 | 97 / 97 |
| 全ゲーム・全APIの翻訳率 | 分母を網羅できていないため算出不可 |
| 実ゲームで表示検証した翻訳数 | 0 |

初期チュートリアルの説明、主なナビゲーション、基本APIの説明の一部を翻訳した。エラー、ストーリー、イベント、アイテム、詳細設定、APIの大半は未対応。保護対象のターミナルやログは翻訳しない。候補一致は実画面での表示保証ではない。

## テスト

基礎自動テスト22件成功、失敗0、スキップ0。辞書・英語フォールバック・補間・DOMモデル、適用・解除・再適用、互換性拒否、SHA不一致、ファイル不足、バックアップ破損、復旧情報改変、junction・パストラバーサル、途中失敗とロールバック、Steam更新を模した変更の保護を検証した。

実Steamファイル24個のコピーへCLIで適用・再適用・解除し、全ハッシュの復元を確認。元のSteamファイルも不変。実ゲームは起動していない。

Chromiumの任意フィクスチャテストはGPU制限・タイムアウトで失敗した。スクリーンショット、実ゲーム起動、Netscript、セーブ・ロード、Steam連携、全チュートリアル進行、折り返しは未検証。詳しくは `VERIFICATION.md`。

## 主要ファイル

| 目的 | ファイル |
| --- | --- |
| 利用方法 | `README.md`、`README_EN.md` |
| 開発・変更履歴 | `CONTRIBUTING.md`、`CHANGELOG.md` |
| ライセンス | `LICENSE`、`THIRD_PARTY_NOTICES.md`、`licenses/Bitburner.txt` |
| 翻訳 | `translations/ja.tsv`、`translations/keys.d.ts` |
| 表示 | `runtime/core.js`、`runtime/browser.js`、`runtime/core.d.ts` |
| 対応情報 | `patches/steam-3.0.1.json`、生成する`dist/profile.json` |
| 配布リソース | 生成する`dist/bitburner-ja.runtime.js` |
| インストーラー | `Start.cmd`、`installer/menu.ps1`、`patch.ps1`、`PatchCore.psm1` |
| ビルド・翻訳検査 | `scripts/build.mjs`、`catalog.mjs`、`check.mjs` |
| 抽出・コピー検証 | `scripts/extract.mjs`、`read-docs.mjs`、`inspect.mjs`、`verify-copy.mjs` |
| ZIP作成・監査 | `scripts/package.ps1`、`audit-package.ps1` |
| 自動テスト | `tests/translation.test.mjs`、`adapter.test.mjs`、`installer.test.mjs` |
| 任意ブラウザーテスト | `tests/browser.spec.mjs` |
| 設計・品質 | `docs/ARCHITECTURE.md`、`GLOSSARY.md`、`TRANSLATION_ISSUES.md`、`VERIFICATION.md` |
| 翻訳漏れ候補 | `docs/coverage.json`、`docs/new-strings.tsv` |
| 公開準備 | `docs/RELEASE_NOTES.md`、`.github/workflows/ci.yml` |

## 配布物と次の操作

配布候補：`release/bitburner-ja-0.1.0-preview.zip` と `.zip.sha256`。ゲーム本体、Electron、Steamバイナリ、source map、セーブ、個人情報を除外。実ソースと実ファイルの調査コピーはローカルの無視対象だけに保存する。

最終プロジェクトの保管先は `%USERPROFILE%\Documents\bitburner-ja`。最初は権限制限のためTEMPで開発し、書き込み可能なDocuments内へソースと配布ZIP、成功した検証の記録をコピーした。調査用の原作ソースやゲームファイルのコピーは最終プロジェクトには含めない。

次に必要なのは、翻訳残件の実装と別環境でのブラウザー検証、承認を得た上での本番ゲーム内QA、必要な修正、公開承認である。承認前の本番適用・セーブ操作・GitHub公開は実施しない。
