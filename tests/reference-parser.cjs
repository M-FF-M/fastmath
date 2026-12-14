const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// These classic scripts share lexical bindings. Load them in order in one VM
// and let Node's module cache keep the initialized table for the whole suite.
const context = vm.createContext({ console });
for (const name of ['symbols.js', 'parser.js']) {
  const filename = path.join(__dirname, 'legacy', name);
  vm.runInContext(fs.readFileSync(filename, 'utf8'), context, { filename });
}

context.initParser();
module.exports = vm.runInContext(`({
  table: PROCESSED_SYMBOLS,
  categories: HEADERS,
  bounds: TO_OF_GROUP,
  bracketNames: { [OPENING_B]: 'open', [CLOSING_B]: 'close', [MIDDLE_B]: 'middle' },
  tokenizeMath, groupTokens, applyArguments, generateLatex, parseMath
})`, context);
