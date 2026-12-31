import fs from 'node:fs';
import { root } from './catalog.mjs';

// Compare as multisets so Japanese word order can differ.
function markup(line) {
  const tokens = line.match(/`[^`]*`|\]\((?:[^()\n]|\([^()\n]*\))*\)|<\/?[a-zA-Z][^>]*>|\$\$.*?\$\$|@[\w-]+|&[a-z]+;|\||^(?:#+ |[-*] |\d+\. )/gu);
  return (tokens ?? []).sort().join('\n');
}

export function validateDocumentation(docs) {
  if (!docs || Array.isArray(docs) || !Object.keys(docs).length) throw Error('Empty documentation catalog');
  for (const [source, ja] of Object.entries(docs)) {
    if (!source || source.trim() !== source || typeof ja !== 'string' || !ja.trim() ||
        /[\r\n]/u.test(source + ja) || markup(source) !== markup(ja)) {
      throw Error('Invalid documentation translation or changed markup: ' + source.slice(0, 100));
    }
  }
  return docs;
}

export function loadDocumentation() {
  return validateDocumentation(JSON.parse(fs.readFileSync(new URL('translations/documentation-ja.json', root), 'utf8')));
}
