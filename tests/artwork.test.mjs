import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false }, optimizeDeps: { disabled: true }
});
after(() => server.close());
const { embeddedPicture } = await server.ssrLoadModule('/src/utils/embeddedArtwork.ts');
const { coverKey } = await server.ssrLoadModule('/src/utils/coverKey.ts');
const { default: reduce, setImageCoverHash } = await server.ssrLoadModule('/src/state/features/globalSlice.ts');
const png = readFileSync(new URL('../src/assets/img/liked.png', import.meta.url));

// ID3v2.3 picture frames plus enough MPEG audio to exercise the parser.
function picture(type, bytes) {
  const header = Buffer.alloc(10);
  header.write('APIC');
  const payload = Buffer.concat([Buffer.from('\0image/png\0'), Buffer.from([type, 0]), bytes]);
  header.writeUInt32BE(payload.length, 4);
  return Buffer.concat([header, payload]);
}
function mp3(...frames) {
  const tags = Buffer.concat(frames);
  const size = [21, 14, 7, 0].map(shift => (tags.length >> shift) & 127);
  const audio = Buffer.alloc(417 * 5);
  for (let i = 0; i < 5; i++) audio.writeUInt32BE(0xfffb9000, i * 417);
  return Buffer.concat([Buffer.from('ID3\x03\0\0'), Buffer.from(size), tags, audio]);
}
const file = mp3(picture(4, png.subarray(0, 128)), picture(3, png));
const signal = new AbortController().signal;

test('prefer front art over the back cover and tolerate untagged audio', async () => {
  const art = await embeddedPicture(new Blob([file], { type: 'audio/mpeg' }), signal);
  assert.deepEqual(Buffer.from(art.data), png);
  assert.equal(await embeddedPicture(new Blob([mp3()], { type: 'audio/mpeg' }), signal), null);
});

test('read bounded ranges for a large track and skip the rest of the track', async t => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (_, { headers }) => {
    const [, start, end] = headers.Range.match(/bytes=(\d+)-(\d+)/).map(Number);
    requests.push([start, end]);
    const body = Buffer.alloc(end - start + 1);
    file.subarray(start, end + 1).copy(body);
    return new Response(body, { status: 206, headers: { 'Content-Range': `bytes ${start}-${end}/20000000` } });
  });
  const art = await embeddedPicture('/audio', signal);
  assert.deepEqual(Buffer.from(art.data), png);
  assert.deepEqual(requests, [[0, 65535], [65536, 131071]]);
});

test('handle a non-range server and reject a mismatched partial response', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(file));
  const art = await embeddedPicture('/audio', signal);
  assert.deepEqual(Buffer.from(art.data), png);
  fetch.mock.mockImplementation(async () => new Response(file, { status: 206, headers: { 'Content-Range': 'bytes 1-200/300' } }));
  await assert.rejects(embeddedPicture('/audio', signal), /Invalid audio response/);
});

test('session covers are publisher scoped, bounded and replaceable with verified thumbnails', () => {
  const cache = (state, name, url, extra) => reduce(state, setImageCoverHash({ name, id: 'same', url, ...extra }));
  let state = cache(undefined, 'Alice', 'embedded', { embedded: true });
  state = cache(state, 'Bob', 'other');
  state = cache(state, 'Alice', 'broken');
  assert.equal(state.imageCoverHash[coverKey('Alice', 'same')], 'embedded');
  assert.equal(state.imageCoverHash[coverKey('Bob', 'same')], 'other');
  state = cache(state, 'Alice', 'published', { verified: true });
  for (let i = 0; i <= 64; i++) state = cache(state, String(i), 'embedded', { embedded: true });
  assert.equal(state.embeddedKeys.length, 64);
  assert.equal(state.imageCoverHash[coverKey('0', 'same')], undefined);
  assert.equal(state.imageCoverHash[coverKey('Alice', 'same')], 'published');
});

test('cancel an unbounded non-range audio stream at the byte limit', async t => {
  let sent = 0;
  let cancelled = false;
  const stream = new ReadableStream({
    pull(controller) {
      const chunk = new Uint8Array(65536);
      chunk.set(file.subarray(sent, sent + chunk.length));
      sent += chunk.length;
      controller.enqueue(chunk);
    },
    cancel() { cancelled = true; }
  }, { highWaterMark: 0 });
  t.mock.method(globalThis, 'fetch', async () => new Response(stream));
  assert.deepEqual(Buffer.from((await embeddedPicture('/audio', signal)).data), png);
  assert.ok(cancelled);
  assert.equal(sent, 4 * 1024 * 1024);
});
