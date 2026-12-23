import useSongCatalog from '../../hooks/useSongCatalog';
import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import Header from '../../components/Header';
import SearchContent from '../../components/SearchContent';
import { useArtistFollows } from '../../hooks/useArtistFollows';
import useCategorySongs from '../../hooks/useCategorySongs';
import type { RootState } from '../../state/store';
import { artistFeed, artistPath } from '../../utils/artists';

export function Following() {
  const address = useSelector((state: RootState) => state.auth.user?.address);
  return <Feed key={address} address={address} />;
}

function Feed({ address }: { address?: string }) {
  const { names, change, busy, failed } = useArtistFollows(address);
  const { loading, error } = useCategorySongs(names.length > 0);
  const songs = useSongCatalog();
  const [limit, setLimit] = useState(50);
  const matches = useMemo(() => artistFeed(songs, names), [songs, names]);
  return <div className="h-full overflow-y-auto rounded-lg bg-neutral-900 pb-6">
    <Header>
      <h1 className="text-3xl font-bold text-white">My artist feed</h1>
      <p className="my-3 text-sm">Newest QDN uploads matching artist credits you follow on this device. Different artists can share a name.</p>
      <Link to="/search" className="text-emerald-300 hover:underline">Find artists in Search</Link>
      {names.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">
        {names.map(name => <li key={name} className="flex max-w-full items-center rounded-full bg-neutral-900">
          <Link to={artistPath(name)} className="truncate py-2 pl-4 hover:text-emerald-300">{name}</Link>
          <button disabled={busy} aria-label={`Unfollow ${name}`} className="px-3 py-2" onClick={() => change(name, false)}>×</button>
        </li>)}
      </ul>}
    </Header>
    {failed ? <p className="px-6" role="alert">Could not read followed artists. Reload to retry.</p> :
      !names.length ? <p className="px-6">{!address ? 'Authenticate to use your feed.' : busy ? 'Loading artists…' :
        'Choose an artist in Search and select Follow artist.'}</p> : <>
        {loading && <p role="status" className="px-6">Finding uploads…</p>}
        {error && <p role="alert" className="px-6">{error}</p>}
        {matches.length > 0 ? <SearchContent songs={matches.slice(0, limit)} /> :
          !loading && <p className="px-6">No uploads found for these credits.</p>}
        {matches.length > limit && <button className="m-5 text-emerald-300" onClick={() => setLimit(n => n + 50)}>Show more uploads</button>}
      </>}
  </div>;
}
