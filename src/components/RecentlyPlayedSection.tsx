import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { RootState } from '../state/store';
import useOnPlay from '../hooks/useOnPlay';
import SongItem from './SongItem';
import EmptyState from './EmptyState';
import MediaSkeleton from './MediaSkeleton';

const RecentlyPlayedSection = () => {
  const history = useSelector((state: RootState) => state.global.recentlyPlayed);
  const storageReady = useSelector((state: RootState) => state.global.accountStorageReady);
  const address = useSelector((state: RootState) => state.auth.user?.address);
  const onPlay = useOnPlay(history);

  return (
    <section className="px-6 py-5" aria-labelledby="recently-played-heading">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="recently-played-heading" className="text-xl font-bold tracking-tight text-white">Recently Played</h2>
        {history.length > 0 && <Link to="/recently-played" className="text-sm text-neutral-400 hover:text-white hover:underline">See all</Link>}
      </div>
      {address && !storageReady ? <MediaSkeleton layout="row" /> : history.length === 0 ? (
        <EmptyState title="Nothing here yet" description="Play something and it'll show up here" href="/newest" action="Browse the latest" />
      ) : (
        <div className="flex gap-4 overflow-x-auto py-2 pb-3">
          {history.slice(0, 10).map((song) => (
            <div key={song.songId} className="w-40 shrink-0">
              <SongItem data={song} thumbnail={song.thumbnail} onClick={onPlay} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default RecentlyPlayedSection;
