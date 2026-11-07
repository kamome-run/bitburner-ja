/* Display-only preview adapter. Text nodes are never replaced as DOM objects. */
(() => {
  'use strict';
  const translator = BitburnerJaCore.createTranslator(BITBURNER_JA_ENTRIES);
  const tutorialText = new Set(BITBURNER_JA_ENTRIES.filter(e => e.id.startsWith('tutorial.')).map(e => BitburnerJaCore.normalize(e.en)));
  const original = new WeakMap();
  const storageKey = 'bitburner-ja.locale.v1';
  let locale = 'ja';
  try { locale = localStorage.getItem(storageKey) === 'en' ? 'en' : 'ja'; } catch { /* storage may be disabled */ }
  const protectedSelector = 'script,style,pre,code,kbd,samp,input,textarea,select,[contenteditable],.monaco-editor,.monaco-hover,#terminal,.react-draggable,[data-bitburner-ja], [data-ja-preserve]';
  let observer;
  let control;
  let help;
  function renderText(node) {
    if (!node.parentElement || node.parentElement.closest(protectedSelector)) return;
    const previous = original.get(node);
    // A new React render may have assigned a new English value to the same node.
    const source = previous && node.data === previous.display ? previous.source : node.data;
    if (tutorialText.has(BitburnerJaCore.normalize(source))) {
      const panel = node.parentElement.closest('.MuiPaper-root');
      if (!panel || ![...panel.querySelectorAll('button')].some(b => /^(Exit Tutorial|Finish Tutorial|チュートリアルを終了|チュートリアルを完了)$/u.test(b.textContent.trim()))) return;
    }
    const display = translator.text(source, locale);
    if (display !== node.data) node.data = display;
    original.set(node, { source, display });
  }
  function visit(node) {
    if (node.nodeType === 3) { renderText(node); return; }
    if (node.nodeType !== 1 || node.closest(protectedSelector)) return;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) renderText(walker.currentNode);
  }
  function observe() { observer.observe(document.body, { subtree: true, childList: true, characterData: true }); }
  function setLocale(next) {
    locale = next === 'en' ? 'en' : 'ja';
    try { localStorage.setItem(storageKey, locale); } catch { /* no save data access */ }
    observer.disconnect();
    document.documentElement.lang = locale;
    visit(document.body);
    control.textContent = locale === 'ja' ? 'English' : '日本語';
    control.setAttribute('aria-label', locale === 'ja' ? 'Switch to English' : '日本語に切り替え');
    help?.refresh();
    observe();
  }
  function start() {
    const style = document.createElement('style');
    style.textContent = 'html[lang="ja"] body{font-family:"Yu Gothic UI",Meiryo,monospace} html[lang="ja"] .MuiTypography-root,html[lang="ja"] .MuiButton-root{font-family:inherit;line-break:strict;overflow-wrap:anywhere} [data-bitburner-ja="locale"]{position:fixed;right:12px;top:8px;z-index:20000;padding:6px 12px;background:#111;color:#0f0;border:1px solid #0f0;cursor:pointer;font:14px "Yu Gothic UI",sans-serif}';
    document.head.appendChild(style);
    control = document.createElement('button');
    control.type = 'button';
    control.dataset.bitburnerJa = 'locale';
    control.addEventListener('click', () => setLocale(locale === 'ja' ? 'en' : 'ja'));
    document.body.appendChild(control);
    observer = new MutationObserver(records => {
      observer.disconnect();
      for (const record of records) {
        if (record.type === 'characterData') renderText(record.target);
        else for (const node of record.addedNodes) visit(node);
      }
      observe();
    });
    help = BitburnerJaHelpUI.mount({ document, catalog: BITBURNER_JA_HELP, getLocale: () => locale, toggleLocale: () => setLocale(locale === 'ja' ? 'en' : 'ja') });
    setLocale(locale);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
