import { coverKey } from '../../utils/coverKey';
import { ResumePlayback } from '../../components/PlaybackSession';
import PrivateCollectionsComingSoon from '../../components/PrivateCollectionsComingSoon';
import { useEffect, useMemo, useRef, useState } from 'react';
import { shallowEqual, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AiFillHeart } from 'react-icons/ai';
import { BsShuffle } from 'react-icons/bs';
import { TbPlaylist } from 'react-icons/tb';
import Header from '../../components/Header';
import RecentlyPlayedSection from '../../components/RecentlyPlayedSection';
import SongItem from '../../components/SongItem';
import MediaSkeleton from '../../components/MediaSkeleton';
import EmptyState from '../../components/EmptyState';
import { RootState } from '../../state/store';
import { useFetchSongs } from '../../hooks/fetchSongs';
import useOnPlay from '../../hooks/useOnPlay';
import useSongCatalog from '../../hooks/useSongCatalog';
import { PlaylistStandalone } from '../Playlist/PlaylistStandalone';

export const Home = () => {
  const { songListRecent, recentlyPlayed, favorites, favoriteList, myPlaylists, favoritesPlaylist,
    randomPlaylist, currentSong, imageCoverHash, accountStorageReady } = useSelector((state: RootState) => ({
      songListRecent: state.global.songListRecent, recentlyPlayed: state.global.recentlyPlayed,
      favorites: state.global.favorites, favoriteList: state.global.favoriteList,
      myPlaylists: state.global.myPlaylists, favoritesPlaylist: state.global.favoritesPlaylist,
      randomPlaylist: state.global.randomPlaylist, currentSong: state.global.currentSong,
      imageCoverHash: state.global.imageCoverHash, accountStorageReady: state.global.accountStorageReady
    }), shallowEqual);
  const user = useSelector((state: RootState) => state.auth.user);
  const currentTrack = useSelector((state: RootState) => state.global.nowPlayingPlaylist.find(song => song.id === currentSong));
  const currentCover = currentTrack && imageCoverHash[coverKey(currentTrack.name, currentTrack.id)];
  const catalog = useSongCatalog();
  const { getRecentSongs, getRandomPlaylist, getMyPlaylists } = useFetchSongs();
  const requested = useRef(false);
  const requestedOwner = useRef<string>();
  const [checkedOwner, setCheckedOwner] = useState<string>();
  const [loading, setLoading] = useState(songListRecent.length === 0);
  const newest = useMemo(() => [...songListRecent].sort((a, b) => (b.created || 0) - (a.created || 0)).slice(0, 10), [songListRecent]);
  const playNewest = useOnPlay(newest);
  const playRandom = useOnPlay(catalog);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstVisit = (!user?.name || checkedOwner === user.name || myPlaylists.length > 0) && (!user?.address || accountStorageReady) && recentlyPlayed.length === 0 && favoriteList.length === 0 &&
    Object.keys(favorites?.songs || {}).length === 0 && myPlaylists.length === 0 && !favoritesPlaylist?.length;
  const tile = 'flex min-h-[76px] items-center gap-3 rounded-xl bg-white/5 px-4 py-4 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-1 hover:bg-white/10 hover:shadow-lg active:scale-[0.97]';

  useEffect(() => {
    if (requested.current || songListRecent.length > 0) return;
    requested.current = true;
    void getRecentSongs(0, 20).finally(() => setLoading(false));
  }, [getRecentSongs, songListRecent.length]);

  useEffect(() => { void getRandomPlaylist(); }, [getRandomPlaylist]);

  useEffect(() => {
    if (!user?.name || requestedOwner.current === user.name) return;
    requestedOwner.current = user.name;
    void getMyPlaylists().finally(() => setCheckedOwner(user.name));
  }, [getMyPlaylists, user?.name]);

  return (
    <div className="h-full w-full overflow-y-auto rounded-xl bg-neutral-900 pb-6">
      <Header className="relative isolate overflow-hidden from-emerald-900/70 to-neutral-900">
        {currentCover && <img src={currentCover} alt="" aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full scale-110 object-cover opacity-20 blur-2xl" />}
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{greeting}{user?.name ? `, ${user.name}` : ''}</h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-300">What are you listening to today?</p>
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Link to="/liked" className={tile}><AiFillHeart size={24} className="shrink-0 text-emerald-400" />Liked Songs</Link>
          <Link to="/playlists" className={tile}><TbPlaylist size={24} className="shrink-0 text-cyan-400" />Your Playlists</Link>
          <button type="button" disabled={catalog.length === 0} onClick={() => {
            const song = catalog[Math.floor(Math.random() * catalog.length)];
            if (song) playRandom(song.id);
          }} className={`${tile} disabled:opacity-50 disabled:hover:translate-y-0`}><BsShuffle size={24} className="shrink-0 text-teal-400" />Surprise Me</button>
        </div>
      </Header>
      {!currentSong && accountStorageReady && <ResumePlayback />}
      {firstVisit && <section className="mx-6 my-4 rounded-xl border border-emerald-500/20 bg-gradient-to-r from-emerald-900/30 to-neutral-800/60 p-6">
        <h2 className="text-xl font-bold tracking-tight text-white">Get Started</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutral-300">Welcome to ear-bump, your home for independent music on QDN. Discover a new favorite, like a song and make a playlist of your own.</p>
        <Link to="/newest" className="mt-4 inline-block rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-emerald-400 active:scale-[0.97] active:bg-emerald-600">Browse Music</Link>
      </section>}
      <PrivateCollectionsComingSoon />
      <RecentlyPlayedSection />
      <section className="px-6 py-5" aria-labelledby="newest-heading">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="newest-heading" className="text-xl font-bold tracking-tight text-white">Newest on QDN <span className="ml-2 rounded-full bg-cyan-400/10 px-2 py-1 text-xs font-semibold text-cyan-400">New</span></h2>
          <Link to="/newest" className="shrink-0 text-sm text-neutral-400 hover:text-white hover:underline">See all</Link>
        </div>
        {loading && newest.length === 0 ? <MediaSkeleton layout="row" /> : newest.length === 0 ? (
          <EmptyState title="No releases yet" description="New music published on QDN will appear here." href="/search" action="Search Music" />
        ) : <div className="flex gap-4 overflow-x-auto py-2 pb-3">
          {newest.map((song) => <div key={song.id} className="w-40 shrink-0"><SongItem data={song} onClick={playNewest} /></div>)}
        </div>}
      </section>
      {randomPlaylist && <section className="px-6 py-5">
        <h2 className="mb-4 text-xl font-bold tracking-tight text-white">Discover a Playlist (Shuffle)</h2>
        <PlaylistStandalone playlistId={randomPlaylist.id} name={randomPlaylist.user} />
      </section>}
    </div>
  );
};
