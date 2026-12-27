import { assert, describe, expect, it } from 'vitest';

import { createProjection, type Quad, type Size } from '@/shared/lib';

import type { SizeMm } from './layout';
import { renderWallTexture, textureSize, tileSampleFromWallMm } from './texture';
import { buildTileLevels, type PixelGrid } from './tileLevels';

type Color = readonly [number, number, number, number];

const RED: Color = [255, 0, 0, 255];
const GREEN: Color = [0, 255, 0, 255];
const BLUE: Color = [0, 0, 255, 255];
const WHITE: Color = [255, 255, 255, 255];
const BLACK: Color = [0, 0, 0, 255];
const EMPTY: Color = [0, 0, 0, 0];

function makeTile(width: number, height: number, colorAt: (x: number, y: number) => Color) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) data.set(colorAt(x, y), (y * width + x) * 4);
  }
  return { width, height, data };
}

function pixel(grid: PixelGrid, x: number, y: number): number[] {
  const index = (y * grid.width + x) * 4;
  return Array.from(grid.data.subarray(index, index + 4));
}

// Четыре разных угла показывают зеркальное отражение и поворот.
const cornersTile = makeTile(40, 40, (x, y) => {
  if (y < 20) return x < 20 ? RED : GREEN;
  return x < 20 ? BLUE : WHITE;
});

/** Стена 100 × 50 px с отступом 10 px на фото 120 × 70 px. */
const smallScene = {
  photo: { width: 120, height: 70 },
  quad: [
    { x: 10, y: 10 },
    { x: 110, y: 10 },
    { x: 110, y: 60 },
    { x: 10, y: 60 },
  ],
} as const;

/** Фото вдвое больше предела: стена 4096 × 1536 px с отступом 512 px. */
const largeScene = {
  photo: { width: 5120, height: 2560 },
  quad: [
    { x: 512, y: 512 },
    { x: 4608, y: 512 },
    { x: 4608, y: 2048 },
    { x: 512, y: 2048 },
  ],
} as const;

type Scene = { photo: Size; quad: Quad; tile: PixelGrid; wallSize: SizeMm };

function render({ photo, quad, tile, wallSize }: Scene) {
  const projection = createProjection(quad);
  assert.isNotNull(projection);
  return renderWallTexture({
    photo,
    quad,
    projection,
    wallSize,
    tileSize: { widthMm: 200, heightMm: 200 },
    tileLevels: buildTileLevels(tile),
  });
}

describe('tileSampleFromWallMm', () => {
  const tileSize = { widthMm: 200, heightMm: 200 };

  it('shows only the first quarter of the pattern on the remainder of 245 × 65 cm', () => {
    const right = tileSampleFromWallMm({ x: 2449, y: 100 }, tileSize);
    const bottom = tileSampleFromWallMm({ x: 100, y: 649 }, tileSize);
    expect(right.u).toBeGreaterThan(0.24);
    expect(right.u).toBeLessThan(0.25);
    expect(bottom.v).toBeGreaterThan(0.24);
    expect(bottom.v).toBeLessThan(0.25);
  });

  it('starts a new tile at the origin of each cell', () => {
    expect(tileSampleFromWallMm({ x: 200, y: 400 }, tileSize)).toEqual({ u: 0, v: 0 });
    expect(tileSampleFromWallMm({ x: 250, y: 50 }, tileSize)).toEqual({ u: 0.25, v: 0.25 });
  });
});

describe('textureSize', () => {
  it('keeps a small photo and limits the long side of a large one', () => {
    expect(textureSize({ width: 1920, height: 1080 })).toEqual({ width: 1920, height: 1080 });
    expect(textureSize({ width: 4000, height: 3000 })).toEqual({ width: 2560, height: 1920 });
    expect(textureSize({ width: 6000, height: 8000 })).toEqual({ width: 1920, height: 2560 });
  });
});

describe('renderWallTexture', () => {
  it('keeps the tile orientation, cuts the remainder and leaves the rest transparent', () => {
    // 500 × 250 мм на 100 × 50 px: плитка занимает 40 × 40 px, справа и снизу обрезки.
    const image = render({
      ...smallScene,
      tile: cornersTile,
      wallSize: { widthMm: 500, heightMm: 250 },
    });
    expect(pixel(image, 15, 15)).toEqual(RED);
    expect(pixel(image, 45, 15)).toEqual(GREEN);
    expect(pixel(image, 15, 45)).toEqual(BLUE);
    expect(pixel(image, 45, 45)).toEqual(WHITE);
    expect(pixel(image, 55, 15)).toEqual(RED);
    expect(pixel(image, 105, 55)).toEqual(RED);
    expect(pixel(image, 9, 30)).toEqual(EMPTY);
    expect(pixel(image, 110, 30)).toEqual(EMPTY);
    expect(pixel(image, 50, 60)).toEqual(EMPTY);
  });
});

describe('renderWallTexture at a reduced scale', () => {
  it('places the wall at the same share of a photo larger than the limit', () => {
    const image = render({
      ...largeScene,
      tile: cornersTile,
      wallSize: { widthMm: 200, heightMm: 200 },
    });
    expect([image.width, image.height]).toEqual([2560, 1280]);
    expect(pixel(image, 255, 300)).toEqual(EMPTY);
    expect(pixel(image, 257, 257)).toEqual(RED);
    expect(pixel(image, 2302, 1022)).toEqual(WHITE);
    expect(pixel(image, 2304, 1022)).toEqual(EMPTY);
  });

  it('averages a fine pattern instead of producing ripples', () => {
    const stripes = makeTile(256, 256, (x) => (x % 2 === 0 ? BLACK : WHITE));
    // Плитка занимает 10 px, а полос в ней 256.
    const image = render({
      ...smallScene,
      tile: stripes,
      wallSize: { widthMm: 2000, heightMm: 1000 },
    });
    for (let x = 12; x < 108; x += 1) {
      expect(pixel(image, x, 30)[0]).toBeGreaterThan(120);
      expect(pixel(image, x, 30)[0]).toBeLessThan(135);
    }
  });
});

describe('buildTileLevels', () => {
  it('halves the sample down to one pixel', () => {
    const sizes = buildTileLevels(makeTile(5, 2, () => RED)).map((l) => [l.width, l.height]);
    expect(sizes).toEqual([
      [5, 2],
      [2, 1],
      [1, 1],
    ]);
  });

  it.each([
    ['columns', (x: number, _y: number) => x],
    ['rows', (_x: number, y: number) => y],
  ] as const)('keeps the average color at every size for uneven %s', (_name, axis) => {
    // 40 % красного: 0,4 × 255 = 102. Размеры 320 → … → 5 → 2 → 1 проходят через нечётный.
    const tile = makeTile(320, 320, (x, y) => (axis(x, y) < 128 ? RED : BLACK));
    for (const level of buildTileLevels(tile)) {
      const count = level.width * level.height;
      let red = 0;
      for (let i = 0; i < count; i += 1) red += level.data[i * 4] ?? 0;
      expect(Math.abs(red / count - 102)).toBeLessThanOrEqual(1);
    }
  });

  it('does not darken colors next to transparent pixels', () => {
    const [, half] = buildTileLevels(makeTile(2, 2, (x) => (x === 0 ? RED : EMPTY)));
    assert.isDefined(half);
    expect(pixel(half, 0, 0)).toEqual([255, 0, 0, 128]);
  });
});
