import { loadImage, type Point, type Quad } from '@/shared/lib';

export type TextureProjection = {
  unproject(point: Point): Point | null;
};

export type TileSample = {
  u: number;
  v: number;
};

export function wallBoundingBox(quad: Quad): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  const xs = quad.map((point) => point.x);
  const ys = quad.map((point) => point.y);
  return {
    minX: Math.floor(Math.min(...xs)),
    minY: Math.floor(Math.min(...ys)),
    maxX: Math.ceil(Math.max(...xs)),
    maxY: Math.ceil(Math.max(...ys)),
  };
}

export function positiveMod(value: number, size: number): number {
  const remainder = value % size;
  return remainder < 0 ? remainder + size : remainder;
}

export function tileSampleFromWallMm(
  xMm: number,
  yMm: number,
  tileWidthMm: number,
  tileHeightMm: number,
): TileSample {
  return {
    u: positiveMod(xMm, tileWidthMm) / tileWidthMm,
    v: positiveMod(yMm, tileHeightMm) / tileHeightMm,
  };
}

export function sampleTilePixel(
  sample: TileSample,
  tileWidth: number,
  tileHeight: number,
): { x: number; y: number } {
  return {
    x: Math.min(tileWidth - 1, Math.max(0, Math.floor(sample.u * tileWidth))),
    y: Math.min(tileHeight - 1, Math.max(0, Math.floor(sample.v * tileHeight))),
  };
}

function isInsideUnitSquare(point: Point): boolean {
  return point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1;
}

function clampUnit(value: number): number {
  if (value >= 1) return 1 - Number.EPSILON;
  if (value < 0) return 0;
  return value;
}

export function renderWallTexture(options: {
  photoWidth: number;
  photoHeight: number;
  quad: Quad;
  projection: TextureProjection;
  wallWidthMm: number;
  wallHeightMm: number;
  tileWidthMm: number;
  tileHeightMm: number;
  tilePixels: ImageData;
}): ImageData {
  const {
    photoWidth,
    photoHeight,
    quad,
    projection,
    wallWidthMm,
    wallHeightMm,
    tileWidthMm,
    tileHeightMm,
    tilePixels,
  } = options;

  const output = new ImageData(photoWidth, photoHeight);
  const box = wallBoundingBox(quad);
  const minX = Math.max(0, box.minX);
  const minY = Math.max(0, box.minY);
  const maxX = Math.min(photoWidth, box.maxX);
  const maxY = Math.min(photoHeight, box.maxY);

  for (let y = minY; y < maxY; y += 1) {
    for (let x = minX; x < maxX; x += 1) {
      const unit = projection.unproject({ x: x + 0.5, y: y + 0.5 });
      if (!unit || !isInsideUnitSquare(unit)) continue;

      const sample = tileSampleFromWallMm(
        clampUnit(unit.x) * wallWidthMm,
        clampUnit(unit.y) * wallHeightMm,
        tileWidthMm,
        tileHeightMm,
      );
      const tilePoint = sampleTilePixel(sample, tilePixels.width, tilePixels.height);
      const sourceIndex = (tilePoint.y * tilePixels.width + tilePoint.x) * 4;
      const targetIndex = (y * photoWidth + x) * 4;
      output.data[targetIndex] = tilePixels.data[sourceIndex] ?? 0;
      output.data[targetIndex + 1] = tilePixels.data[sourceIndex + 1] ?? 0;
      output.data[targetIndex + 2] = tilePixels.data[sourceIndex + 2] ?? 0;
      output.data[targetIndex + 3] = tilePixels.data[sourceIndex + 3] ?? 0;
    }
  }

  return output;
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
