/* Bitburner JA: independent display adapter, 2026. No game API mutation. */
(function (root) {
  'use strict';
  const normalize = s => s.replace(/\s+/gu, ' ').trim();
  function createTranslator(entries) {
    const byId = new Map(entries.map(e => [e.id, e]));
    const byEnglish = new Map(entries.filter(e => !/\{\w+\}/u.test(e.en)).map(e => [normalize(e.en), e]));
    const slotTypes = {integer:'[0-9][0-9,]{0,24}',sourceFile:'SF[0-9]{1,2}\\.[0-9]{1,2}',program:'[A-Za-z0-9_-]{1,80}\\.exe',city:'(?:Sector-12|Aevum|Volhaven|Chongqing|New Tokyo|Ishima)',amount:'\\$?[0-9][0-9,.]{0,24}[A-Za-z%]{0,3}'};
    const escape = s => s.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
    const patterns = entries.filter(e => e.slots).map(entry => {
      const names = []; let cursor = 0; let expression = '^';
      for (const match of entry.en.matchAll(/\{(\w+)\}/gu)) {
        names.push(match[1]); expression += escape(entry.en.slice(cursor, match.index)) + '(' + slotTypes[entry.slots[match[1]]] + ')'; cursor = match.index + match[0].length;
      }
      return {entry,names,regex:new RegExp(expression + escape(entry.en.slice(cursor)) + '$','u')};
    });
    function interpolate(text, values = {}) {
      return text.replace(/\{(\w+)\}/gu, (full, name) => Object.hasOwn(values, name) ? String(values[name]) : full);
    }
    return {
      t(id, locale = 'ja', values = {}) {
        const e = byId.get(id);
        return e ? interpolate(locale === 'ja' && e.ja ? e.ja : e.en, values) : id;
      },
      text(source, locale) {
        const e = byEnglish.get(normalize(source));
        if (locale !== 'ja') return source;
        if (source.startsWith('New update!\n') && source.includes('## v3.0.2 Release:')) {
          return source.split('\n').map(line => byEnglish.get(normalize(line))?.ja ?? line).join('\n');
        }
        if (!e && source.length <= 500) {
          for (const pattern of patterns) {
            const match = pattern.regex.exec(normalize(source)); if (!match) continue;
            return interpolate(pattern.entry.ja, Object.fromEntries(pattern.names.map((name,i) => [name,match[i+1]])));
          }
        }
        if (!e || !e.ja) return source;
        return (source.match(/^\s*/u)?.[0] || '') + e.ja + (source.match(/\s*$/u)?.[0] || '');
      },
      has(source) { return byEnglish.has(normalize(source)) || (source.length <= 500 && patterns.some(p => p.regex.test(normalize(source)))); }
    };
  }
  root.BitburnerJaCore = { normalize, createTranslator };
  if (typeof module !== 'undefined') module.exports = root.BitburnerJaCore;
})(globalThis);
