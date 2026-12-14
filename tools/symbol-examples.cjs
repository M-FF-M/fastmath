// Shared by the reference fixtures and the generated symbol guide.
// Grammar-dependent spellings need context. In particular l, m and r are
// qualifiers only when immediately followed by a bracket.
const contexts = new Map([
  ['$', 'a$*b'], ['"', '"sum over"'], ["'", "f'"],
  ['l', 'l[x r]'], ['m', 'l(x m| y r)'], ['r', 'l[x r]'],
  ['.', 'l.x r|'], ['|', 'l|x r|'], ['||', 'l||x r||'],
  ['&', '[: x & y :]'], ['//', '[: x // y :]'],
  ['^', 'x^2'], ['_', 'x_i'],
]);
for (const [left, right] of [
  ['(', ')'], ['{', '}'], ['[', ']'], ['[[', ']]'], ['|_', '_|'], ['|~', '~|'],
  ['[:', ':]'], ['{:', ':}'],
]) {
  const example = `${left} x ${right}`;
  contexts.set(left, example);
  contexts.set(right, example);
}

/** Generate the input from the syntax template, never from the LaTeX result. */
function exampleFor({ str, symbol, type }, parser) {
  if (contexts.has(str)) return contexts.get(str);
  if (Array.isArray(symbol)) {
    if (symbol[1] === parser.bounds) return `${str} i=1 to n of x`;
    return symbol.map(part => typeof part === 'string' ? part : ['x', 'y'][part]).join(' ');
  }
  switch (parser.categories[type]) {
    case 'Relations':
    case 'Operators':
    case 'Arrows':
      return `x ${str} y`;
    case 'Functions':
      return `${str}(x)`;
    default:
      return str;
  }
}

// Escapes and quoted strings produce string nodes. Qualifiers are attached
// to the following bracket. Do not count synthetic zero-width qualifiers.
function recognized(parser, source, symbol) {
  return parser.tokenizeMath(source).groups.some(node => {
    if (symbol === parser.table.escapeChar) return node.escChar;
    if (symbol === parser.table.stringDelim) return node.explicitString;
    return [node, node.qualifierRef].some(token => token?.type === 'token'
      && token.endIdx > token.startIdx && parser.table.symbols[token.tokenID].str === symbol);
  });
}

module.exports = { exampleFor, recognized };
