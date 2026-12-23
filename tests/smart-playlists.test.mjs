import { createServer } from 'vite';
import { after, test } from 'node:test';
import assert from 'node:assert/strict';

const server = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false }, optimizeDeps: { disabled: true }
});
after(() => server.close());
const { anyRules, describeFacet, facetValue, matchesRules, optionsFor, readSmartPlaylists, tempos } =
  await server.ssrLoadModule('/src/utils/smartPlaylists.ts');

const song = Object.freeze({ id: 'song', name: 'First', service: 'AUDIO', genre: 'Jazz', mood: 'Warm',
  releaseDate: '1998-08-01', bpm: 119.5, created: Date.UTC(2026, 0, 1), legacyFields: ['mood'] });

test('smart playlists combine all rules and keep publisher identities intact', () => {
  const rules = { genre: 'jazz', mood: ' warm ', year: '1998', tempo: tempos[2] };
  const catalog = [song, { ...song, name: 'Second' }, { ...song, mood: 'Cool' }, { ...song, bpm: 80 }];
  assert.deepEqual(catalog.filter(item => matchesRules(item, rules)).map(item => item.name), ['First', 'Second']);
  assert.equal(describeFacet(song, 'mood'), 'Warm (legacy)');
  assert.equal(describeFacet(song, 'year'), '1998 (publisher)');
  assert.equal(describeFacet(song, 'tempo'), '119.5 BPM (publisher)');
});

test('unknown release year never uses upload time and Any includes gaps', () => {
  const sparse = { created: song.created, genre: 'Uncategorized', bpm: 0, mood: '  ' };
  assert.ok(matchesRules(sparse, anyRules));
  assert.ok(matchesRules(sparse, { genre: '', mood: '', year: '', tempo: '' }));
  assert.ok(!matchesRules(sparse, { ...anyRules, year: '2026' }));
  assert.ok(!matchesRules(song, { ...anyRules, year: '' }));
  assert.equal(describeFacet(sparse, 'year'), 'Release year unknown');
});

test('tempo ranges handle boundaries, fractional values and invalid inputs', () => {
  for (const [bpm, index] of [[79.9, 0], [80, 1], [109.9, 1], [110, 2], [139.9, 2], [140, 3]]) {
    assert.equal(facetValue({ bpm }, 'tempo'), tempos[index]);
  }
  for (const bpm of [undefined, NaN, Infinity, -1, 0]) assert.equal(facetValue({ bpm }, 'tempo'), '');
});

test('saved rules reevaluate as the catalog grows and option lists collapse case variants', () => {
  const filter = JSON.parse(JSON.stringify({ ...anyRules, mood: 'warm' }));
  const catalog = [song, { ...song, mood: 'warm', releaseDate: '2018-03-01' }, {}];
  assert.equal(catalog.filter(item => matchesRules(item, filter)).length, 2);
  assert.equal(optionsFor(catalog, 'mood').length, 1);
  assert.deepEqual(optionsFor(catalog, 'year'), ['2018', '1998']);
});

test('damaged saved filters are rejected without replacing existing entries', () => {
  const good = { name: 'Jazz', rules: { ...anyRules, genre: 'Jazz' } };
  assert.deepEqual(readSmartPlaylists(null), []);
  assert.deepEqual(readSmartPlaylists([good]), [good]);
  for (const bad of [{}, [null], [good, { name: 'Mix' }], [{ name: 'X', rules: { ...anyRules, year: 42 } }]]) {
    assert.throws(() => readSmartPlaylists(bad), /Invalid smart playlists/);
  }
});
