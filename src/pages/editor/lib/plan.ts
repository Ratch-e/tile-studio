import type { SurfaceState } from '@/entities/surface';
import type { TileState } from '@/entities/tile';
import { createProjection, type Point } from '@/shared/lib';

import { buildGridLines } from './grid';
import { computeTileLayout, exceedsLineLimit, type SizeMm } from './layout';
import { asQuad } from './quad';

export function projectWall(corners: readonly Point[]) {
  const quad = asQuad(corners);
  if (!quad) return null;
  const projection = createProjection(quad);
  return projection ? { quad, projection } : null;
}

type Wall = ReturnType<typeof projectWall>;

function knownSize(widthMm: number | null, heightMm: number | null): SizeMm | null {
  return widthMm !== null && heightMm !== null ? { widthMm, heightMm } : null;
}

/** Сетка, счётчик и текстура доступны при одних и тех же условиях. */
export function planWall(wall: Wall, surface: SurfaceState, tile: TileState) {
  const wallSize = knownSize(surface.wallWidthMm, surface.wallHeightMm);
  const tileSize = knownSize(tile.widthMm, tile.heightMm);
  const status = {
    hasWallSize: wallSize !== null,
    hasTileSize: tileSize !== null,
    hasValidQuad: wall !== null,
    tooManyLines: false,
  };
  if (!wall || !wallSize || !tileSize) return { status, placement: null };
  const layout = computeTileLayout(wallSize, tileSize);
  if (!layout) {
    const tooManyLines = exceedsLineLimit(wallSize, tileSize);
    return { status: { ...status, tooManyLines }, placement: null };
  }
  const grid = buildGridLines(wall.projection, layout, wallSize);
  const texture = { ...wall, wallSize, tileSize };
  return { status, placement: { layout, grid, texture } };
}
