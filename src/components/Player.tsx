import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../state/store';
import type { Song } from '../types';
import { AudioState, prepareAudio, watchAudio } from '../utils/audioRetrieval';
import { upcoming } from '../utils/playbackQueue';
import { resourcePath } from '../utils/songResources';
import { NowPlaying } from './NowPlaying';
import PlayerContent from './PlayerContent';
import { PlayerContentShow } from './PlayerContentShow';
import PlaybackSession from './PlaybackSession';

const ActiveTrack = ({ song, target }: { song: Song; target: HTMLDivElement | null }) => {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<AudioState>({ percent: 0, ready: song.status?.status === 'READY' });

  const fail = useCallback(() => setState({ percent: 0, failed: true }), []);

  useEffect(() => {
    if (!attempt && song.status?.status === 'READY') return;
    return watchAudio(song, setState);
  }, [attempt, song]);

  return (
    <div className="relative z-40 shrink-0 h-[80px] w-full border-t border-neutral-700/50 bg-neutral-900/95 px-2 py-2 backdrop-blur-md sm:px-4">
      {state.ready ? (
        <PlayerContent target={target} song={song} songUrl={resourcePath('AUDIO', song.name, song.id)}
          onFailure={fail} />
      ) : <PlayerContentShow target={target} song={song} state={state} retry={() => {
        setState({ percent: 0 });
        setAttempt(value => value + 1);
      }} />}
    </div>
  );
};

const Player = () => {
  const current = useSelector((state: RootState) => state.global.currentSong);
  const queue = useSelector((state: RootState) => state.global.nowPlayingPlaylist);
  const repeat = useSelector((state: RootState) => state.global.repeat);
  const playing = useSelector((state: RootState) => state.global.isPlaying);
  const request = useSelector((state: RootState) => state.global.playbackRequest);
  const preload = useSelector((state: RootState) => state.global.preload);
  const prepared = useRef(new Set<string>());
  const song = queue.find(item => item.id === current);

  useEffect(() => {
    if (!playing || !preload) return;
    const next = upcoming(queue, current, repeat).filter(item => item.status?.status !== 'READY');
    const keys = next.map(item => JSON.stringify([item.name, item.id]));
    const timers = next.map((item, i) => setTimeout(() => {
      if (prepared.current.has(keys[i])) return;
      prepared.current.add(keys[i]);
      void prepareAudio(item);
    }, 2000 + i * 3000));
    prepared.current = new Set(keys.filter(key => prepared.current.has(key)));
    return () => timers.forEach(clearTimeout);
  }, [playing, preload, current, queue, repeat]);

  return <>
    <PlaybackSession />
    {song && <NowPlaying song={song}>
      {target => <ActiveTrack key={request} song={song} target={target} />}
    </NowPlaying>}
  </>;
};

export default Player;
