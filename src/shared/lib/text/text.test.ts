import { describe, expect, it } from 'vitest';

import { pluralRu } from './index';

describe('pluralRu', () => {
  it.each([
    [1, 'ряд'],
    [3, 'ряда'],
    [5, 'рядов'],
    [11, 'рядов'],
    [21, 'ряд'],
    [22, 'ряда'],
  ])('chooses the Russian form for %i', (count, expected) => {
    expect(pluralRu(count, { one: 'ряд', few: 'ряда', many: 'рядов' })).toBe(expected);
  });
});
