const test = require('node:test');
const assert = require('node:assert/strict');
const { requestBuild } = require('../dist/extension/build');

test('only a trusted active export can request a Workshop build', async () => {
  const calls = [];
  const workshop = {
    trusted: () => true,
    activate: async () => true,
    open: async () => calls.push('open'),
    confirmSaves: async () => true,
    isCurrent: () => true,
    build: async () => calls.push('build'),
  };
  assert.match(await requestBuild({ ...workshop, trusted: () => false }), /trusted/);
  assert.match(await requestBuild({ ...workshop, activate: async () => false }), /enable/);
  assert.deepEqual(calls, []);
  assert.match(await requestBuild({ ...workshop, isCurrent: () => false }), /manually/);
  assert.deepEqual(calls, ['open']);
  assert.equal(await requestBuild(workshop), undefined);
  assert.deepEqual(calls, ['open', 'open', 'build']);
  assert.match(await requestBuild({ ...workshop, confirmSaves: async () => false }), /cancelled/);
  assert.deepEqual(calls, ['open', 'open', 'build', 'open']);
  const fail = async () => { throw new Error('test failure'); };
  for (const stage of ['open', 'activate', 'build']) {
    assert.match(await requestBuild({ ...workshop, [stage]: fail }), /test failure/);
  }
});
