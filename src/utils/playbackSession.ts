import type { Song } from '../types';
import type { RepeatMode } from '../state/features/globalSlice';

export interface PlaybackSnapshot {
  songs: Song[];
  id: string;
  position: number;
  repeat: RepeatMode;
  originalOrder?: string[];
  preload: boolean;
}

// Persist only public audio locators and display fields, never stale readiness,
// transport URLs, cover bytes or publisher metadata inferred by the catalog.
export function compactSong({ id, name, title, author, artist, album }: Song): Song {
  return { id, name, title, author: author || '', artist, album, service: 'AUDIO' };
}

export function validSnapshot(value: PlaybackSnapshot | null): value is PlaybackSnapshot {
  if (!value || !Array.isArray(value.songs) || !value.songs.length ||
      typeof value.preload !== 'boolean' || !['off', 'one', 'all'].includes(value.repeat) ||
      !Number.isFinite(value.position) || value.position < 0) return false;
  if (!value.songs.every(item => item?.service === 'AUDIO' &&
      typeof item.name === 'string' && item.name.trim() && typeof item.id === 'string' && item.id.trim() &&
      typeof item.title === 'string' && typeof item.author === 'string' &&
      (item.artist === undefined || typeof item.artist === 'string') &&
      (item.album === undefined || typeof item.album === 'string'))) return false;
  const ids = new Set(value.songs.map(item => item.id));
  if (!ids.has(value.id) || ids.size !== value.songs.length) return false;
  const order = value.originalOrder;
  return order === undefined || (Array.isArray(order) && order.length === ids.size &&
    new Set(order).size === ids.size && order.every(id => ids.has(id)));
}
