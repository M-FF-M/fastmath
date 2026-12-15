import type { Block } from '../document/content';
import { renderFormula, type MathView } from './math';
import { renderContent } from './render';

interface Row {
  key: string;
  node: HTMLElement;
}

/** Reuse whole blocks regardless of their shifted source offsets. Within
 * changed blocks cache typeset fragments separately so edits to nearby prose
 * do not ask KaTeX to render the same expression on every keystroke. */
export class PreviewRenderer {
  private rows: Row[] = [];
  private cached = new Map<string, HTMLElement>();

  constructor(private readonly root: HTMLElement) {
    // Handle mouse and keyboard activation inside the preview. Navigating
    // the webview URL would discard the live document and its render cache.
    root.addEventListener('click', event => {
      const link = event.target instanceof Element && event.target.closest('a.fm-reference');
      if (!link) return;
      event.preventDefault();
      event.stopPropagation();
      const id = link.getAttribute('href')?.slice(1);
      const target = id && document.getElementById(id);
      if (target && root.contains(target)) {
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'center' });
      }
    });
  }

  update(blocks: Block[]) {
    let changed = 0, typeset = 0, hits = 0;
    const math = (formula: MathView) => {
      const key = JSON.stringify([formula.text, formula.latex, formula.display, formula.failed]);
      let template = this.cached.get(key);
      if (template) {
        hits++;
      } else {
        typeset++;
        template = renderFormula(formula);
        if (this.cached.size >= 512) this.cached.delete(this.cached.keys().next().value!);
        this.cached.set(key, template);
      }
      return template.cloneNode(true) as HTMLElement;
    };

    const available = new Map<string, Row[]>();
    for (const row of this.rows) {
      if (!available.has(row.key)) available.set(row.key, []);
      available.get(row.key)!.push(row);
    }
    const next = blocks.map(block => {
      const key = JSON.stringify(block.body);
      let row = available.get(key)?.shift();
      if (!row) {
        changed++;
        const node = document.createElement('section');
        node.appendChild(renderContent(block.body, math));
        row = { key, node };
      }
      row.node.dataset.from = String(block.from);
      return row;
    });

    // Avoid replacing the webview or detaching unchanged elements. This
    // preserves the browser's scroll anchor and any selection in those rows.
    for (const unused of available.values()) for (const row of unused) row.node.remove();
    let cursor = this.root.firstChild;
    for (const { node } of next) {
      if (cursor === node) cursor = node.nextSibling;
      else this.root.insertBefore(node, cursor);
    }
    this.rows = next;
    return { changed, typeset, hits };
  }
}
