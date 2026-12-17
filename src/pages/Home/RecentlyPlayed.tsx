import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/EmptyState';
import MediaSkeleton from '../../components/MediaSkeleton';
import Header from '../../components/Header';
import SearchContent from '../../components/SearchContent';
import { RootState } from '../../state/store';

export const RecentlyPlayed = () => {
  const history = useSelector((state: RootState) => state.global.recentlyPlayed);
  const ready = useSelector((state: RootState) => state.global.accountStorageReady);
  const address = useSelector((state: RootState) => state.auth.user?.address);
  return (
    <div className="bg-neutral-900 rounded-lg h-full w-full overflow-hidden overflow-y-auto pb-6">
      <Header>
        <Link to="/" className="text-neutral-200 hover:underline">Back to Home</Link>
        <h1 className="mt-6 text-white text-4xl font-bold">Recently Played</h1>
        <p className="mt-3 text-neutral-300">Your last {history.length} tracks</p>
      </Header>
      <div className="mt-5">{address && !ready ? <div className="px-6"><MediaSkeleton layout="list" count={6} /></div> : history.length > 0 ? <SearchContent songs={history} /> : <EmptyState title="Nothing here yet" description="Play something and it'll show up here" href="/newest" action="Browse the latest" />}</div>
    </div>
  );
};
