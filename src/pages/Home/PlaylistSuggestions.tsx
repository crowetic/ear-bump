import { useState } from 'react';
import { usePlaylistIndex } from '../../hooks/usePlaylistSearch';
import type { PlayList } from '../../state/features/globalSlice';
import { playlistKey, publisher, shufflePlaylists } from '../../utils/playlistSearch';
import { PlaylistStandalone } from '../Playlist/PlaylistStandalone';

const Suggestions = ({ rows }: { rows: PlayList[] }) => {
  const [order] = useState(() => shufflePlaylists(rows));
  const [step, setStep] = useState(0);
  const selected = order[step % order.length];
  const style = 'rounded-full bg-neutral-800 px-5 py-2 text-sm font-semibold hover:bg-neutral-700 disabled:opacity-40';
  return <>
    <div className="mb-4 flex items-center gap-3">
      <button type="button" className={style} disabled={!step} onClick={() => setStep(n => Math.max(0, n - 1))}>Back</button>
      <button type="button" className={style} disabled={order.length < 2} onClick={() => setStep(n => n + 1)}>Next</button>
      <span className="text-sm text-neutral-400" aria-live="polite">{step % order.length + 1} of {order.length}</span>
    </div>
    <PlaylistStandalone key={playlistKey(selected)} name={publisher(selected)} playlistId={selected.id} summary={selected} />
  </>;
};

export const PlaylistSuggestions = () => {
  const { rows, loading, failed, retry } = usePlaylistIndex();
  if (!loading && !failed && !rows.length) return null;
  return <section aria-labelledby="shuffle-heading" className="px-6 py-5">
    <h2 id="shuffle-heading" className="mb-4 text-xl font-bold tracking-tight text-white">Discover a Playlist (Shuffle)</h2>
    {failed && <p role="alert" className="mb-3 text-neutral-300">Some suggestions could not be loaded. <button type="button" onClick={retry} className="text-emerald-300 underline">Retry</button></p>}
    {loading ? <p role="status">Finding playlists…</p> : rows.length > 0 && <Suggestions rows={rows} />}
  </section>;
};
