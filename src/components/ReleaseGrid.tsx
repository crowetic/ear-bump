import { Link } from 'react-router-dom';
import { albumPath, type Release } from '../utils/artists';
import { SongCover } from './SongCover';

export function ReleaseGrid({ releases }: { releases: Release[] }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
    {releases.map(({ key, title, artist, tracks }) =>
      <Link key={key} to={albumPath(title, artist)} className="min-w-0 rounded-xl bg-neutral-800/60 p-3 hover:bg-neutral-800">
        <div className="aspect-square overflow-hidden rounded-lg"><SongCover song={tracks[0]} /></div>
        <p className="mt-3 truncate font-semibold text-white">{title}</p>
        <p className="truncate text-sm text-emerald-300">{artist || 'Artist unknown'}</p>
        <p className="text-xs text-neutral-400">{tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}</p>
      </Link>)}
  </div>;
}
