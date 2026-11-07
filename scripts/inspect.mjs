// Read-only inspection. Does not launch Steam or touch saves.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { root } from './catalog.mjs';
const game = process.argv[2];
if (!game) throw Error('Usage: node scripts/inspect.mjs <Bitburner directory>');
const app = path.join(game, 'resources/app');
const pkg = JSON.parse(fs.readFileSync(path.join(app, 'package.json')));
if (pkg.version !== '3.0.1') throw Error('Only locally researched 3.0.1 is supported');
const files = ['version', 'bitburner.exe', 'resources/app/package.json', 'resources/app/index.html', ...fs.readdirSync(app).filter(x => x.endsWith('.js')).map(x => 'resources/app/' + x), ...fs.readdirSync(path.join(app, 'dist')).filter(x => x.endsWith('.js')).map(x => 'resources/app/dist/' + x)];
const hashes = Object.fromEntries(files.sort().map(f => [f, crypto.createHash('sha256').update(fs.readFileSync(path.join(game, f))).digest('hex')]));
const profile = { schema: 1, appId: '1812820', buildId: '23272653', gameVersion: pkg.version, electronVersion: fs.readFileSync(path.join(game, 'version'), 'utf8').trim(), target: 'resources/app/index.html', payload: 'resources/app/dist/bitburner-ja.runtime.js', hashes };
fs.mkdirSync(new URL('patches/', root), { recursive: true });
fs.writeFileSync(new URL('patches/steam-3.0.1.json', root), JSON.stringify(profile, null, 2) + '\n');
console.log(`Read-only profile: ${files.length} files, Steam build ${profile.buildId}.`);
