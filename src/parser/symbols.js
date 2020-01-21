// [token, latex, priority: 1 important ..., flags]
const SPECIAL_CHARS = 0, BRACKETS = 1, MATRICES = 2, RELATIONS = 3, OPERATORS = 4, ARROWS = 5, TEXT = 6, EXPRESSIONS = 7;
const HEADERS = ['Special characters', 'Brackets', 'Matrices and layout', 'Relations', 'Operators', 'Arrows', 'Text and accents', 'Fractions, sums, etc.'];
const CLOSING_B = 1; const OPENING_B = (1 << 1); const DEFAULT_B = (1 << 2); const GROUPING_B = (1 << 3); const BRACKET_QUALIFIER = (1 << 4);

const SYMBOL_TABLE = [

  // Brackets
  ['(', '(', 1, BRACKETS, OPENING_B | DEFAULT_B],
  [')', ')', 1, BRACKETS, CLOSING_B | DEFAULT_B],
  ['{', '\\{', 1, BRACKETS, OPENING_B | DEFAULT_B],
  ['}', '\\}', 1, BRACKETS, CLOSING_B | DEFAULT_B],
  ['[', '[', 1, BRACKETS, OPENING_B | GROUPING_B],
  [']', ']', 1, BRACKETS, CLOSING_B | GROUPING_B],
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
  ['[:', '\\begin{matrix}', 1, MATRICES],
  [':]', '\\end{matrix}', 1, MATRICES],
  ['&', '&', 1, MATRICES],
  ['//', '\\\\', 1, MATRICES],
  ['{:', '\\begin{cases}', 2, MATRICES],
  [':}', '\\end{cases}', 2, MATRICES],
  [['oset', 0, 1], ['\\overset{', 0, '}{', 1, '}'], 2, MATRICES],
  [['uset', 0, 1], ['\\underset{', 0, '}{', 1, '}'], 2, MATRICES],
  [['obrace', 0], ['\\overbrace{', 0, '}'], 1, MATRICES],
  [['ubrace', 0], ['\\underbrace{', 0, '}'], 1, MATRICES],
  ['l_', '\\limits_', 3, MATRICES],
  ['l^', '\\limits^', 3, MATRICES],
  [['stack', 0], ['\\stackrel{', 0, '}'], 3, MATRICES],

  // Relations
  ['<=', '\\leq', 1, RELATIONS],
  ['>=', '\\geq', 1, RELATIONS],
  ['!=', '\\neq', 1, RELATIONS],
  ['==', '\\equiv', 2, RELATIONS],
  ['~=', '\\cong', 2, RELATIONS],
  ['~~', '\\approx', 1, RELATIONS],
  ['~', '\\sim', 3, RELATIONS],
  ['in', '\\in', 1, RELATIONS],
  ['!in', '\\notin', 2, RELATIONS],
];