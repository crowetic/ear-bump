import type { Song } from '../types';
import { albumNumber, validateDraft, type AlbumDraft } from './albumDraft';
import { compactSongDescription } from './publishSongMetadata';
import { objectToBase64 } from './toBase64';

export const services = ['AUDIO', 'DOCUMENT', 'THUMBNAIL'] as const;
export type Service = typeof services[number];
export interface Track {
  filename: string;
  bytes: number;
  mime: string;
  fingerprint: string;
  title: string;
  explicit: boolean;
  duration?: number;
}
export interface Release extends AlbumDraft {
  publisher: string;
  token: string;
  stamp: string;
  tracks: Track[];
  submitted: string[];
  failed?: string[];
  attempted: boolean;
}
export interface Item {
  name: string;
  identifier: string;
  service: Service;
}

export const token = () => Array.from(crypto.getRandomValues(new Uint8Array(12)),
  byte => byte.toString(16).padStart(2, '0')).join('');
export const prefix = (release: Release) => 'earbump_song_' + release.token + '_';
export const identifier = (release: Release, index: number) => prefix(release) + (index + 1);
export const itemKey = (item: Item) => item.identifier + ':' + item.service;

export function orderedFiles(files: File[]) {
  return files.slice().sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true, sensitivity: 'base' }));
}

export function titleFromFile(filename: string) {
  const stem = filename.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim();
  return (stem.replace(/^\d+[-. )]+/, '').trim() || stem).slice(0, 35);
}

// Fingerprint the ordered chunk digests to bound peak memory on mobile. This
// identifies reattached files locally and is not the AUDIO resource checksum.
export async function fingerprint(file: Blob) {
  if (!crypto.subtle) throw new Error('File matching needs a secure browser context. Open Ear-Bump in Hub or on localhost.');
  const size = 4 * 1024 * 1024;
  const parts = new Uint8Array(32 * Math.ceil(file.size / size));
  for (let offset = 0; offset < file.size; offset += size) {
    const bytes = await file.slice(offset, offset + size).arrayBuffer();
    parts.set(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), 32 * (offset / size));
  }
  const digest = await crypto.subtle.digest('SHA-256', parts);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function items(release: Release): Item[] {
  return release.tracks.flatMap((_, index) => services.map(service => ({
    name: release.publisher, identifier: identifier(release, index), service
  })));
}

export function pending(release: Release) {
  const done = new Set(release.submitted);
  return items(release).filter(item => !done.has(itemKey(item)));
}

export function validateRelease(release: Release, publisher: string) {
  validateDraft(release);
  if (release.publisher !== publisher || !publisher || !/^[a-f0-9]{24}$/.test(release.token)
    || !/^[a-f0-9]{24}$/.test(release.stamp) || typeof release.attempted !== 'boolean'
    || !release.artwork || !release.releaseDate || !Array.isArray(release.tracks) || !release.tracks.length) {
    throw new Error('Check the publisher, release date, shared artwork and track list.');
  }
  if (atob(release.artwork.split(',')[1]).length > 500 * 1024) throw new Error('Choose a smaller cover (500 KiB maximum).');
  const hashes = new Set<string>();
  for (const track of release.tracks) {
    if (!track.title.trim() || track.title.length > 35 || !track.filename || !Number.isSafeInteger(track.bytes)
      || track.bytes < 1 || !/^[a-f0-9]{64}$/.test(track.fingerprint) || typeof track.explicit !== 'boolean') {
      throw new Error('Each audio file needs a title of 1–35 characters.');
    }
    if (hashes.has(track.fingerprint)) throw new Error('The same audio file appears twice.');
    hashes.add(track.fingerprint);
  }
  const allowed = new Set(items(release).map(itemKey));
  if ((release.failed !== undefined && (!Array.isArray(release.failed) || release.failed.some(key => !allowed.has(key))))
    || !Array.isArray(release.submitted) || release.submitted.some(key => !allowed.has(key))
    || (!release.attempted && release.submitted.length)) throw new Error('Invalid publication record.');
  return release;
}

export function albumSong(release: Release, index: number): Song {
  const track = release.tracks[index];
  const id = identifier(release, index);
  const name = release.publisher;
  const artist = release.author.trim();
  return {
    id, name, service: 'AUDIO', source: 'ear-bump', author: artist, artist,
    album: release.album.trim(), genre: release.genre, releaseDate: release.releaseDate,
    discNumber: albumNumber(release.discNumber) ?? 1, trackNumber: index + 1,
    title: track.title.trim(), duration: track.duration, explicit: track.explicit, notes: release.credits.trim(),
    audio: { name, identifier: id, service: 'AUDIO', bytes: track.bytes, filename: track.filename, mimeType: track.mime },
    coverArt: { name, identifier: id, service: 'THUMBNAIL' }
  };
}

