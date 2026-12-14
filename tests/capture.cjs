const fs = require('node:fs');
const path = require('node:path');
const { fixtureSources } = require('./examples.cjs');
const parser = require('./reference-parser.cjs');
const { exampleFor, recognized } = require('../tools/symbol-examples.cjs');

const { describeTree: describe } = require('./describe-tree.cjs');
const describeTree = (source, root, symbols = parser) => describe(source, root, symbols);

/** Snapshot each pass immediately. applyArguments mutates earlier nodes in place. */
function capture(source) {
  const tokens = parser.tokenizeMath(source);
  const tokenLines = describeTree(source, tokens);
  const groups = parser.groupTokens(source, tokens);
  const groupLines = describeTree(source, groups);
  const bound = parser.applyArguments(source, groups);
  return {
    source,
    tokens: tokenLines,
    grouped: groupLines,
    bound: describeTree(source, bound),
    compact: parser.generateLatex(source, bound, false),
    spaced: parser.generateLatex(source, bound, true),
  };
}

module.exports = { capture, describeTree };

// Tests only import capture. Replacing the checked-in baseline is an explicit action.
if (require.main === module) {
  if (process.argv[2] !== '--write') throw new Error('Use --write to replace the reference fixtures.');
  const records = fixtureSources.map(capture);
  const rows = parser.table.symbols.map(symbol => {
    const source = exampleFor(symbol, parser);
    if (!recognized(parser, source, symbol.str)) throw new Error(`Unmatched symbol ${symbol.str}`);
    return JSON.stringify([symbol.str, source, parser.parseMath(source), parser.parseMath(source, true)]);
  });
  fs.writeFileSync(path.join(__dirname, 'symbols.json'), '[\n  ' + rows.join(',\n  ') + '\n]\n');
  const filename = path.join(__dirname, 'reference.json');
  fs.writeFileSync(filename, JSON.stringify(records, null, 2) + '\n');
  console.log(`Recorded ${records.length} formulas in ${filename}`);
}
