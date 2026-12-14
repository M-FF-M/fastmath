import { parseFormula, table } from '../parser/parser';
import { fixedSize } from '../parser/tokenize';
import type { Atom, Expression, SourceRange } from '../parser/types';
import { formulaInput } from './inline';
import type { Formula, FormulaSource, Issue } from './source';

/** Only separators visible at the outer level require a display wrapper.
 * Bracketed groups (including matrices) and command arguments own theirs. */
function displayLatex(latex: string, root: Expression): string {
  let alignment = false, rows = false;
  function inspect(node: Expression) {
    if (node.type === 'groupList') node.groups.forEach(inspect);
    if (node.type !== 'token') return;
    const { str } = table.symbols[node.tokenID];
    if (str === '&') alignment = true;
    if (str === '//') rows = true;
  }
  inspect(root);
  if (!alignment && !rows) return latex;
  const env = alignment ? 'aligned' : 'gathered';
  return `\\begin{${env}}${latex}\\end{${env}}`;
}

/** Preserve the parser's recovery output while pointing at the authored
 * token that caused it, rather than at an invisible synthetic delimiter. */
function analyzeTree(span: FormulaSource, atoms: Atom[], root: Expression) {
  const issues: Issue[] = [];
  // Only "to" and "of" markers consumed by a bounds operator disappear
  // from the bound tree. All other occurrences remain ordinary variables.
  const keywords = new Set<number>();
  function report({ startIdx, endIdx }: SourceRange, message: string) {
    const from = span.offsets[startIdx];
    issues.push({ from, to: span.offsets[endIdx], message });
  }
  for (const token of atoms) {
    if (token.unexpected) report(token, 'Expected a bracket after the qualifier.');
    if (token.type !== 'string') continue;
    const word = span.text.slice(token.startIdx, token.endIdx);
    if (word === 'to' || word === 'of') keywords.add(token.startIdx);
    if (token.outOfRange) report(token, 'Character outside the FastMath alphabet.');
    if (token.explicitString && token.endIdx === span.text.length)
      report({ startIdx: token.startIdx - 1, endIdx: token.endIdx }, 'Unclosed string.');
    if (token.escChar && token.startIdx === token.endIdx)
      report({ startIdx: token.startIdx - 1, endIdx: token.endIdx }, 'Incomplete escape.');
  }
  function visit(node: Expression) {
    if (node.type === 'string') keywords.delete(node.startIdx);
    if (node.type === 'groupList') node.groups.forEach(visit);
    if (node.type === 'bracketedGroup') {
      const { openingBracket: open, closingBracket: close } = node;
      if (open.startIdx === open.endIdx && !fixedSize(close)) report(close, 'Missing opening bracket.');
      if (close.startIdx === close.endIdx && !fixedSize(open)) report(open, 'Missing closing bracket.');
      visit(node.arguments[0]);
    }
    if (node.type === 'token') {
      for (const arg of node.arguments ?? []) {
        if (!arg) continue;
        if (arg.type === 'groupList' && !arg.groups.length) report(node, 'Missing argument.');
        else visit(arg);
      }
    }
  }
  visit(root);
  return { diagnostics: issues, keywords: [...keywords] };
}

export function analyzeFormula(span: FormulaSource): Formula {
  try {
    const { tokens, bound, latex } = parseFormula(formulaInput(span.text));
    return {
      ...span, tokens: tokens.groups, bound,
      latex: span.display ? displayLatex(latex, bound) : latex,
      ...analyzeTree(span, tokens.groups, bound),
    };
  } catch (error) {
    // Limit a parsing failure (for example extreme nesting) to this formula.
    const message = error instanceof Error ? error.message : 'Formula could not be parsed.';
    return { ...span, latex: '', tokens: [], keywords: [], failed: true,
      diagnostics: [{ from: span.from, to: span.to, message }] };
  }
}
