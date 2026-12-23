import { isUploadGenre, uploadGenres } from '../utils/uploadGenres';
import { useEmbeddedCover, usePreview } from '../hooks/useEmbeddedCover';
import ShortUniqueId from 'short-unique-id';
import { useEffect, useState } from 'react';
import { albumNumber, AlbumDraft, draftKey, validateDraft, withDeadline } from '../utils/albumDraft';
import { readScopedStorage, updateScopedStorage } from '../utils/scopedStorage';
import { SubmitHandler, useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import Compressor from 'compressorjs';
import { useDispatch, useSelector, useStore } from 'react-redux';
import Modal from './Modal';
import Input from './Input';
import Button from './Button';
import useUploadModal from '../hooks/useUploadModal';
import { RootState } from '../state/store';
import { toBase64, objectToBase64 } from '../utils/toBase64';
import { addNewSong, setImageCoverHash } from '../state/features/globalSlice';
import { compactSongDescription, readAudioDuration } from '../utils/publishSongMetadata';
import { isoDate } from '../utils/songMetadata';
import type { Song } from '../types';

const uid = new ShortUniqueId();
interface UploadFields {
  title: string;
  author: string;
  album: string;
  trackNumber: string;
  discNumber: string;
  credits: string;
  description: string;
  genre: string;
  mood: string;
  bpm: string;
  duration: string;
  releaseDate: string;
  explicit: boolean;
  tags: string;
  song: FileList;
  image: FileList;
}

const compressImage = (image: File) => new Promise<Blob>((resolve, reject) => {
  new Compressor(image, { quality: 0.6, maxWidth: 300, mimeType: 'image/webp', success: resolve, error: reject });
});

const prepareArtwork = async (file: File) => {
  const data = await toBase64(new File([await compressImage(file)], 'cover.webp', { type: 'image/webp' }));
  if (typeof data !== 'string') throw new Error('Invalid image.');
  return data;
};

const imageDataUrl = (file: File) => withDeadline(prepareArtwork(file), 30000, 'Cover preparation timed out.');
const storageTimeout = 'Album draft storage timed out. Reopen to check the saved draft.';

const UploadModal = () => {
  const address = useSelector((state: RootState) => state.auth.user?.address);
  const [draft, setDraft] = useState<AlbumDraft | null>(null);
  const [sharedArt, setSharedArt] = useState('');
  const [draftBusy, setDraftBusy] = useState(false);
  const [draftFailed, setDraftFailed] = useState(false);
  const username = useSelector((state: RootState) => state.auth.user?.name);
  const dispatch = useDispatch();
  const store = useStore<RootState>();
  const [isLoading, setIsLoading] = useState(false);
  const uploadModal = useUploadModal();
  const { register, handleSubmit, reset, watch, resetField, getValues, setValue } = useForm<UploadFields>({
    defaultValues: { title: '', author: '', genre: '', album: '', trackNumber: '', discNumber: '', credits: '', description: '', mood: '', bpm: '',
      duration: '', releaseDate: '', explicit: false, tags: '' }
  });

  useEffect(() => {
    if (!address || !uploadModal.isOpen) return;
    let active = true;
    setDraftBusy(true);
    setDraftFailed(false);
    void withDeadline(readScopedStorage<AlbumDraft>(draftKey, address), 15000, storageTimeout)
      .then(value => { if (active) setDraft(value === null ? null : validateDraft(value)); })
      .catch(() => { if (active) setDraftFailed(true); })
      .finally(() => { if (active) setDraftBusy(false); });
    return () => { active = false; };
  }, [address, uploadModal.isOpen]);

  const audio = watch('song')?.[0];
  const custom = watch('image')?.[0];
  const { cover, checking } = useEmbeddedCover(uploadModal.isOpen ? audio : undefined);
  const preview = usePreview(custom || (sharedArt ? undefined : cover));
  const saveDraft = async (remove = false) => {
    if (!address || draftBusy || isLoading) return;
    setDraftBusy(true);
    try {
      const { album, author, genre, releaseDate, credits, discNumber } = getValues();
      const artwork = remove ? '' : custom ? await imageDataUrl(custom) : sharedArt || (cover ? await imageDataUrl(cover) : '');
      const next = remove ? null : validateDraft({ album, author, genre, releaseDate, credits, discNumber, artwork });
      await withDeadline(updateScopedStorage<AlbumDraft | null>(draftKey, address, () => next), 15000, storageTimeout);
      setDraft(next);
      if (remove) setSharedArt('');
      toast.success(remove ? 'Album draft removed.' : 'Album draft saved on this device.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the album draft.');
    } finally { setDraftBusy(false); }
  };

  const loadDraft = () => {
    if (!draft) return;
    for (const field of ['author', 'album', 'genre', 'discNumber', 'releaseDate', 'credits'] as const) {
      setValue(field, draft[field]);
    }
    setSharedArt(draft.artwork);
  };

  const onChange = (open: boolean) => { if (!open && !draftBusy && !isLoading) { setSharedArt(''); reset(); uploadModal.onClose(); } };
  const onSubmit: SubmitHandler<UploadFields> = async (values) => {
    if (!address || !username) { toast.error('Please authenticate'); return; }
    const songFile = values.song?.[0];
    const imageFile = values.image?.[0] || (!sharedArt && songFile === audio ? cover : undefined);
    if (draftBusy || isLoading) return;
    if (!songFile || (!imageFile && !sharedArt) || !values.title.trim() || !values.author.trim() || !isUploadGenre(values.genre)) {
      toast.error('Please add a title, artist, genre, audio file and cover.'); return;
    }
    setIsLoading(true);
    try {
      const imageData = imageFile ? await imageDataUrl(imageFile) : sharedArt;
      const compressedImg = imageData.split(',')[1];
      const cleanTitle = values.title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20) || 'song';
      const identifier = `earbump_song_${cleanTitle}_${uid(8)}`;
      const revision = uid(16);
      const now = Date.now();
      const releaseDate = values.releaseDate ? isoDate(values.releaseDate) : new Date(now).toISOString().slice(0, 10);
      if (!releaseDate) throw new Error('Please enter a valid release date.');
      const bpm = values.bpm.trim() ? Number(values.bpm) : undefined;
      const duration = values.duration.trim() ? Number(values.duration) : await readAudioDuration(songFile);
      if (bpm !== undefined && (!Number.isFinite(bpm) || bpm <= 0)) throw new Error('BPM must be a positive number.');
      if (duration !== undefined && (!Number.isFinite(duration) || duration < 0)) throw new Error('Duration must be zero or more seconds.');
      const song: Song = {
        id: identifier, name: username, service: 'AUDIO', source: 'ear-bump',
        title: values.title.trim(), author: values.author.trim(), artist: values.author.trim(),
        trackNumber: albumNumber(values.trackNumber), discNumber: albumNumber(values.discNumber),
        notes: values.credits.trim() || undefined,
        album: values.album.trim() || undefined, genre: values.genre, mood: values.mood.trim() || undefined,
        description: values.description.trim(), bpm, duration, releaseDate, explicit: values.explicit,
        tags: [...new Set(values.tags.split(',').map((tag) => tag.trim()).filter(Boolean))],
        created: now, updated: now,
        audio: { name: username, service: 'AUDIO', identifier, bytes: songFile.size, filename: songFile.name, mimeType: songFile.type },
        coverArt: { name: username, service: 'THUMBNAIL', identifier }
      };
      const description = compactSongDescription(song, revision);
      const fields = { title: song.title, artist: song.artist, author: song.author, album: song.album,
        description: song.description, genre: song.genre, mood: song.mood, bpm: song.bpm, duration: song.duration,
        trackNumber: song.trackNumber, discNumber: song.discNumber, notes: song.notes,
        releaseDate: song.releaseDate, explicit: song.explicit, tags: song.tags };
      const descriptor = { schema: 'earbump.song.v1', publisher: username, identifier, revision,
        fields, audio: song.audio, coverArt: song.coverArt };
      const documentData = await withDeadline(objectToBase64(descriptor), 15000, 'Song metadata preparation timed out.');
      const sameAccount = () => store.getState().auth.user?.address === address && store.getState().auth.user?.name === username;
      if (!sameAccount()) return;
      const result = await withDeadline(qortalRequest({ action: 'PUBLISH_MULTIPLE_QDN_RESOURCES', resources: [
        { name: username, service: 'AUDIO', file: songFile, title: song.title, description, identifier, filename: songFile.name },
        { name: username, service: 'DOCUMENT', data64: documentData, title: 'ear-bump song metadata', identifier },
        { name: username, service: 'THUMBNAIL', data64: compressedImg, identifier }
      ] }), 120000, `Publication status unknown. Check your Library and Hub before retrying ${identifier}.`);
      if (!sameAccount()) return;
      if (result == null || result?.error || result === false) throw new Error(typeof result?.message === 'string' ? result.message : 'Song publication failed.');
      dispatch(addNewSong({ ...song, metadataDescription: description }));
      dispatch(setImageCoverHash({ url: `data:image/webp;base64,${compressedImg}`, id: identifier, name: username }));
      toast.success('Song created!');
      setSharedArt('');
      reset();
      uploadModal.onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to publish the song.');
    } finally { setIsLoading(false); }
  };

  return <Modal title="Add a song" description="Choose an audio file to use its embedded cover, or select your own image."
    isOpen={uploadModal.isOpen} onChange={onChange}>
    <form onSubmit={handleSubmit(onSubmit, () => toast.error('Check required fields and song detail lengths.'))} className="flex flex-col gap-y-4">
      {draft && !draftFailed && <div className="rounded-lg bg-neutral-900 p-3 text-sm">
        <p className="break-words">Album draft · {draft.album} by {draft.author}</p>
        <div className="mt-2 flex justify-between">
          <button type="button" disabled={isLoading || draftBusy} className="text-emerald-300" onClick={loadDraft}>Use album draft</button>
          <button type="button" disabled={isLoading || draftBusy} onClick={() => void saveDraft(true)}>Delete draft</button>
        </div>
      </div>}
      {draftFailed && <p role="alert">Album draft unavailable. You can still upload a song.</p>}
      {(['title', 'author'] as const).map((field) => <label key={field} className="text-sm text-neutral-300">
        {field === 'author' ? 'Artist' : 'Song title'} *
        <Input disabled={isLoading} maxLength={field === 'title' ? 35 : 100} {...register(field, { required: true, maxLength: field === 'title' ? 35 : 100 })} required />
      </label>)}
      <label className="text-sm text-neutral-300">Genre *
        <select {...register('genre', { required: true, validate: isUploadGenre })} required disabled={isLoading}
          className="mt-1 w-full rounded-md border border-transparent bg-neutral-700 p-3 text-sm text-white focus:border-emerald-400">
          <option value="" disabled>Choose a genre</option>
          {Object.entries(uploadGenres).map(([group, genres]) => (
            <optgroup key={group} label={group}>
              {genres.map(genre => <option key={genre} value={genre}>{genre}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <details className="text-sm text-neutral-300"><summary className="cursor-pointer text-emerald-300">More song details</summary>
        <div className="mt-3 flex flex-col gap-3">
          {(['album', 'description', 'mood', 'tags'] as const).map((field) => <label key={field}>
            {field === 'tags' ? 'Tags (comma separated)' : field.charAt(0).toUpperCase() + field.slice(1)}
            <Input disabled={isLoading} maxLength={2000} {...register(field, { maxLength: 2000 })} />
          </label>)}
          <div className="grid grid-cols-2 gap-2">
            <label>Disc number<Input disabled={isLoading} type="number" min="1" max="9999" {...register('discNumber')} /></label>
            <label>Track number<Input disabled={isLoading} type="number" min="1" max="9999" {...register('trackNumber')} /></label>
          </div>
          <label>Credits and notes<Input disabled={isLoading} maxLength={2000} {...register('credits')} /></label>
          <label>BPM<Input disabled={isLoading} type="number" min="1" step="any" {...register('bpm')} /></label>
          <label>Duration (seconds; detected from audio if blank)<Input disabled={isLoading} type="number" min="0" step="any" {...register('duration')} /></label>
          <label>Release date (today if blank)<Input disabled={isLoading} type="date" {...register('releaseDate')} /></label>
          <label className="flex items-center gap-2"><input type="checkbox" disabled={isLoading} {...register('explicit')} /> Explicit content</label>
        </div>
      </details>
      <label className="text-sm text-neutral-300">Audio file *<Input disabled={isLoading} type="file" accept="audio/*" {...register('song', { required: true })} required /></label>
      <label className="text-sm text-neutral-300">Cover image{cover || sharedArt ? ' (optional override)' : ' *'}
        <Input disabled={isLoading} type="file" accept="image/*" {...register('image')} required={!cover && !sharedArt && !checking} />
      </label>
      <div className="flex items-center gap-3 text-sm text-neutral-300" role="status">
        {(preview || sharedArt) && <img src={preview || sharedArt} className="h-16 w-16 rounded-lg object-cover" alt="Cover preview" />}
        <div>
          {custom ? 'Using selected cover' : sharedArt ? 'Using album draft cover' : checking ? 'Checking for embedded artwork…' : cover ? 'Using embedded cover' :
            audio ? 'No usable embedded cover found. Choose an image above.' : 'Select an audio file to check its artwork.'}
          {!custom && sharedArt && <button type="button" disabled={isLoading} onClick={() => setSharedArt('')}
            className="block text-emerald-300">Remove draft cover from this song</button>}
          {custom && <button type="button" disabled={isLoading} onClick={() => resetField('image')}
            className="block text-emerald-300 hover:underline">Remove selected image</button>}
        </div>
      </div>
      {address && !draftFailed && <div className="text-xs text-neutral-300">
        <p>Save one album draft for this account on this device. Includes artist, album, genre, disc, credits, release date and current cover. Audio and track details are excluded.</p>
        <button type="button" disabled={draftBusy || isLoading || (checking && !sharedArt && !custom)}
          className="mt-2 text-sm text-emerald-300 underline" onClick={() => void saveDraft()}>
          {draft ? 'Replace saved album draft' : 'Save album draft'}
        </button>
      </div>}
      <Button disabled={draftBusy || isLoading || (checking && !custom && !sharedArt)} type="submit">{isLoading ? 'Publishing…' : 'Create'}</Button>
    </form>
  </Modal>;
};
export default UploadModal;
