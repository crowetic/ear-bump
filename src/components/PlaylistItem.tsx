import { PlayList } from '../state/features/globalSlice';
import PlayButton from './PlayButton';
import radioImg from '../assets/img/radio-cassette.webp';

interface PlaylistItemProps {
  data: PlayList;
  onClick?: () => void;
}

export const PlaylistItem = ({ data, onClick }: PlaylistItemProps) => (
  <button type="button" onClick={onClick} aria-label={`Open playlist ${data.title}`}
    className="group flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-xl bg-neutral-800/60 p-3 text-left transition-all duration-200 hover:scale-[1.02] hover:bg-neutral-800/80 hover:shadow-xl active:scale-[0.97]">
    <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg">
      <img src={data.image || radioImg} alt="" className="h-full w-full object-cover" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
    </span>
    <span className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="truncate text-sm font-medium text-white">{data.title}</span>
      <span className="truncate text-xs text-neutral-400">{data.description || data.user}</span>
    </span>
    <PlayButton />
  </button>
);
