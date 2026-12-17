import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { FiRadio } from 'react-icons/fi';
import useCategorySongs from '../hooks/useCategorySongs';
import { startPlayback } from '../state/features/globalSlice';
import type { RootState } from '../state/store';
import type { Song } from '../types';
import { buildRadio, radioKey, RadioSource, trackKey } from '../utils/radio';
import { artistName, normalizeName, songCategory } from '../utils/songMetadata';
import Modal from './Modal';

const field = 'mt-1 block w-full rounded-lg bg-neutral-900 p-3 text-white';
const label = (song: Song) => [song.title, artistName(song) || song.name].join(' · ');

function RadioDialog({ close }: { close: () => void }) {
  const dispatch = useDispatch();
  const { songs, loading, error } = useCategorySongs();
  const history = useSelector((s: RootState) => s.global.recentlyPlayed);
  const favorites = useSelector((s: RootState) => s.global.favorites);
  const playing = useSelector((s: RootState) => s.global.nowPlayingPlaylist.find(song => song.id === s.global.currentSong));
  const [source, setSource] = useState<RadioSource>('catalog');
  const [filter, setFilter] = useState('');
  const [songKey, setSongKey] = useState(playing ? trackKey(playing) : '');
  const [genre, setGenre] = useState('');
  const [discovery, setDiscovery] = useState(0);
  const [preferReady, setPreferReady] = useState(false);
  const [variation, setVariation] = useState(0);
  const likes = useMemo(() => new Set(Object.values(favorites?.songs || {}).map(item =>
    radioKey(item.name, item.identifier))), [favorites]);
  const recent = useMemo(() => new Set(history.map(trackKey)), [history]);
  const genres = useMemo(() => [...new Map(songs.map(song => {
    const value = songCategory(song);
    return [normalizeName(value), value];
  })).entries()].filter(([key]) => key).sort(([a], [b]) => a.localeCompare(b)), [songs]);
  const choices = useMemo(() => {
    const needle = normalizeName(filter);
    const results = songs.filter(song => normalizeName(label(song) + ' ' + song.name).includes(needle));
    const selected = results.find(song => trackKey(song) === songKey);
    return selected ? [selected, ...results.filter(song => song !== selected).slice(0, 49)] : results.slice(0, 50);
  }, [songs, filter, songKey]);
  const chosenGenre = genres.some(([key]) => key === genre) ? genre : genres[0]?.[0] || '';
  const waiting = songKey && !choices.some(song => trackKey(song) === songKey);
  const seed = source === 'genre' ? chosenGenre : source === 'song'
    ? songKey || (choices.length ? trackKey(choices[0]) : '') : '';
  const mix = useMemo(() => {
    // Rebuild only on an explicit remix, a settings change or a catalog update.
    void variation;
    return buildRadio(songs, { source, seed, likes, recent, discovery, preferReady });
  }, [songs, source, seed, likes, recent, discovery, preferReady, variation]);
  return <Modal isOpen onChange={open => { if (!open) close(); }} title="Start Radio"
    description="Build a mix on this device. Playing it replaces your queue and turns off shuffle and repeat.">
    <div className="space-y-4 text-sm">
      <label className="block">Start from
        <select className={field} value={source} onChange={event => setSource(event.target.value as RadioSource)}>
          <option value="catalog">All music</option>
          <option value="song">A song</option>
          <option value="genre">A genre</option>
          <option value="likes" disabled={!likes.size}>Liked songs ({likes.size})</option>
          <option value="recent" disabled={!recent.size}>Recently played ({recent.size})</option>
        </select>
      </label>
      {source === 'song' && <>
        <input type="search" className={field} aria-label="Find a radio seed" placeholder="Find a song, artist or publisher"
          value={filter} onChange={event => { setFilter(event.target.value); setSongKey(''); }} />
        <select aria-label="Starting song" className={field} value={seed} onChange={event => setSongKey(event.target.value)}>
          {waiting && <option value={songKey} disabled>{loading ? 'Looking for selected song…' : 'Song unavailable · choose another'}</option>}
          {choices.map(song => <option key={trackKey(song)} value={trackKey(song)}>{label(song)} · @{song.name}</option>)}
        </select>
      </>}
      {source === 'genre' && <select aria-label="Starting genre" className={field} value={seed}
        onChange={event => setGenre(event.target.value)}>
        {genres.map(([key, value]) => <option key={key} value={key}>{value}</option>)}
      </select>}
      {source !== 'catalog' && <label className="block">Discovery
        <select className={field} value={discovery} onChange={event => setDiscovery(Number(event.target.value))}>
          <option value={0}>{source === 'genre' ? 'Stay in this genre' : 'Close matches only'}</option>
          <option value={0.4}>Include other music</option>
          <option value={0.8}>Explore widely</option>
        </select>
      </label>}
      <label className="flex items-center gap-2"><input type="checkbox" className="accent-emerald-500" checked={preferReady}
        onChange={event => setPreferReady(event.target.checked)} />Prefer tracks ready on this node</label>
      {error && <p className="text-amber-300">{error}</p>}
      <div className="rounded-xl bg-neutral-900 p-3">
        <div className="flex items-center justify-between">
          <span role="status">{mix.length} tracks{loading && ' · Loading catalog…'}</span>
          <button type="button" className="text-emerald-300 disabled:opacity-50" disabled={mix.length < 2}
            onClick={() => setVariation(n => n + 1)}>Remix</button>
        </div>
        {mix.length ? <ol className="mt-2 max-h-32 list-inside list-decimal overflow-y-auto text-neutral-300">
          {mix.map(song => <li className="truncate py-1" key={song.id}>{label(song)}</li>)}
        </ol> : !loading && <p className="mt-2">No matching tracks in the available catalog. Try another starting point.</p>}
      </div>
      <button type="button" disabled={!mix.length} className="w-full rounded-full bg-emerald-400 py-3 font-semibold text-black disabled:opacity-40"
        onClick={() => { dispatch(startPlayback({ id: mix[0].id, songs: mix, repeat: 'off' })); close(); }}>Play mix</button>
    </div>
  </Modal>;
}

export default function Radio({ className }: { className: string }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className={className} onClick={() => setOpen(true)}>
      <FiRadio size={24} className="shrink-0 text-amber-300" />Radio
    </button>
    {open && <RadioDialog close={() => setOpen(false)} />}
  </>;
}
