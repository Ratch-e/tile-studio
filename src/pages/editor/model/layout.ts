export const MAX_LINES_PER_AXIS = 500;

export type TileLayout = {
  columns: number;
  rows: number;
  remainderWidthMm: number;
  remainderHeightMm: number;
  verticalMm: number[];
  horizontalMm: number[];
};

function isPositive(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

function axisStops(
  wallMm: number,
  tileMm: number,
): { count: number; stops: number[]; remainderMm: number } {
  const count = Math.max(1, Math.ceil(wallMm / tileMm - 1e-12));
  const stops: number[] = [];
  for (let i = 0; i < count; i += 1) {
    stops.push(i * tileMm);
  }
  stops.push(wallMm);

  const lastSize = wallMm - (count - 1) * tileMm;
  const remainderMm = lastSize < tileMm - 1e-9 ? lastSize : 0;
  return { count, stops, remainderMm };
}

export function computeTileLayout(
  wallWidthMm: number,
  wallHeightMm: number,
  tileWidthMm: number,
  tileHeightMm: number,
): TileLayout | null {
  if (![wallWidthMm, wallHeightMm, tileWidthMm, tileHeightMm].every(isPositive)) {
    return null;
  }

  const width = axisStops(wallWidthMm, tileWidthMm);
  const height = axisStops(wallHeightMm, tileHeightMm);

  return {
    columns: width.count,
    rows: height.count,
    remainderWidthMm: width.remainderMm,
    remainderHeightMm: height.remainderMm,
    verticalMm: width.stops,
    horizontalMm: height.stops,
  };
}

export function exceedsLineLimit(layout: TileLayout): boolean {
  return (
    layout.verticalMm.length > MAX_LINES_PER_AXIS || layout.horizontalMm.length > MAX_LINES_PER_AXIS
  );
}

export function innerLineCount(stops: readonly number[]): number {
  return Math.max(0, stops.length - 2);
}
