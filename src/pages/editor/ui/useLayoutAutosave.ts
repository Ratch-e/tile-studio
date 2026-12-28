import { useEffect, useRef } from 'react';

import type { Point } from '@/shared/lib';

import type { SizeInput } from '../lib/parseSize';
import { LAYOUT_VERSION, type SavedLayout } from '../lib/savedLayout';
import type { LoadedPhoto } from '../model/photo';

type AutosaveInput = {
  enabled: boolean;
  dragging: boolean;
  room: LoadedPhoto | null;
  tile: LoadedPhoto | null;
  corners: readonly Point[];
  wallSize: SizeInput;
  tileSize: SizeInput;
  reserve: string;
  markupVisible: boolean;
  compareOriginal: boolean;
  save: (layout: SavedLayout) => Promise<void>;
};

function snapshot(input: AutosaveInput): SavedLayout | null {
  if (!input.room) return null;
  return {
    version: LAYOUT_VERSION,
    room: { blob: input.room.source, rotation: input.room.rotation },
    tile: input.tile ? { blob: input.tile.source, rotation: input.tile.rotation } : null,
    corners: input.corners,
    wallSize: input.wallSize,
    tileSize: input.tileSize,
    reserve: input.reserve,
    markupVisible: input.markupVisible,
    compareOriginal: input.compareOriginal,
  };
}

function samePhoto(left: SavedLayout['room'] | null, right: SavedLayout['room'] | null): boolean {
  if (left === null || right === null) return left === right;
  return left.blob === right.blob && left.rotation === right.rotation;
}

function sameSize(left: SizeInput, right: SizeInput): boolean {
  return left.width === right.width && left.height === right.height;
}

function sameCorners(left: SavedLayout['corners'], right: SavedLayout['corners']): boolean {
  return (
    left.length === right.length &&
    left.every((corner, index) => corner.x === right[index]?.x && corner.y === right[index]?.y)
  );
}

function samePlacement(left: SavedLayout, right: SavedLayout): boolean {
  return (
    samePhoto(left.room, right.room) &&
    samePhoto(left.tile, right.tile) &&
    sameSize(left.wallSize, right.wallSize) &&
    sameSize(left.tileSize, right.tileSize) &&
    sameCorners(left.corners, right.corners)
  );
}

function sameLayout(left: SavedLayout, right: SavedLayout | null): boolean {
  return (
    right !== null &&
    samePlacement(left, right) &&
    left.reserve === right.reserve &&
    left.markupVisible === right.markupVisible &&
    left.compareOriginal === right.compareOriginal
  );
}

/** При открытии оба фото уже готовы. Сравниваем с последней отправленной версией. */
export function useLayoutAutosave(input: AutosaveInput) {
  const next = snapshot(input);
  const previous = useRef(next);
  useEffect(() => {
    if (!input.enabled || input.dragging) return;
    if (!next) return;
    if (sameLayout(next, previous.current)) return;
    previous.current = next;
    void input.save(next);
  }, [input, next]);
}
