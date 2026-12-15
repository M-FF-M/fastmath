function check(ok, label) {
  if (!ok) throw new Error(label);
}

async function run() {
  const source = document.querySelector('#source');
  const preview = document.querySelector('.preview');
  const update = text => {
    source.value = text;
    source.dispatchEvent(new Event('input'));
  };
  check(preview.querySelectorAll('.katex').length === 17, 'sample');
  check(preview.querySelector('h1') && preview.querySelector('table'), 'mixed document');
  check(!preview.querySelector('.math-error'), 'sample math');
  check(!('acquireVsCodeApi' in window) && !('require' in window), 'static build');
  await document.fonts.ready;
  check(document.documentElement.scrollWidth <= innerWidth, 'page width');
  check(document.documentElement.scrollHeight <= innerHeight + 1, 'page height');
  check(source.clientWidth > 240 && source.clientHeight > 160, 'usable editor');
  for (const element of document.querySelectorAll('button:not([hidden]), textarea, .paper')) {
    element.focus();
    check(document.activeElement === element, 'keyboard focus ' + element.id);
    const box = element.getBoundingClientRect();
    check(box.left >= 0 && box.right <= innerWidth, 'clipped ' + element.id);
  }
  const editor = document.querySelector('.editor').getBoundingClientRect();
  const paper = document.querySelector('.paper').getBoundingClientRect();
  check(innerWidth > 800 ? editor.right <= paper.left : editor.bottom <= paper.top, 'responsive split');
  const sample = source.value;
  const mirror = document.querySelector('#gutter');
  const mirroredText = () => Array.from(mirror.children, row => row.textContent).join('\n');
  check(mirroredText() === sample, 'colored source mirrors sample exactly');
  check(mirror.querySelector('.syntax-heading') && mirror.querySelector('.syntax-code'), 'Markdown colors');
  const syntax = '# <b>safe</b>\n\n$bb [1]$ and $a over sqrt b$ and `$sin x$`';
  update(syntax);
  check(!preview.querySelector('.math-error') && preview.querySelector('.mathbf'), 'blackboard digit preview');
  check(mirroredText() === syntax && !mirror.querySelector('b'), 'literal source');
  const op = mirror.querySelector('.syntax-operator');
  check(op.textContent === 'over' && getComputedStyle(op).color !== getComputedStyle(mirror).color, 'operator color');
  check(mirror.querySelector('.syntax-bracket').textContent === '[', 'bracket color');
  check(mirror.querySelector('.syntax-code').textContent === '`$sin x$`', 'no math coloring in code');
  update('$Bigg(x Bigg)$ and $big(x)$ and $l §( r §)$ and $Big[[x]]$');
  check(preview.querySelectorAll('.katex').length === 4 && !preview.querySelector('.math-error'), 'sized brackets');
  check(mirror.querySelector('.syntax-keyword').textContent === 'Bigg', 'delimiter size color');
  check(mirroredText() === source.value, 'source retains size qualifiers');
  const live = 'Test $--$ and $P(r, s)$ and   a*h*i   then   dd over ddx';
  update(live);
  check(!preview.querySelector('.math-error') && preview.querySelector('.katex-rule'), 'horizontal pipe');
  check(preview.querySelectorAll('.katex').length === 4 && preview.querySelector('.mfrac'), 'open final formula');
  check(!preview.querySelector('em') && mirroredText() === live, 'multiplication stays inline math');
  update(live + '\n');
  check(preview.querySelectorAll('.katex').length === 3 && !preview.querySelector('.mfrac'), 'physical EOF only');
  update('Last   bf1');
  check(preview.querySelector('.mathbf') && mirroredText() === source.value, 'bold final digit');
  const article = [
    'Read **{@def:x}** and {@eq:wide}.',
    '::: Definition {#def:x} Example', 'Body with $x$.', ':::',
    '', '  {#eq:wide}', '  ' + 'x+'.repeat(80) + '1', '',
    '::: PROOF', 'Apply {@def:x}.', ':::',
  ].join('\n');
  update(article);
  check(mirroredText() === article && mirror.querySelector('.syntax-keyword'), 'statement source ranges');
  check(preview.querySelector('.definition h4').textContent === 'Definition 1 (Example)', 'definition heading');
  check(preview.querySelector('.qed').textContent === '□', 'automatic square');
  const anchor = preview.querySelector('a[href="#fm-eq:wide"]');
  check(anchor.textContent === 'Equation (1)' && !anchor.target, 'local reference');
  anchor.click();
  const equation = document.getElementById('fm-eq:wide');
  check(document.activeElement === equation && !location.hash, 'local focus');
  check(equation.scrollWidth <= equation.clientWidth + 1 && preview.scrollWidth <= preview.clientWidth + 1, 'number stays visible');
  update(article.replace('{#eq:wide}', '{#eq:new}'));
  document.querySelector('#issues').click();
  check(source.value.slice(source.selectionStart, source.selectionEnd) === '{@eq:wide}', 'reference warning range');
  update(article);
  check(document.querySelector('#issues').hidden, 'reference recovery');
  update('~~~\n$sqrt x$\n~~~');
  check(!mirror.querySelector('.syntax-operator'), 'code fence');
  update('Text\n$sqrt x$\n\n' + ('A very long line with a $sqrt x$ and words. '.repeat(5) + '\n\n').repeat(12));
  check(mirror.querySelector('.syntax-operator').textContent === 'sqrt', 'recolor unchanged line');
  check(mirroredText() === source.value && source.scrollHeight > source.clientHeight, 'long source');
  source.scrollTop = source.scrollHeight;
  source.dispatchEvent(new Event('scroll'));
  const bottom = mirror.lastElementChild.getBoundingClientRect().bottom + parseFloat(getComputedStyle(mirror).paddingBottom);
  check(Math.abs(bottom - source.getBoundingClientRect().bottom) < 3, 'mirror wrapping and scroll ' + bottom);
  source.scrollTop = 0;
  const downloads = [];
  const files = new Map();
  const create = URL.createObjectURL;
  URL.createObjectURL = blob => {
    const url = create(blob);
    files.set(url, blob);
    return url;
  };
  HTMLAnchorElement.prototype.click = function () {
    downloads.push([this.download, files.get(this.href)]);
  };
  update('Partial $sqrt');
  update('# Heading\n\n$y$ and $\\badcommand$');
  check(preview.querySelector('h1').textContent === 'Heading', 'live preview');
  check(preview.querySelectorAll('.katex').length === 1, 'error isolation');
  document.querySelector('#issues').click();
  check(source.value.slice(source.selectionStart, source.selectionEnd) === '$\\badcommand$', 'warning range');
  update(sample);
  check(document.querySelector('#issues').hidden, 'error recovery');
  check(!downloads.length, 'no downloads on edits');
  document.querySelector('#export').click();
  const [filename, tex] = downloads.pop();
  check(filename === 'squares.tex' && await tex.text() === expected, 'TeX parity');
  const original = '\uFEFF# Café\r\n\r\n$y in RR$\r\n';
  const dt = new DataTransfer();
  dt.items.add(new File([original], 'notes.fmmd'));
  const file = document.querySelector('#file');
  file.files = dt.files;
  await file.onchange();
  check(source.value === '# Café\n\n$y in RR$\n', 'UTF-8 input');
  document.querySelector('#save').click();
  const [path, blob] = downloads.pop();
  const decode = async blob => new TextDecoder('utf-8', { ignoreBOM: true }).decode(await blob.arrayBuffer());
  check(path === 'notes.fmmd' && await decode(blob) === original, 'source round trip');
  update(source.value + 'New\n');
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true }));
  check(await decode(downloads.pop()[1]) === original + 'New\r\n', 'edited line endings');
  document.querySelector('#new').click();
  check(source.value === '' && !downloads.length, 'new document');
}

run().then(() => parent.postMessage(`PASS ${innerWidth}x${innerHeight}`, location.origin))
  .catch(error => parent.postMessage(error.message, location.origin));
