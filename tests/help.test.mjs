import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { loadHelpCatalog } from '../scripts/help-catalog.mjs';
import { codeBlocks } from '../scripts/api-catalog.mjs';
const { explain, markdownBlocks } = createRequire(import.meta.url)('../runtime/help-core.js');
const catalog = loadHelpCatalog();
test('12 complete reference snapshots retain signatures, code, names and translated prose', () => {
  assert.equal(catalog.pages.length, 12); assert.equal(catalog.apiTranslationLines, 95);
  for (const page of catalog.pages) {
    assert.deepEqual(codeBlocks(page.ja), codeBlocks(page.en));
    assert.equal(page.unhandledProse, 0);
    assert.ok(page.ja.includes(page.id));
    assert.ok(page.translatedLines > 5);
    const renderedCode = markdownBlocks(page.ja).filter(block => block.kind === 'code');
    assert.deepEqual(renderedCode.map(b => ({ language: b.language, code: b.text })), codeBlocks(page.en));
  }
});
test('examples keep original syntax; the known upstream scan error is explicitly disclosed', () => {
  let failures = 0;
  for (const page of catalog.pages) for (const block of codeBlocks(page.en).filter(b => b.language === 'js')) {
    const result = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: block.code, encoding: 'utf8', windowsHide: true, timeout: 5000 });
    assert.ifError(result.error);
    if (result.status !== 0) { failures++; assert.equal(page.id, 'NS.scan', result.stderr); assert.ok(page.notes.ja.includes('構文エラー')); }
  }
  assert.equal(failures, 1);
});
test('all 15 source-based error explanations match representative messages without modifying them', () => {
  assert.equal(catalog.errors.length, 15);
  for (const rule of catalog.errors) {
    const message = 'RUNTIME ERROR\nscript.js@home (PID - 10)\n\n' + rule.example + '\nStack:\nscript.js:L4@main';
    const original = message;
    assert.ok(explain(message, catalog.errors).some(r => r.id === rule.id), rule.id);
    assert.equal(message, original);
  }
  assert.deepEqual(explain('unrecognized error', catalog.errors), []);
  assert.deepEqual(explain('<script>throw new Error()</script>', catalog.errors), []);
  assert.deepEqual(explain('x'.repeat(20001), catalog.errors), []);
  assert.deepEqual(explain(null, catalog.errors), []);
  assert.ok(explain('Invalid host:\u200b anything', catalog.errors).some(r => r.id === 'invalidHost'));
});

function domModel() {
  let doc;
  class Text {
    nodeType = 3;
    constructor(data) { this.data = data; }
    get textContent() { return this.data; }
  }
  class Element {
    nodeType = 1; children = []; dataset = {}; attributes = {}; events = {};
    constructor(tag) { this.tagName = tag.toUpperCase(); }
    appendChild(child) { child.parentElement = this; this.children.push(child); return child; }
    replaceChildren(...children) { for (const child of this.children) child.parentElement = null; this.children = []; for (const child of children) this.appendChild(child); }
    set textContent(value) { this.replaceChildren(new Text(value)); }
    get textContent() { return this.children.map(c => c.textContent).join(''); }
    setAttribute(key, value) { this.attributes[key] = value; }
    addEventListener(key, listener) { this.events[key] = listener; }
    fire(key) { this.events[key]?.({ stopPropagation() {} }); }
    focus() { doc.activeElement = this; }
    showModal() { this.open = true; }
    close() { this.open = false; this.fire('close'); }
    remove() { const siblings = this.parentElement.children; siblings.splice(siblings.indexOf(this), 1); this.parentElement = null; }
  }
  doc = { body: new Element('body'), head: new Element('head'), createElement: tag => new Element(tag), createTextNode: value => new Text(value) };
  function all(element = doc.body) { return [element, ...(element.children || []).flatMap(child => all(child))]; }
  return { document: doc, all, button: label => all().find(e => e.tagName === 'BUTTON' && e.textContent === label) };
}
test('help reader navigates 12 pages, restores English, explains input, and clears it on close', () => {
  const dom = domModel(); const { document, all, button } = dom;
  const context = { document }; vm.createContext(context);
  vm.runInContext(fs.readFileSync(new URL('../runtime/help-core.js', import.meta.url), 'utf8'), context);
  vm.runInContext(fs.readFileSync(new URL('../runtime/help-browser.js', import.meta.url), 'utf8'), context);
  let locale = 'ja'; let help;
  help = context.BitburnerJaHelpUI.mount({ document, catalog, getLocale: () => locale, toggleLocale: () => { locale = locale === 'ja' ? 'en' : 'ja'; help.refresh(); } });
  button('日本語ヘルプ').fire('click');
  assert.ok(all().some(e => e.tagName === 'DIALOG' && e.open));
  const select = all().find(e => e.tagName === 'SELECT'); assert.equal(select.children.length, 12);
  for (const page of catalog.pages) {
    const select = all().find(e => e.tagName === 'SELECT'); select.value = page.id; select.fire('change');
    assert.ok(document.body.textContent.includes(page.id));
    assert.deepEqual(all().filter(e => e.tagName === 'PRE').map(e => e.textContent), codeBlocks(page.en).map(b => b.code));
  }
  button('English').fire('click'); assert.ok(document.body.textContent.includes('Start another script on any server.'));
  button('Explain an error').fire('click');
  let textarea = all().find(e => e.tagName === 'TEXTAREA');
  textarea.value = catalog.errors[0].example; textarea.fire('input'); button('Show explanations').fire('click');
  assert.ok(document.body.textContent.includes('Concurrent Netscript calls'));
  button('日本語').fire('click'); assert.ok(document.body.textContent.includes('非同期APIの呼び出しが重なっています'));
  textarea = all().find(e => e.tagName === 'TEXTAREA'); assert.equal(textarea.value, catalog.errors[0].example);
  button('入力を消去').fire('click'); assert.equal(all().find(e => e.tagName === 'TEXTAREA').value, '');
  button('閉じる').fire('click'); assert.equal(all().filter(e => e.tagName === 'DIALOG').length, 0);
  button('日本語ヘルプ').fire('click'); assert.equal(all().find(e => e.tagName === 'TEXTAREA').value, '');
});
test('reference reader renders hostile markup as text and never creates executable or external elements', () => {
  const dom = domModel(); const context = {}; vm.createContext(context);
  for (const name of ['help-core', 'help-browser']) vm.runInContext(fs.readFileSync(new URL(`../runtime/${name}.js`, import.meta.url), 'utf8'), context);
  const hostile = '<img src=x onerror=alert(1)>\n[click](javascript:alert(1))\n<script>alert(1)</script>\n```js\nns.tprint("<script>");\n```\n';
  const safeCatalog = { ...catalog, pages: [{ id: 'NS.test', ja: hostile, en: hostile }] };
  context.BitburnerJaHelpUI.mount({ document: dom.document, catalog: safeCatalog, getLocale: () => 'ja', toggleLocale() {} });
  dom.button('日本語ヘルプ').fire('click');
  assert.equal(dom.all().filter(e => ['IMG', 'SCRIPT', 'A', 'IFRAME'].includes(e.tagName)).length, 0);
  assert.ok(dom.document.body.textContent.includes('<img src=x onerror=alert(1)>'));
});
