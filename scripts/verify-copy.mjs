// Tests against copies of the 24 pinned files. Never launches the game.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { root } from './catalog.mjs';
const source = process.argv[2];
if (!source) throw Error('Usage: node scripts/verify-copy.mjs <Steam Bitburner directory>');
const profile = JSON.parse(fs.readFileSync(new URL('dist/profile.json', root)));
// fileURLToPath handles Windows paths containing Japanese characters.
const { fileURLToPath } = await import('node:url');
const game = path.join(fileURLToPath(new URL('test-output/', root)), 'real-copy-' + Date.now(), 'steamapps/common/Bitburner');
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const sourceBaseline = new Map();
let indexFromBackup = false;
for (const [relative, hash] of Object.entries(profile.hashes)) {
  const src = path.join(source, relative), out = path.join(game, relative);
  const actual = sha(src); sourceBaseline.set(relative, actual);
  let copySource = src;
  if (actual !== hash) {
    if (relative !== profile.target) throw Error(`Source incompatible: ${relative}`);
    const state = JSON.parse(fs.readFileSync(path.join(source, '.bitburner-ja-backup/state.json')));
    copySource = path.join(source, '.bitburner-ja-backup/original.html');
    if (actual !== state.patchedSha || state.originalSha !== hash || sha(copySource) !== hash) throw Error('Unknown live HTML or backup');
    indexFromBackup = true;
  }
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.copyFileSync(copySource, out);
}
fs.writeFileSync(path.join(game, '../../appmanifest_1812820.acf'), '"appid" "1812820" "buildid" "' + profile.buildId + '"');
const results = [];
for (const action of ['status', 'apply', 'apply', 'status', 'remove', 'status']) {
  const r = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', fileURLToPath(new URL('installer/patch.ps1', root)), '-Action', action, '-GamePath', game], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
  if (r.error || r.status !== 0) throw Error(`${action}: ${r.error || r.stderr}`);
  results.push({ action, result: r.stdout.trim() });
}
for (const [relative, hash] of Object.entries(profile.hashes)) {
  if (sha(path.join(source, relative)) !== sourceBaseline.get(relative)) throw Error(`Source changed: ${relative}`);
  if (sha(path.join(game, relative)) !== hash) throw Error(`Copy failed restoration: ${relative}`);
}
fs.writeFileSync(new URL('test-output/real-copy-verification.json', root), JSON.stringify({ tested: new Date().toISOString(), files: Object.keys(profile.hashes).length, gameVersion: profile.gameVersion, buildId: profile.buildId, results, indexFromVerifiedBackup: indexFromBackup, sourceUnchanged: true, copyRestoredExactly: true, gameLaunched: false }, null, 2));
console.log('PASS: actual 24-file copy apply/reapply/remove, all copied and source hashes preserved. Game not launched.');
