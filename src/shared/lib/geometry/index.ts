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

const edge = (from: Point, to: Point) => ({ x: to.x - from.x, y: to.y - from.y });
const cross = (p: Point, q: Point) => p.x * q.y - p.y * q.x;

/** Project a unit square onto a convex quadrilateral. Input y grows downwards. */
export function createProjection(quad: Quad) {
  const [a, b, c, d] = quad;
  const edges = [edge(a, b), edge(b, c), edge(c, d), edge(d, a)] as const;
  const scale = Math.max(...edges.map((e) => Math.hypot(e.x, e.y)));
  const [ab, bc, cd, da] = edges;
  const minCross = Math.min(cross(ab, bc), cross(bc, cd), cross(cd, da), cross(da, ab));
  if (!Number.isFinite(scale) || minCross <= 1e-8 * scale * scale) return null;

  // Solve for the two perspective coefficients with origin translated to a.
  const cb = edge(c, b);
  const delta = { x: a.x - b.x + c.x - d.x, y: a.y - b.y + c.y - d.y };
  const det = cross(cb, cd);
  const g = cross(delta, cd) / det;
  const h = cross(cb, delta) / det;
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
