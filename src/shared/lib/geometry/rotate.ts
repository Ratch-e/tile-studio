import type { Point } from './types.ts';

export type Rotation = 0 | 90 | 180 | 270;
export type Turn = 'left' | 'right';

type Size = Readonly<{ width: number; height: number }>;

export function nextRotation(current: Rotation, turn: Turn): Rotation {
  if (turn === 'right') {
    if (current === 0) return 90;
    if (current === 90) return 180;
    if (current === 180) return 270;
    return 0;
  }
  if (current === 0) return 270;
  if (current === 90) return 0;
  if (current === 180) return 90;
  return 180;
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
