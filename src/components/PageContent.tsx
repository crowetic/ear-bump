import { useCallback, useEffect, useRef, useState } from 'react';
import { useFetchSongs } from '../hooks/fetchSongs';
import useOnPlay from '../hooks/useOnPlay';
import { Song } from '../types';
import SongItem from './SongItem';
import LazyLoad from './common/LazyLoad';
import MediaSkeleton from './MediaSkeleton';
import EmptyState from './EmptyState';

const PageContent = ({ songs }: { songs: Song[] }) => {
  const requested = useRef(false);
  const [loading, setLoading] = useState(songs.length === 0);
  const { getRecentSongs } = useFetchSongs();
  const onPlay = useOnPlay(songs);
  const fetchRecentSongs = useCallback(async () => { await getRecentSongs(); }, [getRecentSongs]);

  useEffect(() => {
    if (requested.current || songs.length > 0) return;
    requested.current = true;
    void fetchRecentSongs().finally(() => setLoading(false));
  }, [fetchRecentSongs, songs.length]);

  if (loading && songs.length === 0) return <div className="mt-4"><MediaSkeleton /></div>;
  if (songs.length === 0) return <EmptyState title="No songs yet" description="Music published on QDN will appear here. Try searching for an artist you love." href="/search" action="Search Music" />;

  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-8">
        {songs.map((song) => <SongItem key={song.id} data={song} onClick={onPlay} />)}
      </div>
      <LazyLoad onLoadMore={fetchRecentSongs} />
    </>
  );
};

export default PageContent;
