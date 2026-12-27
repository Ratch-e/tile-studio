import type { Point } from '@/shared/lib';

export type SurfaceState = {
  corners: Point[];
  wallWidthMm: number | null;
  wallHeightMm: number | null;
};
