import { assert, describe, expect, it } from 'vitest';

import { rotateWall, surfaceReducer, type SurfaceState } from '@/entities/surface';
import { createProjection } from '@/shared/lib';

import { computeTileLayout, exceedsLineLimit, innerLineCount, type SizeMm } from './layout';
import { parseCmInput, parseSizeInput, sizeInputFromMm } from './parseSize';
import { asQuad } from './quad';

const mm = (widthMm: number, heightMm: number): SizeMm => ({ widthMm, heightMm });

function measure({ corners, wallWidthMm, wallHeightMm }: SurfaceState) {
  assert.isNotNull(wallWidthMm);
  assert.isNotNull(wallHeightMm);
  const layout = computeTileLayout(mm(wallWidthMm, wallHeightMm), mm(200, 200));
  assert.isNotNull(layout);
  const quad = asQuad(corners);
  assert.isNotNull(quad);
  const projection = createProjection(quad);
  assert.isNotNull(projection);
  const start = projection.project(0, 0);
  const end = projection.project(200 / wallWidthMm, 200 / wallHeightMm);
  return {
    columns: layout.columns,
    rows: layout.rows,
    tileWidthPx: Math.round(end.x - start.x),
    tileHeightPx: Math.round(end.y - start.y),
  };
}

describe('computeTileLayout', () => {
  it('counts full tiles for 240 × 60 cm and 20 × 20 cm', () => {
    const layout = computeTileLayout(mm(2400, 600), mm(200, 200));
    assert.isNotNull(layout);
    expect(layout.columns).toBe(12);
    expect(layout.rows).toBe(3);
    expect(innerLineCount(layout.verticalMm)).toBe(11);
    expect(innerLineCount(layout.horizontalMm)).toBe(2);
    expect(layout.remainderWidthMm).toBe(0);
    expect(layout.remainderHeightMm).toBe(0);
  });

  it('keeps a 5 cm remainder for 245 × 65 cm', () => {
    const layout = computeTileLayout(mm(2450, 650), mm(200, 200));
    expect(layout?.columns).toBe(13);
    expect(layout?.rows).toBe(4);
    expect(layout?.remainderWidthMm).toBe(50);
    expect(layout?.remainderHeightMm).toBe(50);
  });

  it('treats a 10 × 10 cm wall as one partial tile', () => {
    const layout = computeTileLayout(mm(100, 100), mm(200, 200));
    expect(layout?.columns).toBe(1);
    expect(layout?.rows).toBe(1);
    expect(layout?.verticalMm).toEqual([0, 100]);
    expect(layout?.horizontalMm).toEqual([0, 100]);
  });
});

describe('line limit', () => {
  it('allows exactly 500 lines per axis and rejects 501', () => {
    expect(computeTileLayout(mm(4990, 100), mm(10, 100))?.verticalMm).toHaveLength(500);
    expect(exceedsLineLimit(mm(4990, 100), mm(10, 100))).toBe(false);
    expect(computeTileLayout(mm(5000, 100), mm(10, 100))).toBeNull();
    expect(exceedsLineLimit(mm(5000, 100), mm(10, 100))).toBe(true);
    expect(exceedsLineLimit(mm(100, 5000), mm(100, 10))).toBe(true);
  });

  it('rejects a tiny tile without building coordinates', () => {
    // С построением массива этот вызов исчерпал бы память.
    expect(computeTileLayout(mm(2450, 650), mm(1e-9, 1e-9))).toBeNull();
    expect(exceedsLineLimit(mm(2450, 650), mm(Number.MIN_VALUE, 200))).toBe(true);
  });
});

describe('layout after a photo turn', () => {
  const size = { width: 1400, height: 500 };
  const wall: SurfaceState = {
    corners: [
      { x: 100, y: 100 },
      { x: 1300, y: 100 },
      { x: 1300, y: 400 },
      { x: 100, y: 400 },
    ],
    wallWidthMm: 2400,
    wallHeightMm: 600,
  };

  it.each(['left', 'right'] as const)('keeps a square tile square after a %s turn', (turn) => {
    expect(measure(wall)).toEqual({ columns: 12, rows: 3, tileWidthPx: 100, tileHeightPx: 100 });
    expect(measure(surfaceReducer(wall, rotateWall({ size, turn })))).toEqual({
      columns: 3,
      rows: 12,
      tileWidthPx: 100,
      tileHeightPx: 100,
    });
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

describe('size input', () => {
  it('keeps a valid side when the other one is not ready', () => {
    expect(parseSizeInput({ width: '240', height: '' })).toEqual({ widthMm: 2400, heightMm: null });
  });

  it('restores the text from the stored size', () => {
    expect(sizeInputFromMm(205, null)).toEqual({ width: '20,5', height: '' });
    expect(parseSizeInput(sizeInputFromMm(200, 205))).toEqual({ widthMm: 200, heightMm: 205 });
  });
});
