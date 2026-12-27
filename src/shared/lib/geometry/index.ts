export type { Point, Quad } from './types.ts';
export { nextRotation, rotatePoint, rotatedSize, type Rotation, type Turn } from './rotate.ts';
export {
  clampUnit,
  isInsideUnitSquare,
  positiveMod,
  sampleUvPixel,
  wallBoundingBox,
} from './measure.ts';

import type { Point, Quad } from './types.ts';

const cross = (p: Point, q: Point) => p.x * q.y - p.y * q.x;

/** Project a unit square onto a convex quadrilateral. Input y grows downwards. */
export function createProjection(quad: Quad) {
  const [a, b, c, d] = quad;
  const edges = quad.map((p, i) => ({
    x: quad[(i + 1) % 4].x - p.x,
    y: quad[(i + 1) % 4].y - p.y,
  }));
  const scale = Math.max(...edges.map((e) => Math.hypot(e.x, e.y)));
  if (
    !Number.isFinite(scale) ||
    edges.some((e, i) => cross(e, edges[(i + 1) % 4]) <= 1e-8 * scale * scale)
  )
    return null;

  // Solve for the two perspective coefficients with origin translated to a.
  const bc = { x: b.x - c.x, y: b.y - c.y };
  const dc = { x: d.x - c.x, y: d.y - c.y };
  const delta = { x: a.x - b.x + c.x - d.x, y: a.y - b.y + c.y - d.y };
  const det = cross(bc, dc);
  const g = cross(delta, dc) / det;
  const h = cross(bc, delta) / det;
  const u = { x: (b.x - a.x) * (1 + g), y: (b.y - a.y) * (1 + g) };
  const v = { x: (d.x - a.x) * (1 + h), y: (d.y - a.y) * (1 + h) };

  return {
    project(s: number, t: number): Point {
      const w = 1 + g * s + h * t;
      return { x: a.x + (s * u.x + t * v.x) / w, y: a.y + (s * u.y + t * v.y) / w };
    },
    unproject(p: Point): Point | null {
      const r = { x: p.x - a.x, y: p.y - a.y };
      const s = cross(r, v);
      const t = cross(u, r);
      const w = cross(u, v) - g * s - h * t;
      if (!Number.isFinite(w) || Math.abs(w) < Number.EPSILON * scale * scale) return null;
      return { x: s / w, y: t / w };
    },
  };
}
