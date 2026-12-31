# Bitburner JA 0.6.0 Preview

Windows Steam 版 **Bitburner 3.0.2（Build 27027206）** 用の非公式日本語化パッチです。

[リリース一覧](https://github.com/kamome-run/bitburner-ja/releases) ・ この手順は `bitburner-ja-0.6.0-preview.zip` 用です。

## 使い方

1. ゲーム内でセーブをエクスポートして Bitburner を終了します。
2. ダウンロードした ZIP を右クリックし、「すべて展開」を選びます。OneDrive 上では展開したフォルダー全体を端末で利用できる状態にしてください。
3. 展開したフォルダーの **Start.cmd** をダブルクリックします。Windows PowerShell 5.1 を使用します。Node.js は不要です。
4. **1（Check）** を選び、ゲームの場所は空欄で Enter を押すと Steam から検索します。見つからなければ Steam の「管理」→「ローカルファイルを閲覧」で開くフォルダーのパスを入力します。
5. 「Compatible (not applied)」または「Compatible (upgrade available)」が表示されたら、もう一度 Start.cmd で **2（Apply）** を選びます。0.4.0 と 0.5.0 からも更新できます。「Applied and verified」で適用完了です。
6. ゲームを起動し、**Options → Numeric Display → Locale → ja** を選ぶと、その場で日本語表示に切り替わります。次回も日本語で遊ぶにはゲームをセーブしてください。

英語に戻すには **設定 → 数値表示 → Locale** で `en` など `ja` 以外を選びます。右上とヘルプ内の言語ボタンも同じ Locale 設定を変更します。Locale は数値の書式にも反映されます。旧版の言語ボタンの設定は引き継ぎません。パッチを解除する前に Locale を元の値に戻してセーブすると、元のゲームでも一覧にある値が選択された状態になります。

## 起動時にスクリプトを停止するには

ゲームを終了して Start.cmd で **6** を選びます。ゲーム本体の起動オプション `--no-scripts` を今回だけ指定します。**5** では通常起動します。どちらも Steam から対応するゲームフォルダーを1つだけ検出できた場合に使えます。

## 元に戻すには

ゲームを終了し、同じ Start.cmd で **3（Remove）** を選びます。4（Recover）もバックアップからの復元です。
ゲームフォルダーの `.bitburner-ja-backup/original-27027206.asar` に原本を残します。適用時にはバックアップと一時ファイル用に約300 MBの空きが必要です。

この版ではゲームの `resources/app.asar` に翻訳スクリプトと読み込み用の HTML を追加します。実行ファイル、変更前・変更後のアーカイブを SHA-256 で照合します。Steam 更新や他の MOD で内容が異なると処理を中止します。古いバックアップを別ビルドに上書きしないでください。復元できない場合は Steam の「インストール済みファイル」→「ゲームファイルの整合性を確認」を使用してください。

## OneDrive で Reparse point refused と表示された場合

旧版を使っている場合は ZIP を新しいフォルダーにすべて展開してください。0.4.0 以降では配布ファイルを OneDrive デスクトップから読み込めます。ゲーム本体やバックアップの書き込み先にジャンクションなどがある場合は停止します。Start.cmd 単体では動作しません。

## 翻訳の範囲

辞書は1,326項目です。初期チュートリアル、設定、実績、株式市場、派閥、3.0.2 更新履歴などに対応しています。補助機能に「日本語ヘルプ」（基本 API 12 件とエラー解説 15 件）と「見やすい地図」があります。補助資料は 3.0.1 の内容を含みます。コード編集領域やターミナル出力、未収録の文章は英語のままです。

Steam ファイルのコピーで適用・復元を確認しました。実ゲームの起動、各画面の表示、セーブと Steam 連携は未確認です。

## 開発

[ソースと開発資料](https://github.com/kamome-run/bitburner-ja) で Node.js 24 以上を使用します。npm.cmd run build で翻訳データを生成します。翻訳を変更した場合はビルド後、node scripts/pin-archive.mjs にオリジナルの app.asar のパスを渡してから再ビルドします。npm.cmd run release でテストと ZIP 作成を行います。過去の検証資料と旧インストーラーのテストには 3.0.1 向けのものがあります。

独自ツールは [MIT](LICENSE)、原作由来の文章・訳文は [Apache 2.0 with Commons Clause](licenses/Bitburner.txt) に従います。[第三者の著作物](THIRD_PARTY_NOTICES.md)も参照してください。
