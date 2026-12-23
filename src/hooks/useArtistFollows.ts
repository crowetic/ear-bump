import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { readArtists, updateArtists } from '../utils/artists';
import { readScopedStorage, updateScopedStorage } from '../utils/scopedStorage';

const key = 'artistFollows.v1';

// Consumers remount on account change, so pending reads and writes cannot
// switch the visible account's list.
export function useArtistFollows(address?: string) {
  const [names, setNames] = useState<string[]>([]);
  const [busy, setBusy] = useState(Boolean(address));
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!address) return;
    let active = true;
    void readScopedStorage(key, address).then(readArtists)
      .then(items => { if (active) setNames(items); })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [address]);

  const change = async (name: string, follow: boolean) => {
    if (!address || failed || busy) return;
    setBusy(true);
    try {
      setNames(await updateScopedStorage<string[]>(key, address, value => updateArtists(value, name, follow)));
    } catch {
      toast.error('Could not update your followed artists.');
    } finally { setBusy(false); }
  };
  return { names, change, busy, failed };
}
