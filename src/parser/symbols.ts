// Token groups
export const SPECIAL_CHARS = 0, BRACKETS = 1, MATRICES = 2, RELATIONS = 3, OPERATORS = 4, ARROWS = 5,
  TEXT = 6, EXPRESSIONS = 7, FUNCTIONS = 8, SYMBOLS = 9;
export const HEADERS = ['Special characters', 'Brackets', 'Matrices and layout', 'Relations', 'Operators',
  'Arrows', 'Text and accents', 'Fractions, sums, etc.', 'Functions', 'Symbols'];

export const CLOSING_B = 1; // closing bracket
export const OPENING_B = (1 << 1); // opening bracket
export const DEFAULT_B = (1 << 2); // this bracket should be preceded by \left or \right by default
export const GROUPING_B = (1 << 3); // this bracket is used for grouping but should not be rendered
export const BRACKET_QUALIFIER = (1 << 4); // explicit left, right or middle qualifier
export const SINGLE_LETTER = (1 << 5); // this token can take single-letter arguments which do not require
  // a space or bracket between the token and the argument
export const TO_OF_GROUP = (1 << 6); // special ... to ... of structure (LaTeX equivalent: _{...}^{...})
  // only allowed for tokens with the to-of-group as only argument
export const NOT_INLINE = (1 << 7); // flag indicating that this command does cause sub- or superscripts,
  // or, in general, that the parsed command needs to be grouped in LaTeX code when followed by
  // sub- or superscripts (it will anyway be grouped if it itself appears as a sub- or superscript)
export const MIDDLE_B = (1 << 8); // middle bracket
export const DEFAULT2_B = (1 << 9); // this should be treated like a bracket preceded by \left or \right,
  // but not actually preceded by \left or \right
export const ESC_CHAR = (1 << 10); // escape character
export const STRING_DELIM = (1 << 11); // string delimiter
export const FIXED_SIZE = (1 << 12); // size just the adjacent delimiter
export const OPTIONAL_LETTER = (1 << 13); // dd and ddd take an attached letter only
export const bracketSizes: readonly string[] = ['big', 'Big', 'bigg', 'Bigg'];
export const horizontalPipe = '\\rotatebox[origin=c]{90}{$|$}';

export const TO_OF_TO_STR = 'to'; // string for the "to"-part of a to-of-group (could be changed)
export const TO_OF_OF_STR = 'of'; // string for the "of"-part of a to-of-group (could be changed)

/** A single keyword plus optional argument slots. For example, [0, 'over', 1]
 * consumes one group on each side and emits ['\\frac{', 0, '}{', 1, '}'].
 * TO_OF_GROUP is a special slot for optional lower and upper bounds. */
export type Pattern = string | (string | number)[];
type Latex = Pattern | ((...args: string[]) => Pattern);
type Definition = [
  syntax: Pattern, latex: Latex, importance: 1 | 2 | 3 | 4,
  category: number, flags?: number, partner?: string,
];

export interface MathSymbol {
  str: string;
  symbol: Pattern;
  latex: Latex;
  importance: number;
  type: number;
  flags: number;
  correspondingBracket: number;
}

function blackboardBold(argument: string): Pattern {
  return [/^[0-9]+$/.test(argument) ? '\\mathbbm{' : '\\mathbb{', 0, '}'];
}

