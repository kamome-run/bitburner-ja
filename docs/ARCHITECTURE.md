# 調査と設計

## 調査環境

調査日：2026-11-07（依頼環境の基準日）。読み取り専用調査と、一時フォルダーでの開発を実施。

| 項目 | 実測・状態 |
| --- | --- |
| OS API報告 | Microsoft Windows NT 10.0.26300.0 |
| Windows製品エディション | CIMアクセス拒否のため取得不可。ビルド番号からエディションを断定しない |
| Node.js | v26.13.0 |
| npm | 11.20.0。npm.ps1は実行制限、npm.cmdを使用 |
| Git | 2.55.0.windows.5。Visual Studio付属版を使用 |
| ストレージ | 調査時Cドライブ空き約695GiB（Node statfs） |
| Steam | 既定ライブラリのcommon/Bitburnerにインストール済み |
| 開発場所 | ホーム直下の列挙・新規作成はアクセス拒否。TEMP内で開発し、Documents内に最終成果物を保管 |
| シェルの外部通信 | Node fetchでEACCES。GitHub参照は接続済みGitHub読み取りツールとWebで実施 |

ユーザー名、Steam所有者ID、個人用の絶対パスは配布ファイルに記録しない。SteamのACF全体も配布しない。

## Steam版の実体と対応根拠

実ファイル：`version` は41.4.0、`resources/app/package.json` は3.0.1、`appmanifest_1812820.acf` はBuild ID 23272653、デポ1812821のmanifestは8069675536705668660。

`app.asar` は存在せず、`resources/app` に展開されている。`main.js` がElectronの入口。`index.html` が `dist/vendor.bundle.js` と `dist/main.bundle.js` をdeferロードする。追加チャンクは63/301/444/682、Monaco用workerもある。source mapにはmainで895、vendorで2,744のsource項目がある。

`gameWindow.js` がBrowserWindowを作成し、`preload.js` と `window.loadFile("index.html")` を使用する。`steamworksUtils.js` は `@catloversg/steamworks.js` 0.0.3を使い `init(1812820)` する。実績はachievements.js、ストレージはstorage.js等へ分離されている。これらは変更しない。

バージョン文字列だけではSteamとGitHubの完全な一致は証明できない。今回は以下を分けて確認した。

1. 実SteamのACFとpackage.json、Electron version。
2. 公式タグ `v3.0.1` のpackage.jsonとConstantsの3.0.1。
3. 実ゲームsource map内のConstants.ts、InteractiveTutorialRoot.tsx、Documentation/root.tsを公式タグの同じファイルと比較。改行正規化・末尾空白除去後に3つとも一致。
4. インストーラーの対応条件を、当該Steamビルドの実ファイル24個のSHA-256に固定。

上記は全リポジトリ・全ゲームコードが同一コミットであるという証明ではない。GitHubの最新devは使用しない。公開タグとの対応は限定した照合証拠であり、実際の適用可否は実ファイルのハッシュで決定する。

参照：

- https://github.com/bitburner-official/bitburner-src/tree/v3.0.1
- https://github.com/bitburner-official/bitburner-src/blob/v3.0.1/package.json
- https://github.com/bitburner-official/bitburner-src/blob/v3.0.1/src/Constants.ts
- https://github.com/bitburner-official/bitburner-src/blob/v3.0.1/license.txt

## ビルド要件・ライセンス

公式v3.0.1はNode >=24、TypeScript 5.9系、React 17、MUI 5、Webpack 5、Electron 41.4系。ビルドスクリプトはbashを使用し、依存導入・文書生成・Webpack・Electronパッケージングを含む。ローカルのsource mapは完全なソースチェックアウトの代用にはならない。依存ダウンロードの制限もあり、公式ゲーム全体の再ビルドは実施していない。

本パッチはNode標準ライブラリのみで翻訳リソースを生成する。利用者の適用ツールはWindows PowerShell 5.1のみ。npm依存ゼロ。ゲームファイルは配布しない。

公式ライセンスはApache 2.0 with Commons Clause。公式タグのlicense.txt全文を `licenses/Bitburner.txt` に収録した。翻訳原文・派生訳には同条件を保持し、独自ツールはMIT。販売制限を含むためApache 2.0だけと表記しない。

