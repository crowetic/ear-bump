import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { TbPlaylist } from 'react-icons/tb';
import { PlayList } from '../state/features/globalSlice';
import { RootState } from '../state/store';
import { PlaylistItem } from './PlaylistItem';
import EmptyState from './EmptyState';
import MediaSkeleton from './MediaSkeleton';

export const PlayListsContent = ({ playlists }: { playlists: PlayList[] }) => {
  const hash = useSelector((state: RootState) => state.global.playlistHash);
  const navigate = useNavigate();
  if (playlists.length === 0) return <EmptyState icon={TbPlaylist} title="No playlists here yet" description="Search for a playlist or make one with your favorite tracks." href="/search" action="Discover Music" />;
  return (
    <div className="flex w-full flex-col gap-3 px-3 py-3 sm:px-6">
      {playlists.map((playlist) => {
        const data = hash[playlist.id];
        if (!data) return <MediaSkeleton key={playlist.id} layout="list" count={1} />;
        return <PlaylistItem key={data.id} data={data} onClick={() => navigate(`/playlists/${encodeURIComponent(data.user || data.name || '')}/${encodeURIComponent(data.id)}`)} />;
      })}
    </div>
  );
};
