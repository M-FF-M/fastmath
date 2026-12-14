const test = require('node:test');
const assert = require('node:assert/strict');
const { Exports } = require('../dist/extension/save');

function setup(initial) {
  const file = path => ({ path, toString: () => path });
  const primary = file('out.tex');
  const other = file('other.tex');
  const disk = new Map([[primary, initial]]);
  const prompts = [];
  const io = {
    read: async uri => disk.get(uri),
    write: async (uri, text) => disk.set(uri, text),
    dirty: () => false, watched: () => false,
    confirm: async (...args) => { prompts.push(args); return io.answer; },
    choose: async () => other,
  };
  const exporter = new Exports(io);
  const save = (text, source = 'in.fmmd') => exporter.save(source, primary, text);
  return { primary, other, disk, prompts, io, save };
}

test('fresh and unchanged output belong only to the same source this session', async () => {
  const { primary, disk, prompts, save } = setup();
  assert.equal(await save('a'), primary);
  assert.equal(await save('b'), primary);
  assert.equal(prompts.length, 0);
  assert.equal(await save('c', 'second.fmmd'), undefined);
  assert.equal(disk.get(primary), 'b');
  disk.set(primary, 'external edit');
  assert.equal(await save('d'), undefined);
  assert.equal(disk.get(primary), 'external edit');
  assert.equal(prompts.length, 2);
});

test('dirty and watched targets, alternate destination and cancellation', async () => {
  const { primary, other, disk, prompts, io, save } = setup('manual');
  io.answer = 'replace';
  await save('first');
  io.watched = () => true;
  await save('second');
  io.dirty = uri => uri === primary;
  io.answer = 'alternate';
  assert.equal(await save('third'), other);
  assert.equal(disk.get(primary), 'second');
  assert.equal(disk.get(other), 'third');
  assert.deepEqual(prompts.map(p => p.slice(1)), [[false, false], [false, true], [true, true]]);
  io.choose = async () => undefined;
  assert.equal(await save('cancel'), undefined);
  io.choose = async () => ({ path: 'input.fmmd' });
  await assert.rejects(save('invalid'), /tex output/);
});

test('read-only destinations and races abort before reporting success', async () => {
  const { primary, disk, io, save } = setup('old');
  io.confirm = async () => { disk.set(primary, 'edited'); return 'replace'; };
  await assert.rejects(save('new'), /changed/);
  io.confirm = async () => 'replace';
  io.write = async () => { throw new Error('read-only'); };
  await assert.rejects(save('new'), /read-only/);
  assert.equal(disk.get(primary), 'edited');
});
