import fs from 'node:fs';
import crypto from 'node:crypto';
import { root } from './catalog.mjs';
export function codeBlocks(text) {
  return [...text.matchAll(/^```([^\n]*)\n([\s\S]*?)^```[ \t]*$/gmu)].map(m => ({ language: m[1], code: m[2] }));
}
export function loadApiCatalog() {
  const snapshots = JSON.parse(fs.readFileSync(new URL('translations/api-reference.json', root)));
  const rows = fs.readFileSync(new URL('translations/api-ja.tsv', root), 'utf8').trimEnd().split(/\r?\n/u);
  if (rows.shift() !== 'en\tja') throw Error('Invalid API TSV header');
  const dictionary = new Map();
  for (const row of rows) {
    const fields = row.split('\t');
    if (fields.length !== 2 || !fields[0] || !/[\u3040-\u30ff\u3400-\u9fff]/u.test(fields[1])) throw Error('Invalid API translation row: ' + row);
    const [en, ja] = fields;
    if (dictionary.has(en)) throw Error('Duplicate API source: ' + en);
    const inlineCode = s => [...s.matchAll(/`[^`]*`/gu)].map(m => m[0]);
    const linkTargets = s => [...s.matchAll(/\]\(([^)]+)\)/gu)].map(m => m[1]).sort();
    if (JSON.stringify(inlineCode(en)) !== JSON.stringify(inlineCode(ja))) throw Error('API inline code changed: ' + en);
    if (JSON.stringify(linkTargets(en)) !== JSON.stringify(linkTargets(ja))) throw Error('API reference target changed: ' + en);
    dictionary.set(en, ja);
  }
  const used = new Set(); const ids = new Set();
  const pages = snapshots.map(snapshot => {
    const { id, source, sourceSha256 } = snapshot;
    if (!/^NS\.[A-Za-z]+$/u.test(id) || ids.has(id)) throw Error('Duplicate/invalid API ID');
    ids.add(id);
    if (crypto.createHash('sha256').update(source).digest('hex') !== sourceSha256) throw Error('API source snapshot hash mismatch: ' + id);
    let inCode = false; let prose = 0; let translated = 0;
    const ja = '<!-- Bitburner JA: Japanese translation added; executable examples unchanged. -->\n' + source.split('\n').map(line => {
      if (line.startsWith('```')) { inCode = !inCode; return line; }
      if (inCode) return line;
      if (line === `## ${id}() method`) return `## ${id}() メソッド`;
      if (dictionary.has(line)) { used.add(line); translated++; return dictionary.get(line); }
      if (!/^\s*(?:<|\[Home\])/u.test(line) && /[A-Za-z]{2,} [A-Za-z]{2,}/u.test(line)) { prose++; throw Error(`Untranslated API prose in ${id}: ${line}`); }
      return line;
    }).join('\n');
    if (inCode || JSON.stringify(codeBlocks(source)) !== JSON.stringify(codeBlocks(ja))) throw Error('API code block changed: ' + id);
    const notes = id === 'NS.scan' ? {
      ja: '原文の使用例には同じブロック内でlet neighborを2回宣言する箇所があります。全体をそのまま実行すると構文エラーになるため、例を分けて参照してください。原文のコードは変更していません。',
      en: 'The upstream example declares let neighbor twice in one block. Running the whole block causes a syntax error; consult each example separately. Original code is preserved.'
    } : null;
    return { id, sourceSha256, en: source, ja, translatedLines: translated, unhandledProse: prose, notes };
  });
  const unused = [...dictionary.keys()].filter(key => !used.has(key));
  if (unused.length) throw Error('Unused API translation lines: ' + unused.join(' / '));
  return { pages, translationLines: dictionary.size };
}
