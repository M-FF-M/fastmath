// Generate a TextMate fallback from the production vocabulary. Protect paired
// spans early so Markdown cannot turn multiplication or scripts into emphasis.
const fs = require('node:fs');
const path = require('node:path');
const { table, bracketSizes, BRACKET_QUALIFIER, SINGLE_LETTER, OPTIONAL_LETTER, ARROWS, RELATIONS } =
  require('../dist/parser/symbols.js');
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
const joined = spellings(words.filter(s => s.flags & SINGLE_LETTER && !(s.flags & OPTIONAL_LETTER)));
const differential = spellings(words.filter(s => s.flags & OPTIONAL_LETTER));
// A longer arrow or relation such as --> or sup= wins over -- or sup.
const compounds = table.symbols.filter(s => [ARROWS, RELATIONS].includes(s.type) &&
  s.str.length > 1 && !word.test(s.str)).map(s => s.str).sort(byLength).map(str =>
  (/^[A-Za-z]/.test(str) ? '(?<![A-Za-z])' : '') + escape(str) + (/[A-Za-z]$/.test(str) ? '(?![A-Za-z])' : ''));
const constants = table.symbols.filter(s => !word.test(s.str) && symbolCategory(s) === 'enumMember');
const patterns = [
  { name: 'constant.character.escape.fastmath', match: '§.' },
  { name: 'string.quoted.double.fastmath', match: '"[^"\\n]*"?' },
  { name: 'support.function.latex.fastmath', match: '\\\\(?:[A-Za-z]+|.)' },
  { name: 'constant.numeric.fastmath', match: '[0-9]+' },
  { name: operator + '.fastmath', match: compounds.join('|') },
  // Match e.g. _|_ as a single symbol before considering a floor closer.
  { name: 'constant.language.fastmath', match: constants.map(s => s.str).sort(byLength).map(escape).join('|') },
  // Keep multi-character brackets together. VS Code cannot match a matrix
  // opener if its '[' and ':' are classified as different kinds of tokens.
  { name: 'keyword.other.bracket.fastmath', match: brackets.flat().sort(byLength).map(escape).join('|') },
  { name: 'keyword.control.fastmath',
    match: `(?<![A-Za-z])(?:[lmr]|${bracketSizes.join('|')})(?=[.(){}\\[\\]<>|])` },
  { name: 'keyword.control.fastmath', match: '(?<![A-Za-z])(?:to|of)(?![A-Za-z])' },
  { name: 'constant.language.fastmath', match: `(?<![A-Za-z])(?:${differential})(?![A-Za-z]{2})` },
  { name: 'entity.name.function.fastmath', match: `(?<![A-Za-z])(?:${joined})(?=[A-Za-z](?![A-Za-z]))` },
  keyword('entity.name.function', 'function'),
  keyword('constant.language', 'enumMember'),
  keyword(operator, 'operator'),
  { name: 'variable.other.fastmath', match: '[A-Za-z]+' },
  { name: operator + '.fastmath', match: '[^\\sA-Za-z0-9]' },
];

const marker = { 0: { name: 'keyword.other.math.fastmath' } };
const label = { name: 'constant.language.fastmath' };
const fence = { name: 'keyword.control.fastmath' };
const prose = { include: 'text.html.markdown' };
const inject = 'L:text.fastmath -markup.raw -markup.inline.raw -markup.fenced_code -meta.math.fastmath -markup.underline.link';
const gap = '(?<=\\S)   (?=\\S)';
const grammar = {
  scopeName: 'text.fastmath',
  patterns: [
    { name: 'meta.explicit.fastmath', begin: '\\A[ \\t]*<!-- fastmath explicit -->[ \\t]*$',
      end: '(?!)', patterns: [prose] },
    prose,
  ],
  injections: {
    [inject + ' -meta.explicit.fastmath']: {
      // Require a pair on this line. A TextMate rule cannot distinguish an
      // unfinished formula at the end of a file from a gap before a line break.
      patterns: [{ name: 'meta.math.fastmath',
        begin: gap + '(?=(?:(?!\\]\\()[^$`\\n])*?' + gap + ')',
        end: gap + '|$', patterns: [{ include: '#math' }] }],
    },
    [inject]: {
      patterns: [
        { match: '^ {0,3}(:::[ \\t]+(?i:definition|theorem|lemma|corollary|proof))(?=[ \\t]|$)(?:[ \\t]+(\\{#[^}\\n]*\\}))?(.*)$',
          captures: { 1: fence, 2: label, 3: { name: 'string.other.fastmath' } } },
        { name: fence.name, match: '^ {0,3}:::[ \\t]*$' },
        { name: label.name, match: '(?<!\\\\)\\{@(?:eq|thm|def|lem|cor):[A-Za-z][A-Za-z0-9.-]*\\}' },
        { name: 'meta.math.fastmath', begin: '^(\\s*\\$\\$)[ \\t]+(\\{#[^}\\n]*\\})[ \\t]*$',
          end: '\\$\\$\\s*$', beginCaptures: { 1: marker[0], 2: label }, endCaptures: marker,
          patterns: [{ include: '#math' }] },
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
