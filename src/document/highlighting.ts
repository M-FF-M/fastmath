import type { FastMathDocument, Formula, Range } from './source';
import { forEachSourceLine } from './source';
import type { Atom } from '../parser/types';
import type { MathSymbol } from '../parser/symbols';
import { table, FUNCTIONS, TEXT, SYMBOLS, SINGLE_LETTER, OPERATORS, EXPRESSIONS, TO_OF_GROUP } from '../parser/symbols';

export const tokenTypes = ['function', 'operator', 'keyword', 'variable', 'number', 'string', 'macro', 'enumMember'] as const;
// Brackets keep VS Code's built-in colors. The web editor colors them directly.
type TokenType = typeof tokenTypes[number] | 'bracket';
export interface Highlight extends Range {
  type: TokenType;
}

/** Use the same categories in the TextMate fallback, semantic provider and
 * static editor. Math operators include prefix commands and bounds operators.
 * Named constants and symbols should stand out from ordinary variables. */
export function symbolCategory({ type, symbol }: MathSymbol): TokenType {
  if (type === OPERATORS || type === EXPRESSIONS) return 'operator';
  if (type === FUNCTIONS) return 'function';
  if (Array.isArray(symbol))
    return typeof symbol[0] === 'number' || symbol[1] === TO_OF_GROUP ? 'operator' : 'function';
  if (type === TEXT || type === SYMBOLS) return 'enumMember';
  return 'operator';
}

function category(atom: Atom, formula: Formula): TokenType {
  if (atom.bracket) return 'bracket';
  if (atom.type === 'latex') return 'macro';
  if (atom.type !== 'token') {
    if (atom.explicitString || atom.escChar) return 'string';
    if (formula.keywords.includes(atom.startIdx)) return 'keyword';
    return /^\d+$/.test(formula.text.slice(atom.startIdx, atom.endIdx)) ? 'number' : 'variable';
  }
  return symbolCategory(table.symbols[atom.tokenID]);
}

/** Return sorted, single-line UTF-16 ranges. Synthetic qualifiers are
 * zero-width and must never color the preceding real character. */
export function highlights(doc: FastMathDocument): Highlight[] {
  const result: Highlight[] = [];
  function mark(range: Range | undefined, type: TokenType) {
    if (range) result.push({ from: range.from, to: range.to, type });
  }
  for (const { statement } of doc.root.children) {
    if (!statement) continue;
    mark(statement.open, 'keyword');
    mark(statement.label, 'enumMember');
    mark(statement.title, 'string');
    mark(statement.close, 'keyword');
  }
  for (const ref of doc.references) mark(ref, 'enumMember');
  for (const f of doc.formulas) {
    if (f.equation) {
      mark(f.equation.open, 'keyword');
      mark(f.equation.label, 'enumMember');
      mark(f.equation.close, 'keyword');
    }
    function add(start: number, end: number, type: TokenType) {
      forEachSourceLine(f, start, end, (from, to) => result.push({ from, to, type }));
    }
    function visit(atom: Atom) {
      const { startIdx, endIdx, qualifierRef } = atom;
      // These qualifiers form part of a native multi-character bracket.
      // A separate semantic token for just the letter would split the pair
      // as soon as VS Code overlays semantic colors on the TextMate tokens.
      if (qualifierRef && /^(?:[lr]\|\|?|l<|r>)$/.test(f.text.slice(qualifierRef.startIdx, endIdx))) {
        add(qualifierRef.startIdx, endIdx, 'bracket');
        return;
      }
      if (qualifierRef) add(qualifierRef.startIdx, qualifierRef.endIdx, 'keyword');
      if (atom.type === 'token' && table.symbols[atom.tokenID].flags & SINGLE_LETTER) {
        const attached = atom.arguments?.[0];
        if (attached?.type === 'string') {
          add(startIdx, attached.startIdx, category(atom, f));
          add(attached.startIdx, attached.endIdx, category(attached, f));
          return;
        }
      }
      if (atom.type === 'string' && atom.escChar) add(startIdx - 1, startIdx, 'keyword');
      if (atom.type === 'string' && atom.explicitString)
        add(startIdx - 1, Math.min(endIdx + 1, f.text.length), 'string');
      else add(startIdx, endIdx, category(atom, f));
    }
    f.tokens.forEach(visit);
  }
  return result.sort((a, b) => a.from - b.from);
}
