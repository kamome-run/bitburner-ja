import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..');
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
test('Chromium display adapter: language, dynamic DOM, code protection, Unicode layout', { skip: !chrome }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bbja-browser-'));
  fs.mkdirSync(path.join(root, 'test-output'), { recursive: true });
  const file = path.join(dir, 'fixture.html');
  const runtime = pathToFileURL(path.join(root, 'dist/bitburner-ja.runtime.js')).href;
  fs.writeFileSync(file, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Bitburner JA display fixture</title>
<style>body{background:#090e12;color:#b7ffc0;font:16px monospace;margin:40px;max-width:1000px}nav{display:flex;gap:24px;border-bottom:1px solid #285;padding:20px}section{padding:28px;background:#151e23;margin-top:24px;max-width:740px}button{padding:8px 18px;margin-right:12px}pre{background:#080b10;color:#ccc;padding:16px}</style>
<h1>Bitburner JA — 表示アダプター検証用画面</h1><p>ゲームの実画面ではありません。Steam・セーブデータは使用していません。</p>
<nav><span id="label">Stats</span><span>Terminal</span><span>Documentation</span><span>Options</span></nav>
<section class="MuiPaper-root"><p id="welcome">Welcome to Bitburner, a cyberpunk-themed incremental RPG! The game takes place in a dark, dystopian future... The year is 2077...</p><p>This tutorial will show you the basics of the game. You may skip the tutorial at any time.</p><button>Next</button><button>Exit Tutorial</button></section>
<section><h2>NS.hack()</h2><p>Steal a server's money.</p><pre id="code">export async function main(ns) {\n  await ns.hack("n00dles");\n  ns.tprint("Stats");\n}</pre><code id="inline">Stats</code><input value="Stats"><div contenteditable="true">Stats</div><div id="terminal">Stats</div><div class="react-draggable">Stats</div><p id="ordinary">The</p><p id="unknown">Untranslated text remains in English.</p></section>
<script defer src="${runtime}"></script>
<script>
document.addEventListener('DOMContentLoaded',async()=>{
const errors=[];const check=(v,m)=>{if(!v)errors.push(m)};const pause=()=>new Promise(r=>setTimeout(r,30));
await pause();
const label=document.querySelector('#label');const code=document.querySelector('#code');const baseline=code.textContent;
check(label.textContent==='ステータス','Japanese initial');check(document.querySelector('#welcome').textContent.includes('ようこそ'),'tutorial');
for(const s of ['#inline','#terminal','.react-draggable','[contenteditable]'])check(document.querySelector(s).textContent==='Stats','protected '+s);
check(document.querySelector('input').value==='Stats','input');check(document.querySelector('#ordinary').textContent==='The','tutorial context');
const control=document.querySelector('[data-bitburner-ja]');control.click();await pause();check(label.textContent==='Stats','English restore');
check(localStorage.getItem('bitburner-ja.locale.v1')==='en','language persisted');control.click();await pause();
label.firstChild.data='Terminal';await pause();check(label.textContent==='ターミナル','updated text');
const added=document.createElement('p');added.textContent='Parameters';document.body.appendChild(added);await pause();check(added.textContent==='引数','added element');
control.click();await pause();check(label.textContent==='Terminal','updated original restore');check(added.textContent==='Parameters','added original restore');
control.click();await pause();check(code.textContent===baseline,'code preserved');check(document.querySelector('#unknown').textContent==='Untranslated text remains in English.','fallback');
check(document.documentElement.lang==='ja','lang attribute');check(document.documentElement.scrollWidth<=1280,'viewport width');
document.querySelector('[data-bitburner-ja="help-open"]').click();await pause();
let dialog=document.querySelector('#bitburner-ja-help');check(dialog&&dialog.open,'help dialog opens');
let select=dialog.querySelector('select');check(select.options.length===12,'12 API pages');select.value='NS.scan';select.dispatchEvent(new Event('change'));await pause();
check(dialog.textContent.includes('構文エラー'),'upstream scan warning');
Array.from(dialog.querySelectorAll('button')).find(b=>b.textContent==='エラーを調べる').click();await pause();
let errorInput=dialog.querySelector('textarea');errorInput.value='scan: Invalid host: unknown';errorInput.dispatchEvent(new Event('input'));
Array.from(dialog.querySelectorAll('button')).find(b=>b.textContent==='説明を表示').click();await pause();
check(dialog.textContent.includes('対象のホストを見つけられません'),'Japanese error explanation');
dialog.close();await pause();check(!document.querySelector('#bitburner-ja-help'),'help dialog closes');
const result=document.createElement('pre');result.id='test-result';result.textContent=errors.length?'FAIL '+JSON.stringify(errors):'PASS all browser checks';document.body.appendChild(result);
});</script></html>`);
  try {
    const result = spawnSync(chrome, ['--headless', '--disable-gpu', '--in-process-gpu', '--disable-software-rasterizer', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--user-data-dir=' + path.join(dir, 'profile'), '--window-size=1280,960', '--virtual-time-budget=3000', '--screenshot=' + path.join(root, 'test-output/ui-preview.png'), '--dump-dom', pathToFileURL(file).href], { encoding: 'utf8', timeout: 30000, windowsHide: true, maxBuffer: 8 * 1024 * 1024 });
    assert.ifError(result.error);
    fs.writeFileSync(path.join(root, 'test-output/browser-dom.html'), result.stdout || '');
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /<pre id="test-result">PASS all browser checks<\/pre>/);
    assert.ok(fs.statSync(path.join(root, 'test-output/ui-preview.png')).size > 1000);
  } finally {
    // Chromium can briefly retain profile handles after its parent exits.
    try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 }); } catch { /* fixture remains in TEMP */ }
  }
});
