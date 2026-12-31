// Minimal DOM model for adapter logic. Does not replace browser/layout QA.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const runtime = () => fs.readFileSync(new URL('../dist/bitburner-ja.runtime.js', import.meta.url), 'utf8');
function fixture(lateExit = false) {
  let notify;
  class Text {
    nodeType = 3;
    constructor(data, parentElement) { this.data = data; this.parentElement = parentElement; }
  }
  class Element {
    nodeType = 1; dataset = {}; children = []; listeners = {}; attributes = {};
    constructor(tag, { protectedNode = false, tutorial = false, draggable = false } = {}) { this.tag = tag; this.protectedNode = protectedNode; this.tutorial = tutorial; this.draggable = draggable; }
    appendChild(child) { child.parentElement = this; this.children.push(child); return child; }
    addEventListener(name, fn) { this.listeners[name] = fn; }
    setAttribute(name, value) { this.attributes[name] = value; }
    getAttribute(name) { return this.attributes[name] ?? null; }
    closest(selector) {
      if (selector === '.MuiPaper-root') return this.tutorial ? this : this.parentElement?.closest(selector);
      if (selector === '.react-draggable') return this.draggable ? this : this.parentElement?.closest(selector);
      return ((this.protectedNode && selector.split(',').includes(this.tag)) || this.dataset.bitburnerJa) ? this : this.parentElement?.closest(selector);
    }
    querySelectorAll(selector) { return this.children.filter(c => c.nodeType === 1).flatMap(c => [...((selector === c.tag) || (selector === '[placeholder],[title]' && (c.attributes.placeholder || c.attributes.title)) ? [c] : []), ...c.querySelectorAll(selector)]); }
    set textContent(value) { this.children = [new Text(value, this)]; }
    get textContent() { return this.children.map(c => c.nodeType === 3 ? c.data : c.textContent).join(''); }
  }
  const body = new Element('body'); const head = new Element('head');
  const label = body.appendChild(new Element('span')); label.textContent = 'Stats'; const identity = label.children[0];
  const code = body.appendChild(new Element('code', { protectedNode: true })); code.textContent = 'Stats';
  const overview = body.appendChild(new Element('section', { tutorial: true, draggable: true }));
  const title = overview.appendChild(new Element('p')); title.textContent = 'Tutorial';
  const toggle = overview.appendChild(new Element('button')); toggle.setAttribute('aria-label', 'expand or collapse character overview');
  const tutorial = overview.appendChild(new Element('section', { tutorial: true }));
  const line = tutorial.appendChild(new Element('p')); line.textContent = 'This tutorial will show you the basics of the game. You may skip the tutorial at any time.';
  const exit = new Element('button'); exit.textContent = 'Exit Tutorial'; if (!lateExit) tutorial.appendChild(exit);
  const ordinary = body.appendChild(new Element('p')); ordinary.textContent = 'The';
  const ordinaryIn = body.appendChild(new Element('p')); ordinaryIn.textContent = 'in';
  const editorHint = body.appendChild(new Element('p')); const useHint=editorHint.appendChild(new Text('Use ',editorHint));const hintCode=editorHint.appendChild(new Element('code',{protectedNode:true}));hintCode.textContent='nano FILENAME';const inHint=editorHint.appendChild(new Text(' in',editorHint));
  const search = body.appendChild(new Element('input', { protectedNode: true })); search.setAttribute('placeholder', 'Search NS API'); search.value = 'ns.hack("n00dles")';
  const log = body.appendChild(new Element('section', { draggable: true }));
  const logLine = log.appendChild(new Element('p')); logLine.textContent = 'Stats';
  const fakeExit = log.appendChild(new Element('button')); fakeExit.textContent = 'Exit Tutorial';
  const storage = new Map();
  const context = {
    document: { body, head, readyState: 'complete', documentElement: {}, createElement: tag => new Element(tag),
      createTreeWalker(node) {
        const nodes = []; function walk(e) { for (const c of e.children || []) { if (c.nodeType === 3) nodes.push(c); else walk(c); } } walk(node);
        let index = -1; return { nextNode() { index++; this.currentNode = nodes[index]; return index < nodes.length; } };
      } },
    localStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) },
    NodeFilter: { SHOW_TEXT: 4 }, MutationObserver: class { constructor(callback) { notify = callback; } observe() {} disconnect() {} }
  };
  return { context, storage, body, label, identity, code, title, tutorial, line, exit, ordinary, ordinaryIn, useHint, hintCode, inHint, search, logLine, notify: records => notify(records) };
}
for (const lateExit of [false, true]) test('draggable tutorial translates and logs remain protected' + (lateExit ? ' when controls arrive later' : ''), () => {
  const { context, storage, body, label, identity, code, title, tutorial, line, exit, ordinary, ordinaryIn, useHint, hintCode, inHint, search, logLine, notify } = fixture(lateExit);
  let sync;
  const game = { Locale: 'ja' };
  context.webpackChunkbitburner = { push([,, register]) {
    const load = id => ({ 301227: {w: game}, 105425: {WB: {subscribe(fn) { sync = fn; }}}, 151349: {gX: {}} })[id];
    load.m = {};
    register(load);
  } };
  function choose(locale) { game.Locale = locale; sync(); }
  vm.runInNewContext(runtime(), context, { timeout: 1000 });
  if (lateExit) { tutorial.appendChild(exit); notify([{type:'childList',target:tutorial,addedNodes:[exit]}]); }
  assert.equal(label.textContent, 'ステータス'); assert.equal(label.children[0], identity);
  assert.match(line.textContent, /基本/); assert.equal(ordinary.textContent, 'The'); assert.equal(code.textContent, 'Stats');
  assert.equal(title.textContent, 'チュートリアル'); assert.equal(logLine.textContent, 'Stats');
  assert.equal(useHint.data.trim(),'ファイルを開くには、');assert.equal(inHint.data.trim(),'を');assert.equal(hintCode.textContent,'nano FILENAME');assert.equal(ordinaryIn.textContent,'in');
  assert.equal(search.getAttribute('placeholder'), 'NS APIを検索'); assert.equal(search.value, 'ns.hack("n00dles")');
  choose('en'); assert.equal(label.textContent, 'Stats'); assert.match(line.textContent, /^This tutorial/);
  assert.equal(search.getAttribute('placeholder'), 'Search NS API');
  choose('ja'); identity.data = 'Terminal'; notify([{ type: 'characterData', target: identity }]);
  assert.equal(label.textContent, 'ターミナル');
  const added = body.appendChild(context.document.createElement('p')); added.textContent = 'Parameters'; notify([{ type: 'childList', addedNodes: [added] }]);
  assert.equal(added.textContent, '引数');
  choose('en'); assert.equal(label.textContent, 'Terminal'); assert.equal(added.textContent, 'Parameters');
  assert.equal(storage.size, 0); assert.equal(context.document.documentElement.lang, 'en');
});

