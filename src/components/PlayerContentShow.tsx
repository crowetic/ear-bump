import { FaUndoAlt } from 'react-icons/fa';
import { AiFillStepForward } from 'react-icons/ai';
import type { Song } from '../types';
import type { AudioState } from '../utils/audioRetrieval';
import usePlayer from '../hooks/usePlayer';
import PlayerControls from './PlayerControls';

interface Props {
  song: Song;
  state: AudioState;
  retry: () => void;
}

export const PlayerContentShow = ({ song, state, retry }: Props) => {
  const { playNext } = usePlayer();
  return (
    <div className="relative flex h-full items-center gap-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{song.title}</p>
        <p role="status" className="text-xs text-neutral-300">
          {state.failed ? 'Audio unavailable' : `Loading ${state.percent}%`}
        </p>
      </div>
      <button type="button" aria-label="Retry audio download" title="Retry" onClick={retry} className="p-2 hover:text-emerald-400"><FaUndoAlt /></button>
      <button type="button" aria-label="Next track" onClick={() => playNext()} className="p-2 hover:text-emerald-400"><AiFillStepForward size={20} /></button>
      <PlayerControls />
    </div>
  );
};
