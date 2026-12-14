import type { Block } from '../document/content';
import { PreviewRenderer } from './patch';

declare function acquireVsCodeApi(): { postMessage(message: unknown): void };
const host = acquireVsCodeApi();
const root = document.querySelector<HTMLElement>('main')!;
const preview = new PreviewRenderer(root);
let version = -1;

window.addEventListener('message', ({ data }) => {
  if (data.type !== 'document' || data.version <= version) return;
  version = data.version;
  const blocks: Block[] = data.blocks;
  const stats = preview.update(blocks);
  // A second frame reports after the browser has had a chance to paint.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (version !== data.version) return;
    const issues = Array.from(root.querySelectorAll<HTMLElement>('.math-error'), node => {
      const from = Number(node.closest('section')!.dataset.from) + Number(node.dataset.offset);
      return { from, to: from + Number(node.dataset.length), message: node.title };
    });
    host.postMessage({
      type: 'painted', version: data.version, ...stats, count: root.querySelectorAll('.katex').length,
      errors: issues.length, issues,
    });
  }));
});
host.postMessage({ type: 'ready' });
