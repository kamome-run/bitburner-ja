import fs from 'node:fs';
export const root = new URL('../', import.meta.url);
const primaryCatalog = new URL('translations/ja.tsv', root);
export function loadCatalog(file = primaryCatalog) {
  const lines = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/u, '').trimEnd().split(/\r?\n/u);
  if (lines.shift() !== 'id\tpriority\ten\tja') throw Error('Invalid TSV header');
  if (file === primaryCatalog) lines.push(...fs.readFileSync(new URL('translations/steam302.tsv', root), 'utf8').trimEnd().split(/\r?\n/u).slice(1));
  const ids = new Set(), english = new Set();
  const entries = lines.map((line, i) => {
    const fields = line.split('\t');
    if (fields.length !== 4) throw Error(`Invalid columns: line ${i + 2}`);
    const [id, priority, en, ja] = fields;
    if (!/^[a-z][A-Za-z0-9.]+$/u.test(id) || ids.has(id)) throw Error(`Duplicate/invalid key: ${id}`);
    if (english.has(en.replace(/\s+/gu, ' ').trim())) throw Error(`Duplicate source: ${en}`);
    ids.add(id); english.add(en.replace(/\s+/gu, ' ').trim());
    if (!/^P[012]$/u.test(priority) || !en || !ja) throw Error(`Missing translation: ${id}`);
    const placeholders = s => [...s.matchAll(/\{\w+\}/gu)].map(m => m[0]).sort().join(',');
    if (placeholders(en) !== placeholders(ja)) throw Error(`Placeholder mismatch: ${id}`);
    for (const m of en.matchAll(/`[^`]+`/gu)) if (!ja.includes(m[0])) throw Error(`Code changed: ${id}`);
    if (!/[\u3040-\u30ff\u3400-\u9fff]/u.test(ja) && !['Hacknet', 'Bladeburner'].includes(ja)) throw Error(`Untranslated: ${id}`);
    return { id, priority, en, ja };
  });
  if (file === primaryCatalog) {
    const patterns = JSON.parse(fs.readFileSync(new URL('translations/patterns.json', root)));
    for (const entry of patterns) {
      if (!/^[a-z][A-Za-z0-9.]+$/u.test(entry.id) || ids.has(entry.id)) throw Error('Duplicate/invalid pattern key');
      if (!entry.en || !entry.ja || !entry.slots || Object.keys(entry.slots).length > 3) throw Error('Invalid pattern');
      const slots = s => [...s.matchAll(/\{(\w+)\}/gu)].map(m => m[1]).sort();
      if (JSON.stringify(slots(entry.en)) !== JSON.stringify(slots(entry.ja)) || JSON.stringify(slots(entry.en)) !== JSON.stringify(Object.keys(entry.slots).sort())) throw Error('Pattern placeholder mismatch');
      for (const type of Object.values(entry.slots)) if (!['integer','sourceFile','program','city','amount'].includes(type)) throw Error('Unknown slot type');
      ids.add(entry.id); entries.push(entry);
    }
  }
  return entries;
}
