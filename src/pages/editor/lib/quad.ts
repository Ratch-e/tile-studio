import type { Point, Quad } from '@/shared/lib';

function isQuad(corners: readonly Point[]): corners is Quad {
  return corners.length === 4;
}

export function asQuad(corners: readonly Point[]): Quad | null {
  return isQuad(corners) ? corners : null;
}
