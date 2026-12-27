import { describe, expect, it } from 'vitest';

import {
  clampUnit,
  createProjection,
  positiveMod,
  rotatePoint,
  rotatedSize,
  sampleUvPixel,
} from './index';

describe('texture coordinates', () => {
  it('keeps negative offsets inside the previous tile', () => {
    expect(positiveMod(-5, 200)).toBe(195);
  });

  it('clamps both edges before sampling the last pixel', () => {
    expect(clampUnit(-0.2)).toBe(0);
    const end = clampUnit(1);
    expect(end).toBeLessThan(1);
    expect(sampleUvPixel({ u: end, v: 1 }, { width: 20, height: 30 })).toEqual({ x: 19, y: 29 });
  });
});

describe('wall geometry', () => {
  it('keeps dimensions under a half turn and coordinates under a full turn', () => {
    const size = { width: 400, height: 120 };
    const point = { x: 10, y: 15 };
    expect(rotatePoint(point, size, 0)).toEqual(point);
    expect(rotatePoint(point, size, 180)).toEqual({ x: 390, y: 105 });
    expect(rotatedSize(size, 180)).toEqual(size);
  });

  it('rejects a collapsed edge', () => {
    const a = { x: 0, y: 0 };
    expect(createProjection([a, a, { x: 40, y: 20 }, { x: 0, y: 20 }])).toBeNull();
  });
});
