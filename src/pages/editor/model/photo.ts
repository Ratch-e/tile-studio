import { loadImage, type Point, type Size } from '@/shared/lib';

export type Rotation = 0 | 90 | 180 | 270;
export type Turn = 'left' | 'right';

export type LoadedPhoto = {
  sourceUrl: string;
  url: string;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
  rotation: Rotation;
};

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function isAcceptedFile(file: File): boolean {
  if (ACCEPTED_TYPES.has(file.type)) return true;
  return /\.(jpe?g|png|webp)$/i.test(file.name);
}

export function nextRotation(current: Rotation, turn: Turn): Rotation {
  if (turn === 'right') {
    if (current === 0) return 90;
    if (current === 90) return 180;
    if (current === 180) return 270;
    return 0;
  }
  if (current === 0) return 270;
  if (current === 90) return 0;
  if (current === 180) return 90;
  return 180;
}

export function rotatedSize(size: Size, rotation: Rotation): Size {
  if (rotation === 90 || rotation === 270) {
    return { width: size.height, height: size.width };
  }
  return { width: size.width, height: size.height };
}

export function rotatePoint(point: Point, size: Size, rotation: Rotation): Point {
  if (rotation === 90) return { x: size.height - point.y, y: point.x };
  if (rotation === 180) return { x: size.width - point.x, y: size.height - point.y };
  if (rotation === 270) return { x: point.y, y: size.width - point.x };
  return point;
}

export function revokePhoto(photo: LoadedPhoto): void {
  URL.revokeObjectURL(photo.sourceUrl);
  if (photo.url !== photo.sourceUrl) URL.revokeObjectURL(photo.url);
}

function canvasToUrl(canvas: HTMLCanvasElement): Promise<string> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('encode'));
        return;
      }
      resolve(URL.createObjectURL(blob));
    }, 'image/png');
  });
}

export async function applyRotation(
  source: Pick<LoadedPhoto, 'sourceUrl' | 'sourceWidth' | 'sourceHeight'>,
  rotation: Rotation,
): Promise<Pick<LoadedPhoto, 'url' | 'width' | 'height' | 'rotation'>> {
  const size = rotatedSize({ width: source.sourceWidth, height: source.sourceHeight }, rotation);
  if (rotation === 0) {
    return { url: source.sourceUrl, width: size.width, height: size.height, rotation };
  }

  const image = await loadImage(source.sourceUrl);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas');

  context.translate(size.width / 2, size.height / 2);
  context.rotate((rotation * Math.PI) / 180);
  context.drawImage(image, -source.sourceWidth / 2, -source.sourceHeight / 2);

  return {
    url: await canvasToUrl(canvas),
    width: size.width,
    height: size.height,
    rotation,
  };
}

export async function readImageFile(file: File): Promise<LoadedPhoto> {
  if (!isAcceptedFile(file)) {
    throw new Error('unsupported');
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    if (image.naturalWidth < 1 || image.naturalHeight < 1) {
      throw new Error('empty');
    }
    return {
      sourceUrl: url,
      url,
      width: image.naturalWidth,
      height: image.naturalHeight,
      sourceWidth: image.naturalWidth,
      sourceHeight: image.naturalHeight,
      rotation: 0,
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error('decode');
  }
}

export const readRoomPhoto = readImageFile;
export const readTilePhoto = readImageFile;
