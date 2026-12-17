import { createServer } from 'vite';
import { after, test } from 'node:test';
import assert from 'node:assert/strict';

const server = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false }, optimizeDeps: { disabled: true }
});
after(() => server.close());
const { buildRadio, trackKey } = await server.ssrLoadModule('/src/utils/radio.ts');
const { default: reduce, clearPlaybackHistory, restorePlaybackHistory, recordPlaybackHistory } =
  await server.ssrLoadModule('/src/state/features/globalSlice.ts');
const song = (id, artist, genre) => ({ id, name: 'Publisher', artist, genre, service: 'AUDIO', title: id });
const a = song('a', 'Alpha', 'Jazz');
const b = song('b', 'Alpha', 'Pop');
const c = song('c', 'Delta', 'JAZZ');
const d = song('d', 'Sigma', 'Rock');
const songs = [a, b, c, d];
const mix = (settings, pool = songs) => buildRadio(pool, {
  source: 'catalog', seed: '', likes: new Set(), recent: new Set(), preferReady: false,
  discovery: 0, ...settings
}, () => 0.5);

test('no history needed for catalog radio and no silent fallback for missing seeds', () => {
  assert.deepEqual(mix({}, []), []);
  assert.equal(mix({}).length, 4);
  for (const source of ['recent', 'likes', 'song', 'genre']) assert.deepEqual(mix({ source }), []);
});

test('song radio pins the exact publisher and alternates related artists', () => {
  const other = { ...a, name: 'Different', genre: 'Classical', artist: 'Beta' };
  assert.deepEqual(mix({ source: 'song', seed: trackKey(a) }, [other, ...songs]), [a, c, b]);
  assert.deepEqual(mix({ source: 'song', seed: trackKey(other) }), []);
});

test('placeholder metadata does not link unrelated songs', () => {
  const first = song('e', 'Unknown Artist', 'Uncategorized');
  const second = song('f', 'unknown artist', '');
  assert.deepEqual(mix({ source: 'song', seed: trackKey(first) }, [first, second]), [first]);
});

test('scarce genres only expand by choice and matching ignores case', () => {
  assert.deepEqual(mix({ source: 'genre', seed: 'rock' }), [d]);
  assert.deepEqual(mix({ source: 'genre', seed: 'jazz' }), [a, c]);
  assert.equal(mix({ source: 'genre', seed: 'rock', discovery: 0.4 }).length, 4);
});

test('likes and recent plays generate different mixes and recent plays come last', () => {
  const prefs = { likes: new Set([trackKey(a)]), recent: new Set([trackKey(c)]) };
  assert.deepEqual(mix({ ...prefs, source: 'likes' }), [a, b, c]);
  assert.deepEqual(mix({ ...prefs, source: 'recent' }), [a, c]);
});

test('ready preference prioritizes fresh ready songs, respects seed and avoids repeats', () => {
  const ready = { ...d, status: { status: 'READY' } };
  const pool = [a, b, c, ready, ready];
  assert.equal(mix({ preferReady: true }, pool)[0], ready);
  assert.equal(mix({ preferReady: true, source: 'song', seed: trackKey(a), discovery: 0.8 }, pool)[0], a);
  const large = pool.concat(Array.from({ length: 40 }, (_, i) => song(String(i), 'A', 'Jazz')));
  const result = mix({}, large);
  assert.equal(result.length, 25);
  assert.equal(new Set(result.map(item => item.id)).size, 25);
  assert.equal(large.length, 45);
});

test('history clearing is account scoped, retains the queue and can restore alongside new playback', () => {
  const history = [{ ...a, songId: a.id, playedAt: 1 }];
  const state = { ...reduce(undefined, { type: 'init' }), accountStorageReady: true,
    storageAddress: 'A', recentlyPlayed: history, nowPlayingPlaylist: songs };
  assert.equal(reduce(state, clearPlaybackHistory('B')), state);
  const cleared = reduce(state, clearPlaybackHistory('A'));
  assert.deepEqual(cleared.recentlyPlayed, []);
  assert.deepEqual(cleared.nowPlayingPlaylist, songs);
  const next = reduce(cleared, recordPlaybackHistory({ address: 'A', request: 8,
    entry: { ...b, songId: b.id, playedAt: 2 } }));
  assert.deepEqual(next.recentlyPlayed.map(item => item.id), ['b']);
  assert.equal(reduce(next, restorePlaybackHistory({ address: 'B', history })), next);
  assert.deepEqual(reduce(next, restorePlaybackHistory({ address: 'A', history })).recentlyPlayed.map(item => item.id), ['b', 'a']);
});
