(function (root) {
  'use strict';
  function mount({ document, catalog, getLocale, toggleLocale }) {
    const { decodeText, markdownBlocks, explain } = BitburnerJaHelpCore;
    const apiIndex = new Map(catalog.pages.map(page => [`./bitburner.${page.id.toLowerCase()}.md`, page.id]));
    let dialog = null; let content; let title; let close; let language; let apiTab; let errorsTab;
    let selectedApi = catalog.pages[0].id; let tab = 'api'; let input = ''; let showResults = false;
    const text = key => catalog.labels[key][getLocale()];
    const make = (tag, value) => { const element = document.createElement(tag); if (value !== undefined) element.textContent = value; return element; };
    const action = (label, handler) => { const button = make('button', label); button.type = 'button'; button.addEventListener('click', handler); return button; };
    const launcher = action(text('open'), open);
    launcher.dataset.bitburnerJa = 'help-open';
    launcher.setAttribute('aria-haspopup', 'dialog');
    document.body.appendChild(launcher);
    const style = make('style');
    style.textContent = '[data-bitburner-ja="help-open"]{position:fixed;right:116px;top:8px;z-index:20000;padding:6px 12px;background:#111;color:#0f0;border:1px solid #0f0;cursor:pointer;font:14px "Yu Gothic UI",sans-serif} #bitburner-ja-help{box-sizing:border-box;width:min(960px,94vw);max-height:90vh;background:#10191d;color:#d5f5df;border:1px solid #5c8;padding:20px;font:15px/1.7 "Yu Gothic UI",Meiryo,sans-serif;overflow:auto;overflow-wrap:anywhere} #bitburner-ja-help::backdrop{background:#000b} #bitburner-ja-help header,#bitburner-ja-help nav{display:flex;gap:12px;align-items:center;flex-wrap:wrap} #bitburner-ja-help header h2{flex:1;margin:0} #bitburner-ja-help button,#bitburner-ja-help select{font:inherit;padding:5px 10px;background:#192b28;color:#dcffe4;border:1px solid #698;cursor:pointer} #bitburner-ja-help nav{margin:16px 0} #bitburner-ja-help [aria-pressed="true"]{background:#315f4c} #bitburner-ja-help pre{white-space:pre;overflow:auto;background:#050909;color:#eff;padding:12px;max-width:100%;font:13px/1.6 monospace} #bitburner-ja-help code{font-family:monospace;color:#eff} #bitburner-ja-help table{border-collapse:collapse;width:100%;table-layout:auto} #bitburner-ja-help td,#bitburner-ja-help th{border:1px solid #365;padding:8px;text-align:left;vertical-align:top} #bitburner-ja-help td p,#bitburner-ja-help th p{margin:0} #bitburner-ja-help textarea{box-sizing:border-box;width:100%;min-height:180px;font:13px/1.5 monospace;background:#050909;color:#eff;padding:10px} #bitburner-ja-help .ja-note{border-left:4px solid #da5;padding:12px;background:#29271b} #bitburner-ja-help .ja-reference{color:#9bc;text-decoration:underline dotted} #bitburner-ja-help .ja-error{border:1px solid #365;margin-top:14px;padding:12px}';
    document.head.appendChild(style);
    function inline(parent, source) {
      const regex = /`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)/gu;
      let cursor = 0;
      for (const match of source.matchAll(regex)) {
        parent.appendChild(document.createTextNode(decodeText(source.slice(cursor, match.index))));
        if (match[1] !== undefined) parent.appendChild(make('code', match[1]));
        else {
          const target = apiIndex.get(match[3]);
          if (target) parent.appendChild(action(decodeText(match[2]), () => { selectedApi = target; renderContent(); }));
          else {
            const reference = make('span', decodeText(match[2]));
            reference.className = 'ja-reference'; reference.title = match[3]; parent.appendChild(reference);
          }
        }
        cursor = match.index + match[0].length;
      }
      parent.appendChild(document.createTextNode(decodeText(source.slice(cursor))));
    }
    function renderMarkdown(parent, markdown) {
      const stack = [parent];
      for (const block of markdownBlocks(markdown)) {
        if (block.kind === 'tableTags') {
          for (const tag of block.tags) {
            const closing = tag.startsWith('</'); const name = tag.replace(/[<>/]/gu, '');
            if (closing) { if (stack.length > 1 && stack.at(-1).tagName.toLowerCase() === name) stack.pop(); }
            else { const element = make(name); stack.at(-1).appendChild(element); stack.push(element); }
          }
        } else if (block.kind === 'code') {
          const pre = make('pre'); pre.appendChild(make('code', block.text)); stack.at(-1).appendChild(pre);
        } else {
          const element = make(block.kind === 'heading' ? 'h' + block.level : 'p');
          inline(element, block.text); stack.at(-1).appendChild(element);
        }
      }
    }
    function renderContent() {
      content.replaceChildren();
      apiTab.setAttribute('aria-pressed', String(tab === 'api')); errorsTab.setAttribute('aria-pressed', String(tab === 'errors'));
      if (tab === 'api') {
        content.appendChild(make('p', text('scope').replace('{count}', String(catalog.pages.length))));
        const label = make('label', text('choose')); const select = make('select'); select.setAttribute('aria-label', text('choose'));
        for (const page of catalog.pages) { const option = make('option', page.id); option.value = page.id; select.appendChild(option); }
        select.value = selectedApi; select.addEventListener('change', () => { selectedApi = select.value; renderContent(); });
        label.appendChild(select); content.appendChild(label);
        const page = catalog.pages.find(p => p.id === selectedApi);
        if (page.notes) { const note = make('aside', text('note') + '：' + page.notes[getLocale()]); note.className = 'ja-note'; content.appendChild(note); }
        renderMarkdown(content, page[getLocale()]);
      } else {
        content.appendChild(make('p', text('errorIntro')));
        const label = make('label', text('errorInput')); const textarea = make('textarea'); textarea.maxLength = 20000; textarea.value = input;
        textarea.setAttribute('aria-label', text('errorInput')); textarea.addEventListener('input', () => { input = textarea.value; });
        label.appendChild(textarea); content.appendChild(label);
        const buttons = make('nav');
        buttons.appendChild(action(text('explain'), () => { input = textarea.value; showResults = true; renderContent(); }));
        buttons.appendChild(action(text('clear'), () => { input = ''; showResults = false; renderContent(); })); content.appendChild(buttons);
        if (showResults) {
          const matches = explain(input, catalog.errors); const result = make('section'); result.setAttribute('aria-live', 'polite');
          result.appendChild(make('h3', !input.trim() ? text('empty') : input.length > 20000 ? text('tooLong') : matches.length ? text('candidates') : text('noMatch')));
          for (const match of matches) {
            const entry = match[getLocale()]; const card = make('article'); card.className = 'ja-error';
            card.appendChild(make('h4', entry.title)); card.appendChild(make('p', text('meaning') + '：' + entry.meaning)); card.appendChild(make('p', text('action') + '：' + entry.action)); result.appendChild(card);
          }
          content.appendChild(result);
        }
      }
    }
    function refresh() {
      launcher.textContent = text('open');
      if (!dialog) return;
      title.textContent = text('title'); close.textContent = text('close'); language.textContent = text('language'); apiTab.textContent = text('api'); errorsTab.textContent = text('errors'); renderContent();
    }
    function open() {
      if (dialog) return;
      dialog = make('dialog'); dialog.id = 'bitburner-ja-help'; dialog.dataset.bitburnerJa = 'help-dialog'; dialog.setAttribute('aria-labelledby', 'bitburner-ja-help-title');
      const header = make('header'); title = make('h2'); title.id = 'bitburner-ja-help-title';
      close = action('', () => dialog.close()); language = action('', toggleLocale);
      header.appendChild(title); header.appendChild(language); header.appendChild(close); dialog.appendChild(header);
      const nav = make('nav'); apiTab = action('', () => { tab = 'api'; renderContent(); }); errorsTab = action('', () => { tab = 'errors'; renderContent(); });
      nav.appendChild(apiTab); nav.appendChild(errorsTab); dialog.appendChild(nav); content = make('div'); dialog.appendChild(content);
      dialog.addEventListener('keydown', event => event.stopPropagation());
      dialog.addEventListener('close', () => { const old = dialog; dialog = null; input = ''; showResults = false; content.replaceChildren(); old.remove(); launcher.focus(); });
      document.body.appendChild(dialog); refresh(); dialog.showModal();
    }
    return { refresh };
  }
  root.BitburnerJaHelpUI = { mount };
})(globalThis);
