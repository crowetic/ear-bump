import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useEmbeddedCover } from '../hooks/useEmbeddedCover';
import { setImageCoverHash } from '../state/features/globalSlice';
import type { RootState } from '../state/store';
import type { Song } from '../types';
import { coverKey } from '../utils/coverKey';
import { resourcePath } from '../utils/songResources';
import { toBase64 } from '../utils/toBase64';
import radioImg from '../assets/img/radio-cassette.webp';

// Mount only for the active player after its published thumbnail fails.
// Browsing a list must never trigger a scan of every audio resource.
const RecoverCover = ({ song }: { song: Song }) => {
  const playing = useSelector((state: RootState) => state.global.isPlaying);
  const dispatch = useDispatch();
  const { name, id } = song;
  const [started, setStarted] = useState(playing);
  useEffect(() => { if (playing) setStarted(true); }, [playing]);
  const { cover } = useEmbeddedCover(started ? resourcePath('AUDIO', name, id) : undefined);
  useEffect(() => {
    if (!cover) return;
    let active = true;
    void toBase64(cover).then(url => {
      if (active && typeof url === 'string') dispatch(setImageCoverHash({ name, id, url, embedded: true }));
    }).catch(() => undefined);
    return () => { active = false; };
  }, [cover, dispatch, name, id]);
  return null;
};

export const SongCover = ({ song, thumbnail, player = false }: { song: Song; thumbnail?: string; player?: boolean }) => {
  const key = coverKey(song.name, song.id);
  const dispatch = useDispatch();
  const cached = useSelector((state: RootState) => state.global.imageCoverHash[key]);
  const embedded = useSelector((state: RootState) => state.global.embeddedKeys.includes(key));
  const [failed, setFailed] = useState<string>();
  // Another view may have successfully reloaded this same URL and replaced
  // the cached embedded picture. Give the verified publisher image a new try.
  useEffect(() => { if (!embedded) setFailed(undefined); }, [embedded]);
  const reference = song.coverArt;
  const published = reference?.service === 'THUMBNAIL'
    ? resourcePath('THUMBNAIL', reference.name, reference.identifier)
    : resourcePath('THUMBNAIL', song.name, song.id);
  const src = (!embedded && cached) || thumbnail || published;
  const missing = failed === src;
  return <>
    <img loading={player ? 'eager' : 'lazy'} src={missing ? (embedded && cached) || radioImg : src} alt=""
      onError={() => setFailed(src)}
      onLoad={() => {
        if (!missing && embedded) dispatch(setImageCoverHash({ name: song.name, id: song.id, url: src, verified: true }));
      }} className="h-full w-full object-cover" />
    {player && missing && !embedded && <RecoverCover key={key} song={song} />}
  </>;
};
