import type { Point, Quad } from './types.ts';

export function wallBoundingBox(quad: Quad): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  const xs = quad.map((point) => point.x);
  const ys = quad.map((point) => point.y);
  return {
    minX: Math.floor(Math.min(...xs)),
    minY: Math.floor(Math.min(...ys)),
    maxX: Math.ceil(Math.max(...xs)),
    maxY: Math.ceil(Math.max(...ys)),
  };
}

export function positiveMod(value: number, size: number): number {
  const remainder = value % size;
  return remainder < 0 ? remainder + size : remainder;
}

export function isInsideUnitSquare(point: Point): boolean {
  return point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1;
}

export function clampUnit(value: number): number {
  if (value >= 1) return 1 - Number.EPSILON;
  if (value < 0) return 0;
  return value;
}

export function sampleUvPixel(
  { u, v }: Readonly<{ u: number; v: number }>,
  { width, height }: Readonly<{ width: number; height: number }>,
): { x: number; y: number } {
  return {
    x: Math.min(width - 1, Math.max(0, Math.floor(u * width))),
    y: Math.min(height - 1, Math.max(0, Math.floor(v * height))),
  };
}
