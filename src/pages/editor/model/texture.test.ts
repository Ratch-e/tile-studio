import { describe, expect, it } from 'vitest';

import { tileSampleFromWallMm, wallBoundingBox } from './texture';

describe('tileSampleFromWallMm', () => {
  it('shows only the first quarter of the pattern on the remainder of 245 × 65 cm', () => {
    const right = tileSampleFromWallMm(2449, 100, 200, 200);
    const bottom = tileSampleFromWallMm(100, 649, 200, 200);
    expect(right.u).toBeGreaterThan(0.24);
    expect(right.u).toBeLessThan(0.25);
    expect(bottom.v).toBeGreaterThan(0.24);
    expect(bottom.v).toBeLessThan(0.25);
  });

  it('starts a new tile at the origin of each cell', () => {
    expect(tileSampleFromWallMm(200, 400, 200, 200)).toEqual({ u: 0, v: 0 });
    expect(tileSampleFromWallMm(250, 50, 200, 200)).toEqual({ u: 0.25, v: 0.25 });
  });
});

describe('wallBoundingBox', () => {
  it('covers the projected wall', () => {
    expect(
      wallBoundingBox([
        { x: 10.2, y: 8.7 },
        { x: 40.1, y: 9.1 },
        { x: 39.4, y: 30.8 },
        { x: 11.6, y: 29.2 },
      ]),
    ).toEqual({ minX: 10, minY: 8, maxX: 41, maxY: 31 });
  });
});
