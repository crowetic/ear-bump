import { coverKey } from '../utils/coverKey';
import { useCallback } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
import {
  RepeatMode, setIsPlaying, setPlaybackPosition,
  setRepeat, replaceQueue, setVolumePlayer, startPlayback, restartPlayback, recordPlaybackHistory
} from '../state/features/globalSlice';
import { AppDispatch, RootState } from '../state/store';
import { Song } from '../types';
import { songWithoutLegacyMetadata } from '../utils/legacyGenres';
import { artistName } from '../utils/songMetadata';
import { adjacent, editQueue, QueueEdit, restoreOrder, shuffleQueue } from '../utils/playbackQueue';

// All playback commands use Redux; this hook owns no separate player state.
const usePlayer = () => {
  const dispatch = useDispatch<AppDispatch>();
  const store = useStore<RootState>();
  const currentSong = useSelector((state: RootState) => state.global.currentSong);
  const isPlaying = useSelector((state: RootState) => state.global.isPlaying);
  const volume = useSelector((state: RootState) => state.global.volume);
  const shuffle = useSelector((state: RootState) => state.global.originalOrder !== null);
  const repeat = useSelector((state: RootState) => state.global.repeat);
  const queue = useSelector((state: RootState) => state.global.nowPlayingPlaylist);
  const playbackRequest = useSelector((state: RootState) => state.global.playbackRequest);

  const startTrack = useCallback((song: Song, songs?: Song[]) => {
    const state = store.getState().global;
    if (!songs && state.nowPlayingPlaylist.some(item => item.id === song.id && item.name === song.name)) {
      dispatch(startPlayback({ id: song.id }));
      return;
    }
    const byId = new Map((songs ?? [song]).map(item => [item.id, item]));
    byId.set(song.id, song);
    const unique = [...byId.values()];
    dispatch(startPlayback({
      id: song.id,
      songs: state.originalOrder ? shuffleQueue(unique, song.id) : unique,
      originalOrder: state.originalOrder ? unique.map(item => item.id) : undefined
    }));
  }, [dispatch, store]);

  const changeQueue = useCallback((edit: QueueEdit) => {
    const { currentSong, nowPlayingPlaylist, originalOrder } = store.getState().global;
    if (!currentSong) return;
    const songs = editQueue(nowPlayingPlaylist, currentSong, edit);
    const order = originalOrder && edit.kind !== 'up' && edit.kind !== 'down'
      ? editQueue(restoreOrder(nowPlayingPlaylist, originalOrder), currentSong, edit).map(song => song.id)
      : originalOrder;
    dispatch(replaceQueue({ songs, originalOrder: order }));
  }, [dispatch, store]);

  const playAdjacent = useCallback((direction: 1 | -1, ended = false) => {
    const state = store.getState().global;
    if (ended && state.repeat === 'one' && state.currentSong) {
      dispatch(restartPlayback());
      return state.currentSong;
    }
    const next = adjacent(state.nowPlayingPlaylist, state.currentSong, state.repeat, direction);
    if (next) startTrack(next);
    return next?.id;
  }, [dispatch, startTrack, store]);

  const recordPlayback = useCallback((input: Song) => {
    const song = songWithoutLegacyMetadata(input);
    const { global, auth } = store.getState();
    if (!auth.user?.address || global.currentSong !== song.id || global.lastHistoryRequest === global.playbackRequest) return;
    dispatch(recordPlaybackHistory({
      address: auth.user.address, request: global.playbackRequest,
      entry: { id: song.id, songId: song.id, title: song.title, author: song.author,
        artist: artistName(song), album: song.album || '', name: song.name, service: song.service,
        genre: song.genre, mood: song.mood, bpm: song.bpm, releaseDate: song.releaseDate,
        explicit: song.explicit, tags: song.tags, description: song.description, metadataDescription: song.metadataDescription, language: song.language,
        notes: song.notes, source: song.source, audio: song.audio, coverArt: song.coverArt,
        duration: song.duration, trackNumber: song.trackNumber, discNumber: song.discNumber,
        playedAt: Date.now(), thumbnail: global.embeddedKeys.includes(coverKey(song.name, song.id)) ? undefined : global.imageCoverHash[coverKey(song.name, song.id)] }
    }));
  }, [dispatch, store]);

  const playNext = useCallback((ended = false) => playAdjacent(1, ended), [playAdjacent]);
  const playPrevious = useCallback(() => playAdjacent(-1), [playAdjacent]);
  const updateIsPlaying = useCallback((value: boolean) => dispatch(setIsPlaying(value)), [dispatch]);
  const setPosition = useCallback((value: number) => dispatch(setPlaybackPosition(value)), [dispatch]);
  const setVolume = useCallback((value: number) => dispatch(setVolumePlayer(value)), [dispatch]);
  const updateShuffle = useCallback((enabled: boolean) => {
    const { nowPlayingPlaylist: songs, originalOrder, currentSong } = store.getState().global;
    if (!currentSong) return;
    dispatch(replaceQueue(enabled
      ? { songs: shuffleQueue(songs, currentSong), originalOrder: songs.map(song => song.id) }
      : { songs: restoreOrder(songs, originalOrder ?? []), originalOrder: null }));
  }, [dispatch, store]);
  const updateRepeat = useCallback((value: RepeatMode) => dispatch(setRepeat(value)), [dispatch]);

  return {
    currentSong, isPlaying, volume, shuffle, repeat, queue, playbackRequest, recordPlayback,
    startTrack, changeQueue,
    playNext,
    playPrevious,
    setIsPlaying: updateIsPlaying,
    setPosition,
    setVolume,
    setShuffle: updateShuffle,
    setRepeat: updateRepeat
  };
};

export default usePlayer;
