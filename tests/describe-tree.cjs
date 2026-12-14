/**
 * One line per node makes a change in nesting visible in a fixture diff.
 * Names replace table indexes and bit flags. Keep the parser's actual ranges,
 * including the zero-width tokens it inserts for incomplete brackets.
 */
function describeTree(source, root, symbols) {
  const lines = [];

  function visit(node, indent, role = '') {
    if (node === undefined) {
      // Missing sum bounds have a position but no expression, unlike the
      // empty group inserted for a missing ordinary argument.
      lines.push(indent + role + 'absent');
      return;
    }

    const { type, startIdx, endIdx } = node;
    const parts = [type];
    if (type === 'token') {
      parts.push(JSON.stringify(symbols.table.symbols[node.tokenID].str));
    } else if (type === 'string' || type === 'latex') {
      parts.push(JSON.stringify(source.slice(startIdx, endIdx)));
    }
    parts.push(`[${startIdx},${endIdx})`, `inline=${node.inline}`);
    if (node.bracket !== undefined) parts.push(symbols.bracketNames[node.bracket]);
    for (const flag of ['wSpaceSkip', 'escChar', 'explicitString', 'outOfRange', 'unexpected']) {
      if (node[flag]) parts.push(flag);
    }
    lines.push(indent + role + parts.join(' '));

    const childIndent = indent + '  ';
    if (node.qualifierRef) visit(node.qualifierRef, childIndent, 'qualifier ');
    if (node.openingBracket) visit(node.openingBracket, childIndent, 'opening ');
    node.groups?.forEach(group => visit(group, childIndent));
    node.arguments?.forEach((arg, index) => visit(arg, childIndent, `arg[${index}] `));
    if (node.closingBracket) visit(node.closingBracket, childIndent, 'closing ');
  }

  visit(root, '');
  return lines;
}

module.exports = { describeTree };
