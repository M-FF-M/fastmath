const test = require('node:test');
const assert = require('node:assert/strict');
const { parseDocument } = require('../dist/document/document');
const { contentBlocks } = require('../dist/document/content');
const { exportDocument } = require('../dist/export/tex');
const { definitionAt } = require('../dist/document/numbering');
const { highlights } = require('../dist/document/highlighting');
const example = require('node:fs').readFileSync(require('node:path').resolve(__dirname, '../examples/references.fmmd'), 'utf8');

const slice = (doc, range) => doc.source.slice(range.from, range.to);

test('equation metadata stays outside math and uses original UTF-16 offsets', () => {
  const text = '<!-- fastmath explicit -->\r\n😀 See {@eq:two}.\r\n> $$ {#eq:two}\r\n> a &= 1 //\r\n> b &= 2\r\n> $$';
  const doc = parseDocument(text);
  const [formula] = doc.formulas;
  assert.equal(formula.text, 'a &= 1 //\nb &= 2');
  assert.equal(formula.latex, '\\begin{aligned}a&=1\\\\b&=2\\end{aligned}');
  const { open, label, body, close } = formula.equation;
  assert.deepEqual([open, label, body, close, doc.references[0]].map(r => slice(doc, r)),
    ['$$', '{#eq:two}', 'a &= 1 //\r\n> b &= 2', '$$', '{@eq:two}']);
  assert.equal(formula.offsets[10], text.indexOf('b &='));
  assert.equal(label.key, 'eq:two');
  assert.deepEqual(doc.diagnostics, []);
  const plain = parseDocument('$$x$$\n\n  y\n\n$$\nz\n$$');
  assert.deepEqual(plain.formulas.map(f => [f.text, !!f.equation]), [['x', false], ['y', false], ['z', false]]);
});

test('a first-line label numbers the whole indented display and keeps exact source ranges', () => {
  const text = '😀 See {@eq:two}.\r\n\r\n  {#eq:two}  \r\n  a &= 1 //\r\n\tb &= 2\r\n\r\nAfter';
  const doc = parseDocument(text);
  const [formula] = doc.formulas;
  assert.deepEqual(doc.diagnostics, []);
  assert.equal(formula.delimiter, 'indent');
  assert.equal(formula.text, 'a &= 1 //\nb &= 2');
  assert.equal(formula.offsets[10], text.indexOf('b &='));
  assert.equal(slice(doc, formula.equation.body), 'a &= 1 //\r\n\tb &= 2');
  assert.equal(slice(doc, definitionAt(doc, text.indexOf('@'))), '{#eq:two}');
  assert.equal(doc.references[0].target.number, 1);
  const marks = highlights(doc);
  assert.deepEqual(marks.filter(m => ['enumMember', 'keyword'].includes(m.type)).map(m => slice(doc, m)),
    ['{@eq:two}', '{#eq:two}']);
  assert.equal(slice(doc, marks.at(-1)), '2');
  const explicit = parseDocument('😀 See {@eq:two}.\n\n$$ {#eq:two}\na &= 1 //\nb &= 2\n$$\n\nAfter');
  assert.equal(exportDocument(doc).tex, exportDocument(explicit).tex);
});

test('indented and dollar displays share a counter and label checks', () => {
  const doc = parseDocument('  x\n\n$$ {#eq:x}\nx\n$$\n\n\t{#eq:y}\n\ty\n\n  {#eq:x}\n  z');
  assert.deepEqual(doc.targets.map(t => [t.key, t.number]), [[undefined, 1], ['eq:y', 2], [undefined, 3]]);
  assert.deepEqual(doc.diagnostics.map(d => slice(doc, d)), ['{#eq:x}', '{#eq:x}']);
});

test('only a standalone opening label with an indented body creates a target', () => {
  for (const text of ['  {#eq:x}', '  {#eq:x}\n\n  y', '  {#eq:x} y', '  y\n  {#eq:x}',
    'Prose\n  {#eq:x}\n  y', '  {#eq:x}\n  y\nProse', '~~~\n  {#eq:x}\n  y\n~~~',
    '<!-- fastmath explicit -->\n\n  {#eq:x}\n  y']) {
    assert.equal(parseDocument(text).targets.length, 0, text);
  }
});

