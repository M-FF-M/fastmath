import { tokenizeMath } from './tokenize';
import { groupTokens } from './group';
import { applyArguments } from './arguments';
import { generateLatex } from './latex';

export { tokenizeMath, groupTokens, applyArguments, generateLatex };
export { table, bracketNames, HEADERS as categories, TO_OF_GROUP as bounds } from './symbols';
export type { Atom, Expression, SourceRange } from './types';

/** Each stage keeps its own view for diagnostics, highlighting and comparison. */
export function parseFormula(source: string, insertSpaces = false) {
  const tokens = tokenizeMath(source);
  const grouped = groupTokens(tokens);
  const bound = applyArguments(source, grouped);
  const latex = generateLatex(source, bound, insertSpaces);
  return { tokens, grouped, bound, latex };
}

/** Compatibility entry point for the standalone JavaScript formula syntax. */
export function parseMath(source: string, insertSpaces = false, log = false): string {
  const result = parseFormula(source, insertSpaces);
  if (log) console.log(result.tokens, result.grouped, result.bound);
  return result.latex;
}
