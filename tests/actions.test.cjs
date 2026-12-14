const test = require('node:test');
const assert = require('node:assert/strict');
const manifest = require('../package.json');

test('only FastMath has editor actions and palette hides export controls', () => {
  const { languages, menus } = manifest.contributes;
  assert.deepEqual(languages.map(l => l.extensions), [['.fmmd']]);
  const actions = menus['editor/title'];
  assert.deepEqual(actions.map(action => action.command),
    ['fastmath.preview', 'fastmath.export', 'fastmath.exportAndCompile']);
  assert.deepEqual(actions.map(action => action.group), ['navigation@2.41', 'navigation@2.42', 'navigation@2.43']);
  for (const { when, command } of menus['editor/title']) {
    assert.equal(when, 'resourceLangId == fastmath && resourceExtname == .fmmd');
    if (command.includes('export')) {
      assert.equal(menus.commandPalette.find(m => m.command === command).when, 'false');
    }
  }
});
