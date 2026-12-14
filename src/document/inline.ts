import type { MarkdownConfig } from '@lezer/markdown';
import type { DocumentSource, FormulaSource } from './source';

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
      return i + 1;
    } else if (ch === '`') return -1;
  }
  return -1;
}

/** Both markers must be internal runs of exactly three ASCII spaces.
 * In particular, never take indentation or a Markdown hard line break. */
function spaceEnd(text: string, start: number): number {
  function marker(i: number) {
    return i > 0 && i + 3 < text.length && text.startsWith('   ', i)
      && !/\s/.test(text[i - 1]) && !/\s/.test(text[i + 3]);
  }
  if (!marker(start)) return -1;
  let quoted = false;
  for (let i = start + 3; i < text.length && text[i] !== '\n'; i++) {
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
    if (text[i] === ' ' && marker(i)) return i + 3;
  }
  return -1;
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
        const end = (spaces ? spaceEnd : dollarEnd)(cx.text, pos - cx.offset);
        if (end < 0) return -1;
        const to = cx.offset + end;
        const width = spaces ? 3 : 1;
        const body = { from: pos + width, to: to - width };
        const formula = src.formula({ from: pos, to }, [body], false, spaces ? 'spaces' : 'dollars');
        spans.set(pos, formula);
        return cx.addElement(cx.elt('InlineMath', pos, to));
      },
    }],
  };
}
