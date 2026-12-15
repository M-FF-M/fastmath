import type { MarkdownConfig } from '@lezer/markdown';
import type { DocumentSource, FormulaSource } from './source';

/** Markdown and math consume their own contents first. A backslash before
 * the opening brace is handled by Markdown's existing escape rule. */
export const crossReferences: MarkdownConfig = {
  defineNodes: ['CrossReference'],
  parseInline: [{
    name: 'CrossReference',
    parse(cx, next, pos) {
      if (next !== 123 || cx.char(pos + 1) !== 64) return -1; // {@
      const start = pos - cx.offset;
      const marker = /^\{@[^\s{}]*\}/.exec(cx.text.slice(start));
      if (!marker) return -1;
      return cx.addElement(cx.elt('CrossReference', pos, pos + marker[0].length));
    },
  }],
};

/** Translate § only in formula syntax. The replacement is one UTF-16 unit,
 * so the range map stays valid. Quoted and escaped characters remain literal. */
export function formulaInput(text: string): string {
  if (!text.includes('§')) return text;
  let input = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') quoted = !quoted;
    input += !quoted && ch === '§' ? '$' : ch;
    if (!quoted && (ch === '§' || ch === '$' || ch === '\\') && i + 1 < text.length) {
      input += text[++i];
    }
  }
  return input;
}

/** Scan within the current Markdown inline context, never across line endings.
 * A dollar inside a quoted string or a TeX control symbol cannot close math. */
function dollarEnd(text: string, start: number): number {
  if (text[start - 1] === '$' || text[start + 1] === '$' || /\s/.test(text[start + 1])) return -1;
  let quoted = false;
  for (let i = start + 1; i < text.length && text[i] !== '\n'; i++) {
    const ch = text[i];
    if (ch === '"') quoted = !quoted;
    if (quoted) continue;
    if (ch === '\\' || ch === '§') {
      if (text[i + 1] === '\n') return -1;
      i++;
    } else if (ch === '$') {
      if (/\s/.test(text[i - 1]) || /[0-9$]/.test(text[i + 1])) return -1;
      return i;
    } else if (ch === '`') return -1;
  }
  return -1;
}

/** Only the physical end of the document can close a formula without a
 * marker. The end of a Markdown paragraph, link label or table cell cannot. */
function spaceEnd(text: string, start: number, atEOF: boolean): number {
  function marker(i: number, closing = false) {
    return i > 0 && text.startsWith('   ', i) && !/\s/.test(text[i - 1])
      && (i + 3 === text.length ? closing && atEOF : !/\s/.test(text[i + 3]));
  }
  if (!marker(start)) return -1;
  let quoted = false;
  for (let i = start + 3; i < text.length; i++) {
    if (text[i] === '\n') return -1;
    if (text[i] === '"') quoted = !quoted;
    if (quoted) continue;
    // Escaped dollars are part of the formula. An unescaped one starts
    // explicit math and therefore takes precedence over this shortcut.
    if (text[i] === '\\' || text[i] === '§') {
      if (text[i + 1] === '\n') return -1;
      i++;
      continue;
    }
    if (text[i] === '`' || text[i] === '$' || text.startsWith('](', i)) return -1;
    if (text[i] === ' ' && marker(i, true)) return i;
  }
  if (!atEOF) return -1;
  // Keep the padding around an explicit formula or code span as prose.
  // In "see   `x`   below", the second gap is not a new opener.
  if (/(?:^|\S)   (?:`[^`\n]*`|\$[^$\n]*\$)$/.test(text.slice(0, start))) return -1;
  return text.length;
}

/** Let Markdown claim code spans, destinations and escapes at their own
 * opening character. Once a math span starts its contents are opaque. */
export function inlineMath(src: DocumentSource, spans: Map<number, FormulaSource>): MarkdownConfig {
  return {
    defineNodes: ['InlineMath'],
    parseInline: [{
      name: 'InlineMath',
      before: 'Escape',
      parse(cx, next, pos) {
        const spaces = next === 32 && !src.explicitOnly;
        if (next !== 36 && !spaces) return -1;
        const start = pos - cx.offset;
        const end = spaces
          ? spaceEnd(cx.text, start, cx.offset + cx.text.length === src.text.length)
          : dollarEnd(cx.text, start);
        if (end < 0) return -1;
        const width = spaces ? 3 : 1;
        const body = { from: pos + width, to: cx.offset + end };
        const to = body.to + (end === cx.text.length ? 0 : width);
        const formula = src.formula({ from: pos, to }, [body], false, spaces ? 'spaces' : 'dollars');
        spans.set(pos, formula);
        return cx.addElement(cx.elt('InlineMath', pos, to));
      },
    }],
  };
}
