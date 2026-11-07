# Bitburner JA — Windows Steam localization preview

An unofficial, **partial and not game-validated** Japanese display patch. Version 0.2.2 is a development preview, not a complete translation.

Target: Windows Steam Bitburner **3.0.1**, app **1812820**, build **23272653**, Electron **41.4.0**. All 24 pinned file hashes must match. No other builds, platforms or modified installations are supported. Windows PowerShell 5.1 is used; no additional runtime is needed by users. Windows 10/11 have not separately been tested.

## Scope

190 catalog entries: initial tutorial prose, common navigation labels and selected basic NS API descriptions. Static JSX candidate matching is 116/1,951 (5.95%), including 97/97 tutorial candidates. This is **not overall game coverage or verified display coverage**. Dynamic expressions and API pages are outside that denominator.

Most settings, story, events, item descriptions, API docs and errors remain untranslated. Code, editors, inputs, terminal output and draggable script logs are deliberately protected. Unknown text remains English. Some rendered fragments may not match the dictionary.

Version 0.2.0 adds a separate bilingual helper with **12 basic API pages**, 95 translated explanatory lines, unchanged signatures/examples, and **15 error explanations**. These are not included in the JSX coverage denominator. The helper does not replace native game documentation or errors. Use the added Japanese-help button. Error input is matched against fixed source-based fragments, never executed, persisted or sent; results are possible explanations rather than a diagnosis. Clear the input or close the helper to discard it.

The upstream scan example redeclares `let neighbor` in one code block. Its syntax error is disclosed in the reader, with original code preserved. Unknown reference links are shown as text rather than automatically opened.

## Installation and removal

No GitHub Release is published. The locally generated artifact is `release/bitburner-ja-0.2.2-preview.zip`, accompanied by a SHA-256 file. Production installation requires the requester's approval; development did not modify production files.

To review the helper without installing, open `dist/help-preview.html` after extracting the ZIP. This is a standalone preview, not a game screenshot or game validation.

1. Close Bitburner and extract the ZIP.
2. Open `Start.cmd`, choose `1` to check compatibility, and press Enter to detect Steam. Alternatively enter the game's folder without quotes.
3. Open it again and choose `2` to apply. Expect `Applied and verified`.
4. Launch the game and verify it yourself. Use the added `English` / `日本語` button to change language. The choice uses a dedicated localStorage key, separate from save files.
5. Close the game and choose `3` to remove, or `4` to recover an interrupted installation.

Backups are retained in `.bitburner-ja-backup` inside the game directory. Do not edit or delete `original.html` or `state.json`. This tool does not back up saves. Logs are in `%LOCALAPPDATA%\BitburnerJa\logs`; review paths before sharing. No telemetry or automatic uploads are implemented.

**Loader fix in 0.2.2:** Steam rejects JavaScript directly under resources/app; the payload now goes under resources/app/dist. A matching 0.2.0/0.2.1 legacy loader can be migrated by choosing Apply. Original backup, HTML and payload hashes are verified first. Other old/different payloads require removal with their matching installer first. Do not delete backup files. Earlier “Already applied” results verified file placement, not successful loading by the game.

Unknown versions, hash mismatches, junctions and unmanaged payload files are refused. No elevation is requested. `Start.cmd` sets execution policy for its child process only. Do not change machine policy to bypass organizational restrictions.

Remove before Steam updates when possible. Recheck compatibility afterward. If Steam changed the HTML, restoration is refused rather than overwriting new files. Use Steam's Verify integrity function. Do not edit hash profiles to force installation.

## Development

Node.js >=24, npm and Windows PowerShell 5.1. No npm dependencies.

```powershell
npm.cmd ci --ignore-scripts
npm.cmd run check
npm.cmd run build
npm.cmd test
npm.cmd run release
```

Builds generate the display adapter and profile, not the game. The separate optional `npm.cmd run test:browser` failed in this constrained environment (GPU process failure / timeout). No screenshot or real-game verification is claimed. Unit and installer tests and the actual pinned-file copy test passed; see `docs/VERIFICATION.md` for exact evidence and gaps.

Read-only discovery: `npm.cmd run extract -- <game-folder>`. API extraction: `node scripts/read-docs.mjs <game-folder>`. Safe copy integration: `node scripts/verify-copy.mjs <game-folder>` (never launches the game). `inspect.mjs` is a maintainer-only profiling helper, not authorization to support arbitrary builds.

`node scripts/verify-reference.mjs <game-folder>` verifies the 12 original page snapshots and 15 error fragments against the pinned live bundle, read-only. `npm.cmd test` rebuilds first so stale generated output cannot mask failures. There are 40 passing core tests; browser/game validation remains outstanding.

See `CONTRIBUTING.md`, `docs/GLOSSARY.md`, `docs/ARCHITECTURE.md` and `docs/TRANSLATION_ISSUES.md`. Own tools/runtime: MIT. Upstream text and derivatives: Apache 2.0 with Commons Clause, with the complete upstream license in `licenses/Bitburner.txt`. See `THIRD_PARTY_NOTICES.md`. No game binaries, dependencies, saves or personal data are included in the ZIP. Unofficial and provided without warranty. Publication requires approval.
