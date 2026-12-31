# Bitburner JA 0.6.1 Preview

Unofficial Japanese display patch for Windows Steam Bitburner 3.0.2, build 27027206 only.

These instructions cover `bitburner-ja-0.6.1-preview.zip`. [View releases](https://github.com/kamome-run/bitburner-ja/releases). Export your save, close the game, extract all files and open Start.cmd. Choose 1 to check compatibility and 2 to apply or upgrade from 0.4.0, 0.5.0 or 0.6.0. Press Enter at the folder prompt to detect Steam. Keep the backup in .bitburner-ja-backup. Allow 300 MB free space. OneDrive users should keep all extracted files available locally.

When exactly one compatible installation is detected, choose 5 to launch normally or 6 to stop all scripts at startup for this launch only (`--no-scripts`). Close the game first.

Select **Options → Numeric Display → Locale → ja** and save the game. Other locales display English. Locale also controls number formatting. Before uninstalling, select your original locale under **設定 → 数値表示 → Locale**, save and quit. Choose 3 or 4 in Start.cmd to restore the original archive.

Open Documentation for Japanese text across 67 guide pages and 1,576 NS API pages. API popups share the same translations. Some passages remain in English or contain machine translation errors. Reopen the page after changing Locale to compare with the original. The floating language button and separate help dialog, including its error explanations, have been removed.

This preview adds a Japanese display script to resources/app.asar. Installation and restoration were checked on a copy. Game launch, saves and Steam integration remain unverified. Translation coverage is partial. See [notices](THIRD_PARTY_NOTICES.md), [upstream terms](licenses/Bitburner.txt) and [tool license](LICENSE).
