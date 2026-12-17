import type { Song } from '../types';
import { artistName, normalizeName, songCategory } from './songMetadata';

export type RadioSource = 'catalog' | 'song' | 'genre' | 'likes' | 'recent';
export interface RadioSettings {
  source: RadioSource;
  seed: string;
  likes: Set<string>;
  recent: Set<string>;
  discovery: number;
  preferReady: boolean;
}

export const radioKey = (name: string, id: string) => JSON.stringify([normalizeName(name), id]);
export const trackKey = (song: Song) => radioKey(song.name, song.id);
const genre = (song: Song) => normalizeName(songCategory(song));
const artist = (song: Song) => {
  const value = normalizeName(artistName(song));
  return /^unknown( artist)?$/.test(value) ? '' : value;
};

// Keep publisher identities distinct when looking up seeds. The player currently
// addresses queue positions by identifier, so only enqueue one copy of each id.
export function buildRadio(songs: Song[], settings: RadioSettings, random = Math.random): Song[] {
  const { source, seed, recent, likes, preferReady, discovery } = settings;
  const pool = songs.filter(song => song.name && song.id && song.service === 'AUDIO');
  const seeds = pool.filter(song => {
    if (source === 'song') return trackKey(song) === seed;
    if (source === 'genre') return !!seed && genre(song) === seed;
    if (source === 'likes') return likes.has(trackKey(song));
    if (source === 'recent') return recent.has(trackKey(song));
    return false;
  });
  if (!seeds.length && source !== 'catalog') return [];
  const artists = new Set(seeds.map(artist).filter(Boolean));
  const genres = new Set(seeds.map(genre).filter(Boolean));
  const selected = new Set(seeds.map(trackKey));
  const candidates = pool.map(song => {
    const key = trackKey(song);
    const performer = artist(song);
    const affinity = selected.has(key) ? 4 : artists.has(performer) ? 3 : genres.has(genre(song)) ? 2 : 0;
    const tier = (preferReady && song.status?.status === 'READY' ? 1 : 0) - (recent.has(key) ? 2 : 0);
    const score = affinity * (1 - discovery) + random() * (1 + discovery * 4);
    return { song, performer, tier, score, related: affinity > 0 };
  }).filter(item => discovery > 0 || source === 'catalog' ||
    (source === 'genre' ? genre(item.song) === seed : item.related));
  candidates.sort((a, b) => b.tier - a.tier || b.score - a.score);

  const mix = source === 'song' ? [seeds[0]] : [];
  const used = new Set(mix.map(song => song.id));
  let previous = mix.length ? artist(mix[0]) : '';
  while (mix.length < 25) {
    const available = (item: typeof candidates[number]) => !used.has(item.song.id);
    const best = candidates.find(available);
    if (!best) break;
    const next = candidates.find(item => item.tier === best.tier && available(item)
      && (!previous || item.performer !== previous)) ?? best;
    mix.push(next.song);
    used.add(next.song.id);
    previous = next.performer;
  }
  return mix;
}
