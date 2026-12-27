import { describe, expect, it } from 'vitest';

import { clamp, clampPoint } from './index';

describe('clamp', () => {
  it('keeps a value inside the range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-2, 0, 10)).toBe(0);
    expect(clamp(12, 0, 10)).toBe(10);
  });
});

describe('clampPoint', () => {
  it('keeps a point inside the rectangle', () => {
    expect(clampPoint({ x: -4, y: 40 }, { width: 20, height: 30 })).toEqual({
      x: 0,
      y: 30,
    });
  });
});
