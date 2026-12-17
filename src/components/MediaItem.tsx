import { useSelector } from 'react-redux';
import usePlayer from '../hooks/usePlayer';
import { Song } from '../types';
import { RootState } from '../state/store';
import SongMetadataBadges from './SongMetadataBadges';
import { resourcePath } from '../utils/songResources';
import { artistName } from '../utils/songMetadata';
import { FaPlay } from 'react-icons/fa';
import radioImg from '../assets/img/radio-cassette.webp';

interface MediaItemProps {
  data: Song;
  onClick?: (id: string) => void;
  showMetadata?: boolean;
}

const MediaItem = ({ data, onClick, showMetadata = true }: MediaItemProps) => {
  const player = usePlayer();
  const covers = useSelector((state: RootState) => state.global.imageCoverHash);
  const handleClick = () => {
    if (onClick) return onClick(data.id);
    player.startTrack(data);
  };

  return (
    <button type="button" onClick={handleClick} aria-label={`Play ${data.title}`}
      className="group flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-xl p-2 text-left transition-all duration-200 hover:scale-[1.02] hover:bg-neutral-800/60 hover:shadow-xl active:scale-[0.97]">
      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg">
        <img loading="lazy" src={covers[data.id] || (data.coverArt && resourcePath(data.coverArt.service, data.coverArt.name, data.coverArt.identifier)) || radioImg}
          onError={(event) => { if (event.currentTarget.getAttribute('src') !== radioImg) event.currentTarget.src = radioImg; }} alt="" className="h-full w-full object-cover" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <span className="absolute bottom-1 right-1 flex h-7 w-7 translate-y-2 items-center justify-center rounded-full bg-emerald-500 text-white opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-hover:bg-emerald-400 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"><FaPlay size={12} /></span>
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="truncate text-sm font-medium text-white">{data.title}</span>
        <span className="truncate text-xs text-neutral-400">{artistName(data) || data.name}{data.album && ` · ${data.album}`}</span>
        {showMetadata && <SongMetadataBadges song={data} />}
      </span>
    </button>
  );
};

export default MediaItem;
