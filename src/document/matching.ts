import type { Atom, Expression, SourceRange } from '../parser/types';
import { table, SINGLE_LETTER } from '../parser/symbols';
import type { FastMathDocument, Formula, Range } from './source';
import { forEachSourceLine } from './source';

/** A token's parser offsets can omit the qualifier, quotes or escape. Include
 * those characters when highlighting an argument as written by the author. */
function written(atom: Atom, length: number): SourceRange {
  let { startIdx, endIdx } = atom;
  if (atom.type === 'string') {
    if (atom.explicitString || atom.escChar) startIdx--;
    if (atom.explicitString && endIdx < length) endIdx++;
  }
  return { startIdx: atom.qualifierRef?.startIdx ?? startIdx, endIdx };
}

/** Find actual partners and arguments in the bound tree. Infix nodes only
 * store the position of the operator. Their extent includes both children,
 * which may themselves be commands with arguments on either side. */
function matches(formula: Formula, root: Expression, offset: number): SourceRange[] {
  let result: SourceRange[] = [];
  let priority = 0;
  function consider(key: SourceRange, ranges: SourceRange[]) {
    const { startIdx, endIdx } = key;
    if (startIdx === endIdx || offset < formula.offsets[startIdx] || offset > formula.offsets[endIdx]) return;
    // At a shared boundary prefer the token starting here. Still allow a
    // caret just after a closing bracket or the last letter of a keyword.
    const score = offset === formula.offsets[endIdx] ? 1 : 2;
    if (score > priority) {
      priority = score;
      result = ranges;
    }
  }

  function visit(node: Expression): SourceRange | undefined {
    if (node.type === 'groupList') {
      const parts = children(node.groups);
      if (!parts.length) return;
      return { startIdx: parts[0].startIdx, endIdx: parts[parts.length - 1].endIdx };
    }
    if (node.type === 'bracketedGroup') {
      const left = written(node.openingBracket, formula.text.length);
      const right = written(node.closingBracket, formula.text.length);
      if (left.startIdx < left.endIdx && right.startIdx < right.endIdx) {
        consider(left, [left, right]);
        consider(right, [left, right]);
      }
      visit(node.arguments[0]);
      return { startIdx: left.startIdx, endIdx: right.endIdx };
    }
    const token = written(node, formula.text.length);
    if (node.type !== 'token' || !node.arguments) {
      // The first letter of an argument-free name such as sin must never
      // select a preceding operator just because their ranges touch.
      if (node.type === 'token') consider(token, []);
      return token;
    }
    const args = children(node.arguments);
    // For joined spellings such as hatx, x is already part of the token.
    const joined = table.symbols[node.tokenID].flags & SINGLE_LETTER
      && args[0]?.startIdx < token.endIdx;
    if (!joined || offset < formula.offsets[args[0].startIdx]) consider(token, args);
    for (const arg of args) {
      token.startIdx = Math.min(token.startIdx, arg.startIdx);
      token.endIdx = Math.max(token.endIdx, arg.endIdx);
    }
    return token;
  }
  function children(nodes: (Expression | undefined)[]): SourceRange[] {
    const spans: SourceRange[] = [];
    for (const node of nodes) {
      const span = node && visit(node);
      if (span && span.startIdx < span.endIdx) spans.push(span);
    }
    return spans;
  }
  visit(root);
  return result;
}

export function matchesAt(document: FastMathDocument, offset: number): Range[] {
  const formula = document.formulas.find(f => f.from <= offset && offset <= f.to);
  if (!formula?.bound) return [];
  const ranges: Range[] = [];
  for (const { startIdx, endIdx } of matches(formula, formula.bound, offset)) {
    forEachSourceLine(formula, startIdx, endIdx, (from, to) => ranges.push({ from, to }));
  }
  return ranges;
}
