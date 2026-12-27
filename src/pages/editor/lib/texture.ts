import {
  clampUnit,
  isInsideUnitSquare,
  positiveMod,
  sampleUvPixel,
  wallBoundingBox,
  type Point,
  type Quad,
} from '@/shared/lib';

export type TextureProjection = {
  unproject(point: Point): Point | null;
};

export type TileSample = {
  u: number;
  v: number;
};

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
      const tilePoint = sampleUvPixel(sample.u, sample.v, tilePixels.width, tilePixels.height);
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
