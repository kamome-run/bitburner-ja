// Decode only quoted webpack raw-loader exports; never execute bundle code.
import fs from 'node:fs';
import path from 'node:path';
import { root } from './catalog.mjs';
import { rawApiPages } from './api-source.mjs';
const game = process.argv[2];
if (!game) throw Error('Usage: node scripts/read-docs.mjs <Bitburner directory>');
const bundle = fs.readFileSync(path.join(game, 'resources/app/dist/main.bundle.js'), 'utf8');
let count = 0;
fs.mkdirSync(new URL('upstream/api/', root), { recursive: true });
for (const [title, content] of rawApiPages(bundle)) {
  if (/^NS\.[\w.]+$/u.test(title)) { fs.writeFileSync(new URL(`upstream/api/${title}.md`, root), content); count++; }
}
console.log(`Read ${count} generated NS API method pages into ignored upstream/api/.`);