## 既存の翻訳機構・表示文言

Documentation/root.tsには `navigator.language` の言語と英語フォールバックで文書を選ぶ既存の仕組みがある。ただし当該ビルドのpages.tsの一般文書はenのみ。NS API文書はnsDocという言語非依存パスで、TypeScript定義から生成したMarkdownを読み込む。一般UI全体のキー式i18n基盤は調査したソースでは確認できない。

ReactコンポーネントはJSXテキスト、文字列式、テンプレート文字列、数値・通貨の別ノードを混在させている。初期チュートリアルはInteractiveTutorialRoot.tsx。ターミナル説明はTerminal/HelpText.ts。Netscript/ErrorMessages.ts等はAPI名、PID、スクリプト名、スタックを含む動的エラーを組み立てる。ストーリー・メッセージはMessage系等に分散しており、今回の辞書は未網羅。

既存の文書言語機構を本格的に使うには、ja Markdownの追加、言語切替状態の接続、API生成経路の変更と、完全ソースでの再ビルドが望ましい。今回はそれを完了したと扱わず、変更を限定した表示プレビューを実装した。将来は文書の既存経路を優先し、UIには型付きキーを埋め込む方式へ移行する。

## パッチ方式の比較

| 方式 | 実現性 | 保守性・安全性 | 導入 |
| --- | --- | --- | --- |
| A バイナリ・バンドル差分 | ビルドを厳密に固定すれば可能 | minifyや文字列位置に敏感。識別子を壊す危険。更新ごとに再作成 | 小さいが対象一致が必須 |
| B ソース差分＋再ビルド | 完全ソースと依存が必要 | 型・文脈・既存文書i18nを活用でき、完成版の推奨方向 | ビルド再現性とSteam統合確認が必要 |
| C Electronリソース変更 | この展開構造では可能 | main/preloadまで変えると影響が大きい | バックアップと厳密な対象検証が必要 |
| D 独立翻訳リソース | 標準のMODローダーは確認できず、小さな読み込み口が必要 | 翻訳とロジックを分離できるが、表示ノード照合は不完全 | HTML1ファイル変更＋独自JS1ファイル追加 |

今回の採用は **CのHTML読み込み口＋Dの独立リソース**。HTMLへdefer scriptを1つ追加し、本体bundle/main/preload/Steamworksは変更しない。変更するHTMLも配布せず利用者の元ファイルから生成する。`patches/steam-3.0.1.json` が固定の対応対象、`dist/profile.json` が追加リソースのハッシュを含む配布用プロファイル。

## 表示アダプター

TSVのID・優先度・英語・日本語を一元管理し、ビルド時にJSへ内包する。ネットワークから辞書をロードせず、evalや任意コマンドは使用しない。

辞書の静的テキストを空白正規化して照合し、既存Textノードのdataだけを変更する。ノードを置き換えず、WeakMapで原文と適用後を保持する。MutationObserverは自己変更中に切断し、追加ノード・React相当のdata更新を再評価する。切替時に原文へ戻す。React全画面での整合性は未検証。

`{name}`置換はcoreのt関数が提供するが、任意の動的文章を自動で翻訳する仕組みではない。React式で文が分割される場合は断片単位となり、日本語の語順に限界がある。キーのunion型は生成するが、ゲームの各コンポーネントへ型付きキーを導入する作業は未実施。

保護：script/style/pre/code/kbd/samp、input/textarea/select、contenteditable、Monaco、#terminal、ドラッグ可能なログ、独自UI。チュートリアル断片は対応するPaper内に終了ボタンがある場合のみ翻訳する。説明文の未一致は英語フォールバック。属性、Electronメニュー、canvas、Monaco内ドキュメントは対象外。

日本語フォントはOS標準のYu Gothic UI／Meiryoを使い、フォントを再配布しない。MUIの文言に折り返し指定を追加する。幅・ボタン・文字切れは実ゲームで未確認。ボタン追加による重なりも未検証で、公開前のQAが必要。

## 適用・復旧

処理：Steamライブラリ検出→Build ID・24ハッシュ検証→ゲーム停止確認→排他ロック→元HTMLバックアップ→ハッシュ付き復旧情報保存→翻訳JSをアトミック配置→HTMLをアトミック置換→出力ハッシュ検証。

