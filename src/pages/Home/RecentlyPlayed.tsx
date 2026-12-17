import { useState } from 'react';
import { toast } from 'react-hot-toast';
import Modal from '../../components/Modal';
import { updateScopedStorage } from '../../utils/scopedStorage';
import { clearPlaybackHistory, restorePlaybackHistory } from '../../state/features/globalSlice';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/EmptyState';
import MediaSkeleton from '../../components/MediaSkeleton';
import Header from '../../components/Header';
import SearchContent from '../../components/SearchContent';
import { RootState } from '../../state/store';

const ClearHistory = ({ address }: { address: string }) => {
  const dispatch = useDispatch();
  const history = useSelector((s: RootState) => s.global.recentlyPlayed);
  const [open, setOpen] = useState(false);
  const clear = async () => {
    dispatch(clearPlaybackHistory(address));
    try {
      await updateScopedStorage('recentlyPlayed', address, () => []);
    } catch {
      dispatch(restorePlaybackHistory({ address, history }));
      toast.error('Could not clear listening history. Try again.');
    }
  };
  return <>
    <button type="button" className="mt-3 text-sm underline" onClick={() => setOpen(true)}>Clear history</button>
    <Modal isOpen={open} onChange={setOpen} title="Clear listening history?"
      description="Remove this account’s recent plays from this device and Radio recommendations. Your likes and playback queue will stay.">
      <div className="flex justify-end gap-5">
        <button type="button" onClick={() => setOpen(false)}>Cancel</button>
        <button type="button" onClick={clear} className="text-red-300">Clear history</button>
      </div>
    </Modal>
  </>;
};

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
        {ready && address && history.length > 0 && <ClearHistory key={address} address={address} />}
      </Header>
      <div className="mt-5">{address && !ready ? <div className="px-6"><MediaSkeleton layout="list" count={6} /></div> : history.length > 0 ? <SearchContent songs={history} /> : <EmptyState title="Nothing here yet" description="Play something and it'll show up here" href="/newest" action="Browse the latest" />}</div>
    </div>
  );
};
