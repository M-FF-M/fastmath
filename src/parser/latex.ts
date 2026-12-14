import { ARROWS, CLOSING_B, GROUPING_B, OPENING_B, OPERATORS, OPTIONAL_LETTER, RELATIONS, table, TO_OF_GROUP } from './symbols';
import { fixedSize, isDigit, isLetter } from './tokenize';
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
        // Retain a separator after an ordinary comma in argument lists.
        if (source[node.startIdx] === ',' && !node.explicitString && !node.escChar
          && source[node.endIdx] === ' ' && !source.startsWith('    ', node.endIdx)) return ', ';
        return source.slice(node.startIdx, node.endIdx);
      case 'latex':
        return source.slice(node.startIdx, node.endIdx);
      case 'groupList':
        return node.groups.reduce((out, group) => join(out, render(group)), '');
      case 'bracketedGroup': {
        const body = render(node.arguments[0], true);
        const gap = insertSpaces && body.length >= 20 ? ' ' : '';
        const { openingBracket: left, closingBracket: right } = node;
        const sizedLeft = fixedSize(left), sizedRight = fixedSize(right);
        let open = render(left, omitGrouping || sizedRight);
        let close = render(right, omitGrouping || sizedLeft);
        // A fixed delimiter stands on its own. Never emit its synthetic
        // partner. When the other side is automatic, TeX still requires a
        // matching \left or \right, so use an invisible delimiter there.
        if (sizedLeft && !sizedRight) {
          if (right.startIdx === right.endIdx) close = '';
          else if (right.qualifierRef) open = '\\left.' + open;
        }
        if (sizedRight && !sizedLeft) {
          if (left.startIdx === left.endIdx) open = '';
          else if (left.qualifierRef) close += '\\right.';
        }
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

  // Keep the source tree in typing order for editor ranges. Emit each
  // complementary pair together, subscript first, even for x^2_i. Once a
  // slot is used again, start a new base: x^2_i^3 becomes {x_i^2}^3.
  function scripts(token: SymbolToken): string {
    const chain: { lower: boolean; value: Expression }[] = [];
    let base: Expression = token;
    while (base.type === 'token' && base.arguments?.[0] && base.arguments[1]) {
      const op = table.symbols[base.tokenID].str;
      if (op !== '^' && op !== '_') break;
      chain.push({ lower: op === '_', value: base.arguments[1] });
      base = base.arguments[0];
    }
    // Preserve the original explicit braces on both arguments of the first
    // script when its base already contains a script, e.g. [x_i]^[y].
    let keep = base.type === 'bracketedGroup' && !base.arguments[0].inline;
    let result = render(base, !keep);
    if (!base.inline) result = '{' + result + '}';
    let sub = '', sup = '';
    while (chain.length) {
      const script = chain.pop()!;
      if (script.lower ? sub : sup) {
        result = '{' + result + sub + sup + '}';
        sub = sup = '';
      }
      const value = render(script.value, !keep);
      keep = false;
      if (script.lower) sub = '_{' + value + '}';
      else sup = '^{' + value + '}';
    }
    return result + sub + sup;
  }

  // Computed commands see only the contents of invisible groups. Keep
  // every operator and visible delimiter so bb [1 2] is numeric but
  // bb [1+2] and bb (1) are not.
  function argumentText(arg: Expression): string {
    if (arg.type === 'groupList') return arg.groups.map(argumentText).join('');
    if (arg.type === 'bracketedGroup') {
      const open = arg.openingBracket;
      if (open.type === 'token' && !open.qualifierRef && table.symbols[open.tokenID].flags & GROUPING_B)
        return argumentText(arg.arguments[0]);
    }
    return source.substring(arg.startIdx, arg.endIdx);
  }

  function expand(token: SymbolToken): string {
    const { str, latex, flags } = table.symbols[token.tokenID];
    const args = token.arguments ?? [];
    if ((str === '^' || str === '_') && args[0] && args[1]) return scripts(token);
    // The pair is a choice of left/right commands, not two consecutive
    // pieces of one command. An unqualified or middle bar is neutral.
    if (str === '||' && Array.isArray(latex)) {
      if (token.bracket === OPENING_B) return String(latex[0]);
      if (token.bracket === CLOSING_B) return String(latex[1]);
      return '\\Vert';
    }
    const pattern = typeof latex === 'function'
      ? latex(...args.map(arg => arg ? argumentText(arg) : ''))
      : latex;
    if (typeof pattern === 'string') return pattern;

    let result = '';
    for (const part of pattern) {
      if (typeof part === 'string') {
        result = join(result, part);
      } else if (part === TO_OF_GROUP) {
        if (args[0]) result = join(result, '_{' + render(args[0], true) + '}');
        if (args[1]) result = join(result, '^{' + render(args[1], true) + '}');
      } else {
        const arg = args[part];
        if (!arg && flags & OPTIONAL_LETTER) continue;
        if (!arg) throw new Error(`Unbound argument ${part} of ${str}`);
        result = join(result, render(arg, true));
      }
    }
    return result;
  }

  return render(root);
}
