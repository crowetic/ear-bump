import SearchContent from './SearchContent';
import { Song } from '../types';

export const LikedContent = ({ songs }: { songs: Song[] }) => <SearchContent songs={songs} playlistId="likedPlaylist" />;
