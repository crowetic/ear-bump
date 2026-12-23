import { coverKey } from '../utils/coverKey';
import { toast } from 'react-hot-toast';
import { useEffect, useRef, useState } from "react";
import { useSelector, useStore } from "react-redux";
import { BsPauseFill, BsPlayFill } from "react-icons/bs";
import { HiSpeakerWave, HiSpeakerXMark } from "react-icons/hi2";
import { AiFillStepBackward, AiFillStepForward } from "react-icons/ai";
import { createPortal } from 'react-dom';
import { ExpandPlayer } from './NowPlaying';
import { formatDuration } from '../utils/songMetadata';
import PlayerControls from "./PlayerControls";
import Slider from "./Slider";
import { Song } from "../types";
import usePlayer from "../hooks/usePlayer";
import LikeButton from "./LikeButton";
import { RootState } from "../state/store";
import { AddToPlaylistButton } from "./AddToPlayistButton";

interface PlayerContentProps {
  song: Song;
  songUrl: string;
  target: HTMLDivElement | null;
  onFailure: () => void;
}

const PlayerContent: React.FC<PlayerContentProps> = ({ song, songUrl, onFailure, target }) => {
  const {
    isPlaying, volume, playNext, playPrevious,
    setIsPlaying, setPosition, setVolume, playbackRequest, recordPlayback
  } = usePlayer();
  const artwork = useSelector((state: RootState) => state.global.imageCoverHash[coverKey(song.name, song.id)]);
  const position = useSelector((state: RootState) => state.global.position);
  const store = useStore<RootState>();
  const audio = useRef<HTMLAudioElement>(null);
  const initialPosition = useRef(position);
  const [duration, setDuration] = useState(0);
  const Icon = isPlaying ? BsPauseFill : BsPlayFill;
  const VolumeIcon = volume === 0 ? HiSpeakerXMark : HiSpeakerWave;
  const active = () => store.getState().global.playbackRequest === playbackRequest;

  useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    const element = audio.current;
    if (!element) return;
    // A READY node can still stall while serving audio. A rejected autoplay
    // request, however, just needs a user gesture and must not time out.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cancel = () => { clearTimeout(timer); timer = undefined; };
    const watch = () => {
      if (timer || element.paused) return;
      timer = setTimeout(() => {
        if (store.getState().global.playbackRequest !== playbackRequest) return;
        setIsPlaying(false);
        onFailure();
      }, 45000);
    };
    element.addEventListener('play', watch);
    element.addEventListener('waiting', watch);
    element.addEventListener('playing', cancel);
    element.addEventListener('pause', cancel);
    element.addEventListener('error', cancel);
    void element.play().catch(cancel);
    return () => {
      cancel();
      element.removeEventListener('play', watch);
      element.removeEventListener('waiting', watch);
      element.removeEventListener('playing', cancel);
      element.removeEventListener('pause', cancel);
      element.removeEventListener('error', cancel);
      element.pause();
      element.removeAttribute('src');
      element.load();
    };
  }, [onFailure, playbackRequest, setIsPlaying, store]);

  useEffect(() => {
    const session = navigator.mediaSession;
    if (!session) return;
    if (typeof MediaMetadata !== 'undefined') {
      session.metadata = new MediaMetadata({ title: song.title, artist: song.artist || song.author, album: song.album,
        artwork: artwork?.startsWith('data:image/') ? [{ src: artwork }] : [] });
    }
    const actions: [MediaSessionAction, () => void][] = [
      ['play', () => { void audio.current?.play().catch(() => undefined); }],
      ['pause', () => audio.current?.pause()],
      ['nexttrack', () => playNext()],
      ['previoustrack', playPrevious]
    ];
    const supported: MediaSessionAction[] = [];
    for (const [name, handler] of actions) {
      try {
        session.setActionHandler(name, handler);
        supported.push(name);
      } catch { /* Embedded hosts may support only a subset of actions. */ }
    }
    return () => {
      for (const name of supported) session.setActionHandler(name, null);
      session.metadata = null;
    };
  }, [song, playNext, playPrevious, artwork]);

  const handlePlay = () => {
    if (isPlaying) audio.current?.pause();
    else void audio.current?.play().catch(() => undefined);
  };
  const toggleMute = () => setVolume(volume === 0 ? 1 : 0);
  const handleProgressChange = (value: number) => {
    if (!audio.current || !duration) return;
    const element = audio.current;
    const time = value * duration;
    if (!Array.from({ length: element.seekable.length }, (_, index) => index)
      .some(index => element.seekable.start(index) <= time && time <= element.seekable.end(index))) {
      toast('This stream cannot seek to that point yet.');
      return;
    }
    element.currentTime = time;
    setPosition(element.currentTime);
  };

  const transport = (
    <div className="flex items-center justify-center gap-3">
      <button type="button" onClick={playPrevious} aria-label="Previous track" className="text-neutral-300 transition-colors hover:text-white"><AiFillStepBackward size={20} /></button>
      <button type="button" onClick={handlePlay} aria-label={isPlaying ? 'Pause' : 'Play'}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg transition-colors hover:bg-emerald-400 active:bg-emerald-600"><Icon size={20} /></button>
      <button type="button" onClick={() => playNext()} aria-label="Next track" className="text-neutral-300 transition-colors hover:text-white"><AiFillStepForward size={20} /></button>
    </div>
  );

  return (
    <div className="relative grid h-full grid-cols-[minmax(0,1fr)_auto] gap-1 md:grid-cols-3 md:gap-4">
      <audio ref={audio} src={songUrl}
        onLoadedMetadata={({ currentTarget }) => {
          if (!Number.isFinite(currentTarget.duration)) return;
          setDuration(currentTarget.duration);
          if (initialPosition.current > 0 && initialPosition.current < currentTarget.duration) {
            if (currentTarget.seekable.length && currentTarget.seekable.end(currentTarget.seekable.length - 1) >= initialPosition.current) {
              currentTarget.currentTime = initialPosition.current;
            } else {
              setPosition(0);
              toast('This stream cannot seek yet. Playing from the beginning.');
            }
          }
        }}
        onPlaying={() => {
          if (!active()) return;
          setIsPlaying(true);
          recordPlayback(song);
        }}
        onPause={({ currentTarget }) => {
          if (!active()) return;
          setPosition(currentTarget.ended ? 0 : currentTarget.currentTime);
          setIsPlaying(false);
        }}
        onTimeUpdate={({ currentTarget }) => {
          if (active() && Math.abs(currentTarget.currentTime - position) >= 0.5) setPosition(currentTarget.currentTime);
        }}
        onEnded={() => {
          if (!active()) return;
          setIsPlaying(false);
          setPosition(0);
          playNext(true);
        }}
        onError={() => {
          if (!active()) return;
          setIsPlaying(false);
          onFailure();
        }} />
      <div className="flex min-w-0 items-center gap-1 lg:gap-3">
        <ExpandPlayer song={song} ready />
        <div className="shrink-0"><AddToPlaylistButton song={song} /></div>
        <LikeButton songId={song.id} name={song.name} service={song.service} songData={song} />
      </div>
      <div className="flex items-center gap-1 md:hidden">
        <button type="button" aria-label="Next track" onClick={() => playNext()} className="p-1"><AiFillStepForward size={20} /></button>
        <button type="button" onClick={handlePlay} aria-label={isPlaying ? 'Pause' : 'Play'}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-white hover:bg-emerald-400 active:bg-emerald-600"><Icon size={20} /></button>
      </div>
      {target && createPortal(<>
        <input type="range" min={0} max={duration || 1} step={1} disabled={!duration}
          className="block h-9 w-full cursor-pointer accent-emerald-400" aria-label="Seek track"
          aria-valuetext={duration ? `${formatDuration(position)} of ${formatDuration(duration)}` : 'Duration unknown'}
          value={Math.min(position, duration)} onChange={event => handleProgressChange(event.target.valueAsNumber / duration)} />
        <div className="mb-3 flex justify-between text-xs tabular-nums text-neutral-300">
          <span>{formatDuration(position)}</span><span>{duration ? formatDuration(duration) : '–:––'}</span>
        </div>
        <div className="[&_button]:h-12 [&_button]:w-12 [&_button]:rounded-full [&_button]:grid [&_button]:place-items-center [&_button:nth-child(2)]:h-16 [&_button:nth-child(2)]:w-16 [&_svg]:h-7 [&_svg]:w-7">
          {transport}
        </div>
      </>, target)}
      <div className="hidden min-w-0 flex-col items-center justify-center md:flex">
        {transport}
        <Slider label="Track progress" step={0.001}
          value={duration ? Math.min(1, position / duration) : 0}
          onChange={handleProgressChange} styles={{ height: '16px', maxWidth: '300px', cursor: 'pointer' }} />
      </div>
      <div className="hidden min-w-0 items-center justify-end gap-2 md:flex">
        <PlayerControls />
        <button type="button" onClick={toggleMute} aria-label={volume === 0 ? 'Unmute' : 'Mute'} className="text-neutral-300 transition-colors hover:text-white"><VolumeIcon size={20} /></button>
        <div className="w-20 shrink-0 lg:w-28"><Slider value={volume} onChange={setVolume} /></div>
      </div>
    </div>
  );
};

export default PlayerContent;
