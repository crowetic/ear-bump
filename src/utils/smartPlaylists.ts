import type { Song } from '../types';
import { isoDate, normalizeName, songCategory } from './songMetadata';

export const facets = ['genre', 'mood', 'year', 'tempo'] as const;
export type Facet = typeof facets[number];
// null accepts everything, including unknown fields. An empty value matches gaps only.
export type Rules = Record<Facet, string | null>;
export interface SmartPlaylist { name: string; rules: Rules }
export const anyRules: Rules = { genre: null, mood: null, year: null, tempo: null };
export const labels = { genre: 'Genre', mood: 'Mood', year: 'Release year', tempo: 'Tempo' };
const fields = { genre: 'genre', mood: 'mood', year: 'releaseDate', tempo: 'bpm' };
export const tempos = ['Under 80 BPM', '80 to <110 BPM', '110 to <140 BPM', '140+ BPM'];

export function facetValue(song: Song, facet: Facet) {
  switch (facet) {
    case 'genre': return songCategory(song);
    case 'mood': return song.mood?.trim() || '';
    // Never substitute the upload timestamp for a missing release year.
    case 'year': return isoDate(song.releaseDate)?.slice(0, 4) || '';
    case 'tempo': {
      const bpm = song.bpm;
      if (!bpm || !Number.isFinite(bpm) || bpm <= 0) return '';
      return tempos[bpm < 80 ? 0 : bpm < 110 ? 1 : bpm < 140 ? 2 : 3];
    }
  }
}

export function describeFacet(song: Song, facet: Facet) {
  const value = facetValue(song, facet);
  if (!value) return `${labels[facet]} unknown`;
  const origin = song.legacyFields?.includes(fields[facet]) ? 'legacy' : 'publisher';
  return `${facet === 'tempo' ? song.bpm + ' BPM' : value} (${origin})`;
}

export function matchesRules(song: Song, rules: Rules) {
  return facets.every(facet => {
    const selected = rules[facet];
    return selected === null || normalizeName(facetValue(song, facet)) === normalizeName(selected);
  });
}

export function optionsFor(songs: Song[], facet: Facet) {
  if (facet === 'tempo') return tempos;
  const options = new Map<string, string>();
  for (const song of songs) {
    const value = facetValue(song, facet);
    if (value) options.set(normalizeName(value), value);
  }
  const sorted = [...options.values()].sort((a, b) => a.localeCompare(b));
  return facet === 'year' ? sorted.reverse() : sorted;
}

// A damaged account record must not crash the page or be overwritten on save.
export function readSmartPlaylists(value: unknown): SmartPlaylist[] {
  if (value === null) return [];
  if (!Array.isArray(value) || !value.every(item =>
    typeof item?.name === 'string' && item.name.trim() &&
    facets.every(field => item.rules?.[field] === null || typeof item.rules?.[field] === 'string')
  )) throw new Error('Invalid smart playlists');
  return value;
}
