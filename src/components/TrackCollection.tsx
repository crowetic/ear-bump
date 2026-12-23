import { SongCover } from './SongCover';
import { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaPlay } from 'react-icons/fa';
import { RxCaretLeft } from 'react-icons/rx';
import Header from './Header';
import SearchContent from './SearchContent';
import usePlayer from '../hooks/usePlayer';
import { Song } from '../types';
import radioImg from '../assets/img/radio-cassette.webp';

interface TrackCollectionProps {
  title: string;
  kind: string;
  songs: Song[];
  subtitle?: ReactNode;
  children?: ReactNode;
  loading: boolean;
  error: string;
}

const TrackCollection = ({ title, kind, songs, subtitle, children, loading, error }: TrackCollectionProps) => {
  const { startTrack } = usePlayer();
  const distinct = new Set(songs.map(song => song.id)).size;
  const navigate = useNavigate();
  const location = useLocation();


  return (
    <div className="bg-neutral-900 rounded-lg h-full w-full overflow-hidden overflow-y-auto pb-6">
      <Header className="from-emerald-900/70 to-neutral-900">
        <button type="button" onClick={() => location.key === 'default' ? navigate('/') : navigate(-1)}
          className="mb-6 flex items-center gap-1 text-neutral-200 hover:text-white">
          <RxCaretLeft size={24} /> Back
        </button>
        <div className="flex flex-col md:flex-row items-start md:items-center gap-5">
          <div className="h-44 w-44 shrink-0 overflow-hidden rounded-xl shadow-lg">
            {songs[0] ? <SongCover song={songs[0]} /> : <img src={radioImg} alt="" />}
          </div>
          <div className="min-w-0 flex flex-col gap-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">{kind}</p>
            <h1 className="text-white text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight break-words">{title}</h1>
            {subtitle && <div className="text-neutral-300 leading-relaxed">{subtitle}</div>}
            <p className="text-sm text-neutral-300">{songs.length} {songs.length === 1 ? 'track' : 'tracks'}</p>
          </div>
        </div>
        <button type="button" disabled={songs.length === 0} onClick={() => songs[0] && startTrack(songs[0], songs)}
          className="mt-6 flex items-center gap-3 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-white shadow-lg shadow-emerald-500/25 transition-all hover:bg-emerald-400 active:scale-[0.97] active:bg-emerald-600 disabled:opacity-50">
          <FaPlay size={20} /> {distinct === songs.length ? 'Play All' : `Play ${distinct} distinct tracks`}
        </button>
        {distinct < songs.length && <p className="mt-2 text-sm">Some publishers share identifiers. The queue plays one track per identifier.</p>}
      </Header>
      {loading && <p role="status" className="px-6">Loading catalog…</p>}
      {error && <p role="alert" className="px-6">{error}</p>}
      <div className="mt-5">
        {children}
        {(!loading || songs.length > 0) && <SearchContent songs={songs} />}
      </div>
    </div>
  );
};

export default TrackCollection;
