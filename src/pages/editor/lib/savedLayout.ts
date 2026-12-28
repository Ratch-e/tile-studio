import type { Point, Rotation } from '@/shared/lib';

import type { SizeInput } from './parseSize';

export const LAYOUT_VERSION = 1;

type SavedPhoto = Readonly<{ blob: Blob; rotation: Rotation }>;

/** Один текущий макет. Сетку, примерку и количество плитки сюда не кладём: их считают заново. */
export type SavedLayout = Readonly<{
  version: typeof LAYOUT_VERSION;
  room: SavedPhoto;
  tile: SavedPhoto | null;
  corners: readonly Point[];
  wallSize: SizeInput;
  tileSize: SizeInput;
  reserve: string;
  markupVisible: boolean;
  compareOriginal: boolean;
}>;

type LayoutFields = Omit<SavedLayout, 'version'>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isRotation(value: unknown): value is Rotation {
  return value === 0 || value === 90 || value === 180 || value === 270;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function readPhoto(value: unknown): SavedPhoto | null {
  if (!isRecord(value) || !(value.blob instanceof Blob) || !isRotation(value.rotation)) return null;
  return { blob: value.blob, rotation: value.rotation };
}

function readPoint(value: unknown): Point | null {
  if (!isRecord(value) || !isFiniteNumber(value.x) || !isFiniteNumber(value.y)) return null;
  return { x: value.x, y: value.y };
}

function readCorners(value: unknown): Point[] | null {
  if (!Array.isArray(value) || value.length > 4) return null;
  const corners: Point[] = [];
  for (const item of value) {
    const point = readPoint(item);
    if (!point) return null;
    corners.push(point);
  }
  return corners;
}

function readSize(value: unknown): SizeInput | null {
  if (!isRecord(value) || typeof value.width !== 'string' || typeof value.height !== 'string') {
    return null;
  }
  return { width: value.width, height: value.height };
}

function readTile(value: unknown): SavedPhoto | null | undefined {
  if (value === null) return null;
  return readPhoto(value) ?? undefined;
}

function readFields(value: Record<string, unknown>): LayoutFields | null {
  const room = readPhoto(value.room);
  const tile = readTile(value.tile);
  const corners = readCorners(value.corners);
  const wallSize = readSize(value.wallSize);
  const tileSize = readSize(value.tileSize);
  if (!room || tile === undefined || !corners || !wallSize || !tileSize) return null;
  if (typeof value.reserve !== 'string') return null;
  if (typeof value.markupVisible !== 'boolean' || typeof value.compareOriginal !== 'boolean') {
    return null;
  }
  return {
    room,
    tile,
    corners,
    wallSize,
    tileSize,
    reserve: value.reserve,
    markupVisible: value.markupVisible,
    compareOriginal: value.compareOriginal,
  };
}

/** Возвращает null, если версия или структура записи не совпадают с текущим форматом. */
export function parseSavedLayout(value: unknown): SavedLayout | null {
  if (!isRecord(value) || value.version !== LAYOUT_VERSION) return null;
  const fields = readFields(value);
  return fields ? { version: LAYOUT_VERSION, ...fields } : null;
}
