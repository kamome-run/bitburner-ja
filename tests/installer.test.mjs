import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..');
const sha = x => crypto.createHash('sha256').update(x).digest('hex');
test('Japanese launcher passes --no-scripts only for option 6', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bbja-launch-'));
  try {
    fs.copyFileSync(path.join(root, 'installer/menu.ps1'), path.join(dir, 'menu.ps1'));
    fs.writeFileSync(path.join(dir, 'PatchCore.psm1'), `
      function Find-Bitburner { 'C:\\Steam Library\\Bitburner' }
      function Invoke-BitburnerPatch { param($Action) if ($Action -ne 'status') { throw 'unexpected write' } }
    `);
    const script = `
      [Console]::OutputEncoding = [Text.Encoding]::UTF8
      function Read-Host { $option }
      function Get-Process {}
      function Start-Process { param($FilePath,$WorkingDirectory,$ArgumentList)
        if ($FilePath -ne (Join-Path $WorkingDirectory 'bitburner.exe')) { throw 'wrong path' }
        Write-Output "launch=[$ArgumentList]"
      }
      foreach ($option in '5','6') { & ./menu.ps1 }
    `;
    const result = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-EncodedCommand',
      Buffer.from(script, 'utf16le').toString('base64')], { cwd: dir, encoding: 'utf8', windowsHide: true, timeout: 30000 });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /起動時にすべてのスクリプトを停止する/u);
    assert.deepEqual(result.stdout.match(/launch=.*/gu), ['launch=[]', 'launch=[--no-scripts]']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
function detect(roots) {
  const quote = s => "'" + s.replaceAll("'", "''") + "'";
  const script = `[Console]::OutputEncoding=[Text.Encoding]::UTF8; $ErrorActionPreference='Stop'; Import-Module ${quote(path.join(root, 'installer/PatchCore.psm1'))} -Force; $found=@(Find-Bitburner -SteamRoots @(${roots.map(quote).join(',')})); [pscustomobject]@{ count=$found.Count; paths=$found } | ConvertTo-Json -Compress`;
  const result = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], { encoding: 'utf8', timeout: 30000, windowsHide: true });
  assert.ifError(result.error); assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout.replace(/^\uFEFF/u, '').trim());
}
function fixture() {
  const dir = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), 'bbja-test-'));
  const game = path.join(dir, 'steamapps/common/Bitburner');
  fs.mkdirSync(path.join(game, 'resources/app/dist'), { recursive: true });
  const html = '<html><head></head><body>Stats</body></html>\r\n';
  const payload = 'console.log("fixture only");';
  const hashes = { 'resources/app/index.html': sha(html), 'resources/app/package.json': sha('{"version":"3.0.1"}') };
  fs.writeFileSync(path.join(game, 'resources/app/index.html'), html);
  fs.writeFileSync(path.join(game, 'resources/app/package.json'), '{"version":"3.0.1"}');
  fs.writeFileSync(path.join(dir, 'steamapps/appmanifest_1812820.acf'), '"appid" "1812820" "buildid" "23272653"');
  const profile = { schema: 1, appId: '1812820', buildId: '23272653', target: 'resources/app/index.html', payload: 'resources/app/dist/bitburner-ja.runtime.js', hashes, payloadSha256: sha(payload) };
  fs.writeFileSync(path.join(dir, 'profile.json'), JSON.stringify(profile));
  fs.writeFileSync(path.join(dir, 'payload.js'), payload);
  function run(action, extra = '', simulateRunning = false) {
    const quote = s => "'" + s.replaceAll("'", "''") + "'";
    const stopCheck = simulateRunning ? '& (Get-Module PatchCore) { function script:Get-Process { [pscustomobject]@{Id=1;ProcessName="bitburner"} } };' : '& (Get-Module PatchCore) { function script:Assert-Stopped {} };';
    const script = `[Console]::OutputEncoding=[Text.Encoding]::UTF8; $ErrorActionPreference='Stop'; Import-Module ${quote(path.join(root, 'installer/PatchCore.psm1'))} -Force; ${stopCheck} try { Invoke-BitburnerPatch -Action ${action} -GamePath ${quote(game)} -ProfilePath ${quote(path.join(dir, 'profile.json'))} -PayloadPath ${quote(path.join(dir, 'payload.js'))} ${extra} } catch { [Console]::Error.WriteLine($_.ToString()); exit 1 }`;
    const result = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], { encoding: 'utf8', timeout: 30000, windowsHide: true });
    assert.ifError(result.error);
    return { code: result.status, text: result.stdout + result.stderr };
  }
  return { dir, game, run, html, file: name => path.join(game, 'resources/app', name), cleanup: () => fs.rmSync(dir, { recursive: true, force: true }) };
}
test('apply, repeat, remove, repeated removal, reapply and byte-perfect backup', () => {
  const f = fixture(); try {
    for (const [action, text] of [['status', 'Compatible'], ['apply', 'Applied and verified'], ['apply', 'Already applied'], ['status', 'Applied'], ['remove', 'Restored'], ['remove', 'Restored'], ['apply', 'Applied and verified'], ['remove', 'Restored']]) {
      const r = f.run(action); assert.equal(r.code, 0, r.text); assert.match(r.text, new RegExp(text));
    }
    assert.equal(fs.readFileSync(f.file('index.html'), 'utf8'), f.html);
    assert.equal(fs.readFileSync(path.join(f.game, '.bitburner-ja-backup/original.html'), 'utf8'), f.html);
    assert.equal(fs.existsSync(f.file('dist/bitburner-ja.runtime.js')), false);
  } finally { f.cleanup(); }
});
for (const kind of ['version', 'hash', 'missing', 'payload', 'collision', 'traversal']) test(`reject ${kind} without changing target`, () => {
  const f = fixture(); try {
    if (kind === 'version') fs.writeFileSync(path.join(f.dir, 'steamapps/appmanifest_1812820.acf'), '"appid" "1812820" "buildid" "0"');
    if (kind === 'hash') fs.appendFileSync(f.file('package.json'), ' ');
    if (kind === 'missing') fs.unlinkSync(f.file('package.json'));
    if (kind === 'payload') fs.writeFileSync(path.join(f.dir, 'payload.js'), 'tampered');
    if (kind === 'collision') fs.writeFileSync(f.file('dist/bitburner-ja.runtime.js'), 'user-owned');
    if (kind === 'traversal') { const p = JSON.parse(fs.readFileSync(path.join(f.dir, 'profile.json'))); p.hashes['../outside'] = '0'.repeat(64); fs.writeFileSync(path.join(f.dir, 'profile.json'), JSON.stringify(p)); }
    const r = f.run('apply'); assert.equal(r.code, 1, r.text);
    const reasons = {version: /build ID/, hash: /SHA-256 mismatch/, missing: /Missing file/, payload: /resource corrupted/, collision: /Unmanaged/, traversal: /Unsafe relative/};
    assert.match(r.text, reasons[kind]);
    assert.equal(fs.readFileSync(f.file('index.html'), 'utf8'), f.html);
    if (kind === 'collision') assert.equal(fs.readFileSync(f.file('dist/bitburner-ja.runtime.js'), 'utf8'), 'user-owned');
  } finally { f.cleanup(); }
});
test('failure after payload rolls back, recovery and retry work', () => {
  const f = fixture(); try {
    const r = f.run('apply', '-TestFailAfterPayload'); assert.equal(r.code, 1); assert.match(r.text, /Rolled back/);
    assert.equal(fs.readFileSync(f.file('index.html'), 'utf8'), f.html);
    assert.equal(fs.existsSync(f.file('dist/bitburner-ja.runtime.js')), false);
    assert.equal(f.run('recover').code, 0);
    assert.equal(f.run('apply').code, 0);
  } finally { f.cleanup(); }
});
test('corrupted backup never overwrites patched file', () => {
  const f = fixture(); try {
    assert.equal(f.run('apply').code, 0);
    const patched = fs.readFileSync(f.file('index.html'));
    fs.writeFileSync(path.join(f.game, '.bitburner-ja-backup/original.html'), 'broken');
    assert.equal(f.run('remove').code, 1);
    assert.deepEqual(fs.readFileSync(f.file('index.html')), patched);
  } finally { f.cleanup(); }
});
test('Steam HTML update is preserved on removal, build update blocks reapply', () => {
  const f = fixture(); try {
    assert.equal(f.run('apply').code, 0);
    fs.writeFileSync(f.file('index.html'), 'new steam version');
    assert.equal(f.run('remove').code, 1);
    assert.equal(fs.readFileSync(f.file('index.html'), 'utf8'), 'new steam version');
    fs.writeFileSync(path.join(f.dir, 'steamapps/appmanifest_1812820.acf'), '"appid" "1812820" "buildid" "new"');
    assert.equal(f.run('apply').code, 1);
  } finally { f.cleanup(); }
});
test('directory junction is refused', () => {
  const f = fixture(); try {
    const outside = path.join(f.dir, 'outside'); fs.mkdirSync(outside);
    fs.symlinkSync(outside, path.join(f.game, '.bitburner-ja-backup'), 'junction');
    const r = f.run('apply'); assert.equal(r.code, 1); assert.match(r.text, /Reparse/);
    assert.equal(fs.readdirSync(outside).length, 0);
  } finally { f.cleanup(); }
});
test('interrupted payload-only journal can be recovered', () => {
  const f = fixture(); try {
    assert.equal(f.run('apply').code, 0);
    // Simulate interruption after committing the payload, before committing HTML.
    fs.writeFileSync(f.file('index.html'), f.html);
    const status = f.run('status'); assert.equal(status.code, 0); assert.match(status.text, /Interrupted/);
    const retry = f.run('apply'); assert.equal(retry.code, 1); assert.match(retry.text, /recover first/);
    assert.equal(f.run('recover').code, 0);
    assert.equal(fs.existsSync(f.file('dist/bitburner-ja.runtime.js')), false);
    assert.equal(fs.readFileSync(f.file('index.html'), 'utf8'), f.html);
  } finally { f.cleanup(); }
});
test('modified payload prevents any partial removal', () => {
  const f = fixture(); try {
    assert.equal(f.run('apply').code, 0);
    const patched = fs.readFileSync(f.file('index.html'));
    fs.writeFileSync(f.file('dist/bitburner-ja.runtime.js'), 'other mod');
    const r = f.run('remove'); assert.equal(r.code, 1); assert.match(r.text, /resource changed/);
    assert.deepEqual(fs.readFileSync(f.file('index.html')), patched);
  } finally { f.cleanup(); }
});
test('failure after committing HTML also rolls back both resources', () => {
  const f = fixture(); try {
    const r = f.run('apply', '-TestFailAfterHtml'); assert.equal(r.code, 1); assert.match(r.text, /Rolled back/);
    assert.equal(fs.readFileSync(f.file('index.html'), 'utf8'), f.html);
    assert.equal(fs.existsSync(f.file('dist/bitburner-ja.runtime.js')), false);
  } finally { f.cleanup(); }
});
test('tampered journal cannot authorize overwriting updated HTML', () => {
  const f = fixture(); try {
    assert.equal(f.run('apply').code, 0);
    fs.writeFileSync(f.file('index.html'), 'updated HTML');
    const statePath = path.join(f.game, '.bitburner-ja-backup/state.json');
    const state = JSON.parse(fs.readFileSync(statePath)); state.patchedSha = sha('updated HTML'); fs.writeFileSync(statePath, JSON.stringify(state));
    const r = f.run('recover'); assert.equal(r.code, 1); assert.match(r.text, /patched hash is invalid/);
    assert.equal(fs.readFileSync(f.file('index.html'), 'utf8'), 'updated HTML');
  } finally { f.cleanup(); }
});
test('active payload from another patch release must be removed with its matching installer', () => {
  const f = fixture(); try {
    assert.equal(f.run('apply').code, 0);
    const statePath = path.join(f.game, '.bitburner-ja-backup/state.json');
    const state = JSON.parse(fs.readFileSync(statePath)); state.payloadSha = sha('legacy payload'); fs.writeFileSync(statePath, JSON.stringify(state));
    const original = fs.readFileSync(f.file('index.html'));
    const r = f.run('apply'); assert.equal(r.code, 1); assert.match(r.text, /Different patch release/);
    assert.deepEqual(fs.readFileSync(f.file('index.html')), original);
  } finally { f.cleanup(); }
});
test('inactive legacy backup is reused only when original HTML and absent payload are verified', () => {
  const f = fixture(); try {
    assert.equal(f.run('apply').code, 0); assert.equal(f.run('remove').code, 0);
    const statePath = path.join(f.game, '.bitburner-ja-backup/state.json');
    const state = JSON.parse(fs.readFileSync(statePath)); state.payloadSha = sha('legacy payload'); state.patchedSha = sha('legacy patched HTML'); fs.writeFileSync(statePath, JSON.stringify(state));
    assert.equal(f.run('apply').code, 0); assert.equal(f.run('remove').code, 0);
    assert.equal(fs.readFileSync(path.join(f.game, '.bitburner-ja-backup/original.html'), 'utf8'), f.html);
    assert.equal(fs.readFileSync(f.file('index.html'), 'utf8'), f.html);
  } finally { f.cleanup(); }
});
test('Steam discovery deduplicates drive case, separators, trailing slash and VDF aliases', () => {
  const f = fixture(); try {
    fs.appendFileSync(path.join(f.dir, 'steamapps/appmanifest_1812820.acf'), ' "installdir" "Bitburner"');
    const alias = f.dir.toLowerCase().replaceAll('\\', '/') + '/';
    fs.writeFileSync(path.join(f.dir, 'steamapps/libraryfolders.vdf'), '"libraryfolders" { "0" { "path" "' + alias + '" } }');
    const result = detect([f.dir, alias]);
    assert.equal(result.count, 1); assert.equal(result.paths[0].toLowerCase(), f.game.toLowerCase());
  } finally { f.cleanup(); }
});
test('Steam discovery retains genuinely separate libraries and follows installdir', () => {
  const f = fixture(); try {
    fs.appendFileSync(path.join(f.dir, 'steamapps/appmanifest_1812820.acf'), ' "installdir" "Bitburner"');
    const library = path.join(f.dir, 'second-library'), game = path.join(library, 'steamapps/common/Custom Bitburner');
    fs.mkdirSync(game, { recursive: true });
    fs.writeFileSync(path.join(library, 'steamapps/appmanifest_1812820.acf'), '"appid" "1812820" "installdir" "Custom Bitburner"');
    fs.writeFileSync(path.join(f.dir, 'steamapps/libraryfolders.vdf'), '"libraryfolders" { "1" { "path" "' + library.replaceAll('\\', '\\\\') + '" } }');
    const result = detect([f.dir]); assert.equal(result.count, 2);
    assert.deepEqual(result.paths.map(p => p.toLowerCase()).sort(), [f.game, game].map(p => p.toLowerCase()).sort());
  } finally { f.cleanup(); }
});
test('Steam discovery does not trust an appmanifest with the wrong app ID', () => {
  const f = fixture(); try {
    fs.writeFileSync(path.join(f.dir, 'steamapps/appmanifest_1812820.acf'), '"appid" "999" "installdir" "Bitburner"');
    assert.equal(detect([f.dir]).count, 0);
  } finally { f.cleanup(); }
});
test('Steam discovery returns no results when the configured root is absent', () => {
  const f = fixture(); try { assert.equal(detect([path.join(f.dir, 'absent')]).count, 0); }
  finally { f.cleanup(); }
});
function seedLegacy(f) {
  const marker = '<script defer src="bitburner-ja.runtime.js" data-bitburner-ja="0.2.0"></script>';
  const html = f.html.replace('</head>', marker + '</head>');
  const payload = 'console.log("fixture only");';
  fs.mkdirSync(path.join(f.game, '.bitburner-ja-backup'));
  fs.writeFileSync(path.join(f.game, '.bitburner-ja-backup/original.html'), f.html);
  fs.writeFileSync(path.join(f.game, '.bitburner-ja-backup/state.json'), JSON.stringify({schema:1,originalSha:sha(f.html),patchedSha:sha(html),payloadSha:sha(payload)}));
  fs.writeFileSync(f.file('index.html'), html);
  fs.writeFileSync(f.file('bitburner-ja.runtime.js'), payload);
}
test('verified legacy root loader migrates to dist and can be removed byte-perfectly', () => {
  const f = fixture(); try {
    seedLegacy(f);
    const status = f.run('status'); assert.equal(status.code, 0); assert.match(status.text, /Legacy loader/);
    const result = f.run('apply'); assert.equal(result.code, 0, result.text);
    assert.equal(fs.existsSync(f.file('bitburner-ja.runtime.js')), false);
    assert.equal(fs.existsSync(f.file('dist/bitburner-ja.runtime.js')), true);
    assert.match(fs.readFileSync(f.file('index.html'), 'utf8'), /src="dist\/bitburner-ja.runtime.js"/);
    assert.equal(f.run('remove').code, 0);
    assert.equal(fs.readFileSync(f.file('index.html'), 'utf8'), f.html);
    assert.equal(fs.readFileSync(path.join(f.game, '.bitburner-ja-backup/original.html'), 'utf8'), f.html);
  } finally { f.cleanup(); }
});
test('interrupted legacy removal remains recoverable', () => {
  const f = fixture(); try {
    seedLegacy(f); fs.writeFileSync(f.file('index.html'), f.html);
    assert.equal(f.run('recover').code, 0);
    assert.equal(fs.existsSync(f.file('bitburner-ja.runtime.js')), false);
    assert.equal(f.run('apply').code, 0);
  } finally { f.cleanup(); }
});
for (const change of ['tampered', 'collision', 'bad-distribution']) test(`legacy migration rejects ${change} without modifying legacy files`, () => {
  const f = fixture(); try {
    seedLegacy(f);
    if (change === 'tampered') fs.appendFileSync(f.file('bitburner-ja.runtime.js'), 'changed');
    if (change === 'collision') fs.writeFileSync(f.file('dist/bitburner-ja.runtime.js'), 'other mod');
    if (change === 'bad-distribution') fs.appendFileSync(path.join(f.dir, 'payload.js'), 'bad package');
    const html = fs.readFileSync(f.file('index.html')); const payload = fs.readFileSync(f.file('bitburner-ja.runtime.js'));
    const result = f.run('apply'); assert.equal(result.code, 1);
    assert.match(result.text, change === 'bad-distribution' ? /resource corrupted/ : /Migration refused/);
    assert.deepEqual(fs.readFileSync(f.file('index.html')), html);
    assert.deepEqual(fs.readFileSync(f.file('bitburner-ja.runtime.js')), payload);
  } finally { f.cleanup(); }
});
test('failure after migration restores original English HTML and preserves backup', () => {
  const f = fixture(); try {
    seedLegacy(f); const result = f.run('apply', '-TestFailAfterHtml');
    assert.equal(result.code, 1); assert.match(result.text, /Rolled back/);
    assert.equal(fs.readFileSync(f.file('index.html'), 'utf8'), f.html);
    assert.equal(fs.existsSync(f.file('bitburner-ja.runtime.js')), false);
    assert.equal(fs.existsSync(f.file('dist/bitburner-ja.runtime.js')), false);
    assert.equal(f.run('recover').code, 0);
  } finally { f.cleanup(); }
});
function prepareKnownUpdate(f){
  assert.equal(f.run('apply').code,0);
  const old='console.log("fixture only");',next='console.log("updated fixture");';
  const file=path.join(f.dir,'profile.json'),profile=JSON.parse(fs.readFileSync(file));
  profile.upgradePayloadSha256=[sha(old)];profile.payloadSha256=sha(next);fs.writeFileSync(file,JSON.stringify(profile));fs.writeFileSync(path.join(f.dir,'payload.js'),next);
  return {old,next};
}
test('known older translation updates in place while retaining the original backup',()=>{
  const f=fixture();try{
    const {next}=prepareKnownUpdate(f);const status=f.run('status');assert.equal(status.code,0);assert.match(status.text,/Known older translation/);
    const result=f.run('apply');assert.equal(result.code,0,result.text);assert.equal(fs.readFileSync(f.file('dist/bitburner-ja.runtime.js'),'utf8'),next);
    assert.equal(fs.readFileSync(path.join(f.game,'.bitburner-ja-backup/original.html'),'utf8'),f.html);
    assert.equal(f.run('remove').code,0);assert.equal(fs.readFileSync(f.file('index.html'),'utf8'),f.html);
  }finally{f.cleanup();}
});
test('known resource update does not accept a modified installed payload',()=>{
  const f=fixture();try{
    prepareKnownUpdate(f);const html=fs.readFileSync(f.file('index.html'));fs.appendFileSync(f.file('dist/bitburner-ja.runtime.js'),' modified');
    const result=f.run('apply');assert.equal(result.code,1);assert.match(result.text,/resource changed/);assert.deepEqual(fs.readFileSync(f.file('index.html')),html);
  }finally{f.cleanup();}
});
test('failed known resource update restores original HTML and keeps recovery possible',()=>{
  const f=fixture();try{
    prepareKnownUpdate(f);const result=f.run('apply','-TestFailAfterHtml');assert.equal(result.code,1);assert.match(result.text,/Rolled back/);
    assert.equal(fs.readFileSync(f.file('index.html'),'utf8'),f.html);assert.equal(fs.existsSync(f.file('dist/bitburner-ja.runtime.js')),false);assert.equal(f.run('recover').code,0);
  }finally{f.cleanup();}
});
test('production stop guard refuses applying while a game process exists',()=>{
  const f=fixture();try{
    const result=f.run('apply','',true);assert.equal(result.code,1);assert.match(result.text,/Close Bitburner/);
    assert.equal(fs.readFileSync(f.file('index.html'),'utf8'),f.html);assert.equal(fs.existsSync(path.join(f.game,'.bitburner-ja-backup')),false);
  }finally{f.cleanup();}
});
