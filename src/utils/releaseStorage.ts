import { getScopedKey, readScopedStorage, updateScopedStorage } from './scopedStorage';
import { type Release, token, validateRelease } from './albumPublish';
import { withDeadline } from './albumDraft';

const key = (publisher: string) => 'albumPublication.v1.' + encodeURIComponent(publisher);
const timeout = 'Local storage timed out. Reload to check the saved release before continuing.';
export const lockWarning = 'Batch publishing needs Web Locks to prevent duplicate submissions. Use a supported browser in a secure context.';

export async function readRelease(address: string, publisher: string) {
  const value = await withDeadline(readScopedStorage<Release>(key(publisher), address), 15000, timeout);
  return value === null ? null : validateRelease(value, publisher);
}

export async function saveRelease(address: string, publisher: string, stamp: string | undefined, release: Release | null) {
  const next = release && validateRelease({ ...release, stamp: token() }, publisher);
  return withDeadline(updateScopedStorage<Release | null>(key(publisher), address, current => {
    if (current?.stamp !== stamp) throw new Error('This release changed. Reload before continuing.');
    return next;
  }), 15000, timeout);
}

// Hold the lock from the last check through the Hub response, including when
// the listener navigates away. The saved stamp rejects stale previews.
export async function exclusive(address: string, publisher: string, work: () => Promise<void>) {
  const id = getScopedKey(key(publisher), address);
  const conflict = 'A release operation is still running. Wait for Hub, then reload.';
  if (!navigator.locks) throw new Error(lockWarning);
  await navigator.locks.request(id, { ifAvailable: true }, async lock => {
    if (!lock) throw new Error(conflict);
    await work();
  });
}
