import { highlights } from '../document/highlighting';
import type { FastMathDocument, DocumentNode, Range } from '../document/source';

interface Mark extends Range {
  type: string;
}

/** Color plain Markdown between child nodes, leaving formula contents to
 * the same tokenizer used by VS Code. No Markdown inside code is reparsed. */
function marks(doc: FastMathDocument): Mark[] {
  const result: Mark[] = highlights(doc);
  function visit(node: DocumentNode, inherited = '') {
    const { name, from, to, formula } = node;
    if (node.reference) return;
    if (formula) {
      if (formula.delimiter === 'dollars' && !formula.equation) {
        const marker = formula.display ? '$$' : '$';
        const raw = doc.source.slice(from, to);
        const first = raw.indexOf(marker), last = raw.lastIndexOf(marker);
        for (const index of new Set([first, last])) {
          if (index >= 0) result.push({ from: from + index, to: from + index + marker.length, type: 'marker' });
        }
      }
      return;
    }
    if (name === 'InlineCode' || name === 'FencedCode' || name === 'CodeBlock') {
      result.push({ from, to, type: 'code' });
      return;
    }
    let type = inherited;
    if (/Heading[1-6]$/.test(name)) type = 'heading';
    if (name === 'Emphasis' || name === 'StrongEmphasis') type = 'emphasis';
    if (name === 'ListMark' || name === 'QuoteMark') type = 'marker';
    let start = from;
    for (const child of node.children) {
      if (type && start < child.from) result.push({ from: start, to: child.from, type });
      visit(child, type);
      start = child.to;
    }
    if (type && start < to) result.push({ from: start, to, type });
  }
  visit(doc.root);
  return result.sort((a, b) => a.from - b.from);
}

/** The line-number mirror already follows the textarea's wrapping. Paint
 * its text with spans, keeping the native textarea responsible for editing,
 * selection, IME and accessibility. Never interpret the source as HTML. */
export function paintSource(mirror: HTMLElement, doc: FastMathDocument) {
  const ranges = marks(doc);
  const lines = doc.source.split('\n');
  while (mirror.childElementCount > lines.length) mirror.lastElementChild!.remove();
  let start = 0, index = 0;
  lines.forEach((line, number) => {
    const row = mirror.children[number] ?? mirror.appendChild(document.createElement('div'));
    const end = start + line.length;
    const spans: Mark[] = [];
    while (index < ranges.length && ranges[index].from < end) {
      const { from, to, type } = ranges[index];
      if (to > start) spans.push({ from: Math.max(from - start, 0), to: Math.min(to, end) - start, type });
      if (to > end) break;
      index++;
    }
    start = end + 1;
    // A delimiter edit can change the colors of otherwise unchanged lines.
    const signature = spans.map(s => s.type + s.from + '-' + s.to).join(' ');
    if (row.textContent === line && row.getAttribute('data-marks') === signature) return;
    row.setAttribute('data-marks', signature);
    row.replaceChildren();
    let at = 0;
    for (const span of spans) {
      if (at < span.from) row.append(line.slice(at, span.from));
      const token = document.createElement('span');
      token.className = 'syntax-' + span.type;
      token.textContent = line.slice(span.from, span.to);
      row.append(token);
      at = span.to;
    }
    if (at < line.length) row.append(line.slice(at));
  });
}
