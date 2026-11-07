import fs from 'node:fs';
import { root } from './catalog.mjs';
import { loadApiCatalog } from './api-catalog.mjs';
export function loadHelpCatalog() {
  const api = loadApiCatalog();
  const errors = JSON.parse(fs.readFileSync(new URL('translations/errors.json', root)));
  const labels = JSON.parse(fs.readFileSync(new URL('translations/help-ui.json', root)));
  const ids = new Set();
  for (const error of errors) {
    if (!/^[a-zA-Z]+$/u.test(error.id) || ids.has(error.id)) throw Error('Duplicate/invalid error ID');
    ids.add(error.id);
    if (error.match.length < 7 || error.match.length > 200 || !error.example.includes(error.match)) throw Error('Invalid error match: ' + error.id);
    if (!/^src\/Netscript\/[A-Za-z]+\.(?:ts|tsx)$/u.test(error.source)) throw Error('Invalid error source');
    for (const field of ['title', 'meaning', 'action']) {
      if (!error.en[field] || !/[\u3040-\u30ff\u3400-\u9fff]/u.test(error.ja[field])) throw Error('Missing error explanation: ' + error.id);
    }
  }
  for (const [key, value] of Object.entries(labels)) {
    if (!value.en || !value.ja) throw Error('Missing help UI label: ' + key);
    const placeholders = s => [...s.matchAll(/\{\w+\}/gu)].map(m => m[0]).sort().join(',');
    if (placeholders(value.en) !== placeholders(value.ja)) throw Error('Help label placeholder mismatch');
  }
  return { pages: api.pages, apiTranslationLines: api.translationLines, errors, labels };
}
