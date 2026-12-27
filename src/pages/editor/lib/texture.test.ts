import { describe, expect, it } from 'vitest';

import { tileSampleFromWallMm } from './texture';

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
