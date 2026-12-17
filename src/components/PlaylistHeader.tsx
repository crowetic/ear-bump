import FollowPublisher from './FollowPublisher';
import { PlaylistDownloadButton } from './PlaylistDownloads';
import type { Song } from '../types';
import { AiFillEdit, AiFillHeart, AiOutlineHeart } from 'react-icons/ai';
import { FaPlay } from 'react-icons/fa';
import Header from './Header';
import MediaSkeleton from './MediaSkeleton';
import { PlayList } from '../state/features/globalSlice';
import radioImg from '../assets/img/radio-cassette.webp';

interface PlaylistHeaderProps {
  playlist: PlayList | null;
  songs: Song[];
  isLiked: boolean;
  storageReady: boolean;
  canEdit: boolean;
  onPlay: () => void;
  onLike: () => void;
  onEdit: () => void;
}

const PlaylistHeader = ({ playlist, songs, isLiked, storageReady, canEdit, onPlay, onLike, onEdit }: PlaylistHeaderProps) => {
  const Heart = isLiked ? AiFillHeart : AiOutlineHeart;
  return (
    <Header className="from-emerald-900/70 to-neutral-900">
      {playlist ? <>
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-end">
          <div className="relative h-44 w-44 shrink-0 overflow-hidden rounded-xl shadow-lg">
            <img src={playlist.image || radioImg} alt="Playlist cover" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">Playlist</p>
            <h1 className="mt-2 break-words text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">{playlist.title}</h1>
            <p className="mt-3 text-sm leading-relaxed text-neutral-300">{playlist.description}</p>
            <p className="mt-2 text-xs text-neutral-400">{playlist.user} · {(playlist.songs?.length || 0)} tracks</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="button" onClick={onPlay} disabled={(playlist.songs?.length || 0) === 0}
            className="flex items-center gap-3 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-white shadow-lg shadow-emerald-500/25 transition-all hover:bg-emerald-400 active:scale-[0.97] active:bg-emerald-600 disabled:opacity-50"><FaPlay size={20} />Play All</button>
          <button type="button" disabled={!storageReady} onClick={onLike} aria-label={isLiked ? 'Unlike playlist' : 'Like playlist'} aria-pressed={isLiked}
            className={`p-2 transition-colors hover:text-emerald-400 disabled:opacity-50 ${isLiked ? 'text-emerald-500' : 'text-neutral-300'}`}><Heart size={24} /></button>
          <PlaylistDownloadButton title={playlist.title} songs={songs} />
          {playlist.user && <FollowPublisher name={playlist.user} />}
          {canEdit && <button type="button" onClick={onEdit} aria-label="Edit playlist" className="p-2 text-neutral-300 transition-colors hover:text-white"><AiFillEdit size={24} /></button>}
        </div>
      </> : <MediaSkeleton layout="list" count={1} />}
    </Header>
  );
};

export default PlaylistHeader;
