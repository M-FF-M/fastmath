// Generate a TextMate fallback from the production vocabulary. Document-level
// whitespace shortcuts require the real parser and are left to semantic tokens.
const fs = require('node:fs');
const path = require('node:path');
const { table, bracketSizes, BRACKET_QUALIFIER, SINGLE_LETTER } = require('../dist/parser/symbols.js');
const { symbolCategory } = require('../dist/document/highlighting.js');
const { brackets } = require('../language-configuration.json');

const word = /^[a-zA-Z]+$/;
const byLength = (a, b) => b.length - a.length;
const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const words = table.symbols.filter(s => word.test(s.str) && !(s.flags & BRACKET_QUALIFIER));
function spellings(symbols) {
  return symbols.map(s => s.str).sort(byLength).join('|');
}
function keyword(name, type) {
  const choices = spellings(words.filter(s => symbolCategory(s) === type));
  return { name: name + '.fastmath', match: `(?<![A-Za-z])(?:${choices})(?![A-Za-z])` };
}

// Generic operator scopes are the default text color in VS Code's built-in
// themes. Use the same colored scope as the semantic operator.math tokens.
const operator = 'keyword.operator.wordlike';
const joined = spellings(words.filter(s => s.flags & SINGLE_LETTER));
const constants = table.symbols.filter(s => !word.test(s.str) && symbolCategory(s) === 'enumMember');
const patterns = [
  { name: 'constant.character.escape.fastmath', match: '§.' },
  { name: 'string.quoted.double.fastmath', match: '"[^"\\n]*"?' },
  { name: 'support.function.latex.fastmath', match: '\\\\(?:[A-Za-z]+|.)' },
  { name: 'constant.numeric.fastmath', match: '[0-9]+' },
  // Match e.g. _|_ as a single symbol before considering a floor closer.
  { name: 'constant.language.fastmath', match: constants.map(s => s.str).sort(byLength).map(escape).join('|') },
  // Keep multi-character brackets together. VS Code cannot match a matrix
  // opener if its '[' and ':' are classified as different kinds of tokens.
  { name: 'keyword.other.bracket.fastmath', match: brackets.flat().sort(byLength).map(escape).join('|') },
  { name: 'keyword.control.fastmath',
    match: `(?<![A-Za-z])(?:[lmr]|${bracketSizes.join('|')})(?=[.(){}\\[\\]<>|])` },
  { name: 'keyword.control.fastmath', match: '(?<![A-Za-z])(?:to|of)(?![A-Za-z])' },
  { name: 'entity.name.function.fastmath', match: `(?<![A-Za-z])(?:${joined})(?=[A-Za-z](?![A-Za-z]))` },
  keyword('entity.name.function', 'function'),
  keyword('constant.language', 'enumMember'),
  keyword(operator, 'operator'),
  { name: 'variable.other.fastmath', match: '[A-Za-z]+' },
  { name: operator + '.fastmath', match: '[^\\sA-Za-z0-9]' },
];

const marker = { 0: { name: 'keyword.other.math.fastmath' } };
const grammar = {
  scopeName: 'text.fastmath',
  patterns: [{ include: 'text.html.markdown' }],
  injections: {
    'L:text.fastmath -markup.raw -markup.inline.raw -markup.fenced_code -meta.math.fastmath -markup.underline.link': {
      patterns: [
        { name: 'meta.math.fastmath', begin: '^\\s*\\$\\$', end: '\\$\\$\\s*$',
          beginCaptures: marker, endCaptures: marker, patterns: [{ include: '#math' }] },
        { name: 'meta.math.fastmath', begin: '(?<![\\\\$])\\$(?![\\s$])(?=[^$\\n]*[^\\s$]\\$(?![\\d$]))',
          end: '\\$|$', beginCaptures: marker, endCaptures: marker, patterns: [{ include: '#math' }] },
      ],
    },
  },
  repository: { math: { patterns } },
};
fs.writeFileSync(path.resolve(__dirname, '../dist/fastmath.tmLanguage.json'), JSON.stringify(grammar, null, 2));
