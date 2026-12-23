import { trackKey } from '../utils/radio';
import { ReleaseGrid } from './ReleaseGrid';
import { artistPath, discography, knownArtist } from '../utils/artists';
import usePlaylistSearch from '../hooks/usePlaylistSearch';
import { playlistKey, publisher } from '../utils/playlistSearch';
import { coverKey } from '../utils/coverKey';
import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../state/store';
import useSongCatalog from '../hooks/useSongCatalog';
import useCatalogSearch from '../hooks/useCatalogSearch';
import { artistName, normalizeName, songCategory, songReleaseDate } from '../utils/songMetadata';
import SearchContent from './SearchContent';
import EmptyState from './EmptyState';
import MediaSkeleton from './MediaSkeleton';
import BrowseCard from './BrowseCard';
import { BiSearch } from 'react-icons/bi';

const tabs = ['Songs', 'Artists', 'Albums', 'Playlists'] as const;
type Tab = typeof tabs[number];

interface UnifiedSearchContentProps {
  query: string;
  categories: { loading: boolean; error: string; legacyConfigured: boolean };
  category: string | null;
  onCategoryChange: (category: string | null) => void;
}

const UnifiedSearchContent = ({ query, categories, category, onCategoryChange }: UnifiedSearchContentProps) => {
  const [tab, setTab] = useState<Tab>('Songs');
  const [visibleCount, setVisibleCount] = useState(60);
  useEffect(() => { setVisibleCount(60); }, [category, tab, query]);
  const catalog = useSongCatalog();
  const playlists = usePlaylistSearch(query);
  const covers = useSelector((state: RootState) => state.global.imageCoverHash);
  const queriedSongs = useSelector((state: RootState) => state.global.songListQueried);
  const { loading, error, hasMore, loadMore } = useCatalogSearch(query);
  const results = useMemo(() => {
    const needle = normalizeName(query);
    const matches = (value: string) => normalizeName(value).includes(needle);
    const remoteIds = new Set(queriedSongs.map(trackKey));
    const songs = catalog.filter((song) => matches([song.title, artistName(song), song.album || '', song.description || '', songCategory(song), song.mood || '', ...(song.tags || [])].join(' ')) || remoteIds.has(trackKey(song))).sort((a, b) => (Date.parse(songReleaseDate(b) || '') || 0) - (Date.parse(songReleaseDate(a) || '') || 0) || (b.created || 0) - (a.created || 0));
    const artists = [...new Map(catalog.map((song) => [normalizeName(artistName(song)), artistName(song)])).values()].filter((name) => knownArtist(name) && matches(name));
    const albums = discography(catalog).filter(release => matches(release.title) || matches(release.artist));
    return { Songs: songs, Artists: artists, Albums: albums, Playlists: playlists.matches };
  }, [query, catalog, playlists.matches, queriedSongs]);
  const availableCategories = useMemo(() => {
    const names = new Map<string, string>();
    for (const song of catalog) {
      const name = songCategory(song);
      if (name) names.set(normalizeName(name), name);
    }
    return [...names].sort(([, left], [, right]) => left.localeCompare(right));
  }, [catalog]);
  const filteredSongs = useMemo(() => results.Songs.filter((song) => category === null || normalizeName(songCategory(song)) === category), [results.Songs, category]);
  const isLoading = tab === 'Playlists' ? playlists.loading : loading || categories.loading;
  const resultCount = tab === 'Songs' ? filteredSongs.length : results[tab].length;
  const requestMore = tab !== 'Playlists' && hasMore && (categories.loading || Boolean(categories.error));

  return (
    <div className="pb-6">
      {tab === 'Songs' && <div className="px-6 mb-5">
        <p id="search-category-label" className="mb-2 text-sm font-semibold text-neutral-300">Genre</p>
        <div role="group" aria-labelledby="search-category-label" className="flex flex-wrap gap-2">
          {[[null, 'All genres'], ...availableCategories, ['', 'Uncategorized']].map(([value, label]) => (
            <button key={value === null ? 'all' : `category:${value}`} type="button" aria-pressed={category === value} onClick={() => onCategoryChange(value)}
              className={`rounded-full px-4 py-2 text-sm ${category === value ? 'bg-emerald-500 text-white hover:bg-emerald-400' : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'}`}>
              {label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-neutral-400">Publisher metadata takes priority. Legacy genres include documented inferences. Unverified songs remain Uncategorized.</p>
        {!categories.legacyConfigured && <p className="mt-2 text-xs text-neutral-400">The legacy classification list is not connected yet. Older songs may appear under Uncategorized.</p>}
        {categories.loading && <p role="status" className="mt-2 text-sm text-neutral-400">Loading music genres…</p>}
        {categories.error && <p role="alert" className="mt-2 text-sm text-neutral-400">{categories.error}</p>}
      </div>}
      <div role="tablist" aria-label="Search result types" className="flex flex-wrap gap-2 px-6 mb-5">
        {tabs.map((name) => (
          <button type="button" role="tab" id={`search-tab-${name}`} aria-controls={`search-panel-${name}`}
            aria-selected={tab === name} key={name} onClick={() => setTab(name)}
            className={`rounded-full px-4 py-2 ${tab === name ? 'bg-emerald-500 text-white hover:bg-emerald-400 active:bg-emerald-600' : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'}`}>
            {name} ({name === 'Songs' ? filteredSongs.length : results[name].length})
          </button>
        ))}
      </div>
      {tab === 'Playlists' && playlists.failed && <p role="alert" className="mb-3 px-6 text-neutral-300">
        Some playlists could not be loaded. <button type="button" className="text-emerald-300 underline" onClick={playlists.retry}>Retry</button>
      </p>}
      {tab !== 'Playlists' && error && <p role="alert" className="px-6 mb-3 text-neutral-400">{error}</p>}
      <div role="tabpanel" id={`search-panel-${tab}`} aria-labelledby={`search-tab-${tab}`} aria-busy={isLoading}>
        {resultCount === 0 ? (isLoading ? <div className="px-6"><MediaSkeleton layout="list" count={6} /></div> : <EmptyState icon={BiSearch} title={`No ${tab.toLowerCase()} found`} description={tab === 'Songs' && category !== null ? 'Try another genre, choose All genres, or change your search.' : 'Try a different spelling, artist or title.'} />) : (
          <>
            {tab === 'Songs' && <SearchContent songs={filteredSongs.slice(0, visibleCount)} animate />}
            {tab === 'Albums' && <div className="px-6"><ReleaseGrid releases={results.Albums.slice(0, visibleCount)} /></div>}
            {tab === 'Artists' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 px-6">
                {results.Artists.slice(0, visibleCount).map((name, index) => {
                  const song = catalog.find((item) => normalizeName(artistName(item)) === normalizeName(name));
                  return <BrowseCard key={name} title={name} subtitle="Artist"
                    href={artistPath(name)}
                    image={song && covers[coverKey(song.name, song.id)]} index={index} />;
                })}
              </div>
            )}
            {tab === 'Playlists' && <div className="grid grid-cols-2 gap-4 px-6 lg:grid-cols-3 xl:grid-cols-4">
              {results.Playlists.slice(0, visibleCount).map((playlist, index) => (
                <BrowseCard key={playlistKey(playlist)} title={playlist.title} subtitle={publisher(playlist)} image={playlist.image} index={index}
                  href={`/playlists/${encodeURIComponent(publisher(playlist))}/${encodeURIComponent(playlist.id)}`} />
              ))}
            </div>}
          </>
        )}
      </div>
      {isLoading && resultCount > 0 && <div className="mt-4 px-6"><MediaSkeleton layout="list" count={2} /></div>}
      {(requestMore || resultCount > visibleCount) && <button type="button" onClick={() => {
        setVisibleCount((value) => value + 60);
        if (requestMore) loadMore();
      }} disabled={tab !== 'Playlists' && loading} className="mx-6 mt-5 rounded-full bg-neutral-800 px-4 py-2 text-white disabled:opacity-50">Load more results</button>}
    </div>
  );
};

export default UnifiedSearchContent;
