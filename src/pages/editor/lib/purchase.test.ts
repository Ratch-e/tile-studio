import { assert, describe, expect, it } from 'vitest';

import { computeTileLayout } from './layout';
import { countLayoutTiles, countPurchase, parseReservePercent } from './purchase';

describe('tiles to buy', () => {
  it.each([
    { wallCm: [245, 65], percent: 10, layoutTiles: 52, reserveTiles: 6, totalTiles: 58 },
    { wallCm: [240, 60], percent: 0, layoutTiles: 36, reserveTiles: 0, totalTiles: 36 },
    { wallCm: [200, 200], percent: 10, layoutTiles: 100, reserveTiles: 10, totalTiles: 110 },
    { wallCm: [10, 10], percent: 10, layoutTiles: 1, reserveTiles: 1, totalTiles: 2 },
    { wallCm: [10, 10], percent: 100, layoutTiles: 1, reserveTiles: 1, totalTiles: 2 },
  ] as const)(
    'counts a $wallCm cm wall with a $percent % reserve',
    ({ wallCm: [width, height], percent, layoutTiles, ...purchase }) => {
      const wall = { widthMm: width * 10, heightMm: height * 10 };
      const layout = computeTileLayout(wall, { widthMm: 200, heightMm: 200 });
      assert.isNotNull(layout);
      expect(countLayoutTiles(layout)).toBe(layoutTiles);
      expect(countPurchase(layoutTiles, percent)).toEqual(purchase);
    },
  );

  it('does not add a tile when the reserve is exact', () => {
    // 100 * 0.07 и 100 * 0.14 в плавающей точке чуть больше целого.
    expect(countPurchase(100, 7).reserveTiles).toBe(7);
    expect(countPurchase(100, 14).reserveTiles).toBe(14);
  });
});

describe('parseReservePercent', () => {
  it.each([
    ['0', 0],
    ['100', 100],
    [' 10 ', 10],
  ])('accepts %j', (raw, percent) => {
    expect(parseReservePercent(raw)).toBe(percent);
  });

  it.each(['', ' ', '-1', '2,5', '2.5', '101', 'abc', '1e1'])('rejects %j', (raw) => {
    expect(parseReservePercent(raw)).toBeNull();
  });
});
