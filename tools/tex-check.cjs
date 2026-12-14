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
  const result = spawnSync('pdflatex', ['-no-shell-escape', '-interaction=nonstopmode', name + '.tex'],
    { cwd: out, encoding: 'utf8', timeout: 60000, maxBuffer: 4 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const errors = result.stdout.match(/^!.*(?:\r?\n.*){2}/gm) ?? [];
    throw new Error(errors.length ? errors.slice(0, 15).join('\n') : result.stdout.slice(-600));
  }
  const log = fs.readFileSync(path.join(out, name + '.log'), 'utf8');
  assert.deepEqual(log.match(/^(?:Missing character:|LaTeX Font Warning:).*$/gm) ?? [], []);
  console.log(`PASS ${name}.pdf (${doc.formulas.length} formulas)`);
}

compile('squares', fs.readFileSync(path.resolve(__dirname, '../examples/squares.fmmd'), 'utf8'));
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
