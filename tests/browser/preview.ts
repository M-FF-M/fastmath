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
  const numbered = [
    'See {@thm:A} and {@eq:wide}.',
    '::: Theorem {#thm:A} <img src=x> & friends', 'From {@eq:wide} we know $x$.', ':::',
    '$$ {#eq:wide}', 'x+'.repeat(100) + '1', '$$',
    '::: Proof', 'Done.', ':::',
    '::: proof', '- item', ':::',
    '::: proof', '$$x=y$$', ':::',
    '::: Proof', '$$ {#eq:last}', 'x=y', '$$', ':::',
  ].join('\n');
  renderer.update(contentBlocks(parseDocument(numbered)));
  const theorem = root.querySelector<HTMLElement>('.theorem')!;
  check(theorem.getAttribute('aria-label') === 'Theorem 1 (<img src=x> & friends)', 'plain title');
  check(!root.querySelector('img') && !root.querySelector('.math-error'), 'inert HTML and valid math');
  check(root.querySelectorAll('.qed').length === 4 && root.querySelectorAll('.proof').length === 4, 'one QED per proof');
  check(root.querySelector('.proof p .qed') && root.querySelector('.proof .equation-row .qed'), 'QED placement');
  const link = root.querySelector<HTMLAnchorElement>('.fm-reference')!;
  check(link.tabIndex === 0 && link.textContent === 'Theorem 1', 'focusable numbered reference');
  link.focus();
  link.click();
  check(document.activeElement === theorem && !location.hash, 'local link focuses the destination');
  const row = root.querySelector<HTMLElement>('.equation-row')!;
  const scroll = row.querySelector<HTMLElement>('.display-math')!;
  const tag = row.querySelector<HTMLElement>('.equation-number')!;
  const left = tag.getBoundingClientRect().left;
  scroll.scrollLeft = 100;
  check(scroll.scrollLeft > 0 && tag.getBoundingClientRect().left === left, 'fixed equation number');
  check(tag.textContent === '(1)' && root.scrollWidth <= root.clientWidth + 1, 'wide equation stays inside preview');
  const inserted = '::: lemma\nNew\n:::\n$$ {#eq:earlier}\nx=y\n$$\n';
  const renumbered = renderer.update(contentBlocks(parseDocument(inserted + numbered)));
  check(renumbered.typeset === 0 && renumbered.hits > 0, 'renumbering reuses KaTeX');
  check(root.querySelector('.fm-reference')?.textContent === 'Theorem 2', 'renumbered statement');
  check(root.querySelector('a[href="#fm-eq:wide"]')?.textContent === 'Equation (2)', 'renumbered equation');
  const duplicate = '::: theorem {#thm:A}\nDuplicate\n:::\n';
  renderer.update(contentBlocks(parseDocument(duplicate + numbered)));
  check(!document.getElementById('fm-thm:A') && !root.querySelector('a[href="#fm-thm:A"]'), 'duplicate anchor suppressed');
  check(root.textContent?.includes('{@thm:A}'), 'ambiguous text remains visible');
  root.dataset.result = 'PASS';
} catch (error) {
  root.dataset.result = String(error);
}
