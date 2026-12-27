import type { Point, Size } from '@/shared/lib';

/** Радиус маркера угла в пикселях фото. */
export function markerRadius(photo: Size): number {
  return Math.max(photo.width, photo.height) * 0.012;
}

/** Номер ближайшего угла не дальше `radius`. Все величины в пикселях фото. */
export function findCornerAt(
  corners: readonly Point[],
  point: Point,
  radius: number,
): number | null {
  let nearest: number | null = null;
  let nearestDistance = radius;
  corners.forEach((corner, index) => {
    const distance = Math.hypot(corner.x - point.x, corner.y - point.y);
    if (distance > nearestDistance) return;
    nearest = index;
    nearestDistance = distance;
  });
  return nearest;
}
