import type { Song } from '../types';
import { artistName, normalizeName } from './songMetadata';

export const knownArtist = (name: string) => !!name.trim() && !/^unknown( artist)?$/i.test(name.trim());
export const artistPath = (name: string) => '/artist/' + encodeURIComponent(name);
export const albumPath = (title: string, artist: string) =>
  '/album/' + encodeURIComponent(title) + '?' + new URLSearchParams({ artist });

export function newestFirst(a: Song, b: Song) {
  return (b.created || 0) - (a.created || 0) || a.title.localeCompare(b.title);
}

export function trackOrder(a: Song, b: Song) {
  return (a.discNumber || 1) - (b.discNumber || 1)
    || (a.trackNumber || Infinity) - (b.trackNumber || Infinity) || a.title.localeCompare(b.title);
}

export interface Release {
  key: string;
  title: string;
  artist: string;
  tracks: Song[];
}

export function discography(songs: Song[]) {
  const groups = new Map<string, Release>();
  for (const song of songs) {
    const title = song.album?.trim();
    if (!title) continue;
    const artist = artistName(song);
    const key = JSON.stringify([normalizeName(artist), normalizeName(title)]);
    const group = groups.get(key) ?? { key, title, artist, tracks: [] as Song[] };
    group.tracks.push(song);
    groups.set(key, group);
  }
  return [...groups.values()];
}

export function readArtists(value: unknown): string[] {
  if (value === null) return [];
  if (!Array.isArray(value) || !value.every(item => typeof item === 'string' && knownArtist(item))) {
    throw new Error('Invalid artist list');
  }
  return [...new Map(value.map(item => [normalizeName(item), item.trim()])).values()];
}

export function updateArtists(value: unknown, name: string, follow: boolean) {
  const others = readArtists(value).filter(item => normalizeName(item) !== normalizeName(name));
  return follow ? readArtists([name, ...others]) : others;
}

export function artistFeed(songs: Song[], names: string[]) {
  const followed = new Set(names.filter(knownArtist).map(normalizeName));
  return songs.filter(song => song.created && song.created > 0 && followed.has(normalizeName(artistName(song)))).sort(newestFirst);
}
