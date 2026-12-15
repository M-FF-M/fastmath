import type { Atom, Expression } from '../parser/types';

export interface Range {
  from: number;
  to: number;
}

export type Delimiter = 'dollars' | 'spaces' | 'indent';

/** Marker ranges include the braces. Keys are case-sensitive and never
 * interpolated into output until the document index has validated them. */
export interface Label extends Range {
  key: string;
}

export interface Equation {
  // Only dollar displays have visible delimiters to highlight.
  open?: Range;
  label: Label;
  body: Range;
  close?: Range;
}

export type StatementKind = 'theorem' | 'lemma' | 'corollary' | 'definition' | 'proof';
export type TargetKind = Exclude<StatementKind, 'proof'> | 'equation';

export interface Target {
  kind: TargetKind;
  number: number;
  label?: Label;
  // Only a valid, unique label can supply a link or TeX key.
  key?: string;
}

export interface Reference extends Label {
  target?: Target;
}

export interface Statement {
  kind: StatementKind;
  open: Range;
  label?: Label;
  title?: Range;
  body: Range;
  close: Range;
}

export interface FormulaSource extends Range {
  display: boolean;
  delimiter: Delimiter;
  equation?: Equation;
  text: string;
  // Maps formula-local UTF-16 boundaries to offsets in the original document.
  offsets: number[];
}

/** Project a formula span onto real source characters, one line at a time.
 * Exclude synthetic tokens, line endings and Markdown quote/list prefixes. */
export function forEachSourceLine(f: FormulaSource, start: number, end: number,
  add: (from: number, to: number) => void) {
  for (let i = start; i <= end; i++) {
    if (i !== end && f.text[i] !== '\n') continue;
    if (start < i) add(f.offsets[start], f.offsets[i]);
    start = i + 1;
  }
}

export interface Issue extends Range {
  message: string;
}

export interface Formula extends FormulaSource {
  latex: string;
  tokens: Atom[];
  bound?: Expression;
  keywords: number[];
  diagnostics: Issue[];
  failed?: boolean;
}

export interface DocumentNode extends Range {
  name: string;
  children: DocumentNode[];
  formula?: Formula;
  reference?: Reference;
  statement?: Statement;
  target?: Target;
}

export interface FastMathDocument {
  source: string;
  explicitOnly: boolean;
  root: DocumentNode;
  formulas: Formula[];
  targets: Target[];
  references: Reference[];
  diagnostics: Issue[];
}

const directive = '<!-- fastmath explicit -->';

/** Normalize line endings for Markdown once. Keep both sets of line starts
 * so offsets survive CRLF, repeated substrings and non-BMP characters. */
export class DocumentSource {
  readonly explicitOnly: boolean;
  readonly text: string;
  readonly lines: string[];
  readonly starts: number[] = [];
  private readonly originalStarts: number[] = [];

  constructor(readonly raw: string) {
    this.lines = raw.split(/\r\n?|\n/);
    this.explicitOnly = this.lines[0].trim() === directive;
    if (this.explicitOnly) this.lines[0] = ' '.repeat(this.lines[0].length);
    this.text = this.lines.join('\n');
    let original = 0, normalized = 0;
    for (const line of this.lines) {
      this.starts.push(normalized);
      this.originalStarts.push(original);
      normalized += line.length + 1;
      original += line.length;
      original += raw.startsWith('\r\n', original) ? 2 : 1;
    }
  }

  lineAt(position: number): number {
    let low = 0, high = this.starts.length;
    while (low + 1 < high) {
      const mid = (low + high) >>> 1;
      if (this.starts[mid] <= position) low = mid;
      else high = mid;
    }
    return low;
  }

  original(position: number): number {
    const line = this.lineAt(position);
    return this.originalStarts[line] + position - this.starts[line];
  }

  /** Each slice is a single normalized source line, excluding delimiters
   * and Markdown prefixes. One logical newline separates adjacent slices. */
  formula(range: Range, slices: Range[], display: boolean, delimiter: Delimiter): FormulaSource {
    const offsets: number[] = [];
    const lines = slices.map(({ from, to }) => {
      const start = this.original(from);
      for (let i = 0; i <= to - from; i++) offsets.push(start + i);
      return this.text.slice(from, to);
    });
    if (!offsets.length) offsets.push(this.original(range.from));
    return {
      from: this.original(range.from), to: this.original(range.to),
      text: lines.join('\n'), offsets, display, delimiter,
    };
  }
}
