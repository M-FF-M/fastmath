import { ARROWS, GROUPING_B, OPENING_B, OPERATORS, RELATIONS, table, TO_OF_GROUP } from './symbols';
import { isDigit, isLetter } from './tokenize';
import type { Expression, SymbolToken } from './types';

/** A control word must end before a following letter. Preserve the same
 * separation between adjacent numbers, even in compact output. */
function join(left: string, right: string): string {
  const end = left[left.length - 1];
  const start = right[0];
  const separate = (isLetter(end) && isLetter(start)) || (isDigit(end) && isDigit(start));
  return left + (separate ? ' ' : '') + right;
}

function needsSpacing(token: SymbolToken): boolean {
  const { type, latex } = table.symbols[token.tokenID];
  return type === RELATIONS || type === OPERATORS || type === ARROWS
    || latex === '&' || latex === '\\\\'
    || (!token.qualifierRef && (latex === '<' || latex === '>'));
}

/** Convert a fully bound formula into a fragment, without document delimiters. */
export function generateLatex(source: string, root: Expression, insertSpaces = false): string {
  function render(node: Expression, omitGrouping = false): string {
    switch (node.type) {
      case 'string':
      case 'latex':
        return source.slice(node.startIdx, node.endIdx);
      case 'groupList':
        return node.groups.reduce((out, group) => join(out, render(group)), '');
      case 'bracketedGroup': {
        const body = render(node.arguments[0], true);
        const gap = insertSpaces && body.length >= 20 ? ' ' : '';
        const open = render(node.openingBracket, omitGrouping);
        const close = render(node.closingBracket, omitGrouping);
        return join(join(open + gap, body), gap + close);
      }
      case 'token': {
        const symbol = table.symbols[node.tokenID];
        if (node.bracket && !node.qualifierRef && symbol.flags & GROUPING_B) {
          if (omitGrouping) return '';
          return symbol.flags & OPENING_B ? '{' : '}';
        }
        let text = expand(node);
        if (node.qualifierRef) text = join(expand(node.qualifierRef), text);
        return insertSpaces && needsSpacing(node) ? ' ' + text + ' ' : text;
      }
    }
  }

  function expand(token: SymbolToken): string {
    const { str, latex } = table.symbols[token.tokenID];
    const args = token.arguments ?? [];
    // Computed commands (bb1 versus bbR) inspect original argument text.
    const pattern = typeof latex === 'function'
      ? latex(...args.map(arg => arg ? source.substring(arg.startIdx, arg.endIdx) : ''))
      : latex;
    if (typeof pattern === 'string') return pattern;

    // TeX allows x_i^2 directly. For a second exponent or reversed order,
    // brace the existing script. Preserve explicit grouping in [x_i]^2.
    const base = args[0];
    const subThenSuper = str === '^' && base?.type === 'token'
      && table.symbols[base.tokenID].str === '_';
    const script = (str === '^' || str === '_') && !subThenSuper;
    const braceBase = script && base && !base.inline;
    const keepGrouping = script && base?.type === 'bracketedGroup' && !base.arguments[0].inline;

    let result = '';
    for (const part of pattern) {
      if (typeof part === 'string') {
        result = join(result, part);
      } else if (part === TO_OF_GROUP) {
        if (args[0]) result = join(result, '_{' + render(args[0], true) + '}');
        if (args[1]) result = join(result, '^{' + render(args[1], true) + '}');
      } else {
        const arg = args[part];
        if (!arg) throw new Error(`Unbound argument ${part} of ${str}`);
        const value = render(arg, !keepGrouping);
        result = join(result, braceBase && part === 0 ? '{' + value + '}' : value);
      }
    }
    return result;
  }

  return render(root);
}
