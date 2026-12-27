import {
  clampUnit,
  isInsideUnitSquare,
  positiveMod,
  sampleUvPixel,
  wallBoundingBox,
  type Point,
  type Quad,
  type Size,
} from '@/shared/lib';

import type { SizeMm } from './layout';
import type { PixelGrid, TileLevels } from './tileLevels';

/**
 * Длинная сторона примерки в пикселях. Фото на экране меньше, поэтому считать все пиксели
 * снимка с камеры незачем: это только время и память.
 */
const MAX_TEXTURE_SIDE_PX = 2560;

/** Сторона участка, для которого копия образца выбирается один раз. */
const BLOCK_PX = 16;

type TextureProjection = {
  unproject(point: Point): Point | null;
};

export type TileSample = {
  u: number;
  v: number;
};

export type WallTextureOptions = {
  photo: Size;
  quad: Quad;
  projection: TextureProjection;
  wallSize: SizeMm;
  tileSize: SizeMm;
  tileLevels: TileLevels;
};

/** Прямоугольник в пикселях примерки. Правая и нижняя границы не входят. */
type Area = Readonly<{ left: number; top: number; right: number; bottom: number }>;

/** Холст примерки. `step` — сколько пикселей фото приходится на один его пиксель. */
type Target = Size & Readonly<{ step: Point; colors: Uint32Array }>;

export function tileSampleFromWallMm(pointMm: Point, tile: SizeMm): TileSample {
  return {
    u: positiveMod(pointMm.x, tile.widthMm) / tile.widthMm,
    v: positiveMod(pointMm.y, tile.heightMm) / tile.heightMm,
  };
}

export function textureSize(photo: Size): Size {
  const scale = Math.min(1, MAX_TEXTURE_SIDE_PX / Math.max(photo.width, photo.height));
  return {
    width: Math.max(1, Math.round(photo.width * scale)),
    height: Math.max(1, Math.round(photo.height * scale)),
  };
}

function wallArea(quad: Quad, { width, height, step }: Target): Area {
  const box = wallBoundingBox(quad);
  return {
    left: Math.max(0, Math.floor(box.minX / step.x)),
    top: Math.max(0, Math.floor(box.minY / step.y)),
    right: Math.min(width, Math.ceil(box.maxX / step.x)),
    bottom: Math.min(height, Math.ceil(box.maxY / step.y)),
  };
}

/**
 * Выбирает копию, у которой на один пиксель примерки приходится около одного пикселя
 * образца. При более крупной копии мелкая плитка рябит.
 */
function pickLevel(options: WallTextureOptions, center: Point, step: Point): PixelGrid {
  const { projection, wallSize, tileSize, tileLevels } = options;
  const [full] = tileLevels;
  const start = projection.unproject(center);
  const right = projection.unproject({ x: center.x + step.x, y: center.y });
  const down = projection.unproject({ x: center.x, y: center.y + step.y });
  if (!start || !right || !down) return full;

  const texelsX = (wallSize.widthMm / tileSize.widthMm) * full.width;
  const texelsY = (wallSize.heightMm / tileSize.heightMm) * full.height;
  const texelsPerPixel = Math.max(
    Math.hypot((right.x - start.x) * texelsX, (right.y - start.y) * texelsY),
    Math.hypot((down.x - start.x) * texelsX, (down.y - start.y) * texelsY),
  );
  const level = Math.max(0, Math.round(Math.log2(texelsPerPixel)));
  return tileLevels[Math.min(level, tileLevels.length - 1)] ?? full;
}

/** Возвращает цвет плитки в точке фото. За пределами стены — 0, прозрачный. */
function createSampler({ projection, wallSize, tileSize }: WallTextureOptions, tile: PixelGrid) {
  const { buffer, byteOffset, length } = tile.data;
  const colors = new Uint32Array(buffer, byteOffset, length / 4);

  return (photoPoint: Point): number => {
    const unit = projection.unproject(photoPoint);
    if (!unit || !isInsideUnitSquare(unit)) return 0;
    const pointMm = {
      x: clampUnit(unit.x) * wallSize.widthMm,
      y: clampUnit(unit.y) * wallSize.heightMm,
    };
    const pixel = sampleUvPixel(tileSampleFromWallMm(pointMm, tileSize), tile);
    return colors[pixel.y * tile.width + pixel.x] ?? 0;
  };
}

function renderBlock(options: WallTextureOptions, target: Target, block: Area) {
  const { step, width, colors } = target;
  const center = {
    x: ((block.left + block.right) / 2) * step.x,
    y: ((block.top + block.bottom) / 2) * step.y,
  };
  const colorAt = createSampler(options, pickLevel(options, center, step));

  for (let y = block.top; y < block.bottom; y += 1) {
    for (let x = block.left; x < block.right; x += 1) {
      colors[y * width + x] = colorAt({ x: (x + 0.5) * step.x, y: (y + 0.5) * step.y });
    }
  }
}

/** Плитка на прозрачном фоне в размере `textureSize`. */
export function renderWallTexture(options: WallTextureOptions): PixelGrid {
  const { photo, quad } = options;
  const { width, height } = textureSize(photo);
  const data = new Uint8ClampedArray(width * height * 4);
  const step = { x: photo.width / width, y: photo.height / height };
  const target = { width, height, step, colors: new Uint32Array(data.buffer) };
  const wall = wallArea(quad, target);

  for (let top = wall.top; top < wall.bottom; top += BLOCK_PX) {
    const bottom = Math.min(top + BLOCK_PX, wall.bottom);
    for (let left = wall.left; left < wall.right; left += BLOCK_PX) {
      const right = Math.min(left + BLOCK_PX, wall.right);
      renderBlock(options, target, { left, top, right, bottom });
    }
  }

  return { width, height, data };
}
