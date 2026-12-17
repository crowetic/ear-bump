import { parseBlob, parseFromTokenizer, selectCover, type IPicture } from 'music-metadata';
import { AbstractRandomAccessTokenizer, EndOfStreamError, type INormalizedReadChunkOptions } from 'strtok3';

const MiB = 1024 * 1024;
const options = { maxMemoryAllocation: 10 * MiB, maxMetadataEntries: 10000, skipPostHeaders: true };
const block = 64 * 1024;
const budget = 4 * MiB;

// Stop reading even when Core ignores Range or advertises the wrong length.
async function readBounded(response: Response, limit: number) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('No audio stream');
  const result = new Uint8Array(limit);
  let used = 0;
  try {
    while (used < limit) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = value.subarray(0, limit - used);
      result.set(chunk, used);
      used += chunk.length;
    }
    return result.subarray(0, used);
  } finally {
    void reader.cancel().catch(() => undefined);
  }
}

// Let the parser jump over audio samples (notably before a trailing M4A moov).
// Bound both bytes and round trips even for malformed tags.
class AudioRanges extends AbstractRandomAccessTokenizer {
  fileInfo: { size: number };
  private pages = new Map<number, Uint8Array>();
  private remaining = budget;

  constructor(private url: string, private signal: AbortSignal, size: number, first: Uint8Array) {
    super({ maxBufferSize: budget });
    this.fileInfo = { size };
    this.pages.set(0, first);
    this.remaining -= first.length;
  }

  protected async readAt(target: Uint8Array, { position, length, mayBeLess }: INormalizedReadChunkOptions) {
    const count = Math.max(0, Math.min(length, this.fileInfo.size - position));
    if (count < length && !mayBeLess) throw new EndOfStreamError();
    let copied = 0;
    while (copied < count) {
      this.signal.throwIfAborted();
      const offset = position + copied;
      let page = [...this.pages].find(([start, bytes]) => start <= offset && offset < start + bytes.length);
      if (!page) {
        const size = Math.min(this.remaining, this.fileInfo.size - offset, Math.max(block, count - copied));
        if (!size || this.pages.size >= 12) throw new Error('Cover read limit reached');
        const end = offset + size - 1;
        const response = await fetch(this.url, { headers: { Range: `bytes=${offset}-${end}` }, signal: this.signal });
        if (response.status !== 206 || response.headers.get('Content-Range') !== `bytes ${offset}-${end}/${this.fileInfo.size}`) {
          void response.body?.cancel();
          throw new Error('Invalid audio range');
        }
        const bytes = await readBounded(response, size);
        if (bytes.length !== size) throw new EndOfStreamError();
        this.remaining -= size;
        this.pages.set(offset, bytes);
        page = [offset, bytes];
      }
      const start = offset - page[0];
      const chunk = page[1].subarray(start, start + count - copied);
      target.set(chunk, copied);
      copied += chunk.length;
    }
    return copied;
  }
}

async function remoteMetadata(url: string, signal: AbortSignal) {
  const response = await fetch(url, { headers: { Range: `bytes=0-${block - 1}` }, signal });
  if (response.status === 200) {
    const prefix = await readBounded(response, budget);
    return parseBlob(new Blob([prefix]), options);
  }
  const range = /^bytes 0-(\d+)\/(\d+)$/.exec(response.headers.get('Content-Range') || '');
  const size = Number(range?.[2]);
  if (response.status !== 206 || !Number.isSafeInteger(size) || size <= 0 || Number(range?.[1]) !== Math.min(block, size) - 1) {
    void response.body?.cancel();
    throw new Error('Invalid audio response');
  }
  const first = await readBounded(response, Math.min(block, size));
  if (first.length !== Math.min(block, size)) throw new EndOfStreamError();
  const tokenizer = new AudioRanges(url, signal, size, first);
  try { return await parseFromTokenizer(tokenizer, options); }
  finally { await tokenizer.close(); }
}

export async function embeddedPicture(source: Blob | string, signal: AbortSignal): Promise<IPicture | null> {
  signal.throwIfAborted();
  const metadata = typeof source === 'string' ? await remoteMetadata(source, signal) : await parseBlob(source, options);
  signal.throwIfAborted();
  return selectCover(metadata.common.picture?.filter(({ format, data }) =>
    /^image\/(jpeg|jpg|png|webp|gif)$/i.test(format) && data.length > 0 && data.length <= 8 * MiB));
}

// Decode before accepting a tag. Only a small re-encoded raster reaches the UI.
export async function embeddedCover(source: Blob | string, signal: AbortSignal): Promise<File | undefined> {
  const picture = await embeddedPicture(source, signal);
  if (!picture) return;
  const blob = new Blob([new Uint8Array(picture.data)], { type: picture.format });
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Invalid embedded picture'));
      image.src = url;
    });
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 25000000) return;
    await image.decode();
    signal.throwIfAborted();
    const scale = Math.min(1, 300 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) return;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.86));
    if (result) return new File([result], 'embedded-cover.webp', { type: result.type });
  } finally {
    URL.revokeObjectURL(url);
  }
}
