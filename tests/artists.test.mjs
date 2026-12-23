import { createServer } from 'vite';
import { after, test } from 'node:test';
import assert from 'node:assert/strict';

const server = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false }, optimizeDeps: { disabled: true }
});
after(() => server.close());
const { albumPath, artistFeed, discography, readArtists, trackOrder, updateArtists } =
  await server.ssrLoadModule('/src/utils/artists.ts');
const { albumNumber, validateDraft, withDeadline } = await server.ssrLoadModule('/src/utils/albumDraft.ts');
const { default: reduce, addNewSong } = await server.ssrLoadModule('/src/state/features/globalSlice.ts');
const { addUser } = await server.ssrLoadModule('/src/state/features/authSlice.ts');
const { selectSongCatalog } = await server.ssrLoadModule('/src/hooks/useSongCatalog.ts');
const song = { name: 'Publisher', service: 'AUDIO', id: 'a', title: 'One', artist: 'A & B', album: 'Hits / #1', created: 10 };
const other = { ...song, name: 'Second', artist: 'Other', title: 'Two' };
const next = { ...song, id: 'b', name: 'Third', artist: 'a & b', created: 25 };
test('artist follows match credits across publishers without following a publisher', () => {
  const names = updateArtists(null, 'A & B', true);
  assert.deepEqual(artistFeed([other, song, next, { ...song, created: undefined }], names), [next, song]);
  assert.deepEqual(updateArtists(names, 'a & b', false), []);
  assert.deepEqual(readArtists(['A & B', 'a & b']), ['a & b']);
  for (const value of [{}, [null], ['Unknown artist'], [' ']]) assert.throws(() => readArtists(value));
});

test('discographies keep matching titles separate and round-trip reserved characters', () => {
  const groups = discography([song, next, other, { ...song, album: '' }]);
  assert.equal(groups.length, 2);
  assert.deepEqual(groups[0].tracks, [song, next]);
  const url = new URL(albumPath(song.album, song.artist), 'https://example.org');
  assert.equal(decodeURIComponent(url.pathname.split('/').pop()), song.album);
  assert.equal(url.searchParams.get('artist'), song.artist);
  assert.equal(url.hash, '');
});

test('disc order takes priority and unnumbered tracks follow numbered tracks', () => {
  const tracks = [{ ...song, discNumber: 2, trackNumber: 1 }, song, { ...song, trackNumber: 9 }];
  assert.deepEqual(tracks.slice().sort(trackOrder), [tracks[2], song, tracks[0]]);
});

test('catalog preserves distinct publisher locators and Library resets on account switch', () => {
  let global = reduce(undefined, addUser({ address: 'alice' }));
  for (const item of [song, other, { ...song, name: 'PUBLISHER' }]) global = reduce(global, addNewSong(item));
  assert.equal(selectSongCatalog({ global }).length, 2);
  assert.equal(reduce(global, addUser({ address: 'alice' })).songListLibrary.length, 3);
  const changed = reduce({ ...global, myPlaylists: [{}], newPlayList: {} }, addUser({ address: 'bob' }));
  assert.deepEqual(changed.songListLibrary, []);
  assert.deepEqual(changed.myPlaylists, []);
  assert.equal(changed.newPlayList, null);
});

test('album draft validates metadata, numbering, artwork and publication limits', () => {
  const draft = { author: 'A & B', album: 'Hits', genre: 'Jazz', credits: 'Mix', artwork: '', discNumber: '2', releaseDate: '2026-12-01' };
  assert.deepEqual(validateDraft(draft), draft);
  for (const change of [{ author: 'a'.repeat(101) }, { album: 'b'.repeat(2001) }, { releaseDate: '2025-02-29' },
    { artwork: 'https://example.org/image' }, { genre: 'nope' }, { discNumber: '0' }]) {
    assert.throws(() => validateDraft({ ...draft, ...change }));
  }
  assert.equal(albumNumber(''), undefined);
  assert.equal(albumNumber('12'), 12);
  for (const value of ['-1', '2.5', '10000']) assert.throws(() => albumNumber(value));
});

test('an unanswered publication expires once and a late response cannot report success', async () => {
  let finish;
  const request = new Promise(resolve => { finish = resolve; });
  const result = withDeadline(request, 5, 'status unknown');
  await assert.rejects(result, /status unknown/);
  finish(true);
  await assert.rejects(result, /status unknown/);
  assert.equal(await withDeadline(Promise.resolve(true), 50, 'timeout'), true);
});
