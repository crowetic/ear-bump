import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import type { PlayList } from '../state/features/globalSlice';
import { scanPlaylists, searchPlaylists } from '../utils/playlistSearch';
import { selectPlaylists } from './useSongCatalog';

export function usePlaylistIndex() {
  const [rows, setRows] = useState<PlayList[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Keep search metadata separate from the hydrated playlist browser and its offset.
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 60000);
    setLoading(true);
    setFailed(false);
    setRows([]);
    void scanPlaylists(controller.signal, page => setRows(previous => previous.concat(page)))
      .catch(() => { if (active) setFailed(true); })
      .finally(() => {
        clearTimeout(timeout);
        if (active) setLoading(false);
      });
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [attempt]);

  return { rows, loading, failed, retry: () => setAttempt(value => value + 1) };
}

export default function usePlaylistSearch(query: string) {
  const cached = useSelector(selectPlaylists);
  const { rows, ...status } = usePlaylistIndex();
  const matches = useMemo(() => searchPlaylists(rows, cached, query), [rows, cached, query]);
  return { matches, ...status };
}
