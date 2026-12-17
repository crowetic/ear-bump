import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-hot-toast';
import PlaylistHeader from '../../components/PlaylistHeader';
import MediaSkeleton from '../../components/MediaSkeleton';
import EmptyState from '../../components/EmptyState';
import SearchContent from '../../components/SearchContent';
import type { RootState } from '../../state/store';
import { addToPlaylistHashMap, PlayList, setNewPlayList } from '../../state/features/globalSlice';
import { playlistKey, fetchPlaylist } from '../../utils/playlistSearch';
import useOnPlay from '../../hooks/useOnPlay';
import useFavorites from '../../hooks/useFavorites';

interface Props {
  name: string;
  playlistId: string;
  summary?: PlayList;
}

export const PlaylistStandalone = ({ name, playlistId, summary }: Props) => {
  const key = playlistKey({ user: name, id: playlistId });
  const username = useSelector((state: RootState) => state.auth.user?.name);
  const storageReady = useSelector((state: RootState) => state.global.accountStorageReady);
  const cached = useSelector((state: RootState) => state.global.playlistHash[key]);
  const liked = useSelector((state: RootState) => state.global.favoritesPlaylist?.some(item => playlistKey(item) === key));
  const dispatch = useDispatch();
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const current = Boolean(summary && cached &&
    (cached.updated || cached.created || 0) >= (summary.updated || summary.created || 0));
  const playlist = current || loaded ? cached : undefined;
  const saving = useRef(false);
  const { togglePlaylist } = useFavorites();

  useEffect(() => {
    if (current) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      setFailed(true);
    }, 60000);
    void fetchPlaylist(name, playlistId, summary).then(data => {
      if (controller.signal.aborted) return;
      dispatch(addToPlaylistHashMap(data));
      setLoaded(true);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => clearTimeout(timeout));
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [dispatch, name, playlistId, current, summary, attempt]);

  const songs = useMemo(() => (playlist?.songs || []).map(song => ({
    ...song, id: song.identifier, author: song.author || song.artist || ''
  })), [playlist]);
  const onPlay = useOnPlay(songs);
  const handleLike = async () => {
    if (saving.current || !playlist || !storageReady) return;
    saving.current = true;
    try { await togglePlaylist(playlist); }
    catch { toast.error('Could not update playlist likes.'); }
    finally { saving.current = false; }
  };

  return (
    <div className={`${summary ? '' : 'h-full overflow-y-auto'} w-full rounded-xl bg-neutral-900 pb-6`}>
      {!failed && <PlaylistHeader songs={songs} playlist={playlist || null} isLiked={Boolean(liked)} storageReady={storageReady}
        canEdit={Boolean(username && username === playlist?.user)}
        onPlay={() => songs[0] && onPlay(songs[0].id)} onLike={handleLike}
        onEdit={() => dispatch(setNewPlayList(playlist))} />}
      {playlist ? <SearchContent songs={songs} /> : failed ? (
        <div className="text-center">
          <button className="mt-6 text-emerald-300 underline" onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>Retry playlist</button>
          <EmptyState title="Playlist unavailable" description="This playlist could not be loaded from QDN. Try browsing another collection." href="/playlists" action="Browse Playlists" />
        </div>
      ) : <div className="mt-4 px-6"><MediaSkeleton layout="list" count={6} /></div>}
    </div>
  );
};
