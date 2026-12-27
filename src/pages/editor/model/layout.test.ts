import { describe, expect, it } from 'vitest';

import { computeTileLayout, innerLineCount } from './layout';
import { parseCmInput } from './parseSize';

describe('computeTileLayout', () => {
  it('counts full tiles for 240 × 60 cm and 20 × 20 cm', () => {
    const layout = computeTileLayout(2400, 600, 200, 200);
    expect(layout).not.toBeNull();
    expect(layout?.columns).toBe(12);
    expect(layout?.rows).toBe(3);
    expect(innerLineCount(layout!.verticalMm)).toBe(11);
    expect(innerLineCount(layout!.horizontalMm)).toBe(2);
    expect(layout?.remainderWidthMm).toBe(0);
    expect(layout?.remainderHeightMm).toBe(0);
  });

  it('keeps a 5 cm remainder for 245 × 65 cm', () => {
    const layout = computeTileLayout(2450, 650, 200, 200);
    expect(layout?.columns).toBe(13);
    expect(layout?.rows).toBe(4);
    expect(layout?.remainderWidthMm).toBe(50);
    expect(layout?.remainderHeightMm).toBe(50);
  });

  it('treats a 10 × 10 cm wall as one partial tile', () => {
    const layout = computeTileLayout(100, 100, 200, 200);
    expect(layout?.columns).toBe(1);
    expect(layout?.rows).toBe(1);
    expect(layout?.verticalMm).toEqual([0, 100]);
    expect(layout?.horizontalMm).toEqual([0, 100]);
  });
});

describe('parseCmInput', () => {
  it('accepts comma and dot', () => {
    expect(parseCmInput('20,5')).toEqual({ ok: true, mm: 205 });
    expect(parseCmInput('20.5')).toEqual({ ok: true, mm: 205 });
  });

  it('rejects empty, zero and non-numeric values', () => {
    expect(parseCmInput('')).toEqual({ ok: false, reason: 'empty' });
    expect(parseCmInput('0')).toEqual({ ok: false, reason: 'invalid' });
    expect(parseCmInput('abc')).toEqual({ ok: false, reason: 'invalid' });
  });
});
