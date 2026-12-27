import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import {
  addCorner,
  moveCorner,
  resetCorners,
  setWallSize,
  undoCorner,
  type SurfaceState,
} from '@/entities/surface';
import { setTileSize, type TileState } from '@/entities/tile';
import { createProjection, type Point } from '@/shared/lib';

import { buildGridLines } from '../model/grid';
import { formatLayoutCount, getEditorHint } from '../model/hint';
import { computeTileLayout, exceedsLineLimit } from '../model/layout';
import { parseCmInput } from '../model/parseSize';
import { readRoomPhoto, type LoadedPhoto } from '../model/photo';
import { asQuad } from '../model/quad';
import { EditorHeader } from './EditorHeader';
import { EditorPanel } from './EditorPanel';
import { EditorPreview } from './EditorPreview';

import styles from './EditorPage.module.css';

type EditorStore = {
  surface: SurfaceState;
  tile: TileState;
};

export function EditorPage() {
  const dispatch = useDispatch();
  const corners = useSelector((state: EditorStore) => state.surface.corners);

  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [wallWidthInput, setWallWidthInput] = useState('');
  const [wallHeightInput, setWallHeightInput] = useState('');
  const [tileWidthInput, setTileWidthInput] = useState('20');
  const [tileHeightInput, setTileHeightInput] = useState('20');
  const [markupVisible, setMarkupVisible] = useState(true);
  const photoRef = useRef<LoadedPhoto | null>(null);
  const dragOrigin = useRef<Point | null>(null);
  const dragIndex = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    photoRef.current = photo;
  }, [photo]);

  useEffect(() => {
    return () => {
      if (photoRef.current) URL.revokeObjectURL(photoRef.current.url);
    };
  }, []);

  const wallWidth = parseCmInput(wallWidthInput);
  const wallHeight = parseCmInput(wallHeightInput);
  const tileWidth = parseCmInput(tileWidthInput);
  const tileHeight = parseCmInput(tileHeightInput);

  const quad = asQuad(corners);
  const projection = quad ? createProjection(quad) : null;

  const layout = useMemo(() => {
    if (!wallWidth.ok || !wallHeight.ok || !tileWidth.ok || !tileHeight.ok) return null;
    return computeTileLayout(wallWidth.mm, wallHeight.mm, tileWidth.mm, tileHeight.mm);
  }, [wallWidth, wallHeight, tileWidth, tileHeight]);

  const tooManyLines = layout ? exceedsLineLimit(layout) : false;
  const grid =
    projection && layout && !tooManyLines && wallWidth.ok && wallHeight.ok
      ? buildGridLines(projection, layout, wallWidth.mm, wallHeight.mm)
      : { vertical: [], horizontal: [] };

  const nextHint = getEditorHint({
    hasPhoto: photo !== null,
    cornersCount: corners.length,
    hasValidQuad: projection !== null,
    hasWallSize: wallWidth.ok && wallHeight.ok,
    hasTileSize: tileWidth.ok && tileHeight.ok,
    tooManyLines,
  });

  const resultText =
    layout &&
    projection &&
    wallWidth.ok &&
    wallHeight.ok &&
    tileWidth.ok &&
    tileHeight.ok &&
    !tooManyLines
      ? formatLayoutCount(layout.columns, layout.rows)
      : null;

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const nextPhoto = await readRoomPhoto(file);
      setPhoto((current) => {
        if (current) URL.revokeObjectURL(current.url);
        return nextPhoto;
      });
      setPhotoError(null);
      dispatch(resetCorners());
    } catch {
      setPhotoError(
        'Не удалось прочитать фото. Выберите файл JPEG, PNG или WebP. Предыдущее фото сохранено.',
      );
    }
  }

  function syncWallSize(nextWidth: string, nextHeight: string) {
    const width = parseCmInput(nextWidth);
    const height = parseCmInput(nextHeight);
    dispatch(
      setWallSize({
        widthMm: width.ok ? width.mm : null,
        heightMm: height.ok ? height.mm : null,
      }),
    );
  }

  function syncTileSize(nextWidth: string, nextHeight: string) {
    const width = parseCmInput(nextWidth);
    const height = parseCmInput(nextHeight);
    dispatch(
      setTileSize({
        widthMm: width.ok ? width.mm : null,
        heightMm: height.ok ? height.mm : null,
      }),
    );
  }

  return (
    <div className={styles.page}>
      <EditorHeader />
      <div className={styles.workspace}>
        <EditorPreview
          photo={photo}
          corners={corners}
          vertical={grid.vertical}
          horizontal={grid.horizontal}
          markupVisible={markupVisible}
          placingEnabled={corners.length < 4}
          onPlace={(point) => dispatch(addCorner(point))}
          onDragStart={(index) => {
            dragIndex.current = index;
            dragOrigin.current = corners[index] ?? null;
          }}
          onDragMove={(index, point) => dispatch(moveCorner({ index, point }))}
          onDragEnd={() => {
            dragIndex.current = null;
            dragOrigin.current = null;
          }}
          onDragCancel={() => {
            const index = dragIndex.current;
            const origin = dragOrigin.current;
            dragIndex.current = null;
            dragOrigin.current = null;
            if (index === null || !origin) return;
            dispatch(moveCorner({ index, point: origin }));
          }}
          onChoosePhoto={() => fileInputRef.current?.click()}
        />
        <EditorPanel
          photoSelected={photo !== null}
          hint={nextHint}
          photoError={photoError}
          cornersCount={corners.length}
          wallWidthInput={wallWidthInput}
          wallHeightInput={wallHeightInput}
          tileWidthInput={tileWidthInput}
          tileHeightInput={tileHeightInput}
          resultText={resultText}
          markupVisible={markupVisible}
          fileInputRef={fileInputRef}
          onChoosePhoto={() => fileInputRef.current?.click()}
          onFileChange={handleFileChange}
          onUndoCorner={() => dispatch(undoCorner())}
          onResetCorners={() => dispatch(resetCorners())}
          onWallWidthChange={(value) => {
            setWallWidthInput(value);
            syncWallSize(value, wallHeightInput);
          }}
          onWallHeightChange={(value) => {
            setWallHeightInput(value);
            syncWallSize(wallWidthInput, value);
          }}
          onTileWidthChange={(value) => {
            setTileWidthInput(value);
            syncTileSize(value, tileHeightInput);
          }}
          onTileHeightChange={(value) => {
            setTileHeightInput(value);
            syncTileSize(tileWidthInput, value);
          }}
          onToggleMarkup={() => setMarkupVisible((value) => !value)}
        />
      </div>
    </div>
  );
}
