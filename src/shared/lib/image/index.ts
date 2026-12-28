import { rotatedSize, type Rotation } from '../geometry';
import { loadImage } from './load';

export type LoadedImage = {
  source: Blob;
  sourceUrl: string;
  url: string;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
  rotation: Rotation;
};

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function isAcceptedImageFile(file: File): boolean {
  if (ACCEPTED_TYPES.has(file.type)) return true;
  return /\.(jpe?g|png|webp)$/i.test(file.name);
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
  source: Pick<LoadedImage, 'sourceUrl' | 'sourceWidth' | 'sourceHeight'>,
  rotation: Rotation,
): Promise<Pick<LoadedImage, 'url' | 'width' | 'height' | 'rotation'>> {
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

async function decodeImage(blob: Blob): Promise<LoadedImage> {
  const url = URL.createObjectURL(blob);
  try {
    const image = await loadImage(url);
    if (image.naturalWidth < 1 || image.naturalHeight < 1) {
      throw new Error('empty');
    }
    return {
      source: blob,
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

export async function readImageFile(file: File): Promise<LoadedImage> {
  if (!isAcceptedImageFile(file)) {
    throw new Error('unsupported');
  }
  return decodeImage(file);
}

/** Восстанавливает исходный файл и сразу применяет сохранённый поворот. */
export async function readStoredImage(blob: Blob, rotation: Rotation): Promise<LoadedImage> {
  const decoded = await decodeImage(blob);
  if (rotation === 0) return decoded;
  try {
    return { ...decoded, ...(await applyRotation(decoded, rotation)) };
  } catch (error) {
    URL.revokeObjectURL(decoded.sourceUrl);
    throw error;
  }
}

export async function readImagePixels(url: string): Promise<ImageData> {
  const image = await loadImage(url);
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas');
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}
