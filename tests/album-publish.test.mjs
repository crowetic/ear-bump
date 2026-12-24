import { createServer } from 'vite';
import { after, test } from 'node:test';
import assert from 'node:assert/strict';

const server = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false }, optimizeDeps: { disabled: true }
});
after(() => server.close());
const { orderedFiles, titleFromFile, validateRelease, items, itemKey, pending, accepted, reportedFailures,
  fingerprint, buildResources, reconcile } = await server.ssrLoadModule('/src/utils/albumPublish.ts');
const { normalizeSongResource, loadSongDescriptor } = await server.ssrLoadModule('/src/utils/songResources.ts');
const audio = [new File(['aaa'], '02. Dawn.wav', { type: 'audio/wav' }), new File(['bbb'], '10. After_Dark.wav', { type: 'audio/wav' })];
const tracks = await Promise.all(audio.map(async (file, i) => ({
  title: titleFromFile(file.name), filename: file.name, mime: file.type, bytes: file.size,
  explicit: i === 1, fingerprint: await fingerprint(file), duration: 12 + i
})));
const release = {
  album: 'East', genre: 'Jazz', author: 'A & B', publisher: 'Test Publisher', credits: 'Mix by C',
  discNumber: '2', releaseDate: '2026-12-01', artwork: 'data:image/webp;base64,YQ==',
  tracks, stamp: 'b'.repeat(24), token: 'a'.repeat(24), attempted: false, submitted: []
};
const files = new Map(tracks.map((t, i) => [t.fingerprint, audio[i]]));
const batch = items(release);

test('orders naturally and derives editable titles without mutating the input', () => {
  const input = audio.slice().reverse();
  assert.deepEqual(orderedFiles(input), audio);
  assert.equal(input[0], audio[1]);
  assert.deepEqual(tracks.map(track => track.title), ['Dawn', 'After Dark']);
  assert.equal(titleFromFile('1984.flac'), '1984');
});

test('fingerprints match content, reject same-size replacements and cover later chunks', async () => {
  assert.equal(await fingerprint(new File(['aaa'], 'other.wav')), tracks[0].fingerprint);
  assert.notEqual(tracks[0].fingerprint, tracks[1].fingerprint);
  const part = new Uint8Array(4 * 1024 * 1024);
  assert.notEqual(await fingerprint(new Blob([part, 'x'])), await fingerprint(new Blob([part, 'y'])));
});

test('release validation rejects mismatched ownership, duplicate audio, oversized thumbnails and invalid recovery keys', () => {
  assert.equal(validateRelease(release, release.publisher), release);
  for (const patch of [{ publisher: 'other' }, { tracks: [tracks[0], tracks[0]] }, { tracks: [] },
    { submitted: ['invalid'] }, { submitted: [itemKey(batch[0])] }, { token: '../' }, { releaseDate: '' },
    { artwork: 'data:image/png;base64,' + 'YQAA'.repeat(175000) }]) {
    assert.throws(() => validateRelease({ ...release, ...patch }, release.publisher));
  }
});

test('each audio is paired with its own descriptor and shared cover, preserving track order and credits', async t => {
  class Reader {
    readAsDataURL(blob) {
      blob.arrayBuffer().then(buffer => {
        this.result = 'data:application/json;base64,' + Buffer.from(buffer).toString('base64');
        this.onloadend();
      });
    }
  }
  globalThis.FileReader = Reader;
  t.after(() => { delete globalThis.FileReader; });
  const resources = await buildResources(release, files);
  assert.deepEqual(resources.map(itemKey), batch.map(itemKey));
  assert.equal(resources[0].file, audio[0]);
  assert.equal(resources[3].file, audio[1]);
  assert.notEqual(resources[0].identifier, resources[3].identifier);
  assert.equal(resources[2].data64, resources[5].data64);
  const doc = JSON.parse(Buffer.from(resources[4].data64, 'base64').toString());
  t.mock.method(globalThis, 'fetch', async () => Response.json(doc));
  const song = await loadSongDescriptor(normalizeSongResource({ ...resources[3], metadata: resources[3] }));
  assert.equal(song.trackNumber, 2);
  assert.equal(song.discNumber, 2);
  assert.equal(song.album, release.album);
  assert.equal(song.notes, release.credits);
  assert.equal(song.explicit, true);
  assert.equal(song.audio.filename, tracks[1].filename);
  assert.equal(song.audio.identifier, doc.identifier);
  await assert.rejects(buildResources(release, new Map()), /Reattach/);
});

test('only a complete signed response confirms the requested batch', () => {
  const responses = batch.map((_, i) => ({ signature: 'sig' + i }));
  assert.deepEqual(accepted(batch, responses), batch.map(itemKey));
  for (const unknown of [true, false, null, [], 'timeout', responses.slice(1), batch.map(() => responses[0]),
    { error: { unsuccessfulPublishes: [{ ...batch[0], name: 'other' }] } }, { unsuccessfulPublishes: [{}] }]) {
    assert.deepEqual(accepted(batch, unknown), []);
  }
});

test('a partial response never implies success for unlisted items', () => {
  const error = { unsuccessfulPublishes: [batch[5]] };
  for (const response of [error, { error }]) {
    assert.deepEqual(accepted(batch, response), []);
    assert.deepEqual(reportedFailures(batch, response), [itemKey(batch[5])]);
  }
});

test('a missing thumbnail retries alone after QDN confirms the other five items', async t => {
  const pages = [batch.slice(0, 5), []];
  t.mock.method(globalThis, 'fetch', async () => Response.json(pages.shift()));
  const retry = await reconcile({ ...release, attempted: true }, new AbortController().signal);
  assert.deepEqual(pending(retry), [batch[5]]);
  assert.deepEqual(await buildResources(retry, new Map()), [{ ...batch[5], data64: 'YQ==' }]);
});

test('reconciliation paginates raw rows, ignores unrelated publishers and never forgets accepted resources', async t => {
  const pages = [[{ ...batch[0], name: 'other' }, batch[1]], [batch[4]], []];
  const offsets = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const params = new URL(url, 'https://example.org').searchParams;
    offsets.push(params.get('offset'));
    assert.equal(params.get('name'), release.publisher);
    assert.ok(batch[0].identifier.startsWith(params.get('identifier')));
    return Response.json(pages.shift());
  });
  const result = await reconcile({ ...release, attempted: true, submitted: [itemKey(batch[3])] }, new AbortController().signal);
  assert.deepEqual(offsets, ['0', '2', '3']);
  assert.deepEqual(pending(result), [batch[0], batch[2], batch[5]]);
});

test('a failed or stuck QDN inventory blocks retry', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  await assert.rejects(reconcile(release, new AbortController().signal), /unavailable/);
  mock.mock.mockImplementation(async () => Response.json([batch[0]]));
  await assert.rejects(reconcile(release, new AbortController().signal), /repeated page/);
});

test('release operations cannot run when cross-tab locking is unavailable or busy', async () => {
  const { exclusive } = await server.ssrLoadModule('/src/utils/releaseStorage.ts');
  let ran = false;
  const run = () => exclusive('account', 'publisher', async () => { ran = true; });
  const previous = Object.getOwnPropertyDescriptor(navigator, 'locks');
  try {
    Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined });
    await assert.rejects(run(), /Web Locks/);
    Object.defineProperty(navigator, 'locks', { configurable: true, value: {
      request: (key, options, execute) => execute(null)
    } });
    await assert.rejects(run(), /still running/);
    assert.equal(ran, false);
  } finally {
    if (previous) Object.defineProperty(navigator, 'locks', previous);
    else delete navigator.locks;
  }
});
