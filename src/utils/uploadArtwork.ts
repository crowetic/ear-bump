import Compressor from 'compressorjs';
import { toBase64 } from './toBase64';
import { withDeadline } from './albumDraft';

const compressImage = (image: File) => new Promise<Blob>((resolve, reject) => {
  new Compressor(image, { quality: 0.6, maxWidth: 300, mimeType: 'image/webp', success: resolve, error: reject });
});

const prepareArtwork = async (file: File) => {
  const data = await toBase64(new File([await compressImage(file)], 'cover.webp', { type: 'image/webp' }));
  if (typeof data !== 'string') throw new Error('Invalid image.');
  return data;
};

export const imageDataUrl = (file: File) => withDeadline(prepareArtwork(file), 30000, 'Cover preparation timed out.');