test('references respect escapes, Markdown links, code, math and table boundaries', () => {
  const doc = parseDocument([
    '`{@eq:code}` and \\{@eq:escaped} and $x + "{@eq:math}"$.',
    '[See {@eq:link}](https://example.com/{@eq:url}) ![{@eq:alt}](image.png)',
    '', '~~~', '$$ {#eq:literal}', '{@eq:literal}', '$$', '~~~', '',
    '| Label | See |', '| --- | --- |', '| **{@eq:x}** | {@eq:y} |',
    '', '$$ {#eq:x}', '1', '$$', '$$ {#eq:y}', '2', '$$',
  ].join('\n'));
  assert.deepEqual(doc.references.map(r => r.key), ['eq:x', 'eq:y']);
  assert.deepEqual(doc.formulas.map(f => f.text), ['x + "{@eq:math}"', '1', '2']);
  assert.deepEqual(doc.diagnostics, []);
});

test('an unfinished labeled display leaves later Markdown and equations intact', () => {
  const doc = parseDocument('$$ {#eq:missing}\r\n# Next\r\n$$ {#eq:ok}\r\nx\r\n$$');
  assert.deepEqual(doc.root.children.map(n => n.name), ['UnclosedEquation', 'ATXHeading1', 'DisplayMath']);
  assert.equal(slice(doc, doc.diagnostics[0]), '$$ {#eq:missing}');
  assert.equal(contentBlocks(doc)[0].body, '$$ {#eq:missing}');
  assert.equal(doc.formulas[0].text, 'x');
});

test('all five statement names accept lower, title, mixed and upper case', () => {
  for (const kind of ['definition', 'theorem', 'lemma', 'corollary', 'proof']) {
    for (const name of [kind, kind[0].toUpperCase() + kind.slice(1), kind.toUpperCase(), kind.slice(0, 2).toUpperCase() + kind.slice(2)]) {
      const doc = parseDocument('::: ' + name + '\nText\n:::');
      assert.equal(doc.root.children[0].statement.kind, kind, name);
      assert.deepEqual(doc.diagnostics, []);
    }
  }
});

test('plain titles and body ranges survive mixed line endings, tabs and Markdown content', () => {
  const body = 'First $x$.\r\n\r\n- one\n- **two**\n\n~~~\n:::\n~~~\n\n$$\n":::"\n$$\n\n> End';
  const text = '😀\n::: Definition\t{#def:X-y.2}   *A* <B> $z$  \r\n' + body + '\r  :::  \nAfter';
  const doc = parseDocument(text);
  const [, block, end] = doc.root.children;
  const s = block.statement;
  assert.deepEqual([s.open, s.label, s.title, s.body, s.close].map(r => slice(doc, r)),
    ['::: Definition', '{#def:X-y.2}', '*A* <B> $z$', body, ':::']);
  assert.deepEqual(block.children.map(n => n.name),
    ['Paragraph', 'BulletList', 'FencedCode', 'DisplayMath', 'Blockquote']);
  assert.deepEqual(doc.formulas.map(f => f.text), ['x', '":::"']);
  assert.equal(slice(doc, end), 'After');
  assert.deepEqual(doc.diagnostics, []);
  const empty = parseDocument('::: proof\r\n:::');
  assert.equal(slice(empty, empty.root.children[0].statement.body), '');
});

test('fences interrupt a list, paragraph or table, and bound an indented display', () => {
  for (const [body, name] of [['- first\n- second', 'BulletList'], ['text', 'Paragraph'],
    ['|a|b|\n|---|---|\n|x|y|', 'Table'], ['  a &= b', 'DisplayMath']]) {
    const doc = parseDocument('::: Proof\n' + body + '\n:::\nAfter');
    assert.deepEqual(doc.root.children.map(n => n.name), ['Statement', 'Paragraph']);
    assert.deepEqual(doc.root.children[0].children.map(n => n.name), [name]);
    assert.deepEqual(doc.diagnostics, []);
  }
  const inside = parseDocument('::: lemma\n  x\n  :::\n  y\n:::\nAfter');
  assert.equal(inside.formulas[0].text, 'x\n:::\ny');
  assert.equal(inside.root.children[0].statement.kind, 'lemma');
  assert.deepEqual(inside.diagnostics, []);
});

test('literal or unpaired markers cannot swallow a following section', () => {
  const literal = 'Theorem 1\n\n~~~\n::: theorem\n:::\n~~~\n\n> ::: Definition\n> :::\n\n- ::: Proof\n  :::';
  const plain = parseDocument(literal);
  assert.ok(plain.root.children.every(n => !n.statement));
  assert.deepEqual(plain.diagnostics, []);
  const doc = parseDocument('::: Theorem\n# Visible\n::: Lemma\nReal\n:::\n:::');
  assert.deepEqual(doc.root.children.map(n => n.name), ['StatementFence', 'ATXHeading1', 'Statement', 'StatementFence']);
  assert.deepEqual(doc.diagnostics.map(d => slice(doc, d)), ['::: Theorem', ':::']);
  assert.equal(doc.root.children[2].statement.kind, 'lemma');
});

