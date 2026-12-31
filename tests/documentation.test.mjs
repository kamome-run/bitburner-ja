import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { loadDocumentation, validateDocumentation } from '../scripts/documentation-catalog.mjs';
const { installJapaneseDocs, translateDocumentation } = createRequire(import.meta.url)('../runtime/documentation.js');

test('tool directory keeps the original viteburner name and link', () => {
  const link = '[viteburner](https://github.com/Tanimodori/viteburner)';
  const docs = loadDocumentation();
  const source = Object.keys(docs).find(line => line.includes(link));
  assert.ok(source && docs[source].includes(link));
  assert.match(docs[source], /Bitburner/u);
});

test('documentation keeps code, display math, indentation, whitespace and unknown text', () => {
  const blocks = ['```js', 'Example', '```', '$$', 'Example', '$$', '~~~', 'Example', '~~~'];
  const source = ['  Example  ', ...blocks, 'Unlisted'].join('\r\n');
  const result = translateDocumentation(source, new Map([['Example', '例 $&']]));
  assert.equal(result, source.replace('Example', '例 $$&'));
});

test('guides translate lazily and restore source without changing page names', () => {
  const key = 'en/index.md';
  const source = '# Documentation\n- [Stats](basic/stats.md)';
  const pages = { [key]: source, 'fr/index.md': source, 'en/icon.svg': source };
  const settings = { Locale: 'en' };
  const translations = new Map(Object.entries(loadDocumentation()));
  let reads = 0;
  installJapaneseDocs(pages, settings, { get(line) { reads++; return translations.get(line); } });
  assert.equal(pages[key], source);
  assert.equal(reads, 0);
  settings.Locale = 'ja';
  assert.equal(pages[key], '# ドキュメント\n- [ステータス](basic/stats.md)');
  assert.equal(pages['fr/index.md'], source);
  assert.equal(pages['en/icon.svg'], source);
  settings.Locale = 'lv';
  assert.equal(pages[key], source);
  settings.Locale = 'ja';
  assert.match(pages[key], /ステータス/u);
  assert.equal(reads, 2);
  assert.deepEqual(Object.keys(pages), [key, 'fr/index.md', 'en/icon.svg']);
});

test('documentation checks detect broken links, inline code, headings, math and markup', () => {
  for (const source of ['[link](a.md)', '`ns.args`', '## Title', '$$x$$', '<td>', 'a | b', '@author']) {
    assert.throws(() => validateDocumentation({ [source]: '訳文' }), /changed markup/u);
  }
});

test('API pages preserve names, navigation, signatures and stop semantics', () => {
  const key = 'nsDoc/bitburner.ns.scriptkill.md';
  const signature = '```typescript\nscriptKill(script: string, host?: string): boolean;\n```';
  const source = ['## NS.scriptKill() method', 'Kill all scripts with a filename.', '**Signature:**', signature].join('\n');
  const pages = { [key]: source };
  const settings = { Locale: 'ja' };
  const docs = loadDocumentation();
  for (const [line, ja] of Object.entries(docs)) {
    const title = /^## (\S+) (?:method|property|interface|type|package)$/u.exec(line);
    if (title) assert.ok(ja.startsWith('## ' + title[1] + ' '), line);
    if (line.startsWith('[Home](./index.md)')) assert.equal(ja, line.replace('[Home]', '[ホーム]'));
  }
  installJapaneseDocs(pages, settings, new Map(Object.entries(docs)));
  assert.match(pages[key], /^## NS\.scriptKill\(\) メソッド\n指定したファイル名のスクリプトをすべて停止します。/u);
  assert.ok(pages[key].endsWith(signature));
  settings.Locale = 'en';
  assert.equal(pages[key], source);
});
