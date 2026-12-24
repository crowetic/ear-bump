import { useEffect, useRef, useState } from 'react';
import { useSelector, useStore } from 'react-redux';
import { Link } from 'react-router-dom';
import { FiArrowDown, FiArrowUp, FiDisc, FiTrash2 } from 'react-icons/fi';
import Header from '../../components/Header';
import Modal from '../../components/Modal';
import type { RootState } from '../../state/store';
import { addNewSong, setImageCoverHash } from '../../state/features/globalSlice';
import { albumPath } from '../../utils/artists';
import { type AlbumDraft, draftKey, validateDraft, withDeadline } from '../../utils/albumDraft';
import { accepted, albumSong, buildResources, fingerprint, identifier, orderedFiles,
  pending, reconcile, reportedFailures, type Release, services, titleFromFile, token, type Track } from '../../utils/albumPublish';
import { useEmbeddedCover } from '../../hooks/useEmbeddedCover';
import { exclusive, lockWarning, readRelease, saveRelease } from '../../utils/releaseStorage';
import { readScopedStorage } from '../../utils/scopedStorage';
import { imageDataUrl } from '../../utils/uploadArtwork';
import { uploadGenres } from '../../utils/uploadGenres';
import { readAudioDuration } from '../../utils/publishSongMetadata';
import { formatBytes } from '../../utils/publisherMirror';
import { formatDuration } from '../../utils/songMetadata';

const field = 'mt-1 block min-w-0 w-full rounded-lg border border-neutral-700 bg-neutral-900 p-2.5 text-sm text-white';
const action = 'rounded-full bg-emerald-400 px-5 py-3 text-sm font-semibold text-black disabled:opacity-40';
const secondary = 'rounded-full bg-neutral-800 px-4 py-2 text-sm hover:bg-neutral-700 disabled:opacity-40';
const icon = 'grid h-10 w-10 place-items-center rounded-full hover:bg-neutral-700 disabled:opacity-30';

function FeeEstimate({ count }: { count: number }) {
  const [fee, setFee] = useState<number>();
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    void fetch('/transactions/unitfee?txType=ARBITRARY', { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) return;
        const value = await response.text();
        if (/^\d+$/.test(value.trim()) && Number.isSafeInteger(Number(value) * count)) setFee(Number(value));
      }).catch(() => undefined).finally(() => clearTimeout(timeout));
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [count]);
  return <p className="text-sm">{fee === undefined ? 'Check the current fee in Hub.' :
    `Estimated fee for ${count} resources · ${(fee * count / 1e8).toFixed(8)} QORT. Check the final fee in Hub.`}</p>;
}

function emptyRelease(publisher: string): Release {
  return {
    publisher, token: token(), stamp: token(), attempted: false, submitted: [], tracks: [],
    album: '', author: '', credits: '', genre: '', discNumber: '1', artwork: '',
    releaseDate: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
  };
}

export function PublishAlbum() {
  const user = useSelector((state: RootState) => state.auth.user);
  if (!user?.address || !user.name) return <Header>
    <h1 className="text-2xl font-bold">Publish an album</h1>
    <p>Authenticate with a named Qortal account to prepare a public release.</p>
  </Header>;
  return <Editor key={JSON.stringify([user.address, user.name])} address={user.address} publisher={user.name} />;
}

