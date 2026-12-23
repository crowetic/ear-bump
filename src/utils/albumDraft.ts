import { isUploadGenre } from './uploadGenres';
import { isoDate } from './songMetadata';

export interface AlbumDraft {
  album: string;
  author: string;
  genre: string;
  releaseDate: string;
  discNumber: string;
  credits: string;
  artwork: string;
}

export const draftKey = 'albumDraft.v1';

export function albumNumber(value: string) {
  if (!value) return undefined;
  if (!/^[1-9]\d{0,3}$/.test(value)) throw new Error('Use whole track and disc numbers from 1 to 9999.');
  return Number(value);
}

export function validateDraft(draft: AlbumDraft) {
  if (!draft || !draft.album.trim() || !draft.author.trim() || !isUploadGenre(draft.genre)) {
    throw new Error('Enter an album, artist and genre to save an album draft.');
  }
  if (draft.author.length > 100 || draft.album.length > 2000 || draft.credits?.length > 2000) {
    throw new Error('Use up to 100 characters for the artist and 2000 each for album and credits.');
  }
  if (typeof draft.credits !== 'string' || typeof draft.releaseDate !== 'string' ||
    typeof draft.discNumber !== 'string' || typeof draft.artwork !== 'string' ||
    (draft.releaseDate && !isoDate(draft.releaseDate)) ||
    (draft.artwork && !/^data:image\/(webp|png|jpeg);base64,[a-zA-Z0-9+/]+=*$/.test(draft.artwork))) {
    throw new Error('Invalid draft details or image.');
  }
  albumNumber(draft.discNumber);
  return draft;
}

// The Hub bridge has no cancellation API. Ignore late answers and never retry
// an uncertain publication automatically.
export async function withDeadline<T>(operation: Promise<T>, ms: number, message: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([operation, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), ms);
    })]);
  } finally { clearTimeout(timer); }
}
