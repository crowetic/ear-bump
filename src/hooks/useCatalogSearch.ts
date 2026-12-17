import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { upsertQueried } from '../state/features/globalSlice';
import { fetchSongPage, loadSongDescriptor, normalizeSongResource, SONG_PREFIXES } from '../utils/songResources';

// Each query owns its requests. Cleanup guards both descriptor hydration and pagination.
const useCatalogSearch = (query: string) => {
  const dispatch = useDispatch();
  const [cursor, setCursor] = useState({ query, page: 0 });
  const page = cursor.query === query ? cursor.page : 0;
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { setCursor({ query, page: 0 }); }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    const searchSongs = async (prefix: string) => {
      const resources = await fetchSongPage(prefix, page * 20, 20, query, controller.signal);
      if (controller.signal.aborted) return 0;
      const songs = resources.map(normalizeSongResource);
      dispatch(upsertQueried(songs));
      for (let start = 0; start < songs.length; start += 4) {
        const details = await Promise.allSettled(songs.slice(start, start + 4).map(loadSongDescriptor));
        if (controller.signal.aborted) return 0;
        dispatch(upsertQueried(details.flatMap((detail) => detail.status === 'fulfilled' ? [detail.value] : [])));
        if (details.some((detail) => detail.status === 'rejected')) setError('Some full song details are unavailable. Available metadata is shown.');
      }
      return resources.length;
    };
    setLoading(true);
    setError('');
    void Promise.allSettled(SONG_PREFIXES.map(searchSongs)).then((results) => {
      if (controller.signal.aborted) return;
      setHasMore(results.some((result) => result.status === 'fulfilled' && result.value === 20));
      if (results.some((result) => result.status === 'rejected')) setError('Some search results could not be loaded. Please try again.');
      setLoading(false);
    });
    return () => controller.abort();
  }, [query, page, dispatch]);

  return { loading, error, hasMore, loadMore: () => setCursor({ query, page: page + 1 }) };
};
export default useCatalogSearch;
