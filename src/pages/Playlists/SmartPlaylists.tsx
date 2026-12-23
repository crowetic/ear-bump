import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { toast } from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { BsPlayFill } from 'react-icons/bs';
import Header from '../../components/Header';
import Modal from '../../components/Modal';
import { SongCover } from '../../components/SongCover';
import useCategorySongs from '../../hooks/useCategorySongs';
import usePlayer from '../../hooks/usePlayer';
import type { RootState } from '../../state/store';
import { readScopedStorage, updateScopedStorage } from '../../utils/scopedStorage';
import { artistName, normalizeName } from '../../utils/songMetadata';
import { anyRules, describeFacet, facets, labels, matchesRules, optionsFor, readSmartPlaylists, Rules, SmartPlaylist } from '../../utils/smartPlaylists';

const storageKey = 'smartPlaylists.v1';
const input = 'mt-1 block w-full min-w-0 rounded-lg border border-neutral-700 bg-neutral-900 p-2 text-white';
const button = 'rounded-full bg-neutral-800 px-4 py-2 text-sm text-white hover:bg-neutral-700 disabled:opacity-50';

export function SmartPlaylists() {
  const address = useSelector((state: RootState) => state.auth.user?.address);
  return <Builder key={address} address={address} />;
}

function Builder({ address }: { address?: string }) {
  const { songs, loading, error } = useCategorySongs();
  const { startTrack } = usePlayer();
  const [rules, setRules] = useState<Rules>(anyRules);
  const [saved, setSaved] = useState<SmartPlaylist[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [name, setName] = useState('');
  const [remove, setRemove] = useState('');
  const [visible, setVisible] = useState(40);

  useEffect(() => {
    if (!address) return;
    let active = true;
    setBusy(true);
    void readScopedStorage<SmartPlaylist[]>(storageKey, address)
      .then(items => { if (active) setSaved(readSmartPlaylists(items)); })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [address]);

  const change = (next: Rules) => {
    setRules(next);
    setVisible(40);
  };
  const persist = async (deleting: boolean) => {
    if (!address || busy || failed) return;
    setBusy(true);
    try {
      const next = await updateScopedStorage<SmartPlaylist[]>(storageKey, address, value => {
        const items = readSmartPlaylists(value);
        if (deleting) return items.filter(item => item.name !== remove);
        if (items.some(item => normalizeName(item.name) === normalizeName(name))) throw new Error('duplicate');
        return [{ name: name.trim(), rules }, ...items];
      });
      setSaved(next);
      if (!deleting) setName('');
      setRemove('');
    } catch (reason) {
      toast.error(reason instanceof Error && reason.message === 'duplicate'
        ? 'Choose a different playlist name.' : 'Could not update saved playlists.');
    } finally { setBusy(false); }
  };

  const filters = useMemo(() => facets.map(facet => ({ facet, values: optionsFor(songs, facet) })), [songs]);
  const matches = useMemo(() => songs.filter(song => matchesRules(song, rules)), [songs, rules]);
  // The playback queue addresses songs by identifier. Keep all publishers visible,
  // and prefer the exact row chosen by the listener when identifiers overlap.
  const distinct = useMemo(() => new Map(matches.map(song => [song.id, song])).size, [matches]);
  return <div className="h-full overflow-y-auto rounded-lg bg-neutral-900 pb-6">
    <Header>
      <Link to="/playlists" className="text-sm text-emerald-300 hover:underline">Playlists</Link>
      <h1 className="mt-3 text-3xl font-bold text-white">Smart playlists</h1>
      <p className="mt-2 text-sm text-neutral-300">Save filters on this device. Matches refresh with the catalog each time you open a mix.</p>
      {saved.length > 0 && <ul aria-label="Saved smart playlists" className="mt-4 flex flex-wrap gap-2">
        {saved.map(item => <li key={item.name} className="flex max-w-full rounded-full bg-neutral-900">
          <button className="truncate py-2 pl-4 pr-2 text-emerald-300" onClick={() => change(item.rules)}>{item.name}</button>
          <button disabled={busy} aria-label={`Delete ${item.name}`} className="px-3" onClick={() => setRemove(item.name)}>×</button>
        </li>)}
      </ul>}
      <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {filters.map(({ facet, values }) => {
          const selected = rules[facet];
          const options = selected && !values.includes(selected) ? [selected, ...values] : values;
          return <label className="min-w-0 text-sm" key={facet}>{labels[facet]}
            <select className={input} value={JSON.stringify(selected)}
              onChange={event => change({ ...rules, [facet]: JSON.parse(event.target.value) })}>
              <option value="null">Any</option>
              <option value='""'>Unknown</option>
              {options.map(value => <option key={value} value={JSON.stringify(value)}>{value}</option>)}
            </select>
          </label>;
        })}
      </div>
      <button className="mt-3 text-sm text-emerald-300 underline" onClick={() => change(anyRules)}>Reset filters</button>
      {failed ? <p role="alert">Saved playlists are unavailable. Reload to retry.</p>
        : address ? <form className="mt-4 flex items-end gap-2" onSubmit={event => { event.preventDefault(); void persist(false); }}>
          <input aria-label="Smart playlist name" placeholder="Name this mix" maxLength={64} className={input}
            value={name} onChange={event => setName(event.target.value)} disabled={busy} />
          <button disabled={busy || !name.trim()} className={button}>Save</button>
        </form> : <p className="mt-3 text-sm">Authenticate to save smart playlists.</p>}
    </Header>
    <div className="px-5">
      {error && <p role="alert">{error}</p>}
      <div className="flex items-center justify-between gap-3">
        <p role="status">{matches.length} {matches.length === 1 ? 'match' : 'matches'}{loading && ' · Loading catalog…'}</p>
        <button className={button} disabled={!matches.length}
          onClick={() => startTrack(matches[0], matches)}>Play {distinct} {distinct === 1 ? 'track' : 'tracks'}</button>
      </div>
      {distinct < matches.length && <p className="mt-2 text-sm">Some publishers share track identifiers. Playback includes one track per identifier.</p>}
      {!loading && !matches.length && <p className="mt-5">No songs match all filters. Try resetting one to Any.</p>}
      <ol className="mt-4 space-y-2">
        {matches.slice(0, visible).map(song => <li key={JSON.stringify([song.name, song.id])}>
          <button onClick={() => startTrack(song, matches)}
            className="flex w-full items-center gap-3 rounded-lg bg-neutral-800/50 p-3 text-left hover:bg-neutral-800">
            <span className="h-12 w-12 shrink-0 overflow-hidden rounded-md"><SongCover song={song} /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-white">{song.title}</span>
              <span className="block truncate text-sm">{artistName(song) || song.name} · @{song.name}</span>
              <span className="block break-words text-xs leading-5 text-neutral-400">{facets.map(facet => describeFacet(song, facet)).join(' · ')}</span>
            </span>
            <BsPlayFill size={24} aria-hidden="true" className="shrink-0 text-emerald-300" />
          </button>
        </li>)}
      </ol>
      {visible < matches.length && <button className={button} onClick={() => setVisible(n => n + 40)}>Show more tracks</button>}
    </div>
    <Modal isOpen={!!remove} onChange={open => { if (!open && !busy) setRemove(''); }}
      title="Delete smart playlist?" description={`Remove “${remove}” from this device? Your music stays available.`}>
      <div className="flex justify-end gap-6">
        <button disabled={busy} onClick={() => setRemove('')}>Cancel</button>
        <button disabled={busy} className="text-red-300" onClick={() => void persist(true)}>Delete</button>
      </div>
    </Modal>
  </div>;
}
