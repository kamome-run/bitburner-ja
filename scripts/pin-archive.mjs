// Maintainer tool. Read the unmodified Steam archive locally, never distribute it.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {root} from './catalog.mjs';

const profileFile = new URL('patches/steam-3.0.2.json', root);
const profile = JSON.parse(fs.readFileSync(profileFile));
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const archive = fs.readFileSync(process.argv[2]);
if (sha(archive) !== profile.hashes[profile.target]) throw Error('Expected original Steam 27027206 app.asar');
const payload = fs.readFileSync(new URL('dist/bitburner-ja.runtime.js', root));
const data = archive.subarray(8 + archive.readUInt32LE(4));
const header = JSON.parse(archive.subarray(16, 16 + archive.readUInt32LE(12)));
const entry = header.files['index.html'];
const html = data.subarray(+entry.offset, +entry.offset + entry.size).toString();
const main = '<script defer src=dist/main.bundle.js></script>';
if (!html.includes(main)) throw Error('Unexpected main script');
const index = Buffer.from(html.replace(main, '<script defer src="dist/bitburner-ja.runtime.js"></script>' + main));
function metadata(bytes, offset) {
  if (bytes.length > 4194304) throw Error('Single block limit exceeded');
  const hash = sha(bytes);
  return {size:bytes.length, offset:String(offset), integrity:{algorithm:'SHA256',hash,blockSize:4194304,blocks:[hash]}};
}
header.files['index.html'] = metadata(index, data.length);
const dist = header.files.dist;
dist.files = {'bitburner-ja.runtime.js':metadata(payload, data.length + index.length), ...dist.files};
const json = Buffer.from(JSON.stringify(header));
const prefix = Buffer.alloc(16 + Math.ceil(json.length / 4) * 4);
[4, prefix.length - 8, prefix.length - 12, json.length].forEach((n,i) => prefix.writeUInt32LE(n, i*4));
json.copy(prefix,16);
profile.payloadSha256 = sha(payload);
profile.patchedSha256 = crypto.createHash('sha256').update(prefix).update(data).update(index).update(payload).digest('hex');
fs.writeFileSync(profileFile, JSON.stringify(profile, null, 2) + '\n');
console.log('Pinned patched archive:', profile.patchedSha256);