const definitions: Definition[] = [

  // Special characters
  ['$', '', 1, SPECIAL_CHARS, ESC_CHAR],
  ['"', '', 1, SPECIAL_CHARS, STRING_DELIM],

  // Brackets
  ['(', '(', 1, BRACKETS, OPENING_B | DEFAULT_B],
  [')', ')', 1, BRACKETS, CLOSING_B | DEFAULT_B],
  ['{', '\\{', 1, BRACKETS, OPENING_B | DEFAULT_B],
  ['}', '\\}', 1, BRACKETS, CLOSING_B | DEFAULT_B],
  ['[', '[', 1, BRACKETS, OPENING_B | GROUPING_B, ']'],
  [']', ']', 1, BRACKETS, CLOSING_B | GROUPING_B, '['],
  ['l', '\\left', 1, BRACKETS, OPENING_B | BRACKET_QUALIFIER],
  ['r', '\\right', 1, BRACKETS, CLOSING_B | BRACKET_QUALIFIER],
  ['m', '\\midd', 2, BRACKETS, BRACKET_QUALIFIER],
  ['.', '.', 2, BRACKETS, OPENING_B | CLOSING_B],
  ['[[', '\\llbracket', 3, BRACKETS, OPENING_B | DEFAULT_B],
  [']]', '\\rrbracket', 3, BRACKETS, CLOSING_B | DEFAULT_B],
  ['|', '|', 1, BRACKETS, OPENING_B | CLOSING_B],
  ['||', ['\\lVert', '\\rVert'], 3, BRACKETS, OPENING_B | CLOSING_B],
  ['<', '<', 2, BRACKETS, OPENING_B],
  ['>', '>', 2, BRACKETS, CLOSING_B],
  ['|_', '\\lfloor', 3, BRACKETS, OPENING_B | DEFAULT_B],
  ['_|', '\\rfloor', 3, BRACKETS, CLOSING_B | DEFAULT_B],
  ['|~', '\\lceil', 3, BRACKETS, OPENING_B | DEFAULT_B],
  ['~|', '\\rceil', 3, BRACKETS, CLOSING_B | DEFAULT_B],

  // Matrices and layout
  ['[:', '\\begin{matrix}', 1, MATRICES, OPENING_B | DEFAULT2_B, ':]'],
  [':]', '\\end{matrix}', 1, MATRICES, CLOSING_B | DEFAULT2_B, '[:'],
  ['&', '&', 1, MATRICES],
  ['//', '\\\\', 1, MATRICES],
  ['{:', '\\begin{cases}', 2, MATRICES, OPENING_B | DEFAULT2_B, ':}'],
  [':}', '\\end{cases}', 2, MATRICES, CLOSING_B | DEFAULT2_B, '{:'],
  [['oset', 0, 1], ['\\overset{', 0, '}{', 1, '}'], 2, MATRICES],
  [['uset', 0, 1], ['\\underset{', 0, '}{', 1, '}'], 2, MATRICES],
  [['obrace', 0], ['\\overbrace{', 0, '}'], 1, MATRICES],
  [['ubrace', 0], ['\\underbrace{', 0, '}'], 1, MATRICES],
  [['lims', TO_OF_GROUP], ['\\limits', TO_OF_GROUP], 3, MATRICES, NOT_INLINE],
  [['stack', 0], ['\\substack{', 0, '}'], 3, MATRICES],
  [['stackrel', 0, 1], ['\\stackrel{', 0, '}{', 1, '}'], 4, MATRICES],
  ['\t', '\\quad', 2, MATRICES],
  ['\t\t', '\\qquad', 2, MATRICES],
  [[0, '^', 1], [0, '^{', 1, '}'], 1, MATRICES, NOT_INLINE],
  [[0, '_', 1], [0, '_{', 1, '}'], 1, MATRICES, NOT_INLINE],

  // Relations
  ['<=', '\\leq', 1, RELATIONS],
  ['>=', '\\geq', 1, RELATIONS],
  ['<<', '\\ll', 3, RELATIONS],
  ['<<<', '\\lll', 4, RELATIONS],
  ['>>', '\\gg', 3, RELATIONS],
  ['>>>', '\\ggg', 4, RELATIONS],
  ['=', '=', 1, RELATIONS],
  ['!=', '\\neq', 1, RELATIONS],
  ['==', '\\equiv', 2, RELATIONS],
  ['!==', '\\not\\equiv', 2, RELATIONS],
  ['~=', '\\cong', 2, RELATIONS],
  ['!~=', '\\ncong', 3, RELATIONS],
  ['~~', '\\approx', 1, RELATIONS],
  ['!~~', '\\not\\approx', 1, RELATIONS],
  ['~', '\\sim', 3, RELATIONS],
  ['!~', '\\nsim', 4, RELATIONS],
  ['in', '\\in', 1, RELATIONS],
  ['!in', '\\notin', 2, RELATIONS],
  ['sub', '\\subset', 1, RELATIONS],
  ['!sub', '\\not\\subset', 2, RELATIONS],
  ['sub=', '\\subseteq', 1, RELATIONS],
  ['!sub=', '\\nsubseteq', 3, RELATIONS],
  ['sub!=', '\\subsetneq', 1, RELATIONS],
  ['!sup', '\\not\\supset', 2, RELATIONS],
  ['sup=', '\\supseteq', 1, RELATIONS],
  ['!sup=', '\\nsupseteq', 3, RELATIONS],
  ['sup!=', '\\supsetneq', 1, RELATIONS],
  ['prop', '\\propto', 3, RELATIONS],
  ['-<', '\\prec', 2, RELATIONS],
  ['-<=', '\\preceq', 2, RELATIONS],
  ['>-', '\\succ', 2, RELATIONS],
  ['>-=', '\\succeq', 2, RELATIONS],
  ['|-', '\\vdash', 3, RELATIONS],
  ['|=', '\\models', 3, RELATIONS],

  // Operators
  ['+', '+', 1, OPERATORS],
  ['-', '-', 1, OPERATORS],
  ['*', '\\cdot', 1, OPERATORS],
  ['**', '\\ast', 1, OPERATORS],
  ['***', '\\star', 3, OPERATORS],
  ['<>', '\\diamond', 3, OPERATORS],
  ['dag', '\\dagger', 3, OPERATORS],
  ['ddag', '\\ddagger', 3, OPERATORS],
  ['xx', '\\times', 1, OPERATORS],
  ['@', '\\circ', 1, OPERATORS],
  ['@+', '\\oplus', 4, OPERATORS],
  ['@-', '\\ominus', 4, OPERATORS],
  ['@/', '\\oslash', 4, OPERATORS],
  ['@*', '\\odot', 4, OPERATORS],
  [':/', '\\div', 2, OPERATORS],
  ['\\', '\\setminus', 1, OPERATORS],
  ['+-', '\\pm', 1, OPERATORS],
  ['-+', '\\mp', 2, OPERATORS],
  ['forall', '\\forall', 1, OPERATORS],
  ['exists', '\\exists', 1, OPERATORS],
  ['!exists', '\\nexists', 2, OPERATORS],
  ['and', '\\land', 2, OPERATORS],
  ['or', '\\lor', 2, OPERATORS],
  ['band', '\\bigwedge', 3, OPERATORS],
  ['bor', '\\bigvee', 3, OPERATORS],
  ['not', '\\lnot', 2, OPERATORS],
  [['sqrt', 0], ['\\sqrt{', 0, '}'], 1, OPERATORS],
  [['root', 0, 1], ['\\sqrt[', 0, ']{', 1, '}'], 1, OPERATORS],
  ['cap', '\\cap', 1, OPERATORS],
  ['bcap', '\\bigcap', 2, OPERATORS],
  ['sqcap', '\\sqcap', 4, OPERATORS],
  ['cup', '\\cup', 1, OPERATORS],
  ['bcup', '\\bigcup', 2, OPERATORS],
  ['sqcup', '\\sqcup', 4, OPERATORS],
  ['cup+', '\\uplus', 2, OPERATORS],
  ['bcup+', '\\biguplus', 3, OPERATORS],
  ['cup.', '\\cupdot', 2, OPERATORS],
  ['bcup.', '\\bigcupdot', 3, OPERATORS],
  ['|><', '\\ltimes', 4, OPERATORS],
  ['><|', '\\rtimes', 4, OPERATORS],
  ['|><|', '\\bowtie', 4, OPERATORS],
  [['abs', 0], ['\\left|', 0, '\\right|'], 2, OPERATORS],
  [['norm', 0], ['\\left\\lVert', 0, '\\right\\rVert'], 2, OPERATORS],
  [['floor', 0], ['\\left\\lfloor', 0, '\\right\\rfloor'], 2, OPERATORS],
  [['ceil', 0], ['\\left\\lceil', 0, '\\right\\rceil'], 2, OPERATORS],

  // Arrows
  ['|->', '\\mapsto', 1, ARROWS],
  ['|-->', '\\longmapsto', 3, ARROWS],
  ['->', '\\to', 1, ARROWS],
  ['-->', '\\longrightarrow', 2, ARROWS],
  ['>->', '\\rightarrowtail', 3, ARROWS],
  ['->>', '\\twoheadrightarrow', 3, ARROWS],
  ['<-<', '\\leftarrowtail', 3, ARROWS],
  ['<<-', '\\twoheadleftarrow', 3, ARROWS],
  ['<-', '\\gets', 2, ARROWS],
  ['<--', '\\longleftarrow', 3, ARROWS],
  ['<->', '\\leftrightarrow', 3, ARROWS],
  ['<-->', '\\longleftrightarrow', 4, ARROWS],
  ['==>', '\\implies', 1, ARROWS],
  ['<==', '\\impliedby', 1, ARROWS],
  ['<==>', '\\iff', 1, ARROWS],
  ['=>', '\\Rightarrow', 2, ARROWS],
  ['=<', '\\Leftarrow', 2, ARROWS],
  ['<=>', '\\Leftrightarrow', 2, ARROWS],
  ['uarr', '\\uparrow', 2, ARROWS],
  ['darr', '\\downarrow', 2, ARROWS],
  ['upto', '\\nearrow', 2, ARROWS],
  ['downto', '\\searrow', 2, ARROWS],
  ['nwarr', '\\nwarrow', 3, ARROWS],
  ['swarr', '\\swarrow', 3, ARROWS],
  ['-\'', '\\rightharpoonup', 3, ARROWS],
  ['\'-', '\\leftharpoonup', 3, ARROWS],
  ['-,', '\\rightharpoondown', 4, ARROWS],
  [',-', '\\leftharpoondown', 4, ARROWS],
  ['\'->', '\\hookrightarrow', 4, ARROWS],
  ['<-\'', '\\hookleftarrow', 4, ARROWS],

  // Text
  [['rm', 0], ['\\mathrm{', 0, '}'], 1, TEXT],
  [['text', 0], ['\\textrm{', 0, '}'], 1, TEXT],
  ['CC', '\\mathbb{C}', 1, TEXT],
  ['EE', '\\mathbb{E}', 2, TEXT],
  ['FF', '\\mathbb{F}', 2, TEXT],
  ['HH', '\\mathbb{H}', 3, TEXT],
  ['NN', '\\mathbb{N}', 1, TEXT],
  ['PP', '\\mathbb{P}', 2, TEXT],
  ['QQ', '\\mathbb{Q}', 1, TEXT],
  ['RR', '\\mathbb{R}', 1, TEXT],
  ['ZZ', '\\mathbb{Z}', 1, TEXT],
  [['bb', 0], blackboardBold, 1, TEXT, SINGLE_LETTER],
  [['cal', 0], ['\\mathcal{', 0, '}'], 1, TEXT, SINGLE_LETTER],
  [['fr', 0], ['\\mathfrak{', 0, '}'], 2, TEXT, SINGLE_LETTER],
  [['bold', 0], ['\\boldsymbol{', 0, '}'], 2, TEXT, SINGLE_LETTER],
  [['script', 0], ['\\mathscr{', 0, '}'], 3, TEXT, SINGLE_LETTER],
  [['hat', 0], ['\\hat{', 0, '}'], 1, TEXT, SINGLE_LETTER],
  [['bar', 0], ['\\bar{', 0, '}'], 2, TEXT, SINGLE_LETTER],
  [['tilde', 0], ['\\tilde{', 0, '}'], 1, TEXT, SINGLE_LETTER],
  [['vec', 0], ['\\vec{', 0, '}'], 1, TEXT, SINGLE_LETTER],
  [['dot', 0], ['\\dot{', 0, '}'], 2, TEXT, SINGLE_LETTER],
  [['ddot', 0], ['\\ddot{', 0, '}'], 2, TEXT, SINGLE_LETTER],
  [['ol', 0], ['\\overline{', 0, '}'], 1, TEXT, SINGLE_LETTER],
  [['ul', 0], ['\\underline{', 0, '}'], 1, TEXT, SINGLE_LETTER],
  ['\'', '\'', 4, TEXT, NOT_INLINE],
  ['alpha', '\\alpha', 1, TEXT], ['Alpha', '\\Alpha', 1, TEXT], ['beta', '\\beta', 1, TEXT], ['Beta', '\\Beta', 1, TEXT],
  ['gamma', '\\gamma', 1, TEXT], ['Gamma', '\\Gamma', 1, TEXT], ['delta', '\\delta', 1, TEXT], ['Delta', '\\Delta', 1, TEXT],
  ['epsilon', '\\varepsilon', 1, TEXT], ['Epsilon', '\\Epsilon', 1, TEXT], ['varepsilon', '\\epsilon', 1, TEXT],
  ['zeta', '\\zeta', 1, TEXT], ['Zeta', '\\Zeta', 1, TEXT], ['eta', '\\eta', 1, TEXT], ['Eta', '\\Eta', 1, TEXT],
  ['theta', '\\theta', 1, TEXT], ['Theta', '\\Theta', 1, TEXT], ['vartheta', '\\vartheta', 1, TEXT],
  ['iota', '\\iota', 1, TEXT], ['Iota', '\\Iota', 1, TEXT],
  ['kappa', '\\kappa', 1, TEXT], ['Kappa', '\\Kappa', 1, TEXT], ['varkappa', '\\varkappa', 1, TEXT],
  ['lambda', '\\lambda', 1, TEXT], ['Lambda', '\\Lambda', 1, TEXT], ['mu', '\\mu', 1, TEXT], ['Mu', '\\Mu', 1, TEXT],
  ['nu', '\\nu', 1, TEXT], ['Nu', '\\Nu', 1, TEXT], ['xi', '\\xi', 1, TEXT], ['Xi', '\\Xi', 1, TEXT],
  ['omicron', '\\omicron', 1, TEXT], ['Omicron', '\\Omicron', 1, TEXT],
  ['pi', '\\pi', 1, TEXT], ['Pi', '\\Pi', 1, TEXT], ['varpi', '\\varpi', 1, TEXT],
  ['rho', '\\rho', 1, TEXT], ['Rho', '\\Rho', 1, TEXT], ['varrho', '\\varrho', 1, TEXT],
  ['sigma', '\\sigma', 1, TEXT], ['Sigma', '\\Sigma', 1, TEXT], ['varsigma', '\\varsigma', 1, TEXT],
  ['tau', '\\tau', 1, TEXT], ['Tau', '\\Tau', 1, TEXT], ['upsilon', '\\upsilon', 1, TEXT], ['Upsilon', '\\Upsilon', 1, TEXT],
  ['phi', '\\varphi', 1, TEXT], ['Phi', '\\Phi', 1, TEXT], ['varphi', '\\phi', 1, TEXT],
  ['chi', '\\chi', 1, TEXT], ['Chi', '\\Chi', 1, TEXT], ['psi', '\\psi', 1, TEXT], ['Psi', '\\Psi', 1, TEXT],
  ['omega', '\\omega', 1, TEXT], ['Omega', '\\Omega', 1, TEXT],

  // Special expressions (sums etc.)
  [['sum', TO_OF_GROUP], ['\\sum', TO_OF_GROUP], 1, EXPRESSIONS, NOT_INLINE],
  [['prod', TO_OF_GROUP], ['\\prod', TO_OF_GROUP], 1, EXPRESSIONS, NOT_INLINE],
  [['coprod', TO_OF_GROUP], ['\\coprod', TO_OF_GROUP], 3, EXPRESSIONS, NOT_INLINE],
  [['int', TO_OF_GROUP], ['\\int', TO_OF_GROUP], 1, EXPRESSIONS, NOT_INLINE],
  [['oint', TO_OF_GROUP], ['\\oint', TO_OF_GROUP], 3, EXPRESSIONS, NOT_INLINE],
  [[0, 'over', 1], ['\\frac{', 0, '}{', 1, '}'], 1, EXPRESSIONS],
  [[0, 'binom', 1], ['\\binom{', 0, '}{', 1, '}'], 2, EXPRESSIONS],
  [['sc', 0, 1], ['\\left<', 0, ',', 1, '\\right>'], 3, EXPRESSIONS],

  // Functions
  ['lim', '\\lim', 1, FUNCTIONS],
  ['sup', '\\sup', 1, FUNCTIONS],
  ['cos', '\\cos', 1, FUNCTIONS],
  ['sin', '\\sin', 1, FUNCTIONS],
  ['tan', '\\tan', 1, FUNCTIONS],
  ['arccos', '\\arccos', 2, FUNCTIONS],
  ['arcsin', '\\arcsin', 2, FUNCTIONS],
  ['arctan', '\\arctan', 2, FUNCTIONS],
  ['cot', '\\cot', 3, FUNCTIONS],
  ['arccot', '\\operatorname{arccot}', 3, FUNCTIONS],
  ['csc', '\\csc', 4, FUNCTIONS],
  ['arccsc', '\\operatorname{arccsc}', 4, FUNCTIONS],
  ['sec', '\\sec', 4, FUNCTIONS],
  ['arcsec', '\\operatorname{arcsec}', 4, FUNCTIONS],
  ['sinh', '\\sinh', 3, FUNCTIONS],
  ['cosh', '\\cosh', 3, FUNCTIONS],
  ['tanh', '\\tanh', 3, FUNCTIONS],
  ['arsinh', '\\operatorname{arsinh}', 4, FUNCTIONS],
  ['arcosh', '\\operatorname{arcosh}', 4, FUNCTIONS],
  ['artanh', '\\operatorname{artanh}', 4, FUNCTIONS],

  // Symbols
  ['ell', '\\ell', 2, SYMBOLS],
  ['nabla', '\\nabla', 2, SYMBOLS],
  ['O/', '\\varnothing', 1, SYMBOLS],
  ['oo', '\\infty', 1, SYMBOLS],
  ['aleph', '\\aleph', 4, SYMBOLS],
  ['part', '\\partial', 1, SYMBOLS],
  ['...', '\\ldots', 1, SYMBOLS],
  ['cdots', '\\cdots', 2, SYMBOLS],
  ['vdots', '\\vdots', 2, SYMBOLS],
  ['ddots', '\\ddots', 2, SYMBOLS],
  [':.', '\\therefore', 4, SYMBOLS],
  [':\'', '\\because', 4, SYMBOLS],
  ['/_', '\\angle', 3, SYMBOLS],
  ['frown', '\\frown', 4, SYMBOLS],
  ['smile', '\\smile', 4, SYMBOLS],
  ['/_\\', '\\triangle', 2, SYMBOLS],
  ['square', '\\square', 4, SYMBOLS],
  ['jmath', '\\jmath', 4, SYMBOLS],
  ['imath', '\\imath', 4, SYMBOLS],
  ['wp', '\\wp', 4, SYMBOLS],
  ['eth', '\\eth', 4, SYMBOLS],
  ['_|_', '\\perp', 1, SYMBOLS],
  ['%', '\\%', 4, SYMBOLS],
  ['#', '\\#', 4, SYMBOLS],
];
// Append new spellings in release order to preserve all existing token IDs.
const additions: Definition[] = [
  ...bracketSizes.map<Definition>(name => [
    name, '\\' + name, 2, BRACKETS, BRACKET_QUALIFIER | FIXED_SIZE,
  ]),
  [['bf', 0], ['\\mathbf{', 0, '}'], 1, TEXT, SINGLE_LETTER],
  ['max', '\\max', 1, FUNCTIONS],
  ['min', '\\min', 1, FUNCTIONS],
  ['argmax', '\\operatorname*{arg\\,max}', 1, FUNCTIONS],
  ['argmin', '\\operatorname*{arg\\,min}', 1, FUNCTIONS],
  ['inf', '\\inf', 1, FUNCTIONS],
  ['supset', '\\supset', 1, RELATIONS],
  ['TT', '{\\scriptscriptstyle \\mathsf{T}}', 1, TEXT],
  ['ii', '\\mathbf{i}', 1, TEXT],
  ['partial', '\\partial', 1, SYMBOLS],
  ['dd', ['\\mathrm{d}', 0], 1, TEXT, SINGLE_LETTER | OPTIONAL_LETTER],
  ['ddd', ['\\,\\mathrm{d}', 0], 1, TEXT, SINGLE_LETTER | OPTIONAL_LETTER],
  ['    ', '\\quad', 2, MATRICES],
  ['        ', '\\qquad', 2, MATRICES],
  ['--', horizontalPipe, 2, SYMBOLS],
  ['limsup', '\\limsup', 2, FUNCTIONS],
  ['liminf', '\\liminf', 2, FUNCTIONS],
  ['log', '\\log', 1, FUNCTIONS],
  ['ln', '\\ln', 1, FUNCTIONS],
  ['exp', '\\exp', 1, FUNCTIONS],
  ['det', '\\det', 1, FUNCTIONS],
  ['rank', '\\operatorname{rank}', 2, FUNCTIONS],
  ['tr', '\\operatorname{tr}', 2, FUNCTIONS],
  ['ker', '\\ker', 2, FUNCTIONS],
  ['dim', '\\dim', 2, FUNCTIONS],
  ['gcd', '\\gcd', 2, FUNCTIONS],
  ['lcm', '\\operatorname{lcm}', 2, FUNCTIONS],
];