function Editor({ address, publisher }: { address: string; publisher: string }) {
  const store = useStore<RootState>();
  const [release, setRelease] = useState(() => emptyRelease(publisher));
  const [draft, setDraft] = useState<AlbumDraft | null>(null);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState('Loading release…');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [checked, setChecked] = useState(false);
  const [consent, setConsent] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const stamp = useRef<string>();
  const files = useRef(new Map<string, File>());
  const alive = useRef(false);
  const current = () => alive.current && store.getState().auth.user?.address === address &&
    store.getState().auth.user?.name === publisher;
  const todo = pending(release);
  const complete = release.attempted && !todo.length;
  const audioNeeded = new Set(todo.filter(item => item.service === 'AUDIO').map(item => item.identifier));
  const missing = release.tracks.filter((track, index) =>
    audioNeeded.has(identifier(release, index)) && !files.current.has(track.fingerprint));
  const first = release.tracks[0];
  const { cover, checking } = useEmbeddedCover(!review && first ? files.current.get(first.fingerprint) : undefined);
  const bytes = release.tracks.reduce((sum, track) => sum + track.bytes, 0);

  useEffect(() => {
    alive.current = true;
    let active = true;
    void readRelease(address, publisher).then(saved => {
      if (!active) return;
      if (saved) {
        stamp.current = saved.stamp;
        setRelease(saved);
        setReview(true);
      }
      setLoaded(true);
    }).catch(() => { if (active) setError('Unable to load this account’s saved release. Reload to retry.'); })
      .finally(() => { if (active) setBusy(''); });
    void readScopedStorage<AlbumDraft>(draftKey, address).then(value => {
      if (active && value) setDraft(validateDraft(value));
    }).catch(() => { if (active) setNotice('Album draft unavailable. You can enter the details here.'); });
    return () => { active = false; alive.current = false; };
  }, [address, publisher]);

  const run = async (message: string, operation: () => Promise<void>) => {
    if (busy || !loaded) return;
    setBusy(message);
    setError('');
    setNotice('');
    try { await operation(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not complete this step. Check the release and try again.'); }
    finally { setBusy(''); }
  };

  // Only metadata, artwork and file fingerprints are persisted.
  const checkpoint = async (next: Release) => {
    const saved = await saveRelease(address, publisher, stamp.current, next);
    if (!saved) throw new Error('Could not save release.');
    stamp.current = saved.stamp;
    setRelease(saved);
    return saved;
  };

  const selectAudio = (selection: File[]) => run('Checking audio…', async () => {
    const tracks = [...release.tracks];
    const attached = new Map(files.current);
    const added = new Set<string>();
    let ignored = 0;
    for (const [i, file] of orderedFiles(selection).entries()) {
      if (!current()) return;
      setBusy(`Checking file ${i + 1} of ${selection.length}…`);
      if (!file.size || (!file.type.startsWith('audio/') && !/\.(mp3|wav|flac|m4a|aac|ogg|opus|aiff|alac)$/i.test(file.name))) {
        throw new Error('Choose nonempty audio files only.');
      }
      const hash = await fingerprint(file);
      if (attached.has(hash)) { ignored++; continue; }
      const existing = tracks.find(item => item.fingerprint === hash);
      if (!existing && review) { ignored++; continue; }
      if (!existing) {
        tracks.push({ title: titleFromFile(file.name), filename: file.name, bytes: file.size, mime: file.type,
          duration: await readAudioDuration(file), fingerprint: hash, explicit: false });
      }
      attached.set(hash, file);
      added.add(hash);
    }
    files.current = attached;
    setRelease({ ...release, tracks });
    setNotice(`${added.size} audio files attached.${ignored ? ' Skipped ' + ignored + ' duplicate or unmatched files.' : ''}`);
  });

  const move = (index: number, offset: number) => {
    const tracks = [...release.tracks];
    const [track] = tracks.splice(index, 1);
    if (offset) tracks.splice(index + offset, 0, track);
    else files.current.delete(track.fingerprint);
    setRelease({ ...release, tracks });
  };
  const editTrack = (index: number, patch: Partial<Track>) => {
    const tracks = [...release.tracks];
    tracks[index] = { ...tracks[index], ...patch };
    setRelease({ ...release, tracks });
  };

  const check = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try { return await reconcile(release, controller.signal); }
    finally { clearTimeout(timer); }
  };

  const publish = () => run('Preparing public resources…', () => exclusive(address, publisher, async () => {
    if (!review || !consent || !todo.length || missing.length || (release.attempted && !checked)) return;
    setConsent(false);
    setChecked(false);
    if (release.attempted) {
      const latest = await check();
      if (latest.submitted.length !== release.submitted.length) {
        await checkpoint(latest);
        setChecked(true);
        setNotice('More resources appeared on QDN. Review the updated list before continuing.');
        return;
      }
    }
    const resources = await withDeadline(buildResources(release, files.current), 60000, 'Metadata preparation timed out.');
    if (!current()) return;
    const account = await withDeadline(qortalRequest({ action: 'GET_USER_ACCOUNT' }), 30000, 'Hub could not confirm the publishing account.');
    if (account?.address !== address || !current()) throw new Error('Publishing account changed. Reload to continue.');
    const started = await checkpoint({ ...release, attempted: true });
    if (!current()) return;
    setBusy('Waiting for Hub. Keep this page open. Do not submit again.');
    let result: unknown;
    try {
      result = await withDeadline(qortalRequest({ action: 'PUBLISH_MULTIPLE_QDN_RESOURCES', resources }),
        3600000, 'Hub timed out.');
    } catch (reason) { result = reason; }
    const submitted = accepted(todo, result);
    const updated = await checkpoint({ ...started, submitted: [...started.submitted, ...submitted],
      failed: reportedFailures(todo, result) });
    if (current()) {
      const remaining = new Set(pending(updated).map(item => item.identifier));
      const sent = new Set(todo.map(item => item.identifier));
      updated.tracks.forEach((_, index) => {
        const song = albumSong(updated, index);
        if (!sent.has(song.id) || remaining.has(song.id)) return;
        store.dispatch(addNewSong({ ...song, created: Date.now() }));
        store.dispatch(setImageCoverHash({ name: publisher, id: song.id, url: updated.artwork }));
      });
      if (remaining.size) setError('Hub did not confirm every resource. Check QDN before retrying. A cancelled or interrupted request may have published some files.');
    }
  }));

  return <div className="h-full overflow-y-auto rounded-xl bg-neutral-900 pb-8">
    <Header>
      <Link to="/library" className="text-sm text-emerald-200 hover:underline">← Library</Link>
      <h1 className="mt-4 text-3xl font-bold text-white">{complete ? 'Release submitted' : review ? 'Review album' : 'Publish an album'}</h1>
      <p className="mt-2 break-words text-sm">Public QDN release under <strong>@{publisher}</strong>. Each track publishes audio, metadata and a cover.</p>
    </Header>
    <div className="mx-auto max-w-4xl space-y-5 px-4 sm:px-6">
      {!loaded && <p role="status">{error || busy}</p>}
      {loaded && <>
        {!navigator.locks && <p role="alert" className="text-amber-300">{lockWarning}</p>}
        <fieldset disabled={!!busy || !navigator.locks} className="min-w-0 space-y-5">
          {!review && draft && <button className={secondary + ' max-w-full break-words'} onClick={() => setRelease({ ...release,
            album: draft.album, author: draft.author, credits: draft.credits, genre: draft.genre,
            discNumber: draft.discNumber || '1', releaseDate: draft.releaseDate || release.releaseDate,
            artwork: draft.artwork || release.artwork })}>Use album draft · {draft.album}</button>}
          <div className="flex flex-col gap-5 sm:flex-row">
            <div className="w-full shrink-0 sm:w-44">
              <div className="mx-auto grid aspect-square w-40 place-items-center overflow-hidden rounded-xl bg-neutral-800">
                {release.artwork ? <img src={release.artwork} className="h-full w-full object-cover" alt="Album cover" /> : <FiDisc size={54} />}
              </div>
              {!review && <label className="mt-2 block text-sm">Shared cover<input className={field} type="file" accept="image/*"
                onChange={event => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) void run('Preparing cover…', async () => setRelease({ ...release, artwork: await imageDataUrl(file) }));
                }} /></label>}
              {!review && checking && <p className="mt-2 text-xs">Checking first track for artwork…</p>}
              {!review && cover && <button className="mt-2 text-sm text-emerald-300 underline" onClick={() =>
                run('Preparing cover…', async () => setRelease({ ...release, artwork: await imageDataUrl(cover) }))}>
                Use first track’s embedded cover
              </button>}
            </div>
            {review ? <div className="min-w-0 space-y-2 break-words">
              <h2 className="text-2xl font-bold text-white">{release.album}</h2>
              <p className="text-emerald-300">{release.author}</p>
              <p>{release.genre} · Disc {release.discNumber || 1} · {release.releaseDate}</p>
              <p className="whitespace-pre-wrap text-sm">{release.credits}</p>
            </div> : <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              {(['album', 'author', 'releaseDate', 'discNumber'] as const).map(key => <label key={key}>
                {{ album: 'Album title', author: 'Artist', releaseDate: 'Release date', discNumber: 'Disc number' }[key]}
                <input className={field} type={key === 'releaseDate' ? 'date' : 'text'} maxLength={key === 'author' ? 100 : 2000}
                  value={release[key]} onChange={event => setRelease({ ...release, [key]: event.target.value })} />
              </label>)}
              <label>Genre<select className={field} value={release.genre} onChange={event => setRelease({ ...release, genre: event.target.value })}>
                <option value="">Choose genre</option>
                {Object.entries(uploadGenres).map(([group, genres]) => <optgroup key={group} label={group}>
                  {genres.map(genre => <option key={genre}>{genre}</option>)}
                </optgroup>)}
              </select></label>
              <label>Credits and notes<input className={field} maxLength={2000} value={release.credits}
                onChange={event => setRelease({ ...release, credits: event.target.value })} /></label>
            </div>}
          </div>
          <div className="rounded-xl bg-neutral-800/60 p-4 text-sm">
            <h2 className="text-lg font-bold text-white">{release.tracks.length} tracks · {formatBytes(bytes)} of audio</h2>
            {!review && <p>Files are sorted by filename within each selection. Edit titles and move tracks to set the final numbering.</p>}
            {review && missing.length > 0 && <p>Reattach original files for the tracks marked below. File contents must match the saved release.</p>}
            {(!review || missing.length > 0) && <label className="mt-3 block">{review ? 'Reattach audio' : 'Add audio files'}
              <input className={field} type="file" accept="audio/*" multiple onChange={event => {
                const selection = Array.from(event.target.files || []);
                event.target.value = '';
                if (selection.length) void selectAudio(selection);
              }} /></label>}
          </div>
          <ol className="space-y-2">
            {release.tracks.map((track, index) => <li key={track.fingerprint} className="rounded-xl bg-neutral-800/70 p-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-emerald-300">{index + 1}</span>
                <div className="min-w-0 flex-1 basis-40">
                  {review ? <p className="break-words font-semibold text-white">{track.title}{track.explicit && ' · Explicit'}</p> :
                    <input className={field} maxLength={35} aria-label={`Track ${index + 1} title`} value={track.title}
                      onChange={event => editTrack(index, { title: event.target.value })} />}
                  <p className="mt-1 break-all text-xs text-neutral-400">{track.filename} · {formatBytes(track.bytes)} {track.duration ? '· ' + formatDuration(track.duration) : ''}</p>
                </div>
                {!review && <div className="flex items-center gap-1">
                  <label className="mr-2 text-xs"><input type="checkbox" checked={track.explicit}
                    onChange={event => editTrack(index, { explicit: event.target.checked })} /> Explicit</label>
                  <button className={icon} aria-label={`Move track ${index + 1} up`} disabled={!index} onClick={() => move(index, -1)}><FiArrowUp /></button>
                  <button className={icon} aria-label={`Move track ${index + 1} down`} disabled={index === release.tracks.length - 1} onClick={() => move(index, 1)}><FiArrowDown /></button>
                  <button className={icon} aria-label={`Remove track ${index + 1}`} onClick={() => move(index, 0)}><FiTrash2 /></button>
                </div>}
              </div>
              {missing.includes(track) && <p className="text-sm text-amber-300">Reattach audio file</p>}
              {review && <p className="mt-2 flex flex-wrap gap-3 text-xs">
                {services.map(service => <span key={service}>{service} · {release.submitted.includes(identifier(release, index) + ':' + service)
                  ? 'Submitted' : release.failed?.includes(identifier(release, index) + ':' + service)
                    ? 'Hub reported failure' : release.attempted ? 'Unconfirmed' : 'Ready'}</span>)}
              </p>}
              {release.attempted && <p className="mt-1 break-all text-xs text-neutral-400">{identifier(release, index)}</p>}
            </li>)}
          </ol>
          {!review && <>
            <p className="text-sm">Review saves this release on this device. Audio files stay outside the draft and must be reattached after leaving.</p>
            <button className={action} disabled={!release.tracks.length} onClick={() => run('Saving release…', () => exclusive(address, publisher, async () => {
              await checkpoint(release);
              setReview(true);
              setConsent(false);
            }))}>Save and review</button>
          </>}
          {review && !release.attempted && <button className={secondary} onClick={() => { setConsent(false); setReview(false); }}>Edit release</button>}
          {review && release.attempted && !complete && <div className="space-y-3 rounded-xl border border-amber-500/40 p-4 text-sm">
            <p>QDN indexing can lag. Check Hub activity first. A missing search result does not prove a transaction failed. Retrying can incur another fee.</p>
            <button className={secondary} onClick={() => run('Checking QDN…', () => exclusive(address, publisher, async () => {
              setConsent(false);
              setChecked(false);
              await checkpoint(await check());
              setChecked(true);
              setNotice('QDN check finished. Review remaining resources.');
            }))}>Check QDN</button>
          </div>}
          {review && !complete && (!release.attempted || checked) && <div className="space-y-4 rounded-xl bg-neutral-800 p-4">
            <FeeEstimate count={todo.length} />
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" className="mt-1" checked={consent} onChange={event => setConsent(event.target.checked)} />
              I authorize public publication of {todo.length} resources as @{publisher}. QDN fees may apply to each resource.
              {release.attempted && ' I checked Hub and want to retry only the unconfirmed resources.'}
            </label>
            <button className={action} disabled={!consent || !!missing.length} onClick={publish}>
              {release.attempted ? 'Retry unconfirmed resources' : 'Publish album'}
            </button>
          </div>}
          {complete && <p>All resources submitted or found on QDN. Indexing may take time. <Link className="text-emerald-300 underline" to={albumPath(release.album, release.author)}>View album</Link></p>}
          {stamp.current && <button className="text-sm underline" onClick={() => setDiscard(true)}>{complete ? 'Start another album' : 'Discard saved release'}</button>}
        </fieldset>
        <div role="status" className="break-words text-emerald-300">{busy || notice}</div>
        {error && <p role="alert" className="break-words text-amber-300">{error}</p>}
      </>}
    </div>
    <Modal isOpen={discard} onChange={setDiscard} title="Clear saved release?"
      description="This deletes the local recovery record. It cannot cancel Hub requests or remove anything already published.">
      <div className="flex justify-end gap-5">
        <button onClick={() => setDiscard(false)}>Cancel</button>
        <button onClick={() => {
          setDiscard(false);
          void run('Clearing…', () => exclusive(address, publisher, async () => {
            await saveRelease(address, publisher, stamp.current, null);
            stamp.current = undefined;
            files.current.clear();
            setRelease(emptyRelease(publisher));
            setReview(false);
            setConsent(false);
            setChecked(false);
          }));
        }}>Clear record</button>
      </div>
    </Modal>
  </div>;
}
