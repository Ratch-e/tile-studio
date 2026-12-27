import { describe, expect, it } from 'vitest';

import { addCorner, resetCorners, rotateWall, surfaceReducer } from './slice';
import type { SurfaceState } from './types';

const size = { width: 800, height: 600 };
const turnedSize = { width: 600, height: 800 };
const marked: SurfaceState = {
  corners: [
    { x: 80, y: 60 },
    { x: 720, y: 70 },
    { x: 700, y: 540 },
    { x: 90, y: 530 },
  ],
  wallWidthMm: 2400,
  wallHeightMm: 1800,
};

describe('rotateWall', () => {
  it('keeps the top-left corner first and swaps the wall sides after a right turn', () => {
    const next = surfaceReducer(marked, rotateWall({ size, turn: 'right' }));
    expect(next.corners).toEqual([
      { x: 70, y: 90 },
      { x: 540, y: 80 },
      { x: 530, y: 720 },
      { x: 60, y: 700 },
    ]);
    expect(next.wallWidthMm).toBe(1800);
    expect(next.wallHeightMm).toBe(2400);
  });

  it('returns to the start after a right and a left turn', () => {
    const right = surfaceReducer(marked, rotateWall({ size, turn: 'right' }));
    const back = surfaceReducer(right, rotateWall({ size: turnedSize, turn: 'left' }));
    expect(back).toEqual(marked);
  });

  it('does not restore corners removed before the turn finished', () => {
    const cleared = surfaceReducer(marked, resetCorners());
    expect(surfaceReducer(cleared, rotateWall({ size, turn: 'right' }))).toEqual(cleared);
  });

  it('drops incomplete marks, because their order would no longer match the hint', () => {
    const partial = surfaceReducer(
      surfaceReducer(marked, resetCorners()),
      addCorner({ x: 80, y: 60 }),
    );
    expect(surfaceReducer(partial, rotateWall({ size, turn: 'left' })).corners).toEqual([]);
  });
});
