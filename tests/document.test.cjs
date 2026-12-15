const test = require('node:test');
const assert = require('node:assert/strict');
const { DocumentSource } = require('../dist/document/source.js');

test('source mapping survives a directive, CRLF, skipped prefixes and repeated Unicode', () => {
  const raw = '<!-- fastmath explicit -->\r\n> 😀x\r\n> 😀x';
  const src = new DocumentSource(raw);
  assert.equal(src.explicitOnly, true);
  assert.equal(src.text.includes('fastmath'), false);
  assert.equal(src.original(src.text.length), raw.length);
  const formula = src.formula({ from: src.starts[1], to: src.text.length },
    src.starts.slice(1).map(start => ({ from: start + 2, to: start + 5 })), true, 'dollars');
  assert.equal(formula.text, '😀x\n😀x');
  assert.equal(formula.offsets.length, formula.text.length + 1);
  assert.equal(formula.offsets[2], raw.indexOf('x\r'));
  assert.equal(formula.offsets[6], raw.lastIndexOf('x'));
  assert.equal(raw.slice(formula.from, formula.to), '> 😀x\r\n> 😀x');
  assert.equal(new DocumentSource('x\n<!-- fastmath explicit -->').explicitOnly, false);
});

const { parseDocument } = require('../dist/document/document.js');
const { formulaInput } = require('../dist/document/inline.js');
const math = source => parseDocument(source).formulas.map(f => f.text);

test('inline dollars handle escapes, currency, incomplete input and multiple occurrences', () => {
  assert.deepEqual(math('Price $5 and $10. Also $x$ and $x$.'), ['x', 'x']);
  assert.deepEqual(math('x $ a$ $b $ $x$2 $broken\n$x + y$'), ['x + y']);
  assert.deepEqual(math('Cost \\$5 and $a§*b$ or $x\\$y$ and $"$"$'), ['a§*b', 'x\\$y', '"$"']);
  assert.equal(formulaInput('a§*b "§*" \\$'), 'a$*b "§*" \\$');
  assert.deepEqual(math('text $$a$$ text'), []);
});

test('inline math respects Markdown containers and protects formula syntax', () => {
  const source = '# $x_i * y$ and `$code$`\r\n\r\n[$x$](https://a/$b$) <https://a/$z$>\r\n\r\n~~~\n$f$\n~~~';
  assert.deepEqual(math(source), ['x_i * y', 'x']);
  for (const f of parseDocument(source).formulas) {
    assert.equal(source.slice(f.from, f.to), '$' + f.text + '$');
  }
  assert.deepEqual(math('Text <span title="$foo$">$x$</span>'), ['x']);
});

test('display blocks can interrupt paragraphs without swallowing an unfinished section', () => {
  const doc = parseDocument('Before\n$$x^2$$\n$$\na+b\nc+d\n$$\nAfter\n$$\n# Still here\n\n$x$');
  assert.deepEqual(doc.formulas.map(f => [f.text, f.display]), [['x^2', true], ['a+b\nc+d', true], ['x', false]]);
  assert.ok(doc.root.children.some(n => n.name === 'ATXHeading1'));
  assert.deepEqual(math('~~~\n$$x$$\n~~~'), []);
});

test('explicit display blocks use the Markdown container prefix and preserve exact offsets', () => {
  for (const [prefix, continuation] of [['> ', '> '], ['- ', '  '], ['1. ', '   ']]) {
    const source = prefix + '$$\r\n' + continuation + 'x\t+y\r\n' + continuation + '$$';
    const doc = parseDocument(source);
    assert.deepEqual(math(source), ['x\t+y'], source);
    assert.equal(doc.formulas[0].offsets[3], source.indexOf('y'));
    assert.equal(doc.formulas[0].to, source.length);
  }
  assert.deepEqual(math('> $$\n\nOutside\n\n$$'), []);
  assert.deepEqual(math('> $$\n> a\n>\n> b\n> $$'), ['a\n\nb']);
  assert.deepEqual(math('$$\na$*b\n$$'), ['a$*b']);
  assert.equal(parseDocument('$$\na$*b\n$$').formulas[0].latex, 'a*b');
});

test('three internal spaces delimit a formula while dollars, code and hard breaks win', () => {
  assert.deepEqual(math('For   x in RR   we have   x^2   .'), ['x in RR', 'x^2']);
  assert.deepEqual(math('For   $x$   and $a   b$.'), ['x', 'a   b']);
  assert.deepEqual(math('For   x\\$y   or   x§$y   here.'), ['x\\$y', 'x§$y']);
  for (const text of ['a    x    b', 'a   x\n', 'a   b   \nc', 'a   `x`   b', 'a   x\nb',
    '[foo](https://x/abc   "title   text")', '<!-- fastmath explicit -->\nFor   x   here']) {
    assert.deepEqual(math(text), [], text);
  }
  const doc = parseDocument('For   x   here   \nnext');
  assert.equal(doc.root.children[0].children.at(-1).name, 'HardBreak');
});

