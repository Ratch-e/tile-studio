import { useEffect } from 'react';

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

/** Пишет макет после изменений. Во время перетаскивания ждёт окончательные координаты. */
export function useLayoutAutosave({
  enabled,
  dragging,
  room,
  tile,
  corners,
  wallSize,
  tileSize,
  reserve,
  markupVisible,
  compareOriginal,
  save,
}: AutosaveInput) {
  useEffect(() => {
    if (!enabled || dragging) return;
    const next = snapshot({
      enabled,
      dragging,
      room,
      tile,
      corners,
      wallSize,
      tileSize,
      reserve,
      markupVisible,
      compareOriginal,
      save,
    });
    if (next) void save(next);
  }, [
    enabled,
    dragging,
    room,
    tile,
    corners,
    wallSize,
    tileSize,
    reserve,
    markupVisible,
    compareOriginal,
    save,
  ]);
}
