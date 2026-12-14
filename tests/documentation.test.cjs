const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { parser, Table } = require('@lezer/markdown');
const katex = require('katex');
const { parseDocument } = require('../dist/document/document');
const { table } = require('../dist/parser/symbols');
const { mathOptions, previewLatex } = require('../dist/preview/math');
const { reference } = require('../tools/symbols.cjs');

const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8').replaceAll('\r\n', '\n');

function checkFormula(example, latex) {
  const formulas = parseDocument('$' + example + '$').formulas;
  assert.equal(formulas.length, 1, example);
  assert.deepEqual(formulas[0].diagnostics, [], example);
  assert.equal(formulas[0].latex, latex, example);
  assert.doesNotThrow(() => katex.renderToString(previewLatex(latex), mathOptions(false)), example);
}

test('the README grouping tables match the document parser', () => {
  const tutorial = read('README.md').split('## Install the VS Code extension')[0];
  const examples = [...tutorial.matchAll(/^\| `([^`]+)` \| `([^`]+)` \|/gm)];
  assert.ok(examples.length >= 30);
  for (const [, example, latex] of examples) checkFormula(example, latex);
});

test('each spelling occupies one Markdown row with a working formula example', () => {
  const guide = read('SYMBOLS.md');
  assert.equal(guide, reference(), 'Rebuild the symbol reference');
  const found = [];
  // Parse Markdown before checking the formulas so an unescaped pipe in a
  // bracket, arrow or LaTeX command cannot silently split a table cell.
  const code = cell => {
    assert.match(cell, /^`.+`$/);
    return cell.slice(1, -1).replaceAll('\\|', '|').replaceAll('⇥', '\t').replaceAll('␠', ' ');
  };
  parser.configure(Table).parse(guide).iterate({
    enter({ name, node }) {
      if (name !== 'TableRow') return;
      const cells = node.getChildren('TableCell').map(child => guide.slice(child.from, child.to));
      assert.ok(cells.length === 4 || cells.length === 5, cells.join(' '));
      const [symbol, type, input, latex, notes] = cells;
      assert.ok(type.trim());
      if (code(symbol) === '§') {
        assert.equal(type, 'Escape');
        assert.ok(code(input).includes('§'));
        assert.ok(notes.includes('`$`'));
        assert.ok(!guide.replace(notes, '').includes('`$`'));
      }
      found.push(code(symbol));
      checkFormula(code(input), code(latex));
    },
  });
  const spellings = table.symbols.map(s => s.str === table.escapeChar ? '§' : s.str);
  assert.deepEqual(found.sort(), spellings.sort());
});