test('the worked example has five targets, eight links and two independent counters', () => {
  const doc = parseDocument(example);
  assert.deepEqual(doc.diagnostics, []);
  assert.deepEqual(doc.targets.map(t => [t.kind, t.number, t.key]), [
    ['definition', 1, 'def:nonnegative'], ['lemma', 2, 'lem:square'], ['equation', 1, 'eq:expand'],
    ['theorem', 3, 'thm:bound'], ['corollary', 4, 'cor:unit'],
  ]);
  assert.deepEqual(doc.references.map(r => r.target.number), [2, 1, 3, 1, 2, 1, 3, 4]);
  for (const ref of doc.references) {
    assert.equal(slice(doc, definitionAt(doc, ref.from + 2)), '{#' + ref.key + '}');
    assert.equal(definitionAt(doc, ref.to), undefined);
  }
});

test('earlier edits update references in either direction without changing previous snapshots', () => {
  const text = 'See {@thm:T} and {@eq:x}.\n\n::: theorem {#thm:T}\n$$ {#eq:x}\nx\n$$\n:::';
  const original = parseDocument(text);
  const more = parseDocument('::: lemma\nBody\n:::\n\n# New\n\n$$ {#eq:y}\ny\n$$\n' + text);
  assert.deepEqual(more.references.map(r => r.target.number), [2, 2]);
  assert.deepEqual(original.references.map(r => r.target.number), [1, 1]);
  const missing = parseDocument(text.replace('{#thm:T}', '{#thm:t}'));
  assert.equal(definitionAt(missing, 5), undefined);
  assert.equal(slice(missing, missing.diagnostics[0]), '{@thm:T}');
  assert.match(missing.diagnostics[0].message, /Unknown/);
  assert.equal(parseDocument(text).diagnostics.length, 0);
});

test('ambiguous targets keep their numbers but never get anchors', () => {
  const source = 'See {@eq:dup}\n$$ {#eq:dup}\nx\n$$\n$$ {#eq:dup}\ny\n$$\n$$ {#eq:next}\nz\n$$';
  const doc = parseDocument(source);
  assert.deepEqual(doc.targets.map(t => [t.key, t.number]), [[undefined, 1], [undefined, 2], ['eq:next', 3]]);
  assert.deepEqual(doc.diagnostics.map(d => slice(doc, d)), ['{@eq:dup}', '{#eq:dup}', '{#eq:dup}']);
  assert.match(doc.diagnostics[0].message, /Ambiguous/);
  assert.match(doc.diagnostics[1].message, /Duplicate/);
  assert.equal(definitionAt(doc, 4), undefined);
  assert.deepEqual(exportDocument(doc).diagnostics, doc.diagnostics);
});

test('proof labels, incorrect prefixes and malformed names produce local warnings', () => {
  const doc = parseDocument([
    '::: Proof {#thm:one}', 'Text', ':::',
    '::: Theorem {#lem:two}', 'Text', ':::',
    '$$ {#eq:2}', 'x', '$$',
    '::: lemma {#lem:my_label}', 'Text', ':::',
    'See {@proof:p}, {@eq:2}, {@lem:two}.',
  ].join('\r\n'));
  assert.deepEqual(doc.diagnostics.map(d => slice(doc, d)),
    ['{#thm:one}', '{#lem:two}', '{#eq:2}', '{#lem:my_label}', '{@proof:p}', '{@eq:2}', '{@lem:two}']);
  assert.match(doc.diagnostics[0].message, /Proofs/);
  assert.equal(doc.targets.length, 3);
  assert.ok(doc.targets.every(t => !t.key));
  assert.ok(doc.references.every(r => !r.target));
});

test('statement markers, references and equation labels do not overlap formula tokens', () => {
  const doc = parseDocument('😀 **{@lem:one}**\r\n::: Lemma {#lem:one} Title\r\n$$ {#eq:X}\r\nx\r\n$$\r\n:::');
  let end = 0;
  assert.deepEqual(highlights(doc).map(mark => {
    assert.ok(mark.from >= end && mark.to > mark.from);
    end = mark.to;
    return [slice(doc, mark), mark.type];
  }), [
    ['{@lem:one}', 'enumMember'], ['::: Lemma', 'keyword'], ['{#lem:one}', 'enumMember'],
    ['Title', 'string'], ['$$', 'keyword'], ['{#eq:X}', 'enumMember'], ['x', 'variable'],
    ['$$', 'keyword'], [':::', 'keyword'],
  ]);
  const [prose, block] = contentBlocks(doc);
  assert.equal(prose.body.children.at(-1).children[0].tag, 'reference');
  assert.equal(block.body.children[0].offset, doc.source.indexOf('$$') - block.from);
});

