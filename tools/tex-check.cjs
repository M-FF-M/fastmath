// Optional local integration check. Only compile the fixed repository examples.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { parseDocument } = require('../dist/document/document');
const { exportDocument } = require('../dist/export/tex');

const out = path.resolve(__dirname, '../.test-output/tex');
fs.mkdirSync(out, { recursive: true });
function compile(name, source) {
  const doc = parseDocument(source);
  const { tex, diagnostics } = exportDocument(doc);
  assert.deepEqual(diagnostics, []);
  fs.writeFileSync(path.join(out, name + '.tex'), tex);
  const passes = doc.targets.some(t => t.key) ? 2 : 1;
  for (let pass = 0; pass < passes; pass++) {
    const result = spawnSync('pdflatex', ['-no-shell-escape', '-interaction=nonstopmode', name + '.tex'],
      { cwd: out, encoding: 'utf8', timeout: 60000, maxBuffer: 4 * 1024 * 1024 });
    if (result.error) throw result.error;
    if (result.status !== 0) {
      const errors = result.stdout.match(/^!.*(?:\r?\n.*){2}/gm) ?? [];
      throw new Error(errors.length ? errors.slice(0, 15).join('\n') : result.stdout.slice(-600));
    }
  }
  const log = fs.readFileSync(path.join(out, name + '.log'), 'utf8');
  assert.deepEqual(log.match(/^(?:Missing character:|LaTeX Font Warning:).*$/gm) ?? [], []);
  if (passes === 2) {
    assert.doesNotMatch(log, /undefined references|multiply defined|Label\(s\) may have changed|Package amsthm Warning/);
    const aux = fs.readFileSync(path.join(out, name + '.aux'), 'utf8');
    for (const { key, number } of doc.targets) {
      if (key) assert.ok(aux.includes(`\\newlabel{${key}}{{${number}}`), key);
    }
  }
  console.log(`PASS ${name}.pdf (${doc.formulas.length} formulas)`);
}

compile('squares', fs.readFileSync(path.resolve(__dirname, '../examples/squares.fmmd'), 'utf8'));
compile('references', fs.readFileSync(path.resolve(__dirname, '../examples/references.fmmd'), 'utf8'));
compile('proofs', [
  '::: Theorem {#thm:test} A ] B & 50% of $x$', 'A statement with a list.', '', '- One', '- Two', ':::',
  '::: proof', 'By {@thm:test} the result follows.', ':::',
  '::: Proof', 'The two steps are', '', '1. First', '2. Last', ':::',
  '::: PROOF', 'An ordinary display follows.', '$$x=y$$', ':::',
  '::: proof', 'A multiline display follows.', '$$', 'a &= 1 // b &= 2', '$$', ':::',
  '::: Proof', 'A numbered display follows.', '', '  {#eq:last}', '  a+b // c+d', ':::',
  'See {@eq:last}.',
].join('\n'));
compile('grouping', [
  '$l ( r )$ and $l §( r §)$ and $§(x§)$ and $big(x)$ and $(x Bigg)$.',
  '$big($ and $Big)$ and $big(x big)$ and $Big[x Big]$ and $bigg{x bigg}$ and $Bigg(x Bigg)$.',
  '$big||$ and $bigg|_x bigg_|$ and $Big[[x Big]]$.',
  '$big[[x]]$ and $[[x Big]]$ and $big<x big>$ and $a over Big(x + y Big)$.',
  '$bb [1]$ and $bb [0123456789]$ and $bb [12 34]$ and $RR$.',
  '$a over sqrt b$ and $sqrt sqrt x$ and $root 3 sqrt b+c$.',
  '$x^2_i$ and $x_i^2$ and $[x+y]^2$ and $l||x r||$.',
  '$sum a to b to c of d$ and $sum a + sum of c$.',
  '$$\nf(x) &= x^2 //\nf(2) &= 4\n$$',
].join('\n\n'));
compile('vocabulary', [
  '$bf1$ and $bf [x + 1]$ and $A^TT$ and $ii$ and $P(r, s)$.',
  '$max x$ and $min x$ and $inf x$ and $sup x$ and $x supset y$ and $x sup= y$.',
  '$$argmax_[i in RR] f(i)    argmin_i f(i)$$',
  '$dd over ddx$ and $int 0 to 1 of x^2 dddx$ and $partial x$ and $ddd$.',
  '$a--b$ and $x    y        z$ and $a*h*i$.',
  'Final   [norm A]_oo = max_[i = 1, ..., m ]',
].join('\n\n'));
compile('commands', [
  'Grüße, Straße, naïve. [Link](https://example.com/a?b=1&x=2#link).',
  '`a_b` and **text**. $bb1$ and $scriptA$.',
  '~~~\n\\end{verbatim}\n  $literal$\n~~~',
  ...require('../tests/symbols.json').map(([key, source]) => {
    // The test for limits requires an operator. Explicit multiline displays
    // allow standalone escape characters and leading tab tokens.
    const input = key === 'lims' ? '\\sum ' + source : source;
    return '$$\n' + input + '\n$$';
  }),
].join('\n\n'));
