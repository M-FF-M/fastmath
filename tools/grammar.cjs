// Generate a TextMate fallback from the production vocabulary. Document-level
// whitespace shortcuts require the real parser and are left to semantic tokens.
const fs = require('node:fs');
const path = require('node:path');
const { table, FUNCTIONS, EXPRESSIONS, TEXT, SYMBOLS, OPERATORS, ARROWS, RELATIONS }
  = require('../dist/parser/symbols.js');

const word = /^[a-zA-Z]+$/;
const byLength = (a, b) => b.length - a.length;
const words = table.symbols.filter(s => word.test(s.str));
function spellings(symbols) {
  return symbols.map(s => s.str).sort(byLength).join('|');
}
function keyword(name, symbols) {
  return { name: name + '.fastmath', match: `(?<![A-Za-z])(?:${spellings(symbols)})(?![A-Za-z])` };
}

const patterns = [
  { name: 'constant.character.escape.fastmath', match: '§.' },
  { name: 'string.quoted.double.fastmath', match: '"[^"\\n]*"?' },
  { name: 'support.function.latex.fastmath', match: '\\\\(?:[A-Za-z]+|.)' },
  { name: 'constant.numeric.fastmath', match: '[0-9]+' },
  { name: 'keyword.control.fastmath', match: '(?<![A-Za-z])(?:to|of)(?![A-Za-z])' },
  keyword('entity.name.function', words.filter(s => s.type === FUNCTIONS
    || (Array.isArray(s.symbol) && s.symbol[0] === s.str))),
  keyword('constant.language', words.filter(s => [TEXT, SYMBOLS].includes(s.type))),
  keyword('keyword.operator', words.filter(s => [RELATIONS, OPERATORS, ARROWS, EXPRESSIONS].includes(s.type))),
  { name: 'variable.other.fastmath', match: '[A-Za-z]+' },
  { name: 'punctuation.section.group.fastmath', match: '[()\\[\\]{}]' },
  { name: 'keyword.operator.fastmath', match: '[^\\sA-Za-z0-9]' },
];

const marker = { 0: { name: 'punctuation.definition.math.fastmath' } };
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
