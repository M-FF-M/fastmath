import {
  BRACKETS, BRACKET_QUALIFIER, CLOSING_B, DEFAULT_B, DEFAULT2_B, GROUPING_B,
  FIXED_SIZE, MIDDLE_B, NOT_INLINE, OPENING_B, OPTIONAL_LETTER, SINGLE_LETTER, table,
} from './symbols';
import type { Atom, GroupList, Literal, SymbolToken } from './types';

export const isLetter = (c: string) => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
export const isDigit = (c: string) => c >= '0' && c <= '9';
const isSpace = (c: string) => c === ' ' || c === '\n' || c === '\r';

/** Short gaps split runs. Leave longer gaps for the tokenizer, which reads
 * eight spaces before four. Never count across line endings or inside quotes. */
function skipSeparators(text: string, pos: number): number {
  while (isSpace(text[pos]) && !text.startsWith('    ', pos)) pos++;
  return pos;
}

function singleArgument(text: string, pos: number): boolean {
  return (isLetter(text[pos]) && !isLetter(text[pos + 1]))
    || (isDigit(text[pos]) && !isDigit(text[pos + 1]));
}

function literal(startIdx: number, endIdx: number): Literal {
  return { type: 'string', startIdx, endIdx, inline: true };
}

/**
 * Read one atom from a non-space position. Escapes and quoted strings keep
 * only the content range. This allows emission to slice the input verbatim.
 */
export function readToken(text: string, start: number): Atom {
  const first = text[start];
  const next = text[start + 1];
  if ((first < ' ' || first > '~') && first !== '\t' && !isSpace(first)) {
    return { ...literal(start, start + 1), inline: false, outOfRange: true };
  }
  if (first === table.escapeChar) {
    return { ...literal(start + 1, Math.min(start + 2, text.length)), escChar: true };
  }
  if (first === table.stringDelim) {
    const end = text.indexOf(first, start + 1);
    return { ...literal(start + 1, end < 0 ? text.length : end), explicitString: true };
  }

  // A standalone backslash means set difference. Attached to another character
  // it starts a TeX control word (\alpha) or a two-character command (\,).
  if (first === '\\' && next && !isSpace(next) && next !== '\t') {
    let end = start + 2;
    if (isLetter(next)) while (isLetter(text[end])) end++;
    return { ...literal(start, end), type: 'latex' };
  }

  // Try the longest spelling first. Keywords must not split runs of letters
  // or digits. Only marked commands may take a joined argument, e.g. hatx.
  const limit = Math.min(start + table.maxLength, text.length);
  for (let end = limit; end > start; end--) {
    const tokenID = table.ids.get(text.slice(start, end));
    if (tokenID === undefined) continue;
    const { flags } = table.symbols[tokenID];
    const joined = (flags & SINGLE_LETTER) !== 0 && singleArgument(text, end)
      && (!(flags & OPTIONAL_LETTER) || isLetter(text[end]));
    const splitsWord = isLetter(text[end - 1]) && isLetter(text[end]);
    const splitsNumber = isDigit(text[end - 1]) && isDigit(text[end]);
    if (!joined && (splitsWord || splitsNumber)) continue;
    // A size is a qualifier only before a real, attached delimiter. Inspect
    // the whole next spelling so "big<=" and "big[:" stay a variable followed
    // by a relation or a matrix. A size never starts with punctuation.
    if (flags & FIXED_SIZE) {
      if (end === text.length || isDigit(text[end]) || isSpace(text[end])) continue;
      const next = readToken(text, end);
      if (next.type !== 'token' || table.symbols[next.tokenID].type !== BRACKETS) continue;
    }
    const token: SymbolToken = {
      type: 'token', tokenID, startIdx: start, endIdx: end, inline: !(flags & NOT_INLINE),
    };
    if (joined) {
      token.arguments = [literal(end, end + 1)];
      token.endIdx++;
    }
    return token;
  }

  let end = start + 1;
  if (isDigit(first)) while (isDigit(text[end])) end++;
  if (isLetter(first)) while (isLetter(text[end])) end++;
  return literal(start, end);
}

function direction(flags: number): number {
  if (flags & OPENING_B) return OPENING_B;
  if (flags & CLOSING_B) return CLOSING_B;
  return MIDDLE_B;
}

export function fixedSize(atom: Atom): boolean {
  return !!atom.qualifierRef && !!(table.symbols[atom.qualifierRef.tokenID].flags & FIXED_SIZE);
}

/** Qualifiers belong to the following bracket. Without one, parentheses
 * acquire an implied l/r while square grouping brackets stay invisible. */
export function tokenizeMath(text: string): GroupList<Atom> {
  const groups: Atom[] = [];
  let pos = skipSeparators(text, 0);
  const startIdx = pos;
  let endIdx = pos;
  let pending: SymbolToken | undefined;

  while (pos < text.length) {
    const token = readToken(text, pos);
    token.wSpaceSkip = pos === startIdx || pos > endIdx;
    // A quoted atom excludes its quotes. Advance past a closing quote, if present.
    endIdx = token.endIdx;
    if (token.type === 'string' && token.explicitString && endIdx < text.length) endIdx++;
    pos = skipSeparators(text, endIdx);

    const symbol = token.type === 'token' ? table.symbols[token.tokenID] : undefined;
    const flags = symbol?.flags ?? 0;
    if (pending) {
      // Only a recognized bracket can claim a qualifier. In P(r, s), r is
      // a variable and the comma remains an ordinary punctuation token.
      if (symbol?.type !== BRACKETS || flags & BRACKET_QUALIFIER) {
        groups.push({ ...pending, type: 'string' });
      } else {
        const qualifier = table.symbols[pending.tokenID].flags;
        // A fixed size specifies no direction. Parentheses and similar
        // delimiters still group normally. Bars and dots remain neutral.
        if (qualifier & FIXED_SIZE)
          token.bracket = flags & OPENING_B && flags & CLOSING_B ? MIDDLE_B : direction(flags);
        else token.bracket = direction(qualifier);
        token.qualifierRef = { ...pending, wSpaceSkip: false };
        token.wSpaceSkip = pending.wSpaceSkip;
      }
      pending = undefined;
    } else if (flags & (DEFAULT_B | DEFAULT2_B | GROUPING_B)) {
      token.bracket = direction(flags);
      if (flags & DEFAULT_B) {
        const id = token.bracket === OPENING_B ? table.leftQ : table.rightQ;
        token.qualifierRef = {
          type: 'token', tokenID: id, inline: true, wSpaceSkip: false,
          startIdx: token.startIdx, endIdx: token.startIdx,
        };
      }
    }

    if (token.type === 'token' && flags & BRACKET_QUALIFIER) {
      if (pos > endIdx || pos === text.length || isLetter(text[pos]) || isDigit(text[pos]))
        groups.push({ ...token, type: 'string' });
      else pending = token;
    } else groups.push(token);
  }
  return { type: 'groupList', startIdx, endIdx, inline: true, groups };
}
