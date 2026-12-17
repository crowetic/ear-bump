import FollowPublisher from './FollowPublisher';
import { MdPlaylistAdd, MdPlaylistPlay } from 'react-icons/md';
import { toast } from 'react-hot-toast';
import usePlayer from '../hooks/usePlayer';
import { useMemo } from 'react';
import useLegacyGenres from '../hooks/useLegacyGenres';
import { applyLegacyGenres } from '../utils/legacyGenres';
import { Song } from '../types';
import { AddToPlaylistButton } from './AddToPlayistButton';
import LikeButton from './LikeButton';
import MediaItem from './MediaItem';
import EmptyState from './EmptyState';

interface SearchContentProps {
  songs: Song[];
  animate?: boolean;
}

const SearchContent = ({ songs, animate = false }: SearchContentProps) => {
  const { index: genres } = useLegacyGenres();
  const tracks = useMemo(() => songs.map((song) => applyLegacyGenres(song, genres)), [songs, genres]);
  const { currentSong, changeQueue, startTrack } = usePlayer();
  if (songs.length === 0) return <EmptyState title="No songs here yet" description="Discover new music and build a collection of your favorites." href="/newest" action="Browse Music" />;

  return (
    <div className="flex w-full flex-col gap-1 px-3 sm:px-6">
      {tracks.map((song, index) => (
        <div key={JSON.stringify([song.name, song.id, index])} style={animate ? { animationDelay: `${Math.min(index * 50, 500)}ms` } : undefined}
          className={`flex w-full min-w-0 items-center gap-2 rounded-xl pr-2 transition-colors odd:bg-neutral-800/30 hover:bg-neutral-700/50 sm:gap-4 ${animate ? 'motion-safe:animate-fade-in' : ''}`}>
          <div className="min-w-0 flex-1"><MediaItem data={song} onClick={() => startTrack(song, tracks)} /></div>
          {currentSong && currentSong !== song.id && <>
            <button type="button" title="Play next" aria-label={`Play ${song.title} next`} className="p-1 hover:text-emerald-400"
              onClick={() => { changeQueue({ kind: 'next', song }); toast.success('Playing next'); }}><MdPlaylistPlay size={22} /></button>
            <button type="button" title="Add to queue" aria-label={`Add ${song.title} to queue`} className="p-1 hover:text-emerald-400"
              onClick={() => { changeQueue({ kind: 'append', song }); toast.success('Added to end of queue'); }}><MdPlaylistAdd size={22} /></button>
          </>}
          <FollowPublisher key={song.name} name={song.name} compact />
          <AddToPlaylistButton song={song} />
          <LikeButton songId={song.id} name={song.name} service={song.service} songData={song} />
        </div>
      ))}
    </div>
  );
};

export default SearchContent;
