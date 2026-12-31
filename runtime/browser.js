/* Display-only preview adapter. Text nodes are never replaced as DOM objects. */
(() => {
  'use strict';
  const translator = BitburnerJaCore.createTranslator(BITBURNER_JA_ENTRIES.filter(e => !/^(offline|overview|startup)\./u.test(e.id)));
  const startupWarning = BITBURNER_JA_ENTRIES.find(e => e.id === 'startup.skipped');
  const stats = BitburnerJaCore.createTranslator(BITBURNER_JA_ENTRIES.filter(e => e.id.startsWith('overview.') || e.id === 'ui.money'));
  const offline = BitburnerJaCore.createTranslator(BITBURNER_JA_ENTRIES.filter(e => e.id.startsWith('offline.')));
  const tutorialText = new Set(BITBURNER_JA_ENTRIES.filter(e => e.id.startsWith('tutorial.')).map(e => BitburnerJaCore.normalize(e.en)));
  const editorHintText = new Set(BITBURNER_JA_ENTRIES.filter(e => e.id.startsWith('editorHint.')).map(e => BitburnerJaCore.normalize(e.en)));
  const original = new WeakMap();
  const originalAttributes = new WeakMap();
  const bindGameLocale = connectGameLocale(globalThis.webpackChunkbitburner);
  let locale;
  const protectedSelector = 'script,style,pre,code,kbd,samp,input,textarea,select,[contenteditable],.monaco-editor,.monaco-hover,#terminal,[data-bitburner-ja], [data-ja-preserve]';
  const isTutorialExit = button => /^(Exit Tutorial|Finish Tutorial|チュートリアルを終了|チュートリアルを完了)$/u.test(button.textContent.trim());
  function isOverview(region) {
    return [...region.querySelectorAll('button')].some(b => b.getAttribute('aria-label') === 'expand or collapse character overview');
  }
  function isTutorialOverview(region) {
    return isOverview(region) && [...region.querySelectorAll('button')].some(isTutorialExit);
  }
  function isProtected(element) {
    if (element.closest(protectedSelector)) return true;
    const draggable = element.closest('.react-draggable');
    return Boolean(draggable && !isOverview(draggable));
  }
  let observer;
  let maps;
  // React splits the heading into three text nodes and renders amounts in spans.
  // Match the heading before translating short fragments such as "You gained".
  function offlineText(element, source) {
    if (locale !== 'ja' || !element.closest('.MuiModal-root')) return;
    const list = element.closest('ul');
    const heading = list ? list.previousElementSibling : element;
    if (!heading || heading.nextElementSibling?.tagName !== 'UL') return;
    const title = heading.textContent;
    if (!title.startsWith('Offline for ') && !title.startsWith(offline.t('offline.elapsed'))) return;
    if (list) return offline.has(source) ? offline.text(source.trim(), locale) : undefined;
    const duration = /^(?:Offline for )?((?:\d+ days? )?(?:\d+ hours? )?(?:\d+ minutes? )?\d+ seconds?)(?:\. While you were offline:)?$/u.exec(source);
    if (!duration) return offline.has(source) ? offline.text(source.trim(), locale) : undefined;
    const units = { day: '日', hour: '時間', minute: '分', second: '秒' };
    const elapsed = duration[1].replace(/ (day|hour|minute|second)s? ?/gu, (_, unit) => units[unit]);
    return (source.startsWith('Offline') ? offline.t('offline.elapsed') : '') + elapsed +
      (source.endsWith(':') ? offline.t('offline.summary') : '');
  }
  function renderText(node) {
    if (!node.parentElement || isProtected(node.parentElement)) return;
    const previous = original.get(node);
    // A new React render may have assigned a new English value to the same node.
    const source = previous && node.data === previous.display ? previous.source : node.data;
    const region = node.parentElement.closest('.react-draggable');
    if (region && !isTutorialOverview(region)) {
      // Custom overview-* hooks, numeric cells and work descriptions are not labels.
      if (node.parentElement.closest('th[scope="row"]')) {
        const display = stats.text(source, locale);
        if (display !== node.data) node.data = display;
        original.set(node, { source, display });
        return;
      }
      if (!node.parentElement.closest('.drag') || source.trim() !== 'Overview') return;
    }
    if (editorHintText.has(BitburnerJaCore.normalize(source)) && ![...node.parentElement.querySelectorAll('code')].some(code => code.textContent === 'nano FILENAME')) return;
    if (tutorialText.has(BitburnerJaCore.normalize(source))) {
      const panel = node.parentElement.closest('.MuiPaper-root');
      if (!panel || ![...panel.querySelectorAll('button')].some(isTutorialExit)) return;
    }
    const display = offlineText(node.parentElement, source) ?? translator.text(source, locale);
    if (display !== node.data) node.data = display;
    original.set(node, { source, display });
  }
  function renderAttributes(element) {
    if (element.nodeType !== 1 || element.closest('script,style,pre,code,kbd,samp,[contenteditable],.monaco-editor,.monaco-hover,#terminal,[data-bitburner-ja],[data-ja-preserve]')) return;
    const draggable = element.closest('.react-draggable');
    if (draggable && !isTutorialOverview(draggable)) return;
    const values = originalAttributes.get(element) || {};
    for (const name of ['placeholder', 'title']) {
      const value = element.getAttribute(name); if (value === null) continue;
      const previous = values[name]; const source = previous && value === previous.display ? previous.source : value;
      const display = translator.text(source, locale);
      if (value !== display) element.setAttribute(name, display);
      values[name] = { source, display };
    }
    originalAttributes.set(element, values);
  }
  function visit(node) {
    if (node.nodeType === 3) { renderText(node); return; }
    if (node.nodeType !== 1) return;
    renderAttributes(node);
    if (isProtected(node)) return;
    for (const element of node.querySelectorAll('[placeholder],[title]')) renderAttributes(element);
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) renderText(walker.currentNode);
  }
  function observe() { observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title'] }); }
  // Keep #terminal protected. Only change the game's warning immediately
  // below the version banner, never the history or a script's printed text.
  let startupTerminal;
  function renderStartupWarning() {
    const history = startupTerminal?.outputHistory;
    if (history?.[1]?.color !== 'warn' || history[1].text !== startupWarning.en ||
        !history[0]?.text?.startsWith('Bitburner v3.0.2 ')) return;
    const rows = document.getElementById('terminal')?.children;
    if (rows?.[0]?.textContent !== history[0].text) return;
    const node = rows[1]?.querySelector('div.MuiTypography-root > span:only-child')?.firstChild;
    if (node?.nodeType !== 3 || (node.data !== startupWarning.en && node.data !== startupWarning.ja)) return;
    if (node.data !== startupWarning[locale]) node.data = startupWarning[locale];
  }
  function setLocale(next, terminal) {
    startupTerminal = terminal;
    if (locale === next) return;
    locale = next;
    observer.disconnect();
    document.documentElement.lang = locale;
    visit(document.body);
    renderStartupWarning();
    maps?.refresh();
    observe();
  }
  function start() {
    const style = document.createElement('style');
    style.textContent = 'html[lang="ja"] body{font-family:Consolas,"Yu Gothic UI",Meiryo,monospace} html[lang="ja"] .MuiTypography-root,html[lang="ja"] .MuiButton-root{font-family:inherit;line-break:strict;overflow-wrap:anywhere}';
    document.head.appendChild(style);
    observer = new MutationObserver(records => {
      observer.disconnect();
      const overviewRegions = new Set();
      let mapsChanged = false;
      for (const record of records) {
        if (record.type === 'characterData') { renderText(record.target); if(record.target.parentElement?.closest('[data-bitburner-ja-map-host]'))mapsChanged=true; }
        else if (record.type === 'attributes') renderAttributes(record.target);
        else {
          if(!record.target?.closest?.('[data-bitburner-ja]'))mapsChanged=true;
          for (const node of record.addedNodes) visit(node);
          const region = record.target?.closest?.('.react-draggable');
          if (region && isOverview(region)) overviewRegions.add(region);
        }
      }
      for (const region of overviewRegions) visit(region);
      if (startupTerminal) renderStartupWarning();
      observe();
      if(mapsChanged)maps?.schedule();
    });
    if (bindGameLocale) bindGameLocale(setLocale);
    else setLocale('ja');
    maps = BitburnerJaMapsUI.mount({ document, catalog: BITBURNER_JA_MAPS, getLocale: () => locale });
    maps.refresh();
  }
  if (document.readyState === 'loading' || (bindGameLocale && document.readyState === 'interactive')) document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