test('only the physical end of the file can close an unfinished triple-space formula', () => {
  const { exportDocument } = require('../dist/export/tex');
  for (const tail of ['x', 'x ', 'x + y', 'x    y', 'dd over ddx', 'a*h*i', 'x\\']) {
    const source = '😀   first\r\nLast   ' + tail;
    const [formula] = parseDocument(source).formulas;
    assert.deepEqual(math(source), [tail]);
    assert.equal(formula.to, source.length);
    assert.equal(formula.offsets.at(-1), source.length);
    assert.equal(source.slice(formula.offsets[0]), tail);
    assert.deepEqual(math(source + '\r\n'), []);
  }
  assert.deepEqual(math('a   x   '), ['x']);
  assert.deepEqual(math('a   x\nb   y'), ['y']);
  assert.deepEqual(math('a   x   or   y'), ['x', 'y']);
  assert.deepEqual(math('a   $x$   b'), ['x']);
  assert.deepEqual(math('a   '), []);
  assert.deepEqual(math('<!-- fastmath explicit -->\nFor   x'), []);
  assert.deepEqual(math('[foo   x](url)'), []);
  assert.deepEqual(math('| A | B |\n| --- | --- |\n| a   x | y |'), []);
  assert.deepEqual(math('A | B\n--- | ---\na | b   x'), ['x']);
  assert.ok(exportDocument(parseDocument('Final   bf1')).tex.includes('Final \\(\\mathbf{1}\\)\n'));
});

test('only isolated top-level runs have indentation removed', () => {
  for (let n = 1; n <= 5; n++) {
    const spaces = ' '.repeat(n);
    assert.deepEqual(math('Intro\n \t\n' + spaces + 'x\n  \nEnd'), n === 1 ? [] : [spaces.slice(2) + 'x']);
  }
  assert.deepEqual(math('\tx\n  y\tz\n\t\tb'), ['x\ny\tz\n\tb']);
  assert.deepEqual(math('  x\n\n  y'), ['x', 'y']);
  for (const text of ['intro\n  x', '  x\nend', '  x\n y', '- list\n\n  continuation',
    '  # heading', '  - list', '  > quote', '  ~~~\n  x\n  ~~~', '  A | B\n  --|--\n  a | b']) {
    assert.deepEqual(math(text), [], text);
  }
  const doc = parseDocument('<!-- fastmath explicit -->\n    $code$\n\n  x\n\n$$x$$');
  assert.equal(doc.root.children[0].name, 'CodeBlock');
  assert.deepEqual(doc.formulas.map(f => f.text), ['x']);
});

test('pipes in math, inline code and escaped prose do not split table cells', () => {
  const source = [
    '| Map $x |-> y$ | Value |',
    '| :--- | ---: |',
    '| $l|x r|$ | $l||v r||$ |',
    '| `a|b` | a\\|b |',
    '| For   x |-> x^2   here | plain |',
  ].join('\r\n');
  const doc = parseDocument(source);
  const table = doc.root.children[0];
  assert.equal(table.name, 'Table');
  const rows = table.children.filter(node => node.name !== 'TableDelimiter');
  assert.equal(rows.length, 4);
  for (const row of rows) {
    assert.equal(row.children.filter(node => node.name === 'TableCell').length, 2);
  }
  assert.deepEqual(math(source), ['x |-> y', 'l|x r|', 'l||v r||', 'x |-> x^2']);
  for (const f of doc.formulas) assert.equal(source.slice(f.offsets[0], f.offsets.at(-1)), f.text);
  assert.equal(parseDocument('a | b\n---|---\n1 | 2').root.children[0].name, 'Table');
  const narrow = parseDocument('  | A |\n  | --- |\n  | $x$ |');
  assert.equal(narrow.root.children[0].name, 'Table');
  assert.deepEqual(narrow.formulas.map(f => f.text), ['x']);
});

test('document math agrees across delimiters and ignores nested alignment', () => {
  const render = source => parseDocument(source).formulas.map(f => f.latex);
  assert.deepEqual(render('For $x in RR$ we have\n\n$$\nx^2 >= 0\n$$'),
    render('For   x in RR   we have\n\n  x^2 >= 0'));
  assert.deepEqual(render('$a§*b$'), ['a*b']);
  assert.deepEqual(render('$$[: a & b // c & d :]$$'), ['\\begin{matrix}a&b\\\\c&d\\end{matrix}']);
  assert.deepEqual(render('$$a &= b // c &= d$$'), ['\\begin{aligned}a&=b\\\\c&=d\\end{aligned}']);
  assert.deepEqual(render('  a // b'), ['\\begin{gathered}a\\\\b\\end{gathered}']);
  assert.deepEqual(render('$$"//"$$'), ['//']);
});

