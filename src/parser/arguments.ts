import { collapse, emptyGroup } from './group';
import { table, TO_OF_GROUP, TO_OF_OF_STR, TO_OF_TO_STR } from './symbols';
import type { Expression, SymbolToken } from './types';

function takesBounds(node: SymbolToken): boolean {
  const pattern = table.symbols[node.tokenID].symbol;
  return Array.isArray(pattern) && pattern[1] === TO_OF_GROUP;
}

/**
 * Scan right to left so the nearest sum, product or integral claims its own
 * markers first. In "sum i to n of x", both i and n are optional. "of"
 * closes the bounds and leaves x in the original list. While typing "sum i to n"
 * without "of", everything after "to" acts as the upper bound.
 */
export function bindBounds(source: string, input: Expression[]): Expression[] {
  const groups = input.slice();
  let of = -1;
  let to = -1;

  function bound(start: number, end: number) {
    return start < end ? collapse(groups.slice(start, end)) : undefined;
  }

  for (let i = groups.length - 1; i >= 0; i--) {
    const node = groups[i];
    if (node.type === 'string') {
      const word = source.slice(node.startIdx, node.endIdx);
      if (word === TO_OF_OF_STR) {
        of = i;
        to = -1;
      } else if (word === TO_OF_TO_STR) {
        // Scanning backwards leaves the first "to" as the separator.
        // Further markers remain literal words in the upper bound.
        to = i;
      }
    }
    // When a bound operator is itself the argument of a prefix command,
    // its limits have already been claimed by the enclosing list.
    if (node.type !== 'token' || node.arguments || !takesBounds(node)) continue;

    const lower = bound(i + 1, to >= 0 ? to : of);
    const upper = to < 0 ? undefined : bound(to + 1, of < 0 ? groups.length : of);
    groups[i] = { ...node, arguments: [lower, upper] };
    if (of >= 0) groups.splice(i + 1, of - i);
    else if (to >= 0) groups.length = i + 1;
    of = to = -1;
  }
  return groups;
}

/**
 * Bind ordinary arguments from left to right without changing the source tree.
 * An infix operator takes its left argument from the results already built and
 * its right argument from the next group. Thus x_i^2 binds _ before ^.
 */
export function applyArguments(source: string, root: Expression): Expression {
  if (root.type === 'bracketedGroup') {
    return { ...root, arguments: [applyArguments(source, root.arguments[0])] };
  }
  if (root.type === 'string' || root.type === 'latex') return root;

  // A standalone command (e.g. a half-typed "sqrt") still needs its slots.
  const input = root.type === 'groupList' ? root.groups : [root];
  const pending = bindBounds(source, input);
  const output: Expression[] = [];
  let cursor = 0;

  // One argument is one existing group. A bare prefix command still needs
  // its own arguments, so read them from this same list before returning.
  // "a over root 3 x+1" takes root, 3 and the entire x+1 run. A bracket or
  // a pre-grouped run has its own cursor and never borrows past its end.
  function readArgument(at: number): Expression {
    const next = pending[cursor++];
    if (!next) return emptyGroup(at);
    if (next.type === 'token' && !next.arguments) {
      const { symbol, str } = table.symbols[next.tokenID];
      if (Array.isArray(symbol) && symbol[0] === str && !takesBounds(next)) {
        return bindOrdinary(next, symbol);
      }
    }
    return applyArguments(source, next);
  }

  function bindOrdinary(node: SymbolToken, pattern: (string | number)[]): SymbolToken {
    const keyword = pattern.indexOf(table.symbols[node.tokenID].str);
    const args: Expression[] = [];
    for (let j = 0; j < keyword; j++) {
      args.unshift(output.pop() ?? emptyGroup(node.endIdx));
    }
    for (let j = keyword + 1; j < pattern.length; j++) {
      args.push(readArgument(node.endIdx));
    }
    return { ...node, arguments: args };
  }

  while (cursor < pending.length) {
    const node = pending[cursor++];
    if (node.type !== 'token') {
      output.push(applyArguments(source, node));
      continue;
    }
    if (node.arguments) {
      // Bounds and joined single letters were collected in earlier passes.
      const args = node.arguments.map(arg => arg && applyArguments(source, arg));
      output.push({ ...node, arguments: args });
      continue;
    }
    const pattern = table.symbols[node.tokenID].symbol;
    if (typeof pattern === 'string') {
      output.push(node);
      continue;
    }

    output.push(bindOrdinary(node, pattern));
  }
  if (root.type !== 'groupList') return output[0];
  return { ...root, groups: output, inline: output.every(group => group.inline) };
}
