import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL, format } from 'node:url';
const source = JSON.parse(fs.readFileSync(new URL('fixtures/electron-file-policy.json', import.meta.url)));
const profile = JSON.parse(fs.readFileSync(new URL('../patches/steam-3.0.1.json', import.meta.url)));
test('the exact pinned Steam file-protocol handler rejects the old loader and accepts dist', async () => {
  assert.equal(source.sourceSha256, profile.hashes['resources/app/main.js']);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bbja-policy-'));
  try {
    const app = path.join(temp, 'resources/app'); fs.mkdirSync(path.join(app, 'dist'), {recursive:true});
    for (const file of ['bitburner-ja.runtime.js', 'dist/bitburner-ja.runtime.js', 'index.html']) fs.writeFileSync(path.join(app,file), 'fixture');
    let handler; const fetched = [];
    // Execute only the reviewed, pinned registration statement with inert I/O.
    // No Electron application, network client, Steam client or user data is loaded.
    vm.runInNewContext(source.snippet, {
      protocol: {handle(name, callback) {assert.equal(name,'file');handler=callback;}},
      net: {fetch(url) {fetched.push(url);return Promise.resolve({status:200});}},
      fileURLToPath, format, realpathSync: fs.realpathSync, path, __dirname:app, Response, log:{error() {}}
    }, {timeout:1000});
    const request = file => ({url:pathToFileURL(path.join(app,file)).href,method:'GET'});
    assert.equal((await handler(request('bitburner-ja.runtime.js'))).status,403);
    assert.equal((await handler(request('dist/bitburner-ja.runtime.js'))).status,200);
    assert.equal((await handler(request('index.html'))).status,200);
    assert.equal(fetched.length,2);
    assert.equal(profile.payload,'resources/app/dist/bitburner-ja.runtime.js');
  } finally {fs.rmSync(temp,{recursive:true,force:true});}
});
