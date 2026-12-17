import useSound from "use-sound";
import { useEffect, useState } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { BsPauseFill, BsPlayFill } from "react-icons/bs";
import { HiSpeakerWave, HiSpeakerXMark } from "react-icons/hi2";
import { AiFillStepBackward, AiFillStepForward } from "react-icons/ai";
import MediaItem from "./MediaItem";
import PlayerControls from "./PlayerControls";
import Slider from "./Slider";
import { Song } from "../types";
import usePlayer from "../hooks/usePlayer";
import LikeButton from "./LikeButton";
import { upsertNowPlayingPlaylist } from "../state/features/globalSlice";
import { RootState } from "../state/store";
import { AddToPlaylistButton } from "./AddToPlayistButton";

interface PlayerContentProps {
  song: Song;
  songUrl: string;
}

const PlayerContent: React.FC<PlayerContentProps> = ({ song, songUrl }) => {
  const {
    isPlaying, position, volume, playNext, playPrevious,
    setIsPlaying, setPosition, setVolume, playbackRequest, recordPlayback
  } = usePlayer();
  const dispatch = useDispatch();
  const store = useStore<RootState>();
  const [isLoaded, setIsLoaded] = useState(false);
  const accountStorageReady = useSelector((state: RootState) => state.global.accountStorageReady);
  const Icon = isPlaying ? BsPauseFill : BsPlayFill;
  const VolumeIcon = volume === 0 ? HiSpeakerXMark : HiSpeakerWave;

  const [play, { pause, sound }] = useSound(songUrl, {
    volume,
    onplay: () => {
      if (store.getState().global.currentSong !== song.id) return;
      recordPlayback(song);
      setIsLoaded(true);
      setIsPlaying(true);
    },
    onend: () => {
      if (store.getState().global.currentSong !== song.id) return;
      setIsPlaying(false);
      playNext(true);
    },
    onpause: () => {
      if (store.getState().global.currentSong === song.id) setIsPlaying(false);
    },
    format: ['mp3', 'wav', 'ogg']
  });

  useEffect(() => {
    if (!sound) return;
    sound.stop();
    sound.seek(store.getState().global.position);
    sound.play();
  }, [sound, store, playbackRequest]);

  useEffect(() => () => { sound?.unload(); }, [sound]);

  useEffect(() => {
    if (isPlaying && accountStorageReady) recordPlayback(song);
  }, [accountStorageReady, isPlaying, recordPlayback, song]);

  const handlePlay = () => {
    if (isPlaying) pause();
    else play();
  };

  const toggleMute = () => setVolume(volume === 0 ? 1 : 0);

  const handleProgressChange = (value: number) => {
    if (!sound) return;
    const nextPosition = value * sound.duration();
    sound.seek(nextPosition);
    setPosition(nextPosition);
  };

  useEffect(() => {
    if (!sound) return;
    const interval = setInterval(() => {
      const nextPosition = sound.seek();
      if (typeof nextPosition === 'number' && Number.isFinite(nextPosition)) {
        setPosition(nextPosition);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [sound, setPosition]);

  useEffect(() => {
    dispatch(upsertNowPlayingPlaylist([song]));
  }, [dispatch, song]);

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
      <div className="flex min-w-0 items-center gap-1 lg:gap-3">
        <div className="min-w-0 flex-1"><MediaItem showMetadata={false} data={song} /></div>
        <div className="shrink-0"><AddToPlaylistButton song={song} /></div>
        <LikeButton songId={song.id} name={song.name} service={song.service} songData={song} />
      </div>
      <div className="flex items-center gap-1 md:hidden">
        <PlayerControls />
        <button type="button" onClick={handlePlay} aria-label={isPlaying ? 'Pause' : 'Play'}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-white hover:bg-emerald-400 active:bg-emerald-600"><Icon size={20} /></button>
      </div>
      <div className="hidden min-w-0 flex-col items-center justify-center md:flex">
        {!isLoaded ? <div role="status" aria-label="Loading audio" className="h-9 w-28 animate-pulse rounded-full bg-neutral-700" /> : transport}
        <Slider label="Track progress" step={0.001}
          value={sound?.duration() ? Math.min(1, position / sound.duration()) : 0}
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
