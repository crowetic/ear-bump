import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

async function load(name) {
  const source = readFileSync(new URL(`../src/utils/${name}.ts`, import.meta.url), 'utf8');
  const result = ts.transpileModule(source, { compilerOptions: {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext
  } });
  return import('data:text/javascript;base64,' + Buffer.from(result.outputText).toString('base64'));
}
const { adjacent, upcoming, editQueue, shuffleQueue, restoreOrder } = await load('playbackQueue');
const { watchAudio } = await load('audioRetrieval');
const { compactSong, validSnapshot } = await load('playbackSession');
const tracks = ['a', 'b', 'c', 'd'].map(id => ({ id, name: 'artist', service: 'AUDIO', title: id, author: 'artist' }));
const ids = queue => queue.map(song => song.id).join('');

test('shuffle visits every track once, previous retraces the order and unshuffle restores it', () => {
  const queue = shuffleQueue(tracks, 'b', () => 0);
  assert.equal(queue[0].id, 'b');
  assert.equal(ids(queue).split('').sort().join(''), 'abcd');
  assert.equal(adjacent(queue, queue[2].id, 'off', -1), queue[1]);
  assert.equal(ids(restoreOrder(queue, tracks.map(song => song.id))), 'abcd');
  assert.equal(ids(tracks), 'abcd');
});

test('advance, wrap and lookahead respect repeat and queue boundaries', () => {
  assert.equal(adjacent(tracks, 'd', 'off', 1), undefined);
  assert.equal(adjacent(tracks, 'a', 'all', -1).id, 'd');
  assert.equal(adjacent([], null, 'all', 1), undefined);
  assert.equal(ids(upcoming(tracks, 'c', 'off')), 'd');
  assert.equal(ids(upcoming(tracks, 'c', 'all')), 'da');
  assert.equal(ids(upcoming(tracks, 'a', 'one')), '');
  assert.equal(ids(upcoming(tracks.slice(0, 1), 'a', 'all')), '');
  assert.equal(ids(upcoming(tracks.slice(0, 2), 'b', 'all')), 'a');
});

test('editing moves existing entries, protects the playing track and leaves source untouched', () => {
  const edit = command => ids(editQueue(tracks, 'b', command));
  assert.equal(edit({ kind: 'next', song: tracks[3] }), 'abdc');
  assert.equal(edit({ kind: 'append', song: tracks[0] }), 'bcda');
  assert.equal(edit({ kind: 'remove', id: 'b' }), 'abcd');
  assert.equal(edit({ kind: 'remove', id: 'a' }), 'bcd');
  assert.equal(edit({ kind: 'up', id: 'a' }), 'abcd');
  assert.equal(edit({ kind: 'down', id: 'a' }), 'bacd');
  assert.equal(edit({ kind: 'clear' }), 'b');
  assert.equal(ids(tracks), 'abcd');
});

test('saved sessions drop transport state and reject corrupt queues', () => {
  const data = { songs: tracks, id: 'a', position: 28, repeat: 'all', preload: false };
  assert.deepEqual(compactSong({ ...tracks[0], status: { status: 'READY' }, url: 'stale' }),
    { ...tracks[0], album: undefined, artist: undefined });
  assert.ok(validSnapshot(data));
  for (const value of [null, { id: 'missing' }, { position: -1 }, { songs: [null] },
    { songs: [...tracks, tracks[0]] }, { originalOrder: ['a'] }, { repeat: 'bad' }]) {
    assert.equal(validSnapshot(value && { ...data, ...value }), false);
  }
});

test('status errors recover and readiness stops polling', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const states = [];
  let calls = 0;
  watchAudio(tracks[0], value => states.push(value), async options => {
    assert.equal(options.service, 'AUDIO');
    if (options.action.endsWith('PROPERTIES')) return;
    if (++calls === 1) throw new Error('transient');
    return calls === 2 ? { percentLoaded: 48.1 } : { status: 'READY' };
  });
  for (const delay of [3000, 3000, 90000]) {
    await Promise.resolve();
    t.mock.timers.tick(delay);
  }
  assert.deepEqual(states, [{ percent: 48 }, { percent: 100, ready: true }]);
  assert.equal(calls, 3);
});

test('a hung bridge times out and cancelled requests ignore late replies', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const updates = [];
  let resolve;
  const pending = new Promise(done => { resolve = done; });
  const start = () => watchAudio(tracks[0], value => updates.push(value), () => pending);
  const cancel = start();
  cancel();
  start();
  t.mock.timers.tick(90000);
  resolve({ status: 'READY' });
  await Promise.resolve();
  assert.deepEqual(updates, [{ failed: true, percent: 0 }]);
});

test('missing Qortal bridge produces a retryable failure', () => {
  const states = [];
  watchAudio(tracks[0], value => states.push(value))();
  assert.deepEqual(states, [{ percent: 0, failed: true }]);
});

test('changing accounts clears live queues, invalidates callbacks and isolates guest playback', async () => {
  const { createServer } = await import('vite');
  const server = await createServer({
    configFile: false, server: { middlewareMode: true, hmr: false }, optimizeDeps: { disabled: true }
  });
  try {
    const { default: reduce, startPlayback, setPreload } = await server.ssrLoadModule('/src/state/features/globalSlice.ts');
    const { addUser } = await server.ssrLoadModule('/src/state/features/authSlice.ts');
    let state;
    for (const address of ['listener1', 'listener2', null]) {
      state = reduce(state, startPlayback({ id: 'b', songs: tracks, position: 42, originalOrder: tracks.map(song => song.id) }));
      state = reduce(state, setPreload(false));
      const request = state.playbackRequest;
      state = reduce(state, addUser({ address }));
      assert.equal(state.storageAddress, address);
      assert.equal(state.currentSong, null);
      assert.deepEqual(state.nowPlayingPlaylist, []);
      assert.equal(state.originalOrder, null);
      assert.equal(state.position, 0);
      assert.equal(state.preload, true);
      assert.ok(state.playbackRequest > request);
    }
  } finally {
    await server.close();
  }
});
