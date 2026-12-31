// Keep the original paths so relative links and navigation history still work.
function translateDocumentation(source, dictionary) {
  let fence;
  return source.split('\n').map(line => {
    const key = line.trim();
    if (fence) {
      if (key === fence) fence = null;
      return line;
    }
    const marker = key.match(/^(?:`{3,}|~{3,})/u);
    if (marker || key === '$$') {
      fence = marker ? marker[0] : key;
      return line;
    }
    const translation = dictionary.get(key);
    return translation ? line.replace(key, () => translation) : line;
  }).join('\n');
}

function installJapaneseDocs(pages, settings, dictionary) {
  for (const path of Object.keys(pages)) {
    if (!/^(?:en|nsDoc)\/.+\.md$/u.test(path)) continue;
    const source = pages[path];
    let japanese;
    Object.defineProperty(pages, path, {
      enumerable: true, configurable: true,
      get() {
        if (settings.Locale !== 'ja') return source;
        return japanese ??= translateDocumentation(source, dictionary);
      }
    });
  }
}

if (typeof module === 'object' && module.exports) module.exports = { translateDocumentation, installJapaneseDocs };
