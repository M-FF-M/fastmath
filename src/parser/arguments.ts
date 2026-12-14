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
  let lastTo = -1;

  function bound(start: number, end: number) {
    return start < end ? collapse(groups.slice(start, end)) : undefined;
  }

  for (let i = groups.length - 1; i >= 0; i--) {
    const node = groups[i];
    if (node.type === 'string') {
      const word = source.slice(node.startIdx, node.endIdx);
      if (word === TO_OF_OF_STR) {
        of = i;
        to = lastTo = -1;
      } else if (word === TO_OF_TO_STR) {
        to = i;
        if (lastTo < 0) lastTo = i;
      }
    }
    // When a bound operator is itself the argument of a prefix command,
    // its limits have already been claimed by the enclosing list.
    if (node.type !== 'token' || node.arguments || !takesBounds(node)) continue;

    const lower = bound(i + 1, to >= 0 ? to : of);
    // For repeated "to" while editing, keep the first lower and last upper
    // when an "of" is present, just as the original stack parser did.
    const upper = to < 0 ? undefined : of < 0
      ? bound(to + 1, groups.length) : bound(lastTo + 1, of);
    groups[i] = { ...node, arguments: [lower, upper] };
    if (of >= 0) groups.splice(i + 1, of - i);
    else if (to >= 0) groups.length = i + 1;
    of = to = lastTo = -1;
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
  for (let i = 0; i < pending.length; i++) {
    const node = pending[i];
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

    const keyword = pattern.indexOf(table.symbols[node.tokenID].str);
    const args: Expression[] = [];
    for (let j = 0; j < keyword; j++) {
      args.unshift(output.pop() ?? emptyGroup(node.endIdx));
    }
    for (let j = keyword + 1; j < pattern.length; j++) {
      const next = pending[++i];
      args.push(next ? applyArguments(source, next) : emptyGroup(node.endIdx));
    }
    output.push({ ...node, arguments: args });
  }
  if (root.type !== 'groupList') return output[0];
  return { ...root, groups: output, inline: output.every(group => group.inline) };
}
