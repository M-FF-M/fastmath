import type { BlockContext, Line, MarkdownConfig } from '@lezer/markdown';
import type { DocumentSource, FormulaSource, Range } from './source';
import { isStatementFence } from './statements';

interface Display extends Range {
  lastLine: number;
  slices: Range[];
  delimiter: 'dollars' | 'indent';
  label?: Range;
}

// Labels belong on the opening line of a multiline display. They never
// enter the formula tokenizer, even while the label is being corrected.
const labeled = /^\$\$[ \t]+\{#/;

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
  const label = labeled.test(rest)
    ? { from: from + rest.indexOf('{'), to: from + rest.length } : undefined;
  if (rest !== '$$' && !label) return;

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
      return { from, to: start + body.trimEnd().length, lastLine: i, slices, delimiter: 'dollars', label };
    }
    // An abandoned display must not consume the next labeled display.
    if (labeled.test(body.trimStart())) return;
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
  const previous = src.lines[first - 1]?.trim();
  if (previous && !isStatementFence(previous)) return;
  const slices: Range[] = [];
  let label: Range | undefined;
  let i = first;
  for (; i < src.lines.length; i++) {
    const raw = src.lines[i];
    const content = raw.trim();
    if (!content) break;
    const width = raw.startsWith('\t') ? 1 : raw.startsWith('  ') ? 2 : 0;
    // Inside an indented formula a similarly indented ::: is math.
    // An outdented fence ends the display just like a blank line.
    if (!width && isStatementFence(content)) break;
    if (!width || markdownMarker.test(content) || (content.includes('|') && tableDivider.test(content))) return;
    const start = src.starts[i];
    // Only a standalone first line can label the block. Keep it out of the
    // formula slices and let the document index validate its prefix and key.
    if (i === first && /^\{#[A-Za-z]+:[^{}]*\}$/.test(content)) {
      const from = start + raw.indexOf('{');
      label = { from, to: from + content.length };
      continue;
    }
    slices.push({ from: start + width, to: start + raw.length });
  }
  if (!slices.length) return;
  return {
    from: cx.lineStart, to: slices[slices.length - 1].to,
    lastLine: i - 1, slices, delimiter: 'indent', label,
  };
}

export function displayMath(src: DocumentSource, spans: Map<number, FormulaSource>): MarkdownConfig {
  return {
    defineNodes: [{ name: 'DisplayMath', block: true }, { name: 'UnclosedEquation', block: true }],
    parseBlock: [{
      name: 'DisplayMath',
      before: 'IndentedCode',
      endLeaf(cx, line) { return labeled.test(line.text.slice(line.pos)) || !!explicit(src, cx, line); },
      parse(cx, line) {
        const display = explicit(src, cx, line);
        if (!display && labeled.test(line.text.slice(line.pos))) {
          const from = cx.lineStart + line.pos, to = cx.lineStart + line.text.trimEnd().length;
          cx.nextLine();
          cx.addElement(cx.elt('UnclosedEquation', from, to));
          return true;
        }
        const match = display ?? indented(src, cx);
        if (!match) return false;
        const { from, to, slices, lastLine, delimiter, label } = match;
        const formula = src.formula(match, slices, true, delimiter);
        if (label) {
          const raw = src.text.slice(label.from, label.to);
          const start = src.original(slices[0]?.from ?? to - 2);
          formula.equation = {
            open: delimiter === 'dollars' ? { from: formula.from, to: formula.from + 2 } : undefined,
            label: { from: src.original(label.from), to: src.original(label.to),
              key: raw.endsWith('}') ? raw.slice(2, -1) : '' },
            body: { from: start, to: slices.length ? formula.offsets.at(-1)! : start },
            close: delimiter === 'dollars' ? { from: formula.to - 2, to: formula.to } : undefined,
          };
        }
        spans.set(from, formula);
        const count = lastLine - src.lineAt(cx.lineStart) + 1;
        for (let i = 0; i < count; i++) cx.nextLine();
        cx.addElement(cx.elt('DisplayMath', from, to));
        return true;
      },
    }],
  };
}
