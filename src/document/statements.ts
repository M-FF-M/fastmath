import type { Line, MarkdownConfig } from '@lezer/markdown';
import type { DocumentNode, Issue, Label, Range, Statement, StatementKind } from './source';

const opener = /^:::[ \t]+(theorem|lemma|corollary|definition|proof)(?=[ \t]|$)/i;

export function isStatementFence(text: string) {
  const line = text.trimEnd();
  return line === ':::' || opener.test(line);
}

/** Let Markdown claim code fences, quotes and lists, and the display parser
 * claim entire equations. Only a separate, top-level line is a delimiter.
 * Interrupting a leaf also allows a closer just after a list or paragraph. */
function marker(line: Line): boolean {
  if (line.basePos || line.indent >= 4 || !line.text.startsWith(':::', line.pos)) return false;
  return isStatementFence(line.text.slice(line.pos));
}

export const statementFences: MarkdownConfig = {
  defineNodes: [{ name: 'StatementFence', block: true }],
  parseBlock: [{
    name: 'StatementFence',
    before: 'DisplayMath',
    endLeaf(_cx, line) { return marker(line); },
    parse(cx, line) {
      if (cx.depth !== 1 || !marker(line)) return false;
      const from = cx.lineStart + line.pos, to = cx.lineStart + line.text.trimEnd().length;
      cx.nextLine();
      cx.addElement(cx.elt('StatementFence', from, to));
      return true;
    },
  }],
};

/** Titles are plain text. Retain the exact source ranges, including the
 * author's capitalization of the keyword and the braces of a label. */
function readStatement(source: string, first: Range, last: Range): Statement {
  const header = source.slice(first.from, first.to);
  const match = opener.exec(header)!;
  const kind = match[1].toLowerCase() as StatementKind;
  const open = { from: first.from, to: first.from + match[0].length };
  let rest = header.slice(match[0].length).trimStart();
  let label: Label | undefined;
  if (rest.startsWith('{#')) {
    const from = first.to - rest.length;
    const end = rest.indexOf('}');
    const length = end < 0 ? rest.length : end + 1;
    label = { from, to: from + length, key: end < 0 ? '' : rest.slice(2, end) };
    rest = rest.slice(length).trimStart();
  }
  const title = rest ? { from: first.to - rest.length, to: first.to } : undefined;
  // Skip just the boundary lines. Preserve indentation and blank lines in
  // the body, even if the opening and closing line endings differ.
  const between = source.slice(first.to, last.from);
  const from = first.to + /^[^\r\n]*(?:\r\n?|\n)/.exec(between)![0].length;
  const end = /(?:\r\n?|\n)[ \t]*$/.exec(between)!;
  const body = { from, to: Math.max(from, first.to + end.index) };
  return { kind, open, label, title, body, close: { from: last.from, to: last.to } };
}

/** Pair neighboring fences after Markdown has parsed the body. A new
 * opener takes precedence over an unfinished one so a typo cannot hide
 * later statements. Unpaired markers remain visible as original text. */
export function groupStatements(root: DocumentNode, source: string, issues: Issue[]) {
  if (!root.children.some(n => n.name === 'StatementFence')) return;
  const result: DocumentNode[] = [];
  let start = -1;
  function missing() {
    const { from, to } = result[start];
    issues.push({ from, to, message: 'Missing closing ::: before the next block or end of file.' });
  }
  for (const node of root.children) {
    if (node.name !== 'StatementFence') {
      result.push(node);
      continue;
    }
    const { from, to } = node;
    if (to - from > 3) {
      if (start >= 0) missing();
      start = result.length;
    } else if (start < 0) {
      issues.push({ from, to, message: 'Closing ::: without an opening statement or proof.' });
    } else {
      const first = result[start];
      const statement = readStatement(source, first, node);
      const children = result.splice(start + 1);
      result[start] = { name: 'Statement', from: first.from, to, statement, children };
      start = -1;
      continue;
    }
    result.push(node);
  }
  if (start >= 0) missing();
  root.children = result;
}
