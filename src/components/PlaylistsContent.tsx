import { playlistKey } from '../utils/playlistSearch';
import { useNavigate } from 'react-router-dom';
import { TbPlaylist } from 'react-icons/tb';
import { PlayList } from '../state/features/globalSlice';
import { PlaylistItem } from './PlaylistItem';
import EmptyState from './EmptyState';

export const PlayListsContent = ({ playlists }: { playlists: PlayList[] }) => {
  const navigate = useNavigate();
  if (playlists.length === 0) return <EmptyState icon={TbPlaylist} title="No playlists here yet" description="Search for a playlist or make one with your favorite tracks." href="/search" action="Discover Music" />;
  return (
    <div className="flex w-full flex-col gap-3 px-3 py-3 sm:px-6">
      {playlists.map(data => {
        return <PlaylistItem key={playlistKey(data)} data={data} onClick={() => navigate(`/playlists/${encodeURIComponent(data.user || data.name || '')}/${encodeURIComponent(data.id)}`)} />;
      })}
    </div>
  );
};
