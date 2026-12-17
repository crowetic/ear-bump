import type { Song } from '../types';
import type { RepeatMode } from '../state/features/globalSlice';

// A session owns its order. Never mutate a playlist or the user's liked songs.
export function shuffleQueue(queue: Song[], current: string, random = Math.random) {
  const first = queue.find(song => song.id === current);
  const rest = queue.filter(song => song.id !== current);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return first ? [first, ...rest] : rest;
}

export function restoreOrder(queue: Song[], order: string[]) {
  const ranks = new Map(order.map((id, i) => [id, i]));
  return [...queue].sort((a, b) => (ranks.get(a.id) ?? Infinity) - (ranks.get(b.id) ?? Infinity));
}

export function adjacent(queue: Song[], current: string | null, repeat: RepeatMode, direction: 1 | -1) {
  const index = queue.findIndex(song => song.id === current);
  if (index < 0) return;
  const next = index + direction;
  return queue[next] ?? (repeat === 'off' ? undefined : queue[(next + queue.length) % queue.length]);
}

export function upcoming(queue: Song[], current: string | null, repeat: RepeatMode) {
  const index = queue.findIndex(song => song.id === current);
  if (index < 0 || repeat === 'one') return [];
  const next = queue.slice(index + 1, index + 3);
  if (repeat === 'all') next.push(...queue.slice(0, Math.min(index, 2 - next.length)));
  return next;
}

export type QueueEdit = { kind: 'next' | 'append'; song: Song } | { kind: 'clear' }
  | { kind: 'up' | 'down' | 'remove'; id: string };

export function editQueue(queue: Song[], current: string, edit: QueueEdit) {
  if (edit.kind === 'clear') return queue.filter(song => song.id === current);
  if ('song' in edit) {
    if (edit.song.id === current) return queue;
    const result = queue.filter(song => song.id !== edit.song.id);
    const at = edit.kind === 'next' ? result.findIndex(song => song.id === current) + 1 : result.length;
    result.splice(at, 0, edit.song);
    return result;
  }
  const from = queue.findIndex(song => song.id === edit.id);
  if (from < 0) return queue;
  if (edit.kind === 'remove') return edit.id === current ? queue : queue.filter(song => song.id !== edit.id);
  const to = from + (edit.kind === 'up' ? -1 : 1);
  if (!queue[to]) return queue;
  const result = [...queue];
  [result[from], result[to]] = [result[to], result[from]];
  return result;
}
