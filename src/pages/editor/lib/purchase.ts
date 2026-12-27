import type { TileLayout } from './layout';

const MAX_RESERVE_PERCENT = 100;

/** Возвращает null, если текст не целое число от 0 до 100. */
export function parseReservePercent(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const percent = Number(trimmed);
  return percent <= MAX_RESERVE_PERCENT ? percent : null;
}

/** Каждая ячейка, включая подрезанную, требует целой плитки: обрезки повторно не используются. */
export function countLayoutTiles({ columns, rows }: Pick<TileLayout, 'columns' | 'rows'>): number {
  return columns * rows;
}

/** Округляет запас вверх. Процент остаётся целым, чтобы точный результат не дал лишнюю плитку. */
export function countPurchase(layoutTiles: number, reservePercent: number) {
  const reserveTiles = Math.floor((layoutTiles * reservePercent + 99) / 100);
  return { reserveTiles, totalTiles: layoutTiles + reserveTiles };
}
