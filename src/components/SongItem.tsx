import { MdPlaylistAdd } from 'react-icons/md';
import { useDispatch, useSelector } from 'react-redux';
import SongMetadataBadges from './SongMetadataBadges';
import PlayButton from './PlayButton';
import { Song } from '../types';
import { RootState } from '../state/store';
import { setNewPlayList } from '../state/features/globalSlice';
import { songWithoutLegacyMetadata } from '../utils/legacyGenres';
import { artistName } from '../utils/songMetadata';
import radioImg from '../assets/img/radio-cassette.webp';

interface SongItemProps {
  data: Song;
  onClick: (id: string) => void;
  thumbnail?: string;
}

const SongItem = ({ data, onClick, thumbnail }: SongItemProps) => {
  const covers = useSelector((state: RootState) => state.global.imageCoverHash);
  const newPlaylist = useSelector((state: RootState) => state.global.newPlayList);
  const dispatch = useDispatch();
  const addSongToPlaylist = () => {
    if (!newPlaylist || newPlaylist.songs.some((song) => song.identifier === data.id)) return;
    const metadata = songWithoutLegacyMetadata(data);
    dispatch(setNewPlayList({ ...newPlaylist, songs: [...newPlaylist.songs, {
      identifier: metadata.id, name: metadata.name, service: 'AUDIO', title: metadata.title, author: metadata.author,
      artist: metadata.artist, album: metadata.album, duration: metadata.duration, genre: metadata.genre, mood: metadata.mood,
      bpm: metadata.bpm, releaseDate: metadata.releaseDate, explicit: metadata.explicit, tags: metadata.tags,
      source: metadata.source, audio: metadata.audio, coverArt: metadata.coverArt, description: metadata.description, metadataDescription: metadata.metadataDescription
    }] }));
  };

  return (
    <article className="group relative overflow-hidden rounded-xl bg-neutral-800/60 p-3 transition-all duration-200 hover:scale-[1.02] hover:bg-neutral-800/80 hover:shadow-xl focus-within:shadow-lg">
      <button type="button" onClick={() => onClick(data.id)} aria-label={`Play ${data.title}`}
        className="block w-full text-left active:scale-[0.97]">
        <div className="relative aspect-square overflow-hidden rounded-lg">
          <img src={covers[data.id] || thumbnail || radioImg} alt="" loading="lazy" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-3 right-3"><PlayButton /></div>
        </div>
        <div className="pt-3">
          <p className="truncate text-sm font-medium text-white">{data.title || 'Untitled track'}</p>
          <p className="mt-1 truncate text-xs text-neutral-400">{artistName(data) || data.name}</p>
          <span className="mt-2 block"><SongMetadataBadges song={data} /></span>
        </div>
      </button>
      {newPlaylist && <button type="button" onClick={addSongToPlaylist} aria-label={`Add ${data.title} to playlist`}
        className="absolute left-5 top-5 rounded-full bg-emerald-500 p-2 text-white shadow-lg transition-all hover:bg-emerald-400 active:scale-[0.97] active:bg-emerald-600">
        <MdPlaylistAdd size={20} />
      </button>}
    </article>
  );
};

export default SongItem;
