import { describe, expect, it } from 'vitest';

import { nextRotation, rotatePoint, rotatedSize, wallBoundingBox } from './index';

describe('rotatePoint', () => {
  const size = { width: 80, height: 40 };

  it('moves the top-left corner to the top-right after a right turn', () => {
    expect(rotatePoint({ x: 0, y: 0 }, size, 90)).toEqual({ x: 40, y: 0 });
    expect(rotatedSize(size, 90)).toEqual({ width: 40, height: 80 });
  });

  it('returns to the start after four right turns', () => {
    const start = { x: 12, y: 7 };
    const once = rotatePoint(start, size, 90);
    const twice = rotatePoint(once, rotatedSize(size, 90), 90);
    const thrice = rotatePoint(twice, rotatedSize(size, 180), 90);
    const four = rotatePoint(thrice, rotatedSize(size, 270), 90);
    expect(four).toEqual(start);
  });

  it('turns left as three right turns', () => {
    expect(nextRotation(0, 'left')).toBe(270);
    expect(nextRotation(270, 'right')).toBe(0);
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

describe('nextRotation', () => {
  it.each([0, 90, 180, 270] as const)('turns both ways from %i degrees', (angle) => {
    expect(nextRotation(angle, 'right')).toBe((angle + 90) % 360);
    expect(nextRotation(angle, 'left')).toBe((angle + 270) % 360);
  });
});
