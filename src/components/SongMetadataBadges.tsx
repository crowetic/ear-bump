import useLegacyGenres from '../hooks/useLegacyGenres';
import { applyLegacyGenres } from '../utils/legacyGenres';
import type { Song } from '../types';
import { formatDuration, songCategory, songReleaseDate } from '../utils/songMetadata';
import { songSource } from '../utils/songResources';

const SongMetadataBadges = ({ song: rawSong }: { song: Song }) => {
  const { index } = useLegacyGenres();
  const song = applyLegacyGenres(rawSong, index);
  const source = song.source || songSource(song.id);
  const genre = songCategory(song) || 'Uncategorized';
  const releaseDate = songReleaseDate(song);
  return <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] leading-4 text-neutral-400">
    {source && <span className="rounded-full bg-emerald-500/10 px-2 text-emerald-300">{source === 'q-music' ? 'Q-Music' : 'ear-bump'}</span>}
    <span>{genre}</span>
    {song.mood && <span className="rounded-full bg-teal-500/10 px-2 text-teal-300">{song.mood}</span>}
    {song.bpm !== undefined && <span>{song.bpm} BPM</span>}
    {song.duration !== undefined && <span>{formatDuration(song.duration)}</span>}
    {releaseDate && <span title={song.releaseDate ? 'Release date' : 'QDN publish date'}>{releaseDate.slice(0, 10)}</span>}
    {song.explicit === true && <span aria-label="Explicit content" className="rounded bg-neutral-600 px-1 text-neutral-200">E</span>}
    {song.tags?.length ? <span className="truncate" title={song.tags.join(', ')}>{song.tags.map((tag) => `#${tag}`).join(' ')}</span> : null}
  </span>;
};
export default SongMetadataBadges;
