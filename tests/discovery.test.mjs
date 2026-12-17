import { createServer } from 'vite';
import { after, test } from 'node:test';
import assert from 'node:assert/strict';

const server = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false }, optimizeDeps: { disabled: true }
});
after(() => server.close());
const load = name => server.ssrLoadModule('/src/utils/' + name + '.ts');
const { uploadGenres, isUploadGenre } = await load('uploadGenres');
const { scanPlaylists, searchPlaylists, shufflePlaylists, fetchPlaylist } = await load('playlistSearch');
const { estimateMirror, followPublisher } = await load('publisherMirror');
const { downloadPlaylist } = await load('playlistDownload');
const { compactSongDescription } = await load('publishSongMetadata');
const { getSongMetadata } = await load('songMetadata');
const signal = new AbortController().signal;
const id = 'earbump_playlist_enya_-_paint_the_sky_with_BHIVlYwZ';
const row = { name: 'Simon James', identifier: id, metadata: { title: 'Enya', tags: ['Celtic'] }, updated: 42 };

test('only listed genres are accepted, with valid compact metadata', () => {
  const genres = Object.values(uploadGenres).flat();
  assert.equal(new Set(genres).size, genres.length);
  assert.ok(isUploadGenre('Other') && isUploadGenre('R&B/Soul'));
  for (const genre of genres) {
    const description = compactSongDescription({ genre, author: 'Example' }, 'v1');
    assert.equal(getSongMetadata({ description }).genre, genre);
  }
  for (const invalid of ['', 'Uncategorized', 'custom input']) assert.equal(isUploadGenre(invalid), false);
});

test('empty search discovers short pages, deduplicates by publisher and matches tags', async t => {
  const pages = [[row], [row, { ...row, name: 'Second', metadata: { title: 'Another' } }], []];
  const offsets = [];
  t.mock.method(globalThis, 'fetch', async path => {
    const params = new URL(path, 'https://example.org').searchParams;
    assert.equal(params.get('service'), 'PLAYLIST');
    assert.equal(params.get('mode'), 'ALL');
    assert.equal(params.get('prefix'), 'true');
    assert.equal(params.has('query'), false);
    offsets.push(params.get('offset'));
    return Response.json(pages.shift());
  });
  const rows = [];
  await scanPlaylists(signal, page => rows.push(...page));
  assert.deepEqual(offsets, ['0', '1', '3']);
  assert.equal(searchPlaylists(rows, [], '').length, 2);
  assert.equal(searchPlaylists(rows, [], 'simon james')[0].title, 'Enya');
  assert.equal(searchPlaylists(rows, [{ ...rows[0], updated: 10, title: 'Old' }], 'celtic')[0].title, 'Enya');
  const order = shufflePlaylists(rows, () => 0);
  assert.equal(order[0].user, 'Second');
  assert.equal(rows[0].user, 'Simon James');
});

test('repeated pages stop and leave earlier matches available', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json([row]));
  const found = [];
  await assert.rejects(scanPlaylists(signal, page => found.push(...page)), /progress/);
  assert.equal(found.length, 1);
});

test('direct Simon James playlist fetch preserves the locator without searching first', async t => {
  t.mock.method(globalThis, 'fetch', () => assert.fail('unexpected search'));
  const previous = globalThis.qortalRequest;
  try {
    globalThis.qortalRequest = async args => {
      assert.deepEqual(args, { action: 'FETCH_QDN_RESOURCE', service: 'PLAYLIST', name: row.name, identifier: id });
      return JSON.stringify({ user: 'Wrong', image: 'https://example.org/image', songs: [
        { name: 'Alice', identifier: 'earbump_song_a' }, { name: 5, identifier: 'bad' },
        { name: 'Bob', identifier: 'other', service: 'DOCUMENT' }
      ] });
    };
    const playlist = await fetchPlaylist(row.name, id);
    assert.equal(playlist.songs.length, 1);
    assert.equal(playlist.user, row.name);
    assert.equal(playlist.image, null);
  } finally { globalThis.qortalRequest = previous; }
});

test('mirror estimate includes non-music resources, unknown sizes and exact publisher only', async t => {
  const pages = [[{ name: 'A', service: 'AUDIO', size: 2048 }, { name: 'AA', service: 'APP', size: 123 }],
    [{ name: 'a', service: 'VIDEO', size: 1024 }, { name: 'A', service: 'DOCUMENT' }], []];
  t.mock.method(globalThis, 'fetch', async path => {
    const params = new URL(path, 'https://example.org').searchParams;
    assert.equal(params.has('service'), false);
    assert.equal(params.get('exactmatchnames'), 'true');
    return Response.json(pages.shift());
  });
  assert.deepEqual(await estimateMirror('A', signal), { bytes: 3072, unknown: 1, count: 3, complete: true });
});

test('follow verifies list membership, avoids duplicates and refuses failed list reads', async () => {
  const list = [];
  const bridge = async ({ action, list_name, items }) => {
    assert.equal(list_name, 'followedNames');
    if (action === 'GET_LIST_ITEMS') return list;
    assert.equal(action, 'ADD_LIST_ITEMS');
    list.push(...items);
    return true;
  };
  assert.equal(await followPublisher('Alice', bridge), 'added');
  assert.equal(await followPublisher('alice', bridge), 'already');
  assert.deepEqual(list, ['Alice']);
  await assert.rejects(followPublisher('A', async () => false));
  await assert.rejects(followPublisher('A', async () => []));
});

test('playlist download deduplicates tracks, limits parallel work, reports failures and cancels', async () => {
  const tracks = ['a', 'b', 'b', 'c', 'd'].map(name => ({ name, id: 'shared', service: 'AUDIO' }));
  const pending = new Map();
  let peak = 0;
  const watch = (song, update) => {
    pending.set(song.name, update);
    peak = Math.max(peak, pending.size);
    return () => pending.delete(song.name);
  };
  const results = [];
  const run = downloadPlaylist(tracks, signal, state => results.push(state), watch);
  for (const key of ['a', 'b', 'c', 'd']) {
    pending.get(key)(key === 'b' ? { failed: true } : { ready: true });
    await Promise.resolve();
  }
  await run;
  assert.equal(peak, 2);
  assert.deepEqual(results.at(-1), { total: 4, ready: 3, failed: [tracks[2]] });
  const control = new AbortController();
  const stopped = downloadPlaylist(tracks, control.signal, () => assert.fail(), watch);
  control.abort();
  await stopped;
  assert.equal(pending.size, 0);
});
