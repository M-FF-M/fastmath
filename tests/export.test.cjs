const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { exportDocument, escapeText } = require('../dist/export/tex');
const { parseDocument } = require('../dist/document/document');
const convert = source => exportDocument(parseDocument(source));

test('standalone document matches the complete TeX fixture', () => {
  const actual = convert('A & B own 50% of $a over b$.\n\n$$x &= 1 // y &= 2$$');
  const expected = fs.readFileSync(path.join(__dirname, 'fixtures/basic.tex'), 'utf8');
  assert.equal(actual.tex, expected.replaceAll('\r\n', '\n'));
  assert.deepEqual(actual.diagnostics, []);
  assert.equal(escapeText('\\{}$&#%_^~'), '\\textbackslash{}\\{\\}\\$\\&\\#\\%\\_\\textasciicircum{}\\textasciitilde{}');
});

test('nested lists, headings, quotes, links and hard breaks export in order', () => {
  const { tex } = convert('# A & B $x$\n\n3. *Example*\n   - **bold**\n\n> a  \n> b\n\n---\n\n[link](https://a/b?c=1&d=2#here)');
  for (const fragment of ['\\section*{A \\& B \\(x\\)}', '\\usepackage{hyperref}',
    '\\begin{enumerate}\n\\setcounter{enumi}{2}', '\\item \\emph{Example}', '\\begin{itemize}',
    '\\item \\textbf{bold}', '\\begin{quote}\na\\\\\n', '\\end{quote}', '\\rule{\\linewidth}',
    '\\href{https://a/b?c=1\\&d=2\\#here}{link}']) {
    assert.ok(tex.includes(fragment), fragment);
  }
  assert.ok(!convert('[skip](javascript:bad)').tex.includes('javascript'));
});

test('code stays literal and a table separates math from ordinary ampersands', () => {
  const { tex } = convert('`a _ b`\n\n~~~\n\\end{verbatim}\n  $literal$\n~~~\n\n|A|B|\n|:--|--:|\n|$x |-> y$|a & b|\n\n![alt](img)');
  for (const fragment of ['\\texttt{a\\ \\_\\ b}', '\\textbackslash{}end\\{verbatim\\}',
    '\\ \\ \\$literal\\$', '\\begin{tabular}{lr}', '\\(x\\mapsto y\\) & a \\& b \\\\', 'alt'])
    assert.ok(tex.includes(fragment), fragment);
  assert.ok(!tex.includes('img'));
});

test('preamble covers special commands only when used, and reports misplaced limits', () => {
  assert.match(convert('$bb [1 [3] 5]$').tex, /DeclareMathAlphabet\{\\mathbbm\}\{U\}\{bboldx\}/);
  assert.match(convert('$bb [1 2] + 345$').tex, /\\usepackage\{bbm\}/);
  const { tex } = convert('Grüße $bb1$ $scriptA$ $[[x]]$ $l(x m| y r)$ $Alpha$');
  for (const s of ['{bbm}', '[scr=boondox]{mathalpha}', '{stmaryrd}', '\\providecommand{\\midd}{\\middle}',
    '\\providecommand{\\Alpha}{A}', 'Grüße']) assert.ok(tex.includes(s), s);
  const input = 'Hello $lims of x$.';
  const [issue] = convert(input).diagnostics;
  assert.equal(input.slice(issue.from, issue.to), '$lims of x$');
});
