import { useMemo, useState } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';

import {
  addCorner,
  moveCorner,
  resetCorners,
  rotateWall,
  setWallSize,
  undoCorner,
  type SurfaceState,
} from '@/entities/surface';
import { setTileSize, type TileState } from '@/entities/tile';
import type { Point, Size, Turn } from '@/shared/lib';

import { parseSizeInput, sizeInputFromMm, type SizeInput } from '../lib/parseSize';
import { planWall, projectWall } from '../lib/plan';

type EditorStore = { surface: SurfaceState; tile: TileState };

type OptionalSizeMm = ReturnType<typeof parseSizeInput>;

const DEFAULT_RESERVE_TEXT = '10';

/** Текст хранит незаконченный ввод и выбранный разделитель. Расчёты используют мм из Redux. */
function useSizeFields(
  stored: OptionalSizeMm,
  save: (size: OptionalSizeMm) => void,
  initial?: SizeInput,
) {
  const [value, setValue] = useState(
    () => initial ?? sizeInputFromMm(stored.widthMm, stored.heightMm),
  );

  function onChange(next: SizeInput) {
    setValue(next);
    save(parseSizeInput(next));
  }

  /** Меняет только текст: размеры в Redux при повороте меняет сама стена. */
  function swapText() {
    setValue(({ width, height }) => ({ width: height, height: width }));
  }

  return { fields: { value, onChange }, swapText };
}

export type DocumentDraft = {
  wallSize: SizeInput;
  tileSize: SizeInput;
  reserve: string;
};

export function useEditorDocument(draft?: DocumentDraft) {
  const dispatch = useDispatch();
  const store = useStore<EditorStore>();
  const surface = useSelector((state: EditorStore) => state.surface);
  const tile = useSelector((state: EditorStore) => state.tile);
  const { corners, wallWidthMm, wallHeightMm } = surface;
  const wall = useMemo(() => projectWall(corners), [corners]);
  const plan = useMemo(() => planWall(wall, surface, tile), [wall, surface, tile]);

  const wallInput = useSizeFields(
    { widthMm: wallWidthMm, heightMm: wallHeightMm },
    (size) => dispatch(setWallSize(size)),
    draft?.wallSize,
  );
  const tileInput = useSizeFields(tile, (size) => dispatch(setTileSize(size)), draft?.tileSize);
  const [reserveText, setReserveText] = useState(draft?.reserve ?? DEFAULT_RESERVE_TEXT);

  function rotate(size: Size, turn: Turn) {
    // Пока поворачивается фото, пользователь может отменить последнюю точку.
    const marked = store.getState().surface.corners.length === 4;
    dispatch(rotateWall({ size, turn }));
    if (marked) wallInput.swapText();
  }

  return {
    ...plan,
    corners,
    rotate,
    wallFields: wallInput.fields,
    tileFields: tileInput.fields,
    reserveField: { value: reserveText, onChange: setReserveText },
    place: (point: Point) => dispatch(addCorner(point)),
    move: (index: number, point: Point) => dispatch(moveCorner({ index, point })),
    undo: () => dispatch(undoCorner()),
    reset: () => dispatch(resetCorners()),
  };
}

export type EditorDocument = ReturnType<typeof useEditorDocument>;
