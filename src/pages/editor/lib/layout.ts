const MAX_LINES_PER_AXIS = 500;

export type SizeMm = Readonly<{ widthMm: number; heightMm: number }>;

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

function axisCount(wallMm: number, tileMm: number): number {
  return Math.max(1, Math.ceil(wallMm / tileMm - 1e-12));
}

function axisStops(
  wallMm: number,
  tileMm: number,
): { count: number; stops: number[]; remainderMm: number } {
  const count = axisCount(wallMm, tileMm);
  const stops: number[] = [];
  for (let i = 0; i < count; i += 1) {
    stops.push(i * tileMm);
  }
  stops.push(wallMm);

  const lastSize = wallMm - (count - 1) * tileMm;
  const remainderMm = lastSize < tileMm - 1e-9 ? lastSize : 0;
  return { count, stops, remainderMm };
}

/** Считает линии по размерам, не строя координаты: при опечатке их могут быть миллионы. */
export function exceedsLineLimit(wall: SizeMm, tile: SizeMm): boolean {
  return (
    axisCount(wall.widthMm, tile.widthMm) + 1 > MAX_LINES_PER_AXIS ||
    axisCount(wall.heightMm, tile.heightMm) + 1 > MAX_LINES_PER_AXIS
  );
}

/** Возвращает null, если размеры некорректны или линий больше допустимого. */
export function computeTileLayout(wall: SizeMm, tile: SizeMm): TileLayout | null {
  if (![wall.widthMm, wall.heightMm, tile.widthMm, tile.heightMm].every(isPositive)) return null;
  if (exceedsLineLimit(wall, tile)) return null;

  const width = axisStops(wall.widthMm, tile.widthMm);
  const height = axisStops(wall.heightMm, tile.heightMm);

  return {
    columns: width.count,
    rows: height.count,
    remainderWidthMm: width.remainderMm,
    remainderHeightMm: height.remainderMm,
    verticalMm: width.stops,
    horizontalMm: height.stops,
  };
}

export function innerLineCount(stops: readonly number[]): number {
  return Math.max(0, stops.length - 2);
}
