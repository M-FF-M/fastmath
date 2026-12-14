import type { BlockContext, Line, MarkdownConfig } from '@lezer/markdown';
import type { DocumentSource, FormulaSource, Range } from './source';

interface Display extends Range {
  lastLine: number;
  slices: Range[];
  delimiter: 'dollars' | 'indent';
}

/** Check for the closer before advancing the Markdown cursor. An incomplete
 * opener must leave the following paragraphs available for normal parsing. */
function explicit(src: DocumentSource, cx: BlockContext, line: Line): Display | undefined {
  if (!line.text.startsWith('$$', line.pos)) return;
  const from = cx.lineStart + line.pos;
  const rest = line.text.slice(line.pos).trimEnd();
  const first = src.lineAt(cx.lineStart);
  if (rest.length > 4 && rest.endsWith('$$')) {
    const to = from + rest.length;
    return { from, to, lastLine: first, delimiter: 'dollars', slices: [{ from: from + 2, to: to - 2 }] };
  }
  if (rest !== '$$') return;

  // A list marker on the opening line becomes continuation indentation on
  // following lines. Retain quote marks in the required prefix (e.g. "> ").
  const prefix = line.text.slice(0, line.basePos)
    .replace(/(?:[-*+]|\d+[.)])(?=[ \t])/g, mark => ' '.repeat(mark.length));
  const slices: Range[] = [];
  for (let i = first + 1; i < src.lines.length; i++) {
    const raw = src.lines[i];
    // A blank quoted line can use just ">" with no following space.
    if (raw.trim() && !raw.startsWith(prefix) && raw.trimEnd() !== prefix.trimEnd()) return;
    const skip = Math.min(prefix.length, raw.length);
    const body = raw.slice(skip);
    const start = src.starts[i] + skip;
    if (body.trim() === '$$') {
      return { from, to: start + body.trimEnd().length, lastLine: i, slices, delimiter: 'dollars' };
    }
    slices.push({ from: start, to: src.starts[i] + raw.length });
  }
}

// Marked Markdown blocks take priority over the indentation shorthand.
const markdownMarker = /^(?:#{1,6}(?:\s|$)|>|`{3,}|~{3,}|(?:[*+-]|\d+[.)])(?:\s|$)|(?:[-*_]\s*){3,}$|=+\s*$|\[[^\]]+\]:)/;
const tableDivider = /^\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?$/;

/** Match the entire blank-line-delimited run or none of it. Inspect the
 * original lines so tabs inside the formula remain real spacing tokens. */
function indented(src: DocumentSource, cx: BlockContext): Display | undefined {
  if (src.explicitOnly || cx.depth !== 1) return;
  const first = src.lineAt(cx.lineStart);
  if (first > 0 && src.lines[first - 1].trim()) return;
  const slices: Range[] = [];
  for (let i = first; i < src.lines.length; i++) {
    const raw = src.lines[i];
    const content = raw.trim();
    if (!content) break;
    const width = raw.startsWith('\t') ? 1 : raw.startsWith('  ') ? 2 : 0;
    if (!width || markdownMarker.test(content) || (content.includes('|') && tableDivider.test(content))) return;
    const start = src.starts[i];
    slices.push({ from: start + width, to: start + raw.length });
  }
  if (!slices.length) return;
  return {
    from: cx.lineStart, to: slices[slices.length - 1].to,
    lastLine: first + slices.length - 1, slices, delimiter: 'indent',
  };
}

export function displayMath(src: DocumentSource, spans: Map<number, FormulaSource>): MarkdownConfig {
  return {
    defineNodes: [{ name: 'DisplayMath', block: true }],
    parseBlock: [{
      name: 'DisplayMath',
      before: 'IndentedCode',
      endLeaf(cx, line) { return !!explicit(src, cx, line); },
      parse(cx, line) {
        const match = explicit(src, cx, line) ?? indented(src, cx);
        if (!match) return false;
        const { from, to, slices, lastLine, delimiter } = match;
        spans.set(from, src.formula(match, slices, true, delimiter));
        const count = lastLine - src.lineAt(cx.lineStart) + 1;
        for (let i = 0; i < count; i++) cx.nextLine();
        cx.addElement(cx.elt('DisplayMath', from, to));
        return true;
      },
    }],
  };
}
