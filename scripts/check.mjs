import { loadCatalog } from './catalog.mjs';
import { loadHelpCatalog } from './help-catalog.mjs';
const entries = loadCatalog();
console.log(`PASS: ${entries.length} keys; unique IDs/sources, Japanese, placeholders, code spans, TSV syntax.`);
const help = loadHelpCatalog();
console.log(`PASS: ${help.pages.length} API pages, source SHA-256, code fences, inline code, link targets, ${help.errors.length} error rules and ${Object.keys(help.labels).length} bilingual labels.`);
