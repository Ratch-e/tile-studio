import { describe, expect, it } from 'vitest';

import { findCornerAt } from './corner';

const corners = [
  { x: 100, y: 100 },
  { x: 130, y: 100 },
];

describe('findCornerAt', () => {
  it('finds a corner up to the radius and nothing beyond it', () => {
    expect(findCornerAt(corners, { x: 78, y: 100 }, 22)).toBe(0);
    expect(findCornerAt(corners, { x: 77, y: 100 }, 22)).toBeNull();
    expect(findCornerAt([], { x: 77, y: 100 }, 22)).toBeNull();
  });

  it('prefers the nearest corner when the areas overlap', () => {
    expect(findCornerAt(corners, { x: 112, y: 100 }, 22)).toBe(0);
    expect(findCornerAt(corners, { x: 118, y: 100 }, 22)).toBe(1);
  });
});
