import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { loadDocumentation, validateDocumentation } from '../scripts/documentation-catalog.mjs';
const { installJapaneseDocs, translateDocumentation } = createRequire(import.meta.url)('../runtime/documentation.js');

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
