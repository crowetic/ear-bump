import FollowPublisher from './FollowPublisher';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../state/store';
import { setPreload } from '../state/features/globalSlice';
import { useId, useRef, useState, type RefObject } from 'react';
import { BsRepeat, BsRepeat1, BsShuffle, BsMusicNoteList } from 'react-icons/bs';
import EmptyState from './EmptyState';
import usePlayer from '../hooks/usePlayer';

interface QueuePanel {
  open: boolean;
  setOpen: (open: boolean) => void;
  trigger: RefObject<HTMLButtonElement>;
}

const PlayerControls = ({ panel }: { panel?: QueuePanel }) => {
  const { shuffle, repeat, setShuffle, setRepeat, queue, currentSong, startTrack, changeQueue } = usePlayer();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { open: queueOpen, setOpen: setQueueOpen, trigger: queueTrigger } = panel ?? { open, setOpen, trigger };
  const closeQueue = () => {
    setQueueOpen(false);
    queueTrigger.current?.focus();
  };
  const dispatch = useDispatch();
  const preload = useSelector((state: RootState) => state.global.preload);
  const queueId = useId();
  const publisher = queue.find(song => song.id === currentSong)?.name;
  const RepeatIcon = repeat === 'one' ? BsRepeat1 : BsRepeat;

  return (
    <div className="flex shrink-0 items-center gap-x-1 lg:gap-x-2">
      <button type="button" aria-label="Shuffle" aria-pressed={shuffle}
        title={shuffle ? 'Turn shuffle off' : 'Turn shuffle on'}
        onClick={() => setShuffle(!shuffle)}
        className={`p-1 lg:p-2 transition-colors hover:text-emerald-400 ${shuffle ? 'text-emerald-500' : 'text-neutral-300'}`}>
        <BsShuffle size={20} />
      </button>
      <button type="button" aria-label={`Repeat: ${repeat}`} aria-pressed={repeat !== 'off'}
        title={`Repeat: ${repeat}`} onClick={() => setRepeat(repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off')}
        className={`p-1 lg:p-2 transition-colors hover:text-emerald-400 ${repeat !== 'off' ? 'text-emerald-500' : 'text-neutral-300'}`}>
        <RepeatIcon size={20} />
      </button>
      <button ref={queueTrigger} type="button" aria-label="Queue" aria-expanded={queueOpen} aria-controls={queueId}
        title="Queue" onClick={() => setQueueOpen(!queueOpen)}
        className={`p-1 lg:p-2 transition-colors hover:text-emerald-400 ${queueOpen ? 'text-emerald-500' : 'text-neutral-300'}`}>
        <BsMusicNoteList size={20} />
      </button>
      {queueOpen && (
        <section onKeyDown={event => { if (!panel && event.key === 'Escape') closeQueue(); }} id={queueId} aria-label="Playback queue"
          className="absolute bottom-full right-0 z-50 mb-2 max-h-[60vh] w-80 max-w-full overflow-y-auto rounded-lg border border-neutral-700 bg-neutral-900 p-4 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-white">Queue ({queue.length})</h2>
            <button type="button" aria-label="Close queue" onClick={closeQueue} className="text-neutral-300 hover:text-white">✕</button>
          </div>
          {publisher && <FollowPublisher name={publisher} />}
          <label className="mb-2 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={preload} onChange={event => dispatch(setPreload(event.target.checked))} />
            Prepare next two tracks on QDN
          </label>
          <button type="button" disabled={queue.length < 2} className="mb-3 text-sm text-emerald-400 disabled:opacity-50"
            onClick={() => changeQueue({ kind: 'clear' })}>Clear except current</button>
          {queue.length === 0 && <EmptyState title="Your queue is empty" description="Play a song to start listening." />}
          <ol>
            {queue.map((song, index) => (
              <li key={`${song.id}-${index}`} className="flex items-center rounded-lg odd:bg-neutral-800/30">
                <button type="button" onClick={() => startTrack(song)} aria-current={song.id === currentSong ? 'true' : undefined}
                  className={`min-w-0 flex-1 rounded-md p-2 text-left hover:bg-neutral-700/50 ${song.id === currentSong ? 'bg-neutral-800 text-emerald-500' : 'text-white'}`}>
                  <span className="block truncate text-sm font-medium">{index + 1}. {song.title}</span>
                  <span className="block truncate text-xs text-neutral-400">{song.author}</span>
                </button>
                <button type="button" aria-label={`Move ${song.title} up`} disabled={!index} className="p-2 disabled:opacity-30"
                  onClick={() => changeQueue({ kind: 'up', id: song.id })}>↑</button>
                <button type="button" aria-label={`Move ${song.title} down`} disabled={index === queue.length - 1} className="p-2 disabled:opacity-30"
                  onClick={() => changeQueue({ kind: 'down', id: song.id })}>↓</button>
                <button type="button" aria-label={`Remove ${song.title}`} disabled={song.id === currentSong} className="p-2 disabled:opacity-30"
                  onClick={() => changeQueue({ kind: 'remove', id: song.id })}>×</button>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
};

export default PlayerControls;
