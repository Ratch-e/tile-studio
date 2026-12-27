import { describe, expect, it } from 'vitest';

import { pluralRu } from './index';

describe('pluralRu', () => {
  it('chooses the Russian form for the count', () => {
    expect(pluralRu(1, 'ряд', 'ряда', 'рядов')).toBe('ряд');
    expect(pluralRu(3, 'ряд', 'ряда', 'рядов')).toBe('ряда');
    expect(pluralRu(5, 'ряд', 'ряда', 'рядов')).toBe('рядов');
    expect(pluralRu(11, 'ряд', 'ряда', 'рядов')).toBe('рядов');
    expect(pluralRu(21, 'ряд', 'ряда', 'рядов')).toBe('ряд');
    expect(pluralRu(22, 'ряд', 'ряда', 'рядов')).toBe('ряда');
  });
});
