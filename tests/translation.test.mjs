import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { loadCatalog } from '../scripts/catalog.mjs';
const { createTranslator } = createRequire(import.meta.url)('../runtime/core.js');
test('catalog validation and English fallback, Unicode and placeholders', () => {
  const entries = loadCatalog(); assert.ok(entries.length >= 160);
  const t = createTranslator(entries);
  assert.equal(t.t('ui.stats'), 'ステータス');
  assert.equal(t.t('ui.stats', 'en'), 'Stats');
  assert.equal(t.t('unknown'), 'unknown');
  assert.equal(t.t('dynamic.saved', 'ja', { count: 3 }), '3個のファイルを保存しました。');
  assert.equal(t.text('\n Stats  ', 'ja'), '\n ステータス  ');
  assert.equal(t.text('unknown\ncode()', 'ja'), 'unknown\ncode()');
  assert.equal(t.text('Stats', 'en'), 'Stats');
  assert.equal(createTranslator([{ id: 'x', en: 'English fallback', ja: '' }]).t('x'), 'English fallback');
});
for (const [name, data, error] of [
  ['duplicate', 'a.x\tP0\tOne\t一\na.x\tP0\tTwo\t二', /Duplicate/],
  ['placeholder', 'a.x\tP0\tHello {name}\tこんにちは', /Placeholder/],
  ['untranslated', 'a.x\tP0\tHello\tHello', /Untranslated/],
  ['code', 'a.x\tP0\tUse `ns.hack()`\t実行する', /Code/],
  ['missing', 'a.x\tP0\tHello\t', /columns|Missing/]
]) test(`validator catches ${name}`, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bbja-catalog-'));
  try { const f = path.join(dir, 'test.tsv'); fs.writeFileSync(f, 'id\tpriority\ten\tja\n' + data + '\n'); assert.throws(() => loadCatalog(f), error); }
  finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