test('TeX labels are unique and references cover both the name and number', () => {
  const { tex, diagnostics } = exportDocument(parseDocument(example));
  assert.deepEqual(diagnostics, []);
  assert.match(tex, /\\usepackage\{amsmath\}[\s\S]+\\usepackage\{amsthm\}[\s\S]+\\usepackage\{hyperref\}/);
  for (const kind of ['lemma', 'corollary', 'definition'])
    assert.ok(tex.includes('\\newtheorem{' + kind + '}[theorem]'));
  assert.ok(tex.includes('\\theoremstyle{definition}\n\\newtheorem{definition}'));
  assert.equal(tex.match(/\\label\{/g).length, 5);
  assert.equal(tex.match(/\\hyperref\[/g).length, 8);
  assert.equal(tex.match(/\\begin\{equation\}/g).length, 1);
  assert.ok(tex.includes('\\begin{equation}\\label{eq:expand}\n\\begin{aligned}'));
  assert.ok(tex.includes('\\mbox{\\hyperref[eq:expand]{Equation~(\\ref*{eq:expand})}}'));
  assert.ok(tex.includes('\\hyperref[thm:bound]{Theorem~\\ref*{thm:bound}}'));
  assert.ok(tex.includes('\\begin{proof}\nApply'));
  assert.doesNotMatch(tex, /\\qed|\\newtheorem\{proof\}/);
});

test('the proof environment places the square once and only moves it into a final unnumbered display', () => {
  for (const [body, move] of [['Text.', false], ['- list', false], ['$$x$$\n\nThen prose.', false],
    ['$$ {#eq:y}\ny\n$$', false], ['$$x$$', true], ['  x // y', true]]) {
    const { tex } = exportDocument(parseDocument('::: PROOF\n' + body + '\n:::'));
    assert.match(tex, /\\usepackage\{amsthm\}/);
    assert.doesNotMatch(tex, /\\newtheorem|hyperref/);
    assert.equal(tex.match(/\\begin\{proof\}/g).length, 1);
    assert.equal(tex.match(/\\end\{proof\}/g).length, 1);
    assert.equal((tex.match(/\\qedhere/g) ?? []).length, Number(move), body);
  }
});

test('only validated keys reach TeX or HTML, and titles are escaped prose', () => {
  const bad = [
    '::: lemma {#lem:a} A ] title & 50% $x$ \\input{test}', 'A', ':::',
    '::: LEMMA {#lem:a}', 'B', ':::',
    '::: Proof {#thm:no}', 'Body', ':::',
    '$$ {#eq:bad\\input}', 'x', '$$',
    'See {@lem:a} and {@eq:missing}.',
  ].join('\n');
  const doc = parseDocument(bad);
  const { tex } = exportDocument(doc);
  assert.doesNotMatch(tex, /\\label\{|hyperref|\\input/);
  assert.ok(tex.includes('\\begin{lemma}[{A ] title \\& 50\\% \\$x\\$ \\textbackslash{}input\\{test\\}}]'));
  assert.ok(tex.includes('See \\{@lem:a\\} and \\{@eq:missing\\}.'));
  assert.equal(contentBlocks(doc).at(-1).body.children.join(''), 'See {@lem:a} and {@eq:missing}.');
  const plain = exportDocument(parseDocument('$$ {#eq:plain}\nx\n$$')).tex;
  assert.doesNotMatch(plain, /amsthm|hyperref/);
  assert.ok(plain.includes('\\begin{equation}\\label{eq:plain}'));
});

test('every typing prefix of the example remains exportable with ordered ranges', () => {
  for (let i = 0; i <= example.length; i++) {
    const doc = parseDocument(example.slice(0, i));
    const { diagnostics } = exportDocument(doc);
    for (const { from, to } of diagnostics) assert.ok(0 <= from && from <= to && to <= i);
    let end = 0;
    for (const { from, to } of highlights(doc)) {
      assert.ok(from >= end && from < to && to <= i);
      assert.doesNotMatch(doc.source.slice(from, to), /[\r\n]/);
      end = to;
    }
  }
});