test('partial formulas retain recoverable output and diagnostics use authored ranges', () => {
  const text = '😀 $x$ and $a over$\r\n\r\n> $$\r\n> (x\r\n> $$';
  const [clean, missing, unclosed] = parseDocument(text).formulas;
  assert.deepEqual(clean.diagnostics, []);
  assert.equal(missing.latex, '\\frac{a}{}');
  assert.equal(unclosed.latex, '\\left(x\\right.');
  const slice = d => text.slice(d.from, d.to);
  assert.equal(slice(missing.diagnostics[0]), 'over');
  assert.equal(slice(unclosed.diagnostics[0]), '(');
});

test('README snippets agree and the example proof survives a partially typed formula', () => {
  const fs = require('node:fs');
  const read = name => fs.readFileSync(require('node:path').join(__dirname, '..', name), 'utf8');
  const snippets = [...read('README.md').matchAll(/```fmmd\r?\n([\s\S]*?)```/g)];
  const squares = ['x\\in\\mathbb{R}', 'x^{2}\\geq0'];
  const aligned = '\\begin{aligned}f\\left(x\\right)&=x^{2}\\\\f\\left(2\\right)&=4\\end{aligned}';
  assert.deepEqual(snippets.map(([, snippet]) => parseDocument(snippet).formulas.map(f => f.latex)),
    [squares, squares, [
      aligned,
      '\\begin{matrix}1&0\\\\0&1\\end{matrix}',
      '\\begin{cases}x&x\\geq0\\\\-x&x<0\\end{cases}',
    ], [
      '\\left(a-b\\right)^{2}=a^{2}-2a b+b^{2}', 'a', 'b', '2a b\\leq a^{2}+b^{2}', '2a b',
    ], [aligned]]);
  const indented = parseDocument(snippets.at(-1)[1]);
  assert.deepEqual(indented.diagnostics, []);
  assert.equal(indented.references[0].target.key, 'eq:values');
  const numbered = parseDocument(snippets.at(-2)[1]);
  assert.deepEqual(numbered.diagnostics, []);
  assert.deepEqual(numbered.references.map(r => [r.target.kind, r.target.number]),
    [['equation', 1], ['theorem', 1], ['equation', 1]]);
  const proof = read('examples/squares.fmmd');
  const doc = parseDocument(proof);
  const blocks = doc.root.children.map(node => node.name);
  for (const name of ['ATXHeading1', 'OrderedList', 'Table', 'Blockquote', 'FencedCode', 'DisplayMath'])
    assert.ok(blocks.includes(name), name);
  assert.deepEqual(doc.formulas.flatMap(f => f.diagnostics), []);
  assert.equal(math(proof).filter(input => input === 'sqrt x+1').length, 1);
  assert.deepEqual(doc.formulas.slice(-3, -1).map(f => f.latex), ['\\sqrt{x+1}', '\\sqrt{x}+1']);
  const partial = parseDocument(proof.replace('$x*x$', '$x over$'));
  assert.equal(partial.formulas.flatMap(f => f.diagnostics).length, 1);
  assert.equal(partial.formulas.at(-1).latex, doc.formulas.at(-1).latex);
});

test('partially typed documents stay exportable with ordered highlight and diagnostic ranges', () => {
  const { exportDocument } = require('../dist/export/tex');
  const { highlights } = require('../dist/document/highlighting');
  const { matchesAt } = require('../dist/document/matching');
  let seed = 3675201;
  function choose(items) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return items[Math.floor(items.length * (seed / 0x100000000))];
  }
  const fragments = ['$', '$$', '$a$', '\\', '\\$', 'x', '^2', '"', '<b>', '-', '~', '~~~', '|',
    '|---|', '---', ':', ' l(', ' m|', '(x', 'r)', 'to', 'of', 'sqrt', 'abr', '§', 'sum', '> ',
    '# ', '\r\n', '\n', '\n\n', '  ', '   ', '\t', '\u2601\uFE0F', '*', '[', ']', '!', '(', '`', '```', ')'];
  const count = process.env.FASTMATH_STRESS ? 20000 : 1000;
  for (let i = 0; i < count; i++) {
    const length = choose([3, 5, 12, 16, 24, 32]);
    const source = Array.from({ length }, () => choose(fragments)).join('');
    const doc = parseDocument(source);
    const result = exportDocument(doc);
    let end = 0;
    for (const { from, to } of highlights(doc)) {
      assert.ok(from >= end && from < to && to <= source.length, source);
      assert.doesNotMatch(source.slice(from, to), /[\r\n]/);
      for (const span of matchesAt(doc, from)) {
        assert.ok(span.from >= 0 && span.from < span.to && span.to <= source.length, source);
        assert.doesNotMatch(source.slice(span.from, span.to), /[\r\n]/);
      }
      end = to;
    }
    for (const { from, to } of result.diagnostics) {
      assert.ok(from >= 0 && from <= to && to <= source.length, source);
    }
  }
});
