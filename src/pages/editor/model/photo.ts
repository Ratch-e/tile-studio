import type { LoadedImage } from '@/shared/lib';

export type LoadedPhoto = LoadedImage;

/** Освобождает повёрнутую копию, исходный файл остаётся доступен. */
export function revokeRotatedCopy(photo: LoadedPhoto): void {
  if (photo.url !== photo.sourceUrl) URL.revokeObjectURL(photo.url);
}

export function revokePhoto(photo: LoadedPhoto): void {
  revokeRotatedCopy(photo);
  URL.revokeObjectURL(photo.sourceUrl);
}