test('Steam Locale controls translation on initial load, menu changes, save reload without floating language or help buttons', () => {
  const { context, storage, body, label } = fixture();
  const chunks = context.webpackChunkbitburner = [];
  storage.set('bitburner-ja.locale.v1', 'ja'); // old preview preference must not override the game
  let ready;
  context.document.readyState = 'interactive';
  context.document.addEventListener = (name, callback) => {
    assert.equal(name, 'DOMContentLoaded');
    ready = callback;
  };
  vm.runInNewContext(runtime(), context, { timeout: 1000 });
  const game = { Locale: 'fr' };
  const listeners = new Set();
  const formats = {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    emit() { for (const fn of listeners) fn(); }
  };
  const pages = { 'en/index.md': '# Documentation', 'nsDoc/bitburner.ns.md': '## NS interface' };
  const react = {
    Children: { toArray: items => [...items] },
    cloneElement: (item, props, text) => ({ ...item, props, text }),
    createElement: (type, props, children) => ({ type, props, children })
  };
  const modules = { 151349: { gX: pages }, 301227: { w: game }, 105425: { WB: formats }, 296540: react, 552561: { A: 'Select' } };
  const load = id => modules[id];
  load.m = { 214443(module, exports, get) { exports.Select = get(552561).A; } };
  chunks[0][2](load);
  const page = {};
  load.m[214443]({}, page, load);
  ready();
  const button = name => body.children.find(c => c.dataset?.bitburnerJa === name);
  assert.equal(label.textContent, 'Stats');
  assert.equal(load(552561).A, 'Select');
  const children = ['en', 'fr', 'it', 'lv', 'ru'].map(value => ({ props: { value }, text: value }));
  const select = page.Select({ value: game.Locale, children, onChange(value) { game.Locale = value; formats.emit(); } });
  assert.equal(select.props.value, 'fr');
  assert.deepEqual(select.children.map(item => item.text), ['en', 'fr', 'it', 'ja', 'lv', 'ru']);
  select.props.onChange(select.children[3].props.value);
  assert.equal(game.Locale, 'ja');
  assert.equal(label.textContent, 'ステータス');
  assert.equal(button('help-open'), undefined);
  assert.equal(button('locale'), undefined);
  assert.equal(pages['en/index.md'], '# ドキュメント');
  assert.equal(pages['nsDoc/bitburner.ns.md'], '## NS interface');
  assert.equal(button('maps-open').textContent, '見やすい地図');
  const save = JSON.stringify(game);
  select.props.onChange('en');
  assert.equal(pages['en/index.md'], '# Documentation');
  assert.equal(pages['nsDoc/bitburner.ns.md'], '## NS interface');
  assert.equal(label.textContent, 'Stats');
  Object.assign(game, JSON.parse(save));
  formats.emit();
  assert.equal(label.textContent, 'ステータス');
  assert.equal(pages['en/index.md'], '# ドキュメント');
  assert.equal(storage.get('bitburner-ja.locale.v1'), 'ja');
});
