import type { PlayList } from '../state/features/globalSlice';
import { normalizeName } from './songMetadata';

const prefix = 'earbump_playlist_';
type Locator = Pick<PlayList, 'id' | 'user' | 'name'>;
export const publisher = (playlist: Locator) => playlist.user || playlist.name || '';
export const playlistKey = (playlist: Locator) => JSON.stringify([normalizeName(publisher(playlist)), playlist.id]);

interface PlaylistResource {
  name: string;
  identifier: string;
  metadata?: { title?: string; description?: string; tags?: string[] };
  created?: number;
  updated?: number;
}

function summary(resource: PlaylistResource): PlayList | undefined {
  if (typeof resource?.name !== 'string' || !resource.name.trim() ||
      typeof resource.identifier !== 'string' || !resource.identifier.startsWith(prefix)) return;
  const { metadata, identifier, name } = resource;
  return {
    id: identifier, user: name,
    title: typeof metadata?.title === 'string' && metadata.title.trim() ? metadata.title : identifier,
    description: typeof metadata?.description === 'string' ? metadata.description : '',
    tags: Array.isArray(metadata?.tags) ? (metadata?.tags || []).filter(tag => typeof tag === 'string') : [],
    created: resource.created || 0, updated: resource.updated || 0, songs: [], image: null
  };
}

// Offsets count raw QDN rows. Some nodes return fewer rows than requested.
export async function scanPlaylists(signal: AbortSignal, publish: (page: PlayList[]) => void) {
  const seen = new Set<string>();
  for (let offset = 0; ; ) {
    const params = new URLSearchParams({ mode: 'ALL', service: 'PLAYLIST', identifier: prefix,
      prefix: 'true', limit: '100', offset: String(offset), includemetadata: 'true',
      reverse: 'true', excludeblocked: 'true' });
    const response = await fetch(`/arbitrary/resources/search?${params}`, { signal });
    if (!response.ok) throw new Error('Playlist search unavailable');
    const rows = await response.json();
    signal.throwIfAborted();
    if (!Array.isArray(rows)) throw new Error('Invalid playlist search response');
    if (!rows.length) return;
    const page: PlayList[] = [];
    for (const row of rows) {
      const item = summary(row);
      if (!item || seen.has(playlistKey(item))) continue;
      seen.add(playlistKey(item));
      page.push(item);
    }
    if (!page.length) throw new Error('Playlist scan stopped making progress');
    publish(page);
    offset += rows.length;
  }
}

export function searchPlaylists(discovered: PlayList[], cached: PlayList[], query: string) {
  const results = new Map(discovered.map(item => [playlistKey(item), item]));
  for (const item of cached) {
    if (!publisher(item) || !item.id) continue;
    const key = playlistKey(item);
    const row = results.get(key);
    const newer = row && (row.updated || row.created) > (item.updated || item.created || 0);
    results.set(key, {
      ...item, title: newer && row.title !== row.id ? row.title : item.title || row?.title || item.id,
      description: (newer && row.description) || item.description || row?.description || '',
      tags: newer && row.tags?.length ? row.tags : item.tags?.length ? item.tags : row?.tags
    });
  }
  const needle = normalizeName(query);
  return [...results.values()].filter(item => normalizeName([
    item.title, item.description, publisher(item), item.id, ...(Array.isArray(item.tags) ? item.tags : [])
  ].join(' ')).includes(needle));
}

export function shufflePlaylists(rows: PlayList[], random = Math.random) {
  const order = [...rows];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

// Direct links already provide the full locator. A preliminary metadata search
// can miss a valid resource, especially while the node's search index catches up.
export async function fetchPlaylist(name: string, id: string, row?: PlayList): Promise<PlayList> {
  if (!name || !id.startsWith(prefix) || /[/?#\\]/.test(name + id)) throw new Error('Invalid playlist link');
  const response = await qortalRequest({ action: 'FETCH_QDN_RESOURCE', service: 'PLAYLIST', name, identifier: id });
  const data = typeof response === 'string' ? JSON.parse(response) : response;
  if (data?.error || !Array.isArray(data?.songs)) throw new Error('Invalid playlist');
  const songs: PlayList['songs'] = [];
  for (const track of data.songs) {
    const identifier = track?.identifier || track?.id;
    if (typeof track?.name !== 'string' || !track.name.trim() || typeof identifier !== 'string' || !identifier ||
        (track.service && track.service !== 'AUDIO') || /[/?#\\]/.test(track.name + identifier)) continue;
    const text = (value: unknown) => typeof value === 'string' ? value : '';
    const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
    songs.push({
      name: track.name, identifier, service: 'AUDIO', title: text(track.title) || identifier,
      author: text(track.author), artist: text(track.artist), album: text(track.album),
      duration: number(track.duration), genre: text(track.genre), mood: text(track.mood), bpm: number(track.bpm),
      trackNumber: number(track.trackNumber), discNumber: number(track.discNumber),
      releaseDate: text(track.releaseDate), explicit: typeof track.explicit === 'boolean' ? track.explicit : undefined,
      tags: Array.isArray(track.tags) ? track.tags.filter((tag: unknown) => typeof tag === 'string') : [],
      description: text(track.description), metadataDescription: text(track.metadataDescription),
      audio: { name: track.name, identifier, service: 'AUDIO', bytes: number(track.audio?.bytes) },
      coverArt: { name: track.name, identifier, service: 'THUMBNAIL' }
    });
  }
  return {
    ...row, user: name, id, songs, created: row?.created || 0, updated: row?.updated || 0,
    title: typeof data.title === 'string' && data.title.trim() ? data.title : row?.title || id,
    description: typeof data.description === 'string' ? data.description : row?.description || '',
    image: typeof data.image === 'string' && /^data:image\/(webp|jpeg|png|gif);base64,/i.test(data.image) ? data.image : null
  };
}
