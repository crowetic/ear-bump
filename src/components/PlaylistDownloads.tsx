import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { FiDownload } from 'react-icons/fi';
import type { RootState } from '../state/store';
import type { Song } from '../types';
import { downloadPlaylist, DownloadProgress, uniqueAudio } from '../utils/playlistDownload';
import { formatBytes } from '../utils/publisherMirror';
import Modal from './Modal';

interface Job { title: string; songs: Song[] }
interface Status extends DownloadProgress { title: string; running: boolean }
const Downloads = createContext<{ busy: boolean; start: (job: Job) => void }>({ busy: false, start: () => undefined });

export const PlaylistDownloads = ({ children }: { children: ReactNode }) => {
  const [status, setStatus] = useState<Status>();
  const controller = useRef<AbortController>();
  const address = useSelector((state: RootState) => state.global.storageAddress);
  useEffect(() => {
    setStatus(undefined);
    return () => {
      controller.current?.abort();
      controller.current = undefined;
    };
  }, [address]);

  const start = ({ title, songs }: Job) => {
    if (controller.current) return;
    const task = new AbortController();
    controller.current = task;
    setStatus({ title, total: songs.length, ready: 0, failed: [], running: true });
    void downloadPlaylist(songs, task.signal, state => {
      if (!task.signal.aborted) setStatus({ ...state, title, running: true });
    }).finally(() => {
      if (controller.current !== task) return;
      controller.current = undefined;
      setStatus(previous => previous && { ...previous, running: false });
    });
  };
  const dismiss = () => {
    controller.current?.abort();
    controller.current = undefined;
    setStatus(undefined);
  };

  return <Downloads.Provider value={{ busy: !!status?.running, start }}>
    {status && <div className="flex items-center gap-3 bg-neutral-800 px-4 py-2 text-sm">
      <div role="status" className="min-w-0 flex-1">
        <p className="truncate">{status.title} · {status.ready}/{status.total} ready
          {status.failed.length > 0 && ` · ${status.failed.length} unavailable`}</p>
        {status.running && <progress aria-label="Playlist download" className="h-1 w-full accent-emerald-400"
          value={status.ready + status.failed.length} max={status.total} />}
      </div>
      {!status.running && status.failed.length > 0 && <button type="button" className="text-emerald-300"
        onClick={() => start({ title: status.title, songs: status.failed })}>Retry failed</button>}
      <button type="button" onClick={dismiss}>{status.running ? 'Stop download' : 'Dismiss'}</button>
    </div>}
    {children}
  </Downloads.Provider>;
};

export const PlaylistDownloadButton = ({ title, songs }: Job) => {
  const { busy, start } = useContext(Downloads);
  const [open, setOpen] = useState(false);
  const tracks = uniqueAudio(songs);
  const known = tracks.filter(song => (song.audio?.bytes || 0) > 0);
  const bytes = known.reduce((sum, song) => sum + Number(song.audio?.bytes), 0);
  return <>
    <button type="button" disabled={busy || !tracks.length} onClick={() => setOpen(true)}
      className="flex items-center gap-2 rounded-full border border-neutral-500 px-4 py-2 text-sm hover:border-white disabled:opacity-50">
      <FiDownload /> Pre-download playlist
    </button>
    {open && <Modal title="Pre-download playlist?" isOpen onChange={setOpen}
      description={`Prepare ${tracks.length} distinct audio tracks from “${title}” on your connected node.`}>
      <div className="space-y-4 text-sm">
        <p>{known.length > 0 && `${formatBytes(bytes)} reported for ${known.length} tracks. `}
          {known.length < tracks.length && `Size unknown for ${tracks.length - known.length} tracks.`}</p>
        <p>Keep Ear-Bump open while downloading. You can browse or play other music. Your node controls storage and may remove cached tracks later.</p>
        <p>Stopping cancels pending tracks. Requests already sent to the node may finish.</p>
        <div className="flex justify-end gap-4">
          <button type="button" onClick={() => setOpen(false)}>Cancel</button>
          <button type="button" disabled={busy} className="rounded-full bg-emerald-500 px-4 py-2 font-semibold text-black"
            onClick={() => { start({ title, songs: tracks }); setOpen(false); }}>Start download</button>
        </div>
      </div>
    </Modal>}
  </>;
};