/** Original IDs follow lexical order. Later spellings use the same lookup
 * table and longest-match tokenizer without renumbering earlier entries. */
function prepareSymbols(original: Definition[], extra: Definition[]) {
  const entries = original.concat(extra);
  const keys = entries.map(([symbol]) => {
    if (typeof symbol === 'string') return symbol;
    const words = symbol.filter(part => typeof part === 'string');
    if (words.length !== 1) throw new Error(`Invalid symbol: ${JSON.stringify(symbol)}`);
    return words[0];
  });
  const ids = new Map<string, number>();
  const ordered = keys.slice(0, original.length).sort().concat(keys.slice(original.length));
  ordered.forEach((key, index) => {
    if (!key || ids.has(key) || key === TO_OF_TO_STR || key === TO_OF_OF_STR)
      throw new Error(`Invalid, duplicate or reserved symbol: ${key}`);
    ids.set(key, index);
  });

  function idOf(key: string) {
    const id = ids.get(key);
    if (id === undefined) throw new Error(`Missing symbol: ${key}`);
    return id;
  }

  const symbols: MathSymbol[] = [];
  entries.forEach(([symbol, latex, importance, type, flags = 0, partner], i) => {
    const str = keys[i];
    symbols[idOf(str)] = {
      str, symbol, latex, importance, type, flags,
      correspondingBracket: partner ? idOf(partner) : -1,
    };
  });

  function marked(flag: number) {
    const matches = symbols.filter(s => s.flags & flag);
    if (matches.length !== 1) throw new Error(`Expected one symbol for flag ${flag}`);
    return matches[0].str;
  }

  return {
    symbols, ids, maxLength: Math.max(...keys.map(k => k.length)),
    leftQ: idOf('l'), middleQ: idOf('m'), rightQ: idOf('r'), dotBracket: idOf('.'),
    escapeChar: marked(ESC_CHAR), stringDelim: marked(STRING_DELIM),
  };
}

export const table = prepareSymbols(definitions, additions);
export const bracketNames = {
  [OPENING_B]: 'open', [CLOSING_B]: 'close', [MIDDLE_B]: 'middle',
};