例外時は復旧情報とバックアップを検証してロールバック。復旧情報は変更前に書くため、プロセス中断後はrecover可能。解除時は変更対象すべてを先に検証し、不明な変更がある場合は途中まで解除しない。バックアップは削除しない。2ファイル全体を1回でアトミック化するものではなく、段階的なコミットと復旧情報による回復である。

パスは絶対化し、ルート内に限定し、パストラバーサル・UNC・祖先を含むreparse pointを拒否する。任意パスのマニフェスト指定は利用者用CLIに公開しない。ロックは同ツールの同時操作を防ぐ。別プロセスが検証と書き込みの間にパスを悪意をもって差し替える状況（TOCTOU）やOS障害までの完全な防御を保証しない。Steam更新中にも実行しないこと。

セーブにはアクセスしない。言語設定は専用localStorageキーだけ。ログにエラー時のパスが入る場合がある。外部通信、テレメトリー、自動アップデート、権限昇格は実装しない。

## 公開前に残る作業

完全な原作ソースでの文脈付きi18n、全P0（特にAPI・エラー）の翻訳、実ゲームQA、Steam実績・セーブ・チュートリアル進行、UI折り返し、署名・配布元確認の整備。現在のZIPはこれらが終わった一般向け完成版ではない。

## 0.2.0：補助リファレンスとエラー解説

長いMarkdown文書をDOM断片だけで自然に翻訳する限界があるため、独立したヘルプ画面を追加した。既存文書のi18n機構やゲームロジックは変更せず、12件の基本APIについて原文・日本語訳を同梱する。原文はハッシュを固定した実Steamバンドルのraw-loader文字列から抽出し、95行の説明を翻訳した。コードブロック、シグネチャ、インラインコード、参照先を保存する。原作scanの例にある二重宣言の構文エラーは検出して注記し、原文例は保持する。

runtime/help-core.jsは説明の照合とMarkdownブロック分解、help-browser.jsはネイティブdialogとDOM APIによる描画を担当する。HTMLはパーサーで無制限に解釈せず、許可したtableタグ等だけを明示的に生成する。未知のマークアップ・URLは文字列として表示し、コードや外部リンクを実行しない。12件の内部リンクだけをヘルプ内のページ移動へ結び付ける。閉じると入力を破棄する。

エラー解説は実バンドルにも存在する15個の固定文言を、最大20,000文字の利用者入力から探す。正規表現を入力として実行せず、入力を保存・送信しない。原文の関数名・PID・スタックやゲームのエラー表示は変更しない。照合は原因の確定ではなく、参照用の説明候補と明記する。

ヘルプは表示アダプターと同じ独自JSへ内包し、ゲーム側の変更ファイル数を増やさない。生成するhelp-preview.htmlで、ゲームへ適用せずにヘルプだけを確認できる。実ブラウザーでのレイアウト・キーボード操作、実ゲームとの干渉は未検証。

リリース更新では、適用中の別payloadを上書きしない。先に旧版の対応インストーラーで解除し、対象が既知の元HTMLで、追加リソースがなく、元バックアップのハッシュが合う場合だけ、既存バックアップを新プロファイルで再利用する。アクティブな旧版や未知の変更は拒否する。

## 0.2.2：Steamのfileプロトコル制限

原作main.jsはfileリクエストを検査し、dist配下または特定のHTMLだけを許可している。0.2.1以前のapp直下の独自JSはこの制限で403となる。ファイル配置テストでは見落としていたため、原作のハッシュと対応するハンドラーを回帰テストへ取り込み、独自JSはdistへ移した。以後「適用成功」と「実ゲームの表示成功」を明確に区別する。

対応する旧root payloadのハッシュ、元HTML、旧マーカーから再構成したHTML、バックアップがすべて一致する場合だけ、元HTMLへ戻して旧JSを除去し、新配置を適用する。新配置のファイル衝突や改変を検出した場合は移行しない。移行後の失敗時は既知の元HTMLへ復元する。移行中の2ファイル変更全体を一括アトミックにするものではなく、検証済みバックアップと状態記録で復旧可能にする。
