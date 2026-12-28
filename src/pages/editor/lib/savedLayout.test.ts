import { describe, expect, it } from 'vitest';

import { LAYOUT_VERSION, parseSavedLayout, type SavedLayout } from './savedLayout';

const blob = new Blob(['room'], { type: 'image/png' });

const valid: SavedLayout = {
  version: LAYOUT_VERSION,
  room: { blob, rotation: 90 },
  tile: null,
  corners: [
    { x: 10, y: 20 },
    { x: 30, y: 40 },
  ],
  wallSize: { width: '245,0', height: '65' },
  tileSize: { width: '20', height: '20' },
  reserve: '',
  markupVisible: false,
  compareOriginal: true,
};

describe('parseSavedLayout', () => {
  it('keeps drafts, two corners and a turned room photo', () => {
    expect(parseSavedLayout(valid)).toEqual(valid);
  });

  it.each([
    null,
    { ...valid, version: 2 },
    { ...valid, room: { blob, rotation: 45 } },
    { ...valid, corners: [{ x: 1, y: Number.NaN }] },
    { ...valid, reserve: 10 },
    { ...valid, wallSize: { width: 245, height: '65' } },
  ])('rejects %j', (value) => {
    expect(parseSavedLayout(value)).toBeNull();
  });
});
