import sample from '../../examples/squares.fmmd';
import { parseDocument } from '../document/document';
import { contentBlocks } from '../document/content';
import { PreviewRenderer } from '../preview/patch';
import { exportDocument } from '../export/tex';

const source = document.querySelector<HTMLTextAreaElement>('#source')!;
const output = document.querySelector<HTMLElement>('.preview')!;
const renderer = new PreviewRenderer(output);
const gutter = document.getElementById('gutter')!;
const issues = document.querySelector<HTMLButtonElement>('#issues')!;
const position = document.getElementById('position')!;
const count = document.getElementById('count')!;
const input = document.querySelector<HTMLInputElement>('#file')!;
const filename = document.getElementById('filename')!;
const status = document.getElementById('status')!;
let name = '';
let saved = '';
let original = '';

// Mirror wrapping in the gutter, including empty lines. Only changed lines
// need new text. The mirror is never focusable or read by a screen reader.
function lineNumbers() {
  const lines = source.value.split('\n');
  while (gutter.childElementCount > lines.length) gutter.lastElementChild!.remove();
  lines.forEach((line, index) => {
    const row = gutter.children[index] ?? gutter.appendChild(document.createElement('div'));
    const text = line || '\u200b';
    if (row.textContent !== text) row.textContent = text;
  });
  gutter.style.width = source.clientWidth + 'px';
  scrollNumbers();
}

function scrollNumbers() {
  gutter.style.transform = `translateY(${-source.scrollTop}px)`;
}

function cursor() {
  const end = source.selectionDirection === 'backward' ? source.selectionStart : source.selectionEnd;
  const before = source.value.slice(0, end);
  position.textContent = `Ln ${before.split('\n').length}, Col ${end - before.lastIndexOf('\n')}`;
}

function render() {
  const dirty = source.value !== saved;
  filename.classList.toggle('edited', dirty);
  document.title = `${dirty ? '• ' : ''}${name} — FastMath`;
  status.textContent = '';
  const doc = parseDocument(source.value);
  renderer.update(contentBlocks(doc));
  lineNumbers();
  cursor();
  const n = doc.formulas.length;
  count.textContent = `${n} formula${n === 1 ? '' : 's'}`;
  const warnings = doc.formulas.flatMap(formula => formula.diagnostics);
  for (const node of output.querySelectorAll<HTMLElement>('.math-error')) {
    const from = Number(node.closest('section')!.dataset.from) + Number(node.dataset.offset);
    warnings.push({ from, to: from + Number(node.dataset.length), message: node.title });
  }
  warnings.sort((a, b) => a.from - b.from);
  issues.hidden = !warnings.length;
  issues.textContent = `${warnings.length} warning${warnings.length === 1 ? '' : 's'}`;
  issues.title = warnings.map(issue => issue.message).join('\n');
  let next = 0;
  issues.onclick = () => {
    const { from, to } = warnings[next++ % warnings.length];
    source.focus();
    source.setSelectionRange(from, to);
  };
  for (const link of output.querySelectorAll('a[href]')) link.setAttribute('target', '_blank');
}

source.addEventListener('input', render);
source.addEventListener('scroll', scrollNumbers);
source.addEventListener('keyup', cursor);
source.addEventListener('click', cursor);
source.addEventListener('select', cursor);
new ResizeObserver(lineNumbers).observe(source);

function open(nameWithExtension: string, text: string) {
  if (source.value !== saved && !confirm('Discard the changes to ' + name + '?')) return;
  name = nameWithExtension;
  original = text;
  filename.textContent = name;
  source.value = text.replace(/^\uFEFF/, '');
  saved = source.value;
  source.setSelectionRange(0, 0);
  source.scrollTop = 0;
  output.parentElement!.scrollTop = 0;
  render();
}

document.getElementById('new')!.onclick = () => open('untitled.fmmd', '');
document.getElementById('open')!.onclick = () => input.click();
input.onchange = async () => {
  const file = input.files?.[0];
  if (!file) return;
  input.value = '';
  if (!file.name.endsWith('.fmmd')) {
    status.textContent = 'Choose a .fmmd file.';
    return;
  }
  try {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer());
    open(file.name, text);
  } catch {
    status.textContent = 'Could not open this file as UTF-8.';
  }
};

function download(path: string, text: string) {
  const link = document.createElement('a');
  link.download = path;
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function save() {
  // Textareas normalize newlines. Preserve the exact input on a round trip
  // and its original BOM and line ending convention on edited downloads.
  if (saved !== source.value) {
    const eol = original.match(/\r\n?|\n/)?.[0] ?? '\n';
    const bom = original.startsWith('\uFEFF') ? '\uFEFF' : '';
    original = bom + source.value.replaceAll('\n', eol);
    saved = source.value;
  }
  download(name, original);
  render();
  status.textContent = 'Requested source download';
}

document.getElementById('save')!.onclick = save;
document.getElementById('export')!.onclick = () => {
  const { tex, diagnostics } = exportDocument(parseDocument(source.value));
  download(name.replace(/\.fmmd$/, '.tex'), tex);
  status.textContent = diagnostics.length ? diagnostics[0].message : 'Requested LaTeX download';
};
window.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    save();
  }
});
window.addEventListener('beforeunload', event => {
  if (saved !== source.value) {
    event.preventDefault();
    event.returnValue = true;
  }
});
open('squares.fmmd', sample);
