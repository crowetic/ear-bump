import { FaUndoAlt } from 'react-icons/fa';
import { AiFillStepForward } from 'react-icons/ai';
import type { Song } from '../types';
import type { AudioState } from '../utils/audioRetrieval';
import usePlayer from '../hooks/usePlayer';
import { createPortal } from 'react-dom';
import { ExpandPlayer } from './NowPlaying';
import PlayerControls from './PlayerControls';

interface Props {
  song: Song;
  state: AudioState;
  retry: () => void;
  target: HTMLDivElement | null;
}

export const PlayerContentShow = ({ song, state, retry, target }: Props) => {
  const { playNext } = usePlayer();
  const actions = <>
    <button type="button" aria-label="Retry audio download" title="Retry" onClick={retry} className="p-2 hover:text-emerald-400"><FaUndoAlt /></button>
    <button type="button" aria-label="Next track" onClick={() => playNext()} className="p-2 hover:text-emerald-400"><AiFillStepForward size={20} /></button>
  </>;
  const status = <p role="status" className="text-xs text-neutral-300">
    {state.failed ? 'Audio unavailable' : `Loading ${state.percent}%`}
  </p>;
  return <div className="relative flex h-full items-center gap-2">
    <ExpandPlayer song={song} ready={false} />
    {status}
    {actions}
    <div className="hidden md:block"><PlayerControls /></div>
    {target && createPortal(<div className="flex items-center justify-center gap-4">{status}{actions}</div>, target)}
  </div>;
};
