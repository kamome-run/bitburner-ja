import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
const root = path.resolve(import.meta.dirname, '..');
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
test('Chromium display adapter: language, dynamic DOM, code protection, Unicode layout', { skip: !chrome }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bbja-browser-'));
  fs.mkdirSync(path.join(root, 'test-output'), { recursive: true });
  const file = path.join(dir, 'fixture.html');
  const fixtureUrl = pathToFileURL(file).href + '?noScripts';
  const runtime = pathToFileURL(path.join(root, 'dist/bitburner-ja.runtime.js')).href;
  fs.writeFileSync(file, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Bitburner JA display fixture</title>
<style>body{background:#090e12;color:#b7ffc0;font:16px monospace;margin:40px;max-width:1000px}nav{display:flex;gap:24px;border-bottom:1px solid #285;padding:20px}section{padding:28px;background:#151e23;margin-top:24px;max-width:740px}button{padding:8px 18px;margin-right:12px}pre{background:#080b10;color:#ccc;padding:16px}</style>
<h1>Bitburner JA — 表示アダプター検証用画面</h1><p>ゲームの実画面ではありません。Steam・セーブデータは使用していません。</p>
<nav><span id="label">Stats</span><span>Terminal</span><span>Documentation</span><span>Options</span></nav>
<section class="MuiPaper-root"><p id="welcome">Welcome to Bitburner, a cyberpunk-themed incremental RPG! The game takes place in a dark, dystopian future... The year is 2077...</p><p>This tutorial will show you the basics of the game. You may skip the tutorial at any time.</p><button>Next</button><button>Exit Tutorial</button></section>
<section><h2>NS.hack()</h2><p>Steal a server's money.</p><pre id="code">export async function main(ns) {\n  await ns.hack("n00dles");\n  ns.tprint("Stats");\n}</pre><code id="inline">Stats</code><input value="Stats"><div contenteditable="true">Stats</div><div id="terminal">Stats</div><div class="react-draggable">Stats</div><p id="ordinary">The</p><p id="unknown">Untranslated text remains in English.</p></section>
<script>
const game = {Locale:'ja'};
let sync;
const pages = {'en/index.md':'# Documentation','nsDoc/bitburner.ns.md':'## NS interface'};
const warning='Skipped loading player scripts during startup';
const terminalState={outputHistory:[{text:'Bitburner v3.0.2 (5b36fe2)',color:'primary'},{text:warning,color:'warn'},{text:warning,color:'primary'}]};
const webpackModules = {301227:{w:game}, 105425:{WB:{subscribe(f){sync=f}}}, 151349:{gX:pages},933138:{B:terminalState}};
const load = id => webpackModules[id];
load.m = {};
window.webpackChunkbitburner = {push(item){item[2](load)}};
function choose(value){game.Locale=value;sync()}
</script>
<script defer src="${runtime}"></script>
<script>
document.addEventListener('DOMContentLoaded',async()=>{
const errors=[];const check=(v,m)=>{if(!v)errors.push(m)};const pause=()=>new Promise(r=>setTimeout(r,30));
await pause();
const label=document.querySelector('#label');const code=document.querySelector('#code');const baseline=code.textContent;
check(label.textContent==='ステータス','Japanese initial');check(document.querySelector('#welcome').textContent.includes('ようこそ'),'tutorial');
for(const s of ['#inline','#terminal','.react-draggable','[contenteditable]'])check(document.querySelector(s).textContent==='Stats','protected '+s);
check(document.querySelector('input').value==='Stats','input');check(document.querySelector('#ordinary').textContent==='The','tutorial context');
check(!document.querySelector('[data-bitburner-ja="locale"],[data-bitburner-ja="help-open"]'),'no floating buttons');
check(pages['en/index.md']==='# ドキュメント','guide Japanese');
check(pages['nsDoc/bitburner.ns.md']==='## NS インターフェース','API Japanese');
const modal=document.createElement('div');modal.className='MuiModal-root';
modal.innerHTML='<p></p><ul><li>Your scripts generated <span>$0.000</span></li><li>Your Hacknet Nodes generated <span>$12.300</span></li><li>You gained <span>0.000</span> reputation divided amongst your factions</li></ul>';
const heading=modal.firstChild;
heading.append('Offline for ','8 seconds','. While you were offline:');
const money=modal.querySelectorAll('span')[1];
const before=modal.textContent;
document.body.append(modal);await pause();
check(heading.textContent==='オフライン時間：8秒　その間の成果','split offline time');
check(modal.textContent.includes('スクリプトの収入：$0.000'),'script income');
check(modal.textContent.includes('Hacknet ノードの産出量：$12.300')&&money===modal.querySelectorAll('span')[1],'Hacknet amount preserved');
check(modal.textContent.includes('獲得した評判：0.000（所属する各派閥に分配）'),'offline reputation');
const overview=document.createElement('div');overview.className='react-draggable';
const names=['HP','Money','Hack','Str','Def','Dex','Agi','Cha','Int'];
overview.innerHTML='<div class="drag"><p>Overview</p><button aria-label="expand or collapse character overview"></button></div><table>'+
  names.map(name=>'<tr><th scope="row"><p>'+name+'&nbsp;</p></th><td>1</td><td><p id="overview-'+name.toLowerCase()+'-hook">Stats</p></td></tr>').join('')+'</table>';
const overviewBefore=overview.textContent;
const ordinary=document.createElement('p');ordinary.textContent='Hack';
document.body.append(ordinary,overview);await pause();
check(overview.querySelector('.drag p').textContent==='キャラクター概要','overview title');
check([...overview.querySelectorAll('th')].map(th=>th.textContent.trim()).join(',')==='体力,所持金,ハッキング,筋力,防御力,器用さ,敏捷性,カリスマ,知能','overview labels');
check(ordinary.textContent==='Hack'&&overview.querySelector('#overview-hack-hook').textContent==='Stats','preserve ordinary words and hook content');
const terminal=document.createElement('ul');terminal.id='terminal';
terminal.innerHTML=terminalState.outputHistory.map(item=>'<li><div class="MuiTypography-root"><span>'+item.text+'</span></div></li>').join('');
document.getElementById('terminal').replaceWith(terminal);await pause();
check(terminal.children[0].textContent==='Bitburner v3.0.2 (5b36fe2)','original version banner');
check(terminal.children[1].textContent==='起動時にプレイヤーのスクリプトの読み込みをスキップしました。','startup warning');
check(terminal.children[2].textContent===warning&&terminalState.outputHistory[1].text===warning,'preserve player output and history');
choose('en');await pause();check(label.textContent==='Stats','English restore');
check(terminal.children[1].textContent===warning,'startup English restore');
terminalState.outputHistory[1].color='primary';
check(overview.textContent===overviewBefore,'overview English restore');
check(modal.textContent===before,'offline English restore');
heading.textContent='Offline for 1 day 2 hours 0 minutes 1 second. While you were offline:';
check(pages['en/index.md']==='# Documentation','guide English');
check(pages['nsDoc/bitburner.ns.md']==='## NS interface','API English');
choose('ja');await pause();
check(heading.textContent==='オフライン時間：1日2時間0分1秒　その間の成果','multi-unit offline time');
check(terminal.children[1].textContent===warning,'same text without game warning remains unchanged');
label.firstChild.data='Terminal';await pause();check(label.textContent==='ターミナル','updated text');
const added=document.createElement('p');added.textContent='Parameters';document.body.appendChild(added);await pause();check(added.textContent==='引数','added element');
choose('en');await pause();check(label.textContent==='Terminal','updated original restore');check(added.textContent==='Parameters','added original restore');
choose('ja');await pause();check(code.textContent===baseline,'code preserved');check(document.querySelector('#unknown').textContent==='Untranslated text remains in English.','fallback');
check(document.documentElement.lang==='ja','lang attribute');check(document.documentElement.scrollWidth<=1280,'viewport width');
const result=document.createElement('pre');result.id='test-result';result.textContent=errors.length?'FAIL '+JSON.stringify(errors):'PASS all browser checks';document.body.appendChild(result);
});</script></html>`);
  // Windows launchers can return before --dump-dom produces any output.
  // Connect only to the temporary profile's loopback DevTools endpoint.
  const profile = path.join(dir, 'profile');
  const child = spawn(chrome, ['--headless', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--user-data-dir=' + profile, '--window-size=1280,960',
    '--remote-debugging-port=0', fixtureUrl], { windowsHide: true, stdio: 'ignore' });
  let socket, launchError;
  child.on('error', error => { launchError = error; });
  const deadline = Date.now() + 20000;
  async function until(read) {
    while (Date.now() < deadline) {
      if (launchError) throw launchError;
      const value = await read();
      if (value) return value;
      await delay(100);
    }
    throw Error('Timed out waiting for ' + read.name);
  }
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    const port = await until(function debugPort() {
      return fs.existsSync(portFile) && Number(fs.readFileSync(portFile, 'utf8').split('\n')[0]);
    });
    const target = await until(async function fixtureTab() {
      const response = await fetch('http://127.0.0.1:' + port + '/json/list');
      return (await response.json()).find(tab => tab.url === fixtureUrl);
    });
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    let id = 0;
    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error(method + ' timed out')), 5000);
        socket.onmessage = event => {
          const message = JSON.parse(event.data);
          if (message.id !== id) return;
          clearTimeout(timer);
          if (message.error) reject(Error(message.error.message));
          else resolve(message.result);
        };
        socket.send(JSON.stringify({ id: ++id, method, params }));
      });
    }
    const evaluate = async expression => (await send('Runtime.evaluate', { expression })).result.value;
    const result = await until(function fixtureResult() { return evaluate('document.querySelector("#test-result")?.textContent'); });
    fs.writeFileSync(path.join(root, 'test-output/browser-dom.html'), await evaluate('document.documentElement.outerHTML'));
    const screenshot = Buffer.from((await send('Page.captureScreenshot')).data, 'base64');
    fs.writeFileSync(path.join(root, 'test-output/ui-preview.png'), screenshot);
    assert.equal(result, 'PASS all browser checks');
    assert.ok(screenshot.length > 1000);
  } finally {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ id: 0, method: 'Browser.close' }));
      socket.close();
      await delay(400);
    } else if (child.exitCode === null) child.kill();
    // Chromium can briefly retain profile handles after its parent exits.
    try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 }); } catch { /* fixture remains in TEMP */ }
  }
});
