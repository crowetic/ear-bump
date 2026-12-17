import useLegacyGenres from '../hooks/useLegacyGenres';
import { applyLegacyGenres, songWithoutLegacyMetadata } from '../utils/legacyGenres';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
import type { RootState } from '../state/store';
import { startPlayback, setPreload } from '../state/features/globalSlice';
import { readScopedStorage, updateScopedStorage } from '../utils/scopedStorage';
import { compactSong, PlaybackSnapshot, validSnapshot } from '../utils/playbackSession';

const key = 'playbackSession.v1';

const PlaybackSession = () => {
  const store = useStore<RootState>();
  const address = useSelector((state: RootState) => state.global.storageAddress);

  useEffect(() => {
    if (!address) return;
    let last = store.getState().global;
    let cachedQueue: typeof last.nowPlayingPlaylist | undefined;
    let compact: PlaybackSnapshot['songs'] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const save = () => {
      clearTimeout(timer);
      timer = undefined;
      const state = store.getState().global;
      if (state.storageAddress !== address || !state.currentSong || !state.accountStorageReady) return;
      if (state.nowPlayingPlaylist !== cachedQueue) {
        cachedQueue = state.nowPlayingPlaylist;
        compact = cachedQueue.map(song => compactSong(songWithoutLegacyMetadata(song)));
      }
      const snapshot: PlaybackSnapshot = {
        id: state.currentSong, position: state.position, songs: compact,
        repeat: state.repeat, originalOrder: state.originalOrder ?? undefined, preload: state.preload
      };
      void updateScopedStorage(key, address, () => snapshot).catch(() => undefined);
    };
    const unsubscribe = store.subscribe(() => {
      const previous = last;
      last = store.getState().global;
      if (!last.currentSong || last.storageAddress !== address || !last.accountStorageReady) return;
      if (previous.nowPlayingPlaylist !== last.nowPlayingPlaylist || previous.currentSong !== last.currentSong ||
          previous.repeat !== last.repeat || previous.preload !== last.preload ||
          previous.accountStorageReady !== last.accountStorageReady || (previous.isPlaying && !last.isPlaying)) save();
      else if (previous.position !== last.position && !timer) timer = setTimeout(save, 10000);
    });
    window.addEventListener('pagehide', save);
    return () => {
      unsubscribe();
      clearTimeout(timer);
      window.removeEventListener('pagehide', save);
    };
  }, [address, store]);
  return null;
};

export const ResumePlayback = () => {
  const address = useSelector((state: RootState) => state.global.storageAddress);
  const dispatch = useDispatch();
  const { index } = useLegacyGenres();
  const [saved, setSaved] = useState<{ owner: string; data: PlaybackSnapshot }>();
  useEffect(() => {
    if (!address) return;
    let active = true;
    void readScopedStorage<PlaybackSnapshot>(key, address).then(data => {
      if (active && validSnapshot(data)) setSaved({ owner: address, data });
    }).catch(() => undefined);
    return () => { active = false; };
  }, [address]);

  if (!saved || saved.owner !== address) return null;
  const { id, songs, position, repeat, originalOrder, preload } = saved.data;
  const track = songs.find(item => item.id === id);
  return <div className="mx-6 mt-4 flex items-center gap-3 rounded-xl bg-neutral-800 p-3">
    <button className="min-w-0 flex-1 text-left hover:text-emerald-400" type="button" onClick={() => {
      dispatch(setPreload(preload));
      dispatch(startPlayback({ id, songs: songs.map(song => applyLegacyGenres(compactSong(song), index)), position, repeat, originalOrder }));
    }}>
      <span className="block truncate font-semibold">Resume {track && (applyLegacyGenres(track, index).title || track.id)}</span>
      <span className="text-sm text-neutral-300">{Math.floor(position / 60)}:{String(Math.floor(position % 60)).padStart(2, '0')} · {songs.length} in queue</span>
    </button>
    <button type="button" aria-label="Forget saved queue" className="p-2" onClick={() => {
      setSaved(undefined);
      void updateScopedStorage(key, address, () => null).catch(() => undefined);
    }}>✕</button>
  </div>;
};

export default PlaybackSession;
