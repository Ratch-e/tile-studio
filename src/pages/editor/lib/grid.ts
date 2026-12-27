import type { Point } from '@/shared/lib';

import type { SizeMm, TileLayout } from './layout';

type Projection = {
  project(s: number, t: number): Point;
};

export type GridLine = {
  a: Point;
  b: Point;
};

export function buildGridLines(
  projection: Projection,
  layout: TileLayout,
  wall: SizeMm,
): { vertical: GridLine[]; horizontal: GridLine[] } {
  const vertical = layout.verticalMm.map((x) => {
    const s = x / wall.widthMm;
    return { a: projection.project(s, 0), b: projection.project(s, 1) };
  });
  const horizontal = layout.horizontalMm.map((y) => {
    const t = y / wall.heightMm;
    return { a: projection.project(0, t), b: projection.project(1, t) };
  });
  return { vertical, horizontal };
}
