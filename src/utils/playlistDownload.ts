import type { Song } from '../types';
import { watchAudio } from './audioRetrieval';

export function uniqueAudio(songs: Song[]) {
  const tracks = new Map<string, Song>();
  for (const song of songs) {
    if (typeof song.name !== 'string' || !song.name || typeof song.id !== 'string' || !song.id || (song.service && song.service !== 'AUDIO')) continue;
    tracks.set(JSON.stringify([song.name.toLowerCase(), song.id]), song);
  }
  return [...tracks.values()];
}

export interface DownloadProgress {
  total: number;
  ready: number;
  failed: Song[];
}

// Two independent slots, each with the same deadline and retry policy as playback.
export async function downloadPlaylist(songs: Song[], signal: AbortSignal,
  progress: (state: DownloadProgress) => void, watch = watchAudio) {
  const tracks = uniqueAudio(songs);
  let index = 0;
  let ready = 0;
  const failed: Song[] = [];
  const run = async () => {
    while (!signal.aborted && index < tracks.length) {
      const track = tracks[index++];
      let stop: () => void = () => undefined;
      let abort: () => void = () => undefined;
      const success = await new Promise<boolean>(resolve => {
        abort = () => resolve(false);
        signal.addEventListener('abort', abort, { once: true });
        stop = watch(track, state => {
          if (state.ready || state.failed) resolve(Boolean(state.ready));
        });
      });
      stop();
      signal.removeEventListener('abort', abort);
      if (signal.aborted) return;
      if (success) ready++;
      else failed.push(track);
      progress({ total: tracks.length, ready, failed: [...failed] });
    }
  };
  await Promise.all([run(), run()]);
}
