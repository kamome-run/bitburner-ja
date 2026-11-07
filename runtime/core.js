/* Bitburner JA: independent display adapter, 2026. No game API mutation. */
(function (root) {
  'use strict';
  const normalize = s => s.replace(/\s+/gu, ' ').trim();
  function createTranslator(entries) {
    const byId = new Map(entries.map(e => [e.id, e]));
    const byEnglish = new Map(entries.filter(e => !/\{\w+\}/u.test(e.en)).map(e => [normalize(e.en), e]));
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
        if (!e || locale !== 'ja' || !e.ja) return source;
        return (source.match(/^\s*/u)?.[0] || '') + e.ja + (source.match(/\s*$/u)?.[0] || '');
      },
      has(source) { return byEnglish.has(normalize(source)); }
    };
  }
  root.BitburnerJaCore = { normalize, createTranslator };
  if (typeof module !== 'undefined') module.exports = root.BitburnerJaCore;
})(globalThis);
