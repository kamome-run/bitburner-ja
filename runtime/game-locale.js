// Module IDs and export names are specific to Steam build 27027206.
// The installer loads this script between vendor and main, before the options
// page imports its Select. Standalone previews have no game modules.
function connectGameLocale(chunks) {
  if (!chunks) return null;
  const numericDisplay = 214443, select = 552561, react = 296540;
  const settings = 301227, numberFormat = 105425;
  let load;
  chunks.push([['bitburner-ja'], {}, require => {
    load = require;
    const original = require.m[numericDisplay];
    require.m[numericDisplay] = (module, exports, importModule) => {
      // Only Numeric Display's Locale selector gets the additional MenuItem.
      // Keep the game's onChange handler, including its number-format update.
      function LocaleSelect(props) {
        const React = importModule(react);
        const Select = importModule(select).A;
        const game = importModule(settings).w;
        const formats = importModule(numberFormat).WB;
        const [value, setValue] = React.useState(game.Locale);
        React.useEffect(() => formats.subscribe(() => setValue(game.Locale)), []);
        const items = React.Children.toArray(props.children);
        const japanese = React.cloneElement(items[0], { key: 'ja', value: 'ja' }, 'ja');
        items.splice(items.findIndex(item => item.props.value === 'lv'), 0, japanese);
        return React.createElement(Select, { ...props, value }, items);
      }
      const pageImport = id => id === select ? { A: LocaleSelect } : importModule(id);
      pageImport.d = importModule.d;
      original(module, exports, pageImport);
    };
  }]);

  // Read after main has initialized. The game emits this event both after
  // loading settings from a save and when any number-format option changes.
  return function bind(onChange) {
    const game = load(settings).w;
    const formats = load(numberFormat).WB;
    let previous = 'en';
    function sync() {
      if (game.Locale !== 'ja') previous = game.Locale;
      onChange(game.Locale === 'ja' ? 'ja' : 'en');
    }
    formats.subscribe(sync);
    sync();
    return () => {
      game.Locale = game.Locale === 'ja' ? previous : 'ja';
      formats.emit();
    };
  };
}
