const test = require('node:test');
const assert = require('node:assert/strict');
const { ExportModes } = require('../dist/extension/export-mode');
const manifest = require('../package.json');

test('only FastMath has editor actions and palette hides export controls', () => {
  const { languages, menus } = manifest.contributes;
  assert.deepEqual(languages.map(l => l.extensions), [['.fmmd']]);
  assert.equal(menus['editor/title'].length, 4);
  for (const { when, command } of menus['editor/title']) {
    assert.match(when, /resourceLangId == fastmath && resourceExtname == \.fmmd/);
    if (command.includes('export')) {
      assert.equal(menus.commandPalette.find(m => m.command === command).when, 'false');
    }
  }
});
test('selecting and cancelling an export mode only changes per-document state', () => {
  const modes = new ExportModes();
  const a = { name: 'a.fmmd' }, b = { name: 'b.fmmd' };
  assert.equal(modes.includesBuild(a), false);
  modes.choose(a, true);
  modes.choose(a, undefined);
  assert.equal(modes.includesBuild(a), true);
  assert.equal(modes.includesBuild(b), false);
  assert.equal(modes.includesBuild({ ...a }), false);
  modes.choose(a, false);
  assert.equal(modes.includesBuild(a), false);
});
