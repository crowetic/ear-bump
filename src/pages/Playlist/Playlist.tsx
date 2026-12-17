import { useParams } from 'react-router-dom';
import { PlaylistStandalone } from './PlaylistStandalone';

export const Playlist = () => {
  const { name, playlistId } = useParams();
  if (!name || !playlistId) return null;
  return <PlaylistStandalone key={JSON.stringify([name, playlistId])} name={name} playlistId={playlistId} />;
};
