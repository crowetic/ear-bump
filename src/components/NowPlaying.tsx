import * as Dialog from '@radix-ui/react-dialog';
import { useRef, useState, type ReactNode } from 'react';
import { FiChevronDown, FiChevronUp } from 'react-icons/fi';
import { BsSoundwave } from 'react-icons/bs';
import { artistName, songCategory } from '../utils/songMetadata';
import type { Song } from '../types';
import { SongCover } from './SongCover';
import LikeButton from './LikeButton';
import PlayerControls from './PlayerControls';
import { AddToPlaylistButton } from './AddToPlayistButton';

export function ExpandPlayer({ song, ready }: { song: Song; ready: boolean }) {
  return <Dialog.Trigger aria-label={`Open Now Playing for ${song.title}`}
    className="flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left hover:bg-white/5">
    <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg">
      <SongCover song={song} player={ready} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-semibold text-white">{song.title}</span>
      <span className="block truncate text-xs text-neutral-300">{artistName(song) || song.name}</span>
    </span>
    <FiChevronUp size={18} className="shrink-0 text-emerald-300" aria-hidden="true" />
  </Dialog.Trigger>;
}

// Keep the dialog and its focus scope mounted across changes to the keyed track.
// Only its transport controls are supplied by the active audio or retrieval view.
export function NowPlaying({ song, children }: {
  song: Song;
  children: (target: HTMLDivElement | null) => ReactNode;
}) {
  const [target, setTarget] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const details = [song.album, songCategory(song)].filter(Boolean).join(' · ');
  return <Dialog.Root onOpenChange={expanded => { if (!expanded) setOpen(false); }}>
    {children(target)}
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-black" />
      <Dialog.Content onEscapeKeyDown={event => {
        if (!open) return;
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }} className="fixed inset-0 z-50 overflow-y-auto bg-gradient-to-b from-emerald-950 via-neutral-900 to-black text-white">
        <div className="mx-auto flex min-h-full max-w-lg flex-col justify-center gap-5 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-[44px_1fr_44px] items-center">
            <Dialog.Close aria-label="Minimize player" className="grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"><FiChevronDown size={24} /></Dialog.Close>
            <Dialog.Title className="text-center text-sm font-semibold tracking-wide">Now Playing</Dialog.Title>
            <BsSoundwave aria-hidden="true" className="justify-self-center text-emerald-400" size={28} />
          </div>
          <div className="mx-auto aspect-square w-full max-w-[min(45vh,24rem)] overflow-hidden rounded-2xl shadow-2xl">
            <SongCover key={JSON.stringify([song.name, song.id])} song={song} />
          </div>
          <div className="flex min-w-0 items-center gap-4">
            <div className="min-w-0 flex-1" aria-live="polite" aria-atomic="true">
              <h2 className="break-words text-2xl font-bold tracking-tight">{song.title}</h2>
              <Dialog.Description className="break-words text-emerald-200">{artistName(song) || song.name}</Dialog.Description>
              {details && <p className="mt-1 break-words text-sm text-neutral-400">{details}</p>}
            </div>
            <AddToPlaylistButton song={song} />
            <LikeButton songId={song.id} name={song.name} service={song.service} songData={song} />
          </div>
          <div ref={setTarget} />
          <div className="relative flex justify-center [&_button]:min-h-[40px]">
            <PlayerControls panel={{ open, setOpen, trigger }} />
          </div>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
