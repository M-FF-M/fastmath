import type { FastMathDocument, Formula, Range } from '../document/source';
import type { Atom } from '../parser/types';
import { table, FUNCTIONS, TEXT, SYMBOLS, SINGLE_LETTER } from '../parser/symbols';

export const tokenTypes = ['function', 'operator', 'keyword', 'variable', 'number', 'string', 'macro'] as const;
type TokenType = typeof tokenTypes[number];
export interface Highlight extends Range {
  type: TokenType;
}

function category(atom: Atom, formula: Formula): TokenType {
  if (atom.type === 'latex') return 'macro';
  if (atom.type !== 'token') {
    if (atom.explicitString || atom.escChar) return 'string';
    if (formula.keywords.includes(atom.startIdx)) return 'keyword';
    return /^\d+$/.test(formula.text.slice(atom.startIdx, atom.endIdx)) ? 'number' : 'variable';
  }
  const symbol = table.symbols[atom.tokenID];
  if (symbol.type === FUNCTIONS || (Array.isArray(symbol.symbol) && symbol.symbol[0] === symbol.str))
    return 'function';
  if (symbol.type === TEXT || symbol.type === SYMBOLS) return 'variable';
  return 'operator';
}

/** Return sorted, single-line UTF-16 ranges. Synthetic qualifiers are
 * zero-width and must never color the preceding real character. */
export function highlights(doc: FastMathDocument): Highlight[] {
  const result: Highlight[] = [];
  for (const f of doc.formulas) {
    function add(start: number, end: number, type: TokenType) {
      for (let i = start; i <= end; i++) {
        if (i !== end && f.text[i] !== '\n') continue;
        if (start < i) result.push({ from: f.offsets[start], to: f.offsets[i], type });
        start = i + 1;
      }
    }
    function visit(atom: Atom) {
      const { startIdx, endIdx, qualifierRef } = atom;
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
  return result;
}
