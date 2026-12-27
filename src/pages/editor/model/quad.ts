import type { Point, Quad } from '@/shared/lib'

export function asQuad(corners: readonly Point[]): Quad | null {
  if (corners.length !== 4) return null
  return [corners[0]!, corners[1]!, corners[2]!, corners[3]!]
}
