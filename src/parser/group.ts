import { CLOSING_B, OPENING_B, table } from './symbols';
import type { Atom, BracketedGroup, Expression, GroupList, SymbolToken } from './types';

export function emptyGroup(at: number): GroupList {
  return { type: 'groupList', startIdx: at, endIdx: at, groups: [], inline: true };
}

/** A singleton collapses to its child. Keeping a redundant list here would
 * change which arguments the next pass can consume. */
export function collapse(groups: Expression[]): Expression {
  if (!groups.length) return emptyGroup(0);
  if (groups.length === 1) return groups[0];
  return {
    type: 'groupList', groups, inline: true,
    startIdx: groups[0].startIdx, endIdx: groups[groups.length - 1].endIdx,
  };
}

// A qualified bracket is freely pairable. Plain grouping, matrix and cases
// delimiters require the corresponding partner from the symbol table.
function partner(atom: Atom): number {
  return atom.type === 'token' && !atom.qualifierRef
    ? table.symbols[atom.tokenID].correspondingBracket : -1;
}

function accepts(atom: Atom, other: Atom): boolean {
  const id = partner(atom);
  return id === -1 || (other.type === 'token' && other.tokenID === id);
}

/** Keep an unfinished expression renderable. For (x, supply an invisible
 * right delimiter. For [: x, supply the matrix closer instead. */
function missingPartner(atom: Atom, at: number, bracket: number): SymbolToken {
  const tokenID = partner(atom);
  const base = { type: 'token' as const, inline: true, startIdx: at, endIdx: at };
  if (tokenID !== -1) return { ...base, bracket, tokenID };
  return {
    ...base, bracket, tokenID: table.dotBracket,
    qualifierRef: { ...base, tokenID: bracket === OPENING_B ? table.leftQ : table.rightQ },
  };
}

function surround(openingBracket: Atom, body: Expression, closingBracket: Atom): BracketedGroup {
  return {
    type: 'bracketedGroup', inline: true, openingBracket, closingBracket,
    startIdx: openingBracket.startIdx, endIdx: closingBracket.endIdx, arguments: [body],
  };
}

/**
 * Inside each bracket pair split the input into runs at spaces, then collect
 * the runs into an outer list. In sqrt x+1 the entire x+1 run is an argument.
 * With sqrt x + 1 the argument is just x.
 */
export function groupTokens(tokens: GroupList<Atom>): Expression {
  const atoms = tokens.groups;
  let index = 0;

  function readUntilClose(): Expression {
    const runs: Expression[] = [];
    while (index < atoms.length && atoms[index].bracket !== CLOSING_B) {
      const run: Expression[] = [];
      do {
        const atom = atoms[index++];
        if (atom.bracket !== OPENING_B) {
          run.push(atom);
          continue;
        }
        const body = index === atoms.length ? emptyGroup(atom.endIdx) : readUntilClose();
        const next = atoms[index];
        // Leave an incompatible closer for an enclosing group to consume.
        const end = next && accepts(atom, next) && accepts(next, atom)
          ? atoms[index++] : missingPartner(atom, body.endIdx, CLOSING_B);
        run.push(surround(atom, body, end));
      } while (index < atoms.length && !atoms[index].wSpaceSkip && atoms[index].bracket !== CLOSING_B);
      runs.push(collapse(run));
    }
    return collapse(runs);
  }

  // At top level a stray closer wraps everything seen so far, as in x) + y.
  const groups: Expression[] = [];
  while (index < atoms.length) {
    groups.push(readUntilClose());
    if (index < atoms.length) {
      const close = atoms[index++];
      const open = missingPartner(close, groups[0].startIdx, OPENING_B);
      const body = collapse(groups.slice());
      groups.length = 0;
      groups.push(surround(open, body, close));
    }
  }
  return collapse(groups);
}
