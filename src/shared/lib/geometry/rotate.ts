import type { Point } from './types.ts';

export type Rotation = 0 | 90 | 180 | 270;
export type Turn = 'left' | 'right';

type Size = Readonly<{ width: number; height: number }>;

const rotations: Record<Turn, Record<Rotation, Rotation>> = {
  right: { 0: 90, 90: 180, 180: 270, 270: 0 },
  left: { 0: 270, 90: 0, 180: 90, 270: 180 },
};

export function nextRotation(current: Rotation, turn: Turn): Rotation {
  return rotations[turn][current];
}

export function rotatedSize(size: Size, rotation: Rotation): Size {
  if (rotation === 90 || rotation === 270) {
    return { width: size.height, height: size.width };
  }
  return { width: size.width, height: size.height };
}

export function rotatePoint(point: Point, size: Size, rotation: Rotation): Point {
  if (rotation === 90) return { x: size.height - point.y, y: point.x };
  if (rotation === 180) return { x: size.width - point.x, y: size.height - point.y };
  if (rotation === 270) return { x: point.y, y: size.width - point.x };
  return point;
}
