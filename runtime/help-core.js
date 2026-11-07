(function (root) {
  'use strict';
  function explain(input, rules) {
    if (typeof input !== 'string' || input.length > 20000) return [];
    const text = input.replace(/\u200b/gu, '');
    return rules.filter(rule => text.includes(rule.match));
  }
  function decodeText(text) {
    return text.replace(/<!--.*?-->/gu, '').replace(/&(lt|gt|amp|quot|#39);/gu, (_, entity) => ({lt:'<',gt:'>',amp:'&',quot:'"','#39':"'"})[entity]).replace(/\\([\[\]*#|])/gu, '$1');
  }
  function markdownBlocks(markdown) {
    const blocks = []; let inCode = false; let language = ''; let code = [];
    for (const line of markdown.split('\n')) {
      if (line.startsWith('```')) {
        if (inCode) { blocks.push({ kind: 'code', language, text: code.join('\n') + '\n' }); code = []; }
        else language = line.slice(3);
        inCode = !inCode; continue;
      }
      if (inCode) { code.push(line); continue; }
      const tags = line.match(/<\/?(?:table|thead|tbody|tr|th|td)>/gu);
      if (tags && tags.join('') === line.trim()) { blocks.push({ kind: 'tableTags', tags }); continue; }
      if (!line.trim() || line.startsWith('<!--') || line.startsWith('[Home]')) continue;
      const heading = line.match(/^(#{1,6}) (.+)$/u);
      if (heading) blocks.push({ kind: 'heading', level: Math.min(heading[1].length + 1, 6), text: heading[2] });
      else if (/^\*\*.+\*\*$/u.test(line)) blocks.push({ kind: 'heading', level: 3, text: line.slice(2, -2) });
      else blocks.push({ kind: 'paragraph', text: line });
    }
    return blocks;
  }
  root.BitburnerJaHelpCore = { explain, decodeText, markdownBlocks };
  if (typeof module !== 'undefined') module.exports = root.BitburnerJaHelpCore;
})(globalThis);
