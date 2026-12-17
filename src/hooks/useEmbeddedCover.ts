import { useEffect, useState } from 'react';

export function useEmbeddedCover(source?: File | string) {
  const [result, setResult] = useState<{ source: File | string; cover?: File }>();
  useEffect(() => {
    if (!source) {
      setResult(undefined);
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      setResult({ source });
    }, 15000);
    void import('../utils/embeddedArtwork')
      .then(({ embeddedCover }) => embeddedCover(source, controller.signal))
      .catch(() => undefined)
      .then(cover => {
        clearTimeout(timeout);
        if (!controller.signal.aborted) setResult({ source, cover });
      });
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [source]);

  return { cover: result?.source === source ? result?.cover : undefined, checking: !!source && result?.source !== source };
}

export function usePreview(file?: File) {
  const [preview, setPreview] = useState<{ file: File; url: string }>();
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return preview?.file === file ? preview?.url : undefined;
}
