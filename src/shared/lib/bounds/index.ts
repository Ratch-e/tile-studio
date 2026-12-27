export type PointLike = Readonly<{ x: number; y: number }>;
export type Size = Readonly<{ width: number; height: number }>;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clampPoint(point: PointLike, size: Size): PointLike {
  return {
    x: clamp(point.x, 0, size.width),
    y: clamp(point.y, 0, size.height),
  };
}