export async function buildResources(release: Release, files: Map<string, File>) {
  validateRelease(release, release.publisher);
  const todo = new Set(pending(release).map(itemKey));
  const resources: Omit<QortalRequestOptions, 'action'>[] = [];
  for (const [index, track] of release.tracks.entries()) {
    const song = albumSong(release, index);
    const { name, id, audio, coverArt, title, artist, author, album, genre, duration, explicit, notes, discNumber, trackNumber, releaseDate } = song;
    const fields = { title, artist, author, album, genre, duration, explicit, notes, discNumber, trackNumber, releaseDate };
    const base = { name, identifier: id };
    if (todo.has(id + ':AUDIO')) {
      const file = files.get(track.fingerprint);
      if (!file || file.size !== track.bytes) throw new Error('Reattach ' + track.filename);
      resources.push({ ...base, service: 'AUDIO', file, filename: track.filename,
        title: song.title, description: compactSongDescription(song, release.token) });
    }
    if (todo.has(id + ':DOCUMENT')) {
      const data64 = await objectToBase64({ ...base, schema: 'earbump.song.v1', publisher: name,
        revision: release.token, fields, audio, coverArt });
      resources.push({ ...base, service: 'DOCUMENT', title: 'Ear-Bump song metadata', data64 });
    }
    if (todo.has(id + ':THUMBNAIL')) {
      resources.push({ ...base, service: 'THUMBNAIL', data64: release.artwork.split(',')[1] });
    }
  }
  return resources;
}

function matches(item: Item, row: Partial<Item>) {
  return row?.identifier === item.identifier && row.service === item.service &&
    typeof row.name === 'string' && row.name.toLowerCase() === item.name.toLowerCase();
}

// Hub returns signed responses on full success. Partial failures may arrive
// through either the result or the rejection channel. Never infer success from
// an empty array, a malformed failure list or a generic acknowledgement.
export function accepted(requested: Item[], response: unknown): string[] {
  if (Array.isArray(response)) {
    const signatures = response.map(row => row?.signature);
    return signatures.length === requested.length && signatures.every(s => typeof s === 'string' && s)
      && new Set(signatures).size === signatures.length ? requested.map(itemKey) : [];
  }
  return [];
}

// A partial response lists errors but carries no receipts for its other items.
// Report those errors in the preview. Only a QDN check can resolve the rest.
export function reportedFailures(requested: Item[], response: unknown): string[] {
  if (!response || typeof response !== 'object') return [];
  type Failure = { unsuccessfulPublishes?: Partial<Item>[] };
  const result = response as Failure & { error?: Failure };
  const failures = result.error?.unsuccessfulPublishes ?? result.unsuccessfulPublishes;
  if (!Array.isArray(failures) || !failures.length) return [];
  const failed = new Set<string>();
  for (const row of failures) {
    const item = requested.find(entry => matches(entry, { ...row, name: row?.name ?? entry.name }));
    if (!item) return [];
    failed.add(itemKey(item));
  }
  return [...failed];
}

export async function reconcile(release: Release, signal: AbortSignal) {
  const missing = pending(release);
  const found = new Set(release.submitted);
  const seen = new Set<string>();
  for (let offset = 0; ; ) {
    const params = new URLSearchParams({ name: release.publisher, exactmatchnames: 'true', mode: 'ALL',
      identifier: prefix(release), prefix: 'true', limit: '100', offset: String(offset) });
    const response = await fetch('/arbitrary/resources/search?' + params, { signal, cache: 'no-store' });
    if (!response.ok) throw new Error('QDN check unavailable. Try again before retrying.');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('Unexpected QDN response.');
    if (!rows.length) return { ...release, submitted: [...found], failed: release.failed?.filter(key => !found.has(key)) };
    const before = seen.size;
    for (const row of rows) {
      const item = missing.find(entry => matches(entry, row));
      if (item) found.add(itemKey(item));
      seen.add(JSON.stringify([row?.service, row?.name, row?.identifier]));
    }
    if (seen.size === before) throw new Error('QDN returned a repeated page. Check again later.');
    offset += rows.length;
  }
}
