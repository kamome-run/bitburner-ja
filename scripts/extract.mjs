// Inventory, not an automatic claim that all source literals are UI strings.
import fs from 'node:fs';
import path from 'node:path';
import { loadCatalog, root } from './catalog.mjs';
const game = process.argv[2];
if (!game) throw Error('Usage: npm run extract -- <Bitburner directory>');
const map = JSON.parse(fs.readFileSync(path.join(game, 'resources/app/dist/main.bundle.js.map')));
const entries = loadCatalog();
const norm = s => s.replace(/\s+/gu, ' ').trim();
const known = new Set(entries.map(e => norm(e.en)));
const candidates = [];
for (let i = 0; i < map.sources.length; i++) {
  if (!/\/src\/.*\.tsx$/u.test(map.sources[i])) continue;
  const source = map.sourcesContent[i] || '';
  for (const m of source.matchAll(/>([^<>{}]+)(?=[<{])/gu)) {
    const en = norm(m[1]);
    if (/[A-Za-z]{3}/u.test(en) && !/[=;]|=>/u.test(en) && !/^(nano|run|tail) \$$/u.test(en)) candidates.push({ source: map.sources[i], en, translated: known.has(en) });
  }
}
const unique = [...new Map(candidates.map(c => [c.en, c])).values()];
const tutorial = candidates.filter(c => c.source.endsWith('/InteractiveTutorialRoot.tsx'));
const definitions={settings:/\/GameOptions\/ui\//u,editor:/\/ScriptEditor\/ui\//u,activeScripts:/\/ui\/ActiveScripts\//u,programs:/\/Programs\//u,stats:/\/ui\/CharacterStats\.tsx/u,hacknet:/\/Hacknet\/ui\//u,milestones:/\/Milestones\//u,documentation:/\/Documentation\/ui\//u,achievements:/\/Achievements\//u};
const uiAreas={};
for(const [name,pattern] of Object.entries(definitions)){
  const list=new Set();for(let i=0;i<map.sources.length;i++){
    if(!pattern.test(map.sources[i]))continue;const source=map.sourcesContent[i]||'';
    for(const regex of [/>([^<>{}]+)(?=[<{])/gu,/\b(?:name|label|text|title|tooltip)\s*=\s*["']([^"']+)["']/gu,/\b(?:mult|name|label|text|title|tooltip)\s*:\s*"([^"\n]+)"/gu])for(const m of source.matchAll(regex)){
      const en=norm(m[1]);if(/[A-Za-z]{3}/u.test(en)&&!/[=;]|=>|\bprops\.|^[,)]|^void|\bPlayer\./u.test(en))list.add(en);
    }
  }
  uiAreas[name]={candidates:list.size,matched:[...list].filter(en=>known.has(en)).length,missing:[...list].filter(en=>!known.has(en))};
}
const report = { method: 'Heuristic JSX text-node candidates. Excludes expressions, docs, runtime strings. Not whole-game coverage. uiAreas additionally include common UI attributes and multiplier labels.', entries: entries.length, candidates: unique.length, matched: unique.filter(c => c.translated).length, tutorial: { candidates: tutorial.length, matched: tutorial.filter(c => c.translated).length }, uiAreas, missing: unique.filter(c => !c.translated) };
fs.mkdirSync(new URL('docs/', root), { recursive: true });
fs.writeFileSync(new URL('docs/coverage.json', root), JSON.stringify(report, null, 2));
fs.writeFileSync(new URL('docs/new-strings.tsv', root), 'source\ten\n' + report.missing.map(c => `${c.source}\t${c.en}`).join('\n') + '\n');
console.log(JSON.stringify({ ...report, missing: `${report.missing.length} candidates; docs/new-strings.tsv` }, null, 2));
