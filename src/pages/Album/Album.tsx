import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ReleaseGrid } from '../../components/ReleaseGrid';
import { artistPath, discography, trackOrder } from '../../utils/artists';
import useCategorySongs from '../../hooks/useCategorySongs';
import TrackCollection from '../../components/TrackCollection';
import useSongCatalog from '../../hooks/useSongCatalog';
import { artistName, formatDuration, normalizeName } from '../../utils/songMetadata';

export const Album = () => {
  const { name = '' } = useParams();
  const catalog = useSongCatalog();
  const { loading, error } = useCategorySongs();
  const [params] = useSearchParams();
  const credit = params.get('artist');
  const songs = useMemo(() => catalog.filter(song => normalizeName(song.album || '') === normalizeName(name)
    && (credit === null || normalizeName(artistName(song)) === normalizeName(credit))).sort(trackOrder), [catalog, name, credit]);
  const groups = discography(songs);
  if (credit === null && groups.length > 1) {
    return <div className="h-full overflow-y-auto rounded-xl bg-neutral-900 p-6">
      <Link to="/search" className="text-emerald-300">Search</Link>
      <h1 className="my-4 break-words text-3xl font-bold">{name}</h1>
      <p className="mb-4">Choose an artist credit for this album title.</p>
      {loading && <p role="status">Loading catalog…</p>}
      {error && <p role="alert">{error}</p>}
      <ReleaseGrid releases={groups} />
    </div>;
  }
  const artists = [...new Set(songs.map(artistName).filter(Boolean))];
  const duration = songs.reduce((total, song) => total + (song.duration || 0), 0);
  const allDurationsKnown = songs.length > 0 && songs.every((song) => song.duration !== undefined);

  return <TrackCollection title={name} kind="Album" songs={songs} loading={loading} error={error} subtitle={
    <>
      <p>{artists.map((artist, index) => <span key={artist}>
        {index > 0 && ', '}<Link className="hover:underline" to={artistPath(artist)}>{artist}</Link>
      </span>)}</p>
      <p className="mt-2 text-sm">{allDurationsKnown ? `${formatDuration(duration)} total` : duration > 0 ? `${formatDuration(duration)} known duration (some tracks unavailable)` : 'Duration unavailable'}</p>
    </>
  }>
    {songs.some(song => song.notes || song.trackNumber || song.discNumber) && <details className="mb-4 px-6 text-sm">
      <summary className="cursor-pointer text-emerald-300">Track order and credits</summary>
      <ol className="mt-3 space-y-3">
        {songs.map(song => <li key={JSON.stringify([song.name, song.id])} className="break-words">
          {song.discNumber && `Disc ${song.discNumber} · `}{song.trackNumber && `${song.trackNumber}. `}{song.title} · @{song.name}
          {song.notes && <p className="whitespace-pre-wrap text-neutral-400">{song.notes}</p>}
        </li>)}
      </ol>
    </details>}
  </TrackCollection>;
};
