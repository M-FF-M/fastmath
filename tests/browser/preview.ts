import { parseDocument } from '../../src/document/document';
import { contentBlocks } from '../../src/document/content';
import { PreviewRenderer } from '../../src/preview/patch';

const sample = JSON.parse(document.getElementById('sample')!.textContent!);
const root = document.querySelector('main')!;
function check(value: unknown, description: string) {
  if (!value) throw new Error(description);
}
try {
  const extra = '\n\n<img src="x" onerror="alert(1)">\n\n$\\badcommand$ and $x^2$';
  const renderer = new PreviewRenderer(root);
  renderer.update(contentBlocks(parseDocument(sample + extra)));
  check(root.querySelectorAll('table tr').length === 3, 'table');
  check(root.querySelector('ol li .katex'), 'list math');
  check(root.querySelector('blockquote .katex'), 'quote math');
  check(root.querySelector('pre code')?.textContent?.includes('$sqrt x+1$'), 'code');
  check(!root.querySelector('img'), 'raw HTML');
  check(root.querySelectorAll('.math-error').length === 1, 'one bad formula');
  check(root.lastElementChild?.querySelector('.katex'), 'valid math after failure');
  check(root.scrollWidth <= root.clientWidth + 1, 'horizontal overflow');
  check(root.clientWidth <= 375, 'narrow pane');
  const table = root.querySelector('table');
  const edited = sample.replace('For   x', 'From   x');
  const stats = renderer.update(contentBlocks(parseDocument(edited + extra)));
  check(table === root.querySelector('table'), 'unchanged table instance');
  check(stats.changed === 1 && stats.typeset === 0 && stats.hits === 1, 'reused math');
  const next = renderer.update(contentBlocks(parseDocument('New $z$.\n\n' + edited + extra)));
  check(next.changed === 1 && next.typeset === 1 && table === root.querySelector('table'), 'shifted rows');
  renderer.update(contentBlocks(parseDocument(sample)));
  check(root.querySelectorAll('.katex').length === 17, 'all sample formulas');
  check(!root.querySelector('.math-error'), 'sample math');
  root.dataset.result = 'PASS';
} catch (error) {
  root.dataset.result = String(error);
}
