import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import TrackCollection from '../../components/TrackCollection';
import { ReleaseGrid } from '../../components/ReleaseGrid';
import useSongCatalog from '../../hooks/useSongCatalog';
import useCategorySongs from '../../hooks/useCategorySongs';
import { useArtistFollows } from '../../hooks/useArtistFollows';
import type { RootState } from '../../state/store';
import { discography, knownArtist, newestFirst } from '../../utils/artists';
import { artistName, normalizeName, songCategory } from '../../utils/songMetadata';

function ArtistFollow({ address, name }: { address?: string; name: string }) {
  const { names, change, busy, failed } = useArtistFollows(address);
  const following = names.some(item => normalizeName(item) === normalizeName(name));
  return <div className="mt-3">
    <div className="flex flex-wrap items-center gap-3">
      <button className="rounded-full border border-emerald-400 px-4 py-2 text-sm text-emerald-200 disabled:opacity-50"
        disabled={!address || busy || failed} aria-pressed={following} onClick={() => change(name, !following)}>
        {following ? 'Unfollow artist' : 'Follow artist'}
      </button>
      <Link to="/following" className="text-sm text-emerald-300 hover:underline">My artist feed</Link>
    </div>
    <p className="mt-2 text-xs">{failed ? 'Followed artists unavailable. Reload to retry.' : address
      ? 'Follows this artist credit on this device across publishers. No node mirroring.'
      : 'Authenticate to follow this artist on this device.'}</p>
  </div>;
}

export const Artist = () => {
  const { name = '' } = useParams();
  const address = useSelector((state: RootState) => state.auth.user?.address);
  const { loading, error } = useCategorySongs();
  const catalog = useSongCatalog();
  const songs = useMemo(() => catalog.filter(song => normalizeName(artistName(song)) === normalizeName(name))
    .sort(newestFirst), [catalog, name]);
  const releases = useMemo(() => discography(songs), [songs]);
  const genres = [...new Set(songs.map(songCategory).filter(Boolean))].slice(0, 5);
  const publishers = new Set(songs.map(song => normalizeName(song.name)));
  return <TrackCollection title={name} kind="Artist" songs={songs} loading={loading} error={error}
    subtitle={songs.length > 0 && <>
      <p className="break-words">{genres.join(' · ')}</p>
      <p className="text-sm">{releases.length} albums · {publishers.size} QDN publishers</p>
      {knownArtist(name) && <ArtistFollow key={address} address={address} name={artistName(songs[0])} />}
    </>}>
    {releases.length > 0 && <section className="mb-6 px-6">
      <h2 className="mb-3 text-xl font-bold text-white">Discography</h2>
      <ReleaseGrid releases={releases} />
    </section>}
    {songs.length > 0 && <h2 className="mb-3 px-6 text-xl font-bold text-white">Tracks by newest upload</h2>}
  </TrackCollection>;
};
