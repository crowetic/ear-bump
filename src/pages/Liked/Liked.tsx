import { useState } from 'react';
import { useSelector } from 'react-redux';
import { FaPlay } from 'react-icons/fa';
import Header from '../../components/Header';
import SearchContent from '../../components/SearchContent';
import LazyLoad from '../../components/common/LazyLoad';
import MediaSkeleton from '../../components/MediaSkeleton';
import EmptyState from '../../components/EmptyState';
import { RootState } from '../../state/store';
import { useFetchSongs } from '../../hooks/fetchSongs';
import useOnPlay from '../../hooks/useOnPlay';
import { FavPlaylists } from '../Playlists/FavPlaylists';
import likeImg from '../../assets/img/liked.png';

export const Liked = () => {
  const { favoriteList, favorites, accountStorageReady } = useSelector((state: RootState) => state.global);
  const address = useSelector((state: RootState) => state.auth.user?.address);
  const [mode, setMode] = useState('songs');
  const { getLikedSongs } = useFetchSongs();
  const onPlay = useOnPlay(favoriteList, 'likedPlaylist');

  return (
    <div className="h-full w-full overflow-y-auto rounded-xl bg-neutral-900 pb-6">
      <Header>
        <div className="mb-6 flex gap-3">
          {['songs', 'playlists'].map((tab) => <button type="button" key={tab} onClick={() => setMode(tab)} aria-pressed={mode === tab}
            className={`rounded-full px-4 py-2 text-sm ${mode === tab ? 'bg-emerald-500 text-white hover:bg-emerald-400 active:bg-emerald-600' : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'}`}>{tab === 'songs' ? 'Liked Songs' : 'Liked Playlists'}</button>)}
        </div>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
          <div className="relative h-44 w-44 shrink-0 overflow-hidden rounded-xl shadow-lg">
            <img src={likeImg} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">Your collection</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-5xl">{mode === 'songs' ? 'Liked Songs' : 'Liked Playlists'}</h1>
            <p className="mt-3 text-sm leading-relaxed text-neutral-300">All your favorites, in one place.</p>
          </div>
        </div>
        {mode === 'songs' && <button type="button" disabled={favoriteList.length === 0} onClick={() => favoriteList[0] && onPlay(favoriteList[0].id)}
          className="mt-6 flex items-center gap-3 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-white shadow-lg shadow-emerald-500/25 hover:bg-emerald-400 active:bg-emerald-600 disabled:opacity-50"><FaPlay size={20} />Play All</button>}
      </Header>
      {address && !accountStorageReady ? <div className="px-6"><MediaSkeleton layout="list" count={6} /></div> : mode === 'playlists' ? <FavPlaylists /> : (
        <>
          {favoriteList.length === 0 ? <EmptyState title="Your favorites start here" description="Tap the heart on a song to keep it close." href="/newest" action="Browse Music" /> : <SearchContent songs={favoriteList} playlistId="likedPlaylist" />}
          {favorites && <LazyLoad onLoadMore={getLikedSongs} />}
        </>
      )}
    </div>
  );
};
