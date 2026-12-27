import { readImageFile, type LoadedImage } from '@/shared/lib';

export type LoadedPhoto = LoadedImage;

export function revokePhoto(photo: LoadedPhoto): void {
  URL.revokeObjectURL(photo.sourceUrl);
  if (photo.url !== photo.sourceUrl) URL.revokeObjectURL(photo.url);
}

export const readRoomPhoto = readImageFile;
export const readTilePhoto = readImageFile;
