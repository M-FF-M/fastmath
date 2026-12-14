/** Offsets in UTF-16 code units within the original formula. */
export interface SourceRange {
  startIdx: number; // inclusive
  endIdx: number;   // exclusive
}

interface Base extends SourceRange {
  /** False when a following script may need braces around this expression. */
  inline: boolean;
}

interface Lexeme extends Base {
  wSpaceSkip?: boolean;
  bracket?: number;
  qualifierRef?: SymbolToken;
  unexpected?: boolean;
}

export interface SymbolToken extends Lexeme {
  type: 'token';
  tokenID: number;
  /** A missing bound is undefined. A missing ordinary argument is an empty list. */
  arguments?: (Expression | undefined)[];
}

export interface Literal extends Lexeme {
  type: 'string' | 'latex';
  explicitString?: boolean;
  escChar?: boolean;
  outOfRange?: boolean;
}

export type Atom = Literal | SymbolToken;

export interface GroupList<T extends Expression = Expression> extends Base {
  type: 'groupList';
  groups: T[];
}

export interface BracketedGroup extends Base {
  type: 'bracketedGroup';
  openingBracket: Atom;
  closingBracket: Atom;
  arguments: [Expression];
}

export type Expression = Atom | GroupList | BracketedGroup;
