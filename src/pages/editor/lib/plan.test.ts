import { describe, expect, it } from 'vitest';

import { parseSizeInput } from './parseSize';
import { planWall, projectWall } from './plan';

const [a, b, c, d] = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 50 },
  { x: 0, y: 50 },
] as const;
const corners = [a, b, c, d];
const surface = { corners, wallWidthMm: 2400, wallHeightMm: 1200 };

describe('wall preparation', () => {
  it('rejects incomplete or crossed corners before producing a grid', () => {
    expect(projectWall(corners.slice(0, 3))).toBeNull();
    expect(projectWall([a, c, b, d])).toBeNull();
  });

  it('suspends the preview until both tile dimensions are valid', () => {
    const tile = parseSizeInput({ width: '20,5', height: '' });
    expect(tile).toEqual({ widthMm: 205, heightMm: null });
    const result = planWall(projectWall(corners), surface, tile);
    expect(result.placement).toBeNull();
    expect(result.status.hasTileSize).toBe(false);
    expect(result.status.tooManyLines).toBe(false);
  });
});
