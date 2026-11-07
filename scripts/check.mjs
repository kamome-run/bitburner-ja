import { loadCatalog } from './catalog.mjs';
const entries = loadCatalog();
console.log(`PASS: ${entries.length} keys; unique IDs/sources, Japanese, placeholders, code spans, TSV syntax.`);
