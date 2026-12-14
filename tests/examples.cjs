// Hand-checked formula inputs from DEVELOPMENT_PLAN.md, without document
// delimiters. These expectations are independent of the recorded parse trees.
const planExamples = [
  ['sqrt x+1', '\\sqrt{x+1}'],
  ['sqrt x + 1', '\\sqrt{x}+1'],
  ['sqrt [x + 1]', '\\sqrt{x+1}'],
  ['a over b+c', '\\frac{a}{b+c}'],
  ['a over b + c', '\\frac{a}{b}+c'],
  ['sum i=1 to n of i^2', '\\sum_{i=1}^{n}i^{2}'],
  ['[: 1 & 0 // 0 & 1 :]', '\\begin{matrix}1&0\\\\0&1\\end{matrix}'],
  ['a over', '\\frac{a}{}'],
  ['(x', '\\left(x\\right.'],
  ['x in RR', 'x\\in\\mathbb{R}'],
  ['x^2 >= 0', 'x^{2}\\geq0'],
  ['x^2', 'x^{2}'],
  ['x |-> x^2', 'x\\mapsto x^{2}'],
  ['a$*b', 'a*b'],
  ['a*b', 'a\\cdot b'],
  ['\\$', '\\$'],
];

// Keep related inputs together. Equal LaTeX can hide different token or group
// boundaries, particularly for single-letter arguments and invisible brackets.
const fixtureSources = [
  ...planExamples.map(([source]) => source),
  'hatx', 'hat x', 'bb1', 'root 3 [x+1]',
  '[x]', 'l[x r]', '[[x]]', '[ [x] ]', 'l|x m| y r|',
  'x_i^2', 'x^2_i', 'x^2^3', '[x_i]^2',
  'sum i=1 of i', 'sum to n of k',
  '', '   ', '  x\t+ y  ', 'a  +\r\n b ',
  'x "over" y', '\\alpha + beta',
  'sum i=1 to n of sum j=1 to i of a_j', 'int 0 to 1', 'prod of x',
  '{: x & x>=0 // -x & x<0 :}', '[: a & b //', 'x\t\ty',
  '"sum i=1"', '"unterminated', '$', '$[x$]', '\\,x', '\\foo12',
  'sqrt [', 'x)', 'x^', 'alpha2', 'hatxy', 'l?x r.', '\u03b1',
];

module.exports = { planExamples, fixtureSources };
