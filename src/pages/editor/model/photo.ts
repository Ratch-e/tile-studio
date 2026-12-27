import { loadImage } from '@/shared/lib';

export type LoadedPhoto = {
  url: string;
  width: number;
  height: number;
};

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function isAcceptedFile(file: File): boolean {
  if (ACCEPTED_TYPES.has(file.type)) return true;
  return /\.(jpe?g|png|webp)$/i.test(file.name);
}

export async function readRoomPhoto(file: File): Promise<LoadedPhoto> {
  if (!isAcceptedFile(file)) {
    throw new Error('unsupported');
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    if (image.naturalWidth < 1 || image.naturalHeight < 1) {
      throw new Error('empty');
    }
    return { url, width: image.naturalWidth, height: image.naturalHeight };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error('decode');
  }
}
