import { trackKey } from '../utils/radio';
import { playlistKey } from '../utils/playlistSearch';
import { useMemo } from 'react';
import useCategorySongs from './useCategorySongs';
import { applyLegacyGenres, songWithoutLegacyMetadata } from '../utils/legacyGenres';
import useLegacyGenres from './useLegacyGenres';
import { createSelector } from '@reduxjs/toolkit';
import { useSelector } from 'react-redux';
import type { RootState } from '../state/store';
import type { Song } from '../types';

export const selectPlaylists = createSelector(
  [
    (state: RootState) => state.global.playlists,
    (state: RootState) => state.global.myPlaylists,
    (state: RootState) => state.global.favoritesPlaylist,
    (state: RootState) => state.global.playlistHash
  ],
  (published, owned, liked, hash) => {
    const playlists = new Map([...published, ...owned, ...(liked || []), ...Object.values(hash)].map((playlist) => [playlistKey(playlist), playlist]));
    return [...playlists.values()];
  }
);

export const selectSongCatalog = createSelector(
  [
    selectPlaylists,
    (state: RootState) => state.global.songListRecent,
    (state: RootState) => state.global.songListLibrary,
    (state: RootState) => state.global.songListQueried,
    (state: RootState) => state.global.favoriteList,
    (state: RootState) => state.global.nowPlayingPlaylist,
    (state: RootState) => state.global.recentlyPlayed
  ],
  (playlists, recent, library, queried, liked, queue, history): Song[] => {
    const songs = new Map<string, Song>();
    const references = playlists.flatMap((playlist) => (playlist.songs || []).map((song) => ({
      ...song, id: song.identifier, author: song.author || song.artist || ''
    })));
    for (const song of [...references, ...history, ...recent, ...library, ...queried, ...liked, ...queue]) {
      // Sparse playlist references must not erase richer QDN metadata.
      const populated = Object.fromEntries(Object.entries(songWithoutLegacyMetadata(song)).filter(([, value]) => value !== undefined && value !== ''));
      const key = trackKey(song);
      songs.set(key, { ...songs.get(key), ...populated, service: song.service || 'AUDIO' } as Song);
    }
    return [...songs.values()];
  }
);

const useSongCatalog = () => {
  const loaded = useSelector(selectSongCatalog);
  const catalog = useCategorySongs(false);
  const legacy = useLegacyGenres();
  return useMemo(() => {
    const songs = new Map<string, Song>();
    for (const song of [...loaded, ...catalog.songs]) {
      const populated = Object.fromEntries(Object.entries(songWithoutLegacyMetadata(song)).filter(([, value]) => value !== undefined && value !== ''));
      const key = trackKey(song);
      songs.set(key, { ...songs.get(key), ...populated } as Song);
    }
    return [...songs.values()].map((song) => applyLegacyGenres(song, legacy.index));
  }, [loaded, catalog.songs, legacy.index]);
};
export default useSongCatalog;
