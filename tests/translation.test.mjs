import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { loadCatalog } from '../scripts/catalog.mjs';
const { createTranslator } = createRequire(import.meta.url)('../runtime/core.js');
test('typed dynamic UI patterns preserve numeric values, cities and code identifiers', () => {
  const t=createTranslator(loadCatalog());
  assert.equal(t.text('Recent Errors (12)','ja'),'最近のエラー（12件）');
  assert.equal(t.text('Displaying scripts 1-10 of 25','ja'),'スクリプト：全25件中 1〜10件を表示');
  assert.equal(t.text('Acquire SF5.2','ja'),'SF5.2を取得する。');
  assert.equal(t.text('Travel to New Tokyo','ja'),'New Tokyoへ移動');
  assert.equal(t.text('Travel to unknown-city','ja'),'Travel to unknown-city');
  assert.equal(t.text('Recent Errors (evil())','ja'),'Recent Errors (evil())');
  assert.equal(t.text('Recent Errors (12)','en'),'Recent Errors (12)');
});
test('all 108 achievement descriptions have Japanese translations and preserve original IDs',()=>{
  const snapshot=JSON.parse(fs.readFileSync(new URL('../translations/achievement-reference.json',import.meta.url)));
  const translator=createTranslator(loadCatalog());assert.equal(snapshot.entries.length,108);
  const ids=new Set();for(const entry of snapshot.entries){assert.ok(!ids.has(entry.id));ids.add(entry.id);const translated=translator.text(entry.description,'ja');assert.notEqual(translated,entry.description,entry.id);assert.match(translated,/[\u3040-\u30ff\u3400-\u9fff]/u);}
});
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
