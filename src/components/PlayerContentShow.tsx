import { useContext } from 'react';
import { useSelector } from 'react-redux';
import { HiSpeakerWave } from 'react-icons/hi2';
import { FaUndoAlt } from 'react-icons/fa';
import MediaItem from './MediaItem';
import Slider from './Slider';
import { Song } from '../types';
import usePlayer from '../hooks/usePlayer';
import LikeButton from './LikeButton';
import { AddToPlaylistButton } from './AddToPlayistButton';
import { RootState } from '../state/store';
import { MyContext } from '../wrappers/DownloadWrapper';

interface PlayerContentProps {
  song: Song;
  percentLoaded: string;
}

export const PlayerContentShow = ({ song, percentLoaded }: PlayerContentProps) => {
  const { volume, setVolume } = usePlayer();
  const downloads = useSelector((state: RootState) => state.global.downloads);
  const currentSong = useSelector((state: RootState) => state.global.currentSong);
  const { downloadVideo } = useContext(MyContext);
  const refresh = () => {
    try {
      if (currentSong && downloads[currentSong]) downloadVideo(downloads[currentSong]);
    } catch (error) {
      console.error('Could not retry audio download', error);
    }
  };

  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:grid-cols-3">
      <div className="flex min-w-0 items-center gap-1">
        <div className="min-w-0 flex-1"><MediaItem showMetadata={false} data={song} /></div>
        <AddToPlaylistButton song={song} />
        <LikeButton songId={song.id} name={song.name} service={song.service} songData={song} />
        <button type="button" aria-label="Retry audio download" onClick={refresh} className="p-1 text-neutral-300 transition-colors hover:text-white"><FaUndoAlt size={20} /></button>
      </div>
      <div role="status" className="flex flex-col items-center gap-2 text-xs text-neutral-400">
        <div aria-hidden="true" className="h-2 w-20 animate-pulse rounded-full bg-neutral-700 sm:w-28" />
        <span>Loading {percentLoaded}</span>
      </div>
      <div className="hidden items-center justify-end gap-2 md:flex">
        <HiSpeakerWave size={20} className="text-neutral-300" />
        <div className="w-24"><Slider value={volume} onChange={setVolume} /></div>
      </div>
    </div>
  );
};
