import { Link } from 'react-router-dom';
import { useState } from 'react';
import Header from '../../components/Header';
import Input from '../../components/Input';
import { PlayListsContent } from '../../components/PlaylistsContent';
import usePlaylistSearch from '../../hooks/usePlaylistSearch';

export const Playlists = () => {
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(60);
  const { matches, loading, failed, retry } = usePlaylistSearch(query);
  return <div className="h-full w-full overflow-y-auto rounded-lg bg-neutral-900 pb-6">
    <Header>
      <h1 className="mb-4 text-3xl font-semibold text-white">Playlists</h1>
      <Link className="mb-4 inline-block text-emerald-300 hover:underline" to="/playlists/smart">Smart playlists</Link>
      <Input aria-label="Search playlists" placeholder="Search playlists or publishers" value={query}
        onChange={event => { setQuery(event.target.value); setVisible(60); }} />
    </Header>
    {loading && <p role="status" className="px-6">Finding playlists…</p>}
    {failed && <p role="alert" className="px-6">Some playlists could not be loaded. <button className="underline" onClick={retry}>Retry</button></p>}
    {(!loading || matches.length > 0) && <PlayListsContent playlists={matches.slice(0, visible)} />}
    {matches.length > visible && <button className="mx-6 rounded-full bg-neutral-800 px-4 py-2" onClick={() => setVisible(n => n + 60)}>Load more playlists</button>}
  </div>;
};
