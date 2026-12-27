import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import {
  addCorner,
  moveCorner,
  resetCorners,
  setCorners,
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
import {
  applyRotation,
  nextRotation,
  readRoomPhoto,
  readTilePhoto,
  revokePhoto,
  rotatePoint,
  type LoadedPhoto,
  type Turn,
} from '../model/photo';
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
  const [tilePhoto, setTilePhoto] = useState<LoadedPhoto | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [tileError, setTileError] = useState<string | null>(null);
  const [wallWidthInput, setWallWidthInput] = useState('');
  const [wallHeightInput, setWallHeightInput] = useState('');
  const [tileWidthInput, setTileWidthInput] = useState('20');
  const [tileHeightInput, setTileHeightInput] = useState('20');
  const [markupVisible, setMarkupVisible] = useState(true);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [tileBusy, setTileBusy] = useState(false);
  const photoRef = useRef<LoadedPhoto | null>(null);
  const tilePhotoRef = useRef<LoadedPhoto | null>(null);
  const photoTurnId = useRef(0);
  const tileTurnId = useRef(0);
  const dragOrigin = useRef<Point | null>(null);
  const dragIndex = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    photoRef.current = photo;
  }, [photo]);

  useEffect(() => {
    tilePhotoRef.current = tilePhoto;
  }, [tilePhoto]);

  useEffect(() => {
    return () => {
      if (photoRef.current) revokePhoto(photoRef.current);
      if (tilePhotoRef.current) revokePhoto(tilePhotoRef.current);
    };
  }, []);

  const wallWidth = parseCmInput(wallWidthInput);
  const wallHeight = parseCmInput(wallHeightInput);
  const tileWidth = parseCmInput(tileWidthInput);
  const tileHeight = parseCmInput(tileHeightInput);

  const quad = useMemo(() => asQuad(corners), [corners]);
  const projection = useMemo(() => (quad ? createProjection(quad) : null), [quad]);

  const layout = useMemo(() => {
    if (!wallWidth.ok || !wallHeight.ok || !tileWidth.ok || !tileHeight.ok) return null;
    return computeTileLayout(wallWidth.mm, wallHeight.mm, tileWidth.mm, tileHeight.mm);
  }, [wallWidth, wallHeight, tileWidth, tileHeight]);

  const tooManyLines = layout ? exceedsLineLimit(layout) : false;
  const grid =
    projection && layout && !tooManyLines && wallWidth.ok && wallHeight.ok
      ? buildGridLines(projection, layout, wallWidth.mm, wallHeight.mm)
      : { vertical: [], horizontal: [] };

  const canChooseTile =
    photo !== null &&
    projection !== null &&
    wallWidth.ok &&
    wallHeight.ok &&
    tileWidth.ok &&
    tileHeight.ok &&
    !tooManyLines;

  const nextHint = getEditorHint({
    hasPhoto: photo !== null,
    cornersCount: corners.length,
    hasValidQuad: projection !== null,
    hasWallSize: wallWidth.ok && wallHeight.ok,
    hasTileSize: tileWidth.ok && tileHeight.ok,
    tooManyLines,
    hasTilePhoto: tilePhoto !== null,
    compareOriginal,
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
      photoTurnId.current += 1;
      setPhotoBusy(false);
      setPhoto((current) => {
        if (current) revokePhoto(current);
        return nextPhoto;
      });
      setPhotoError(null);
      setCompareOriginal(false);
      dispatch(resetCorners());
    } catch {
      setPhotoError(
        'Не удалось прочитать фото. Выберите файл JPEG, PNG или WebP. Предыдущее фото сохранено.',
      );
    }
  }

  async function handleTileFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const nextTile = await readTilePhoto(file);
      tileTurnId.current += 1;
      setTileBusy(false);
      setTilePhoto((current) => {
        if (current) revokePhoto(current);
        return nextTile;
      });
      setTileError(null);
      setCompareOriginal(false);
    } catch {
      setTileError(
        'Не удалось прочитать фото плитки. Выберите файл JPEG, PNG или WebP. Предыдущий образец сохранён.',
      );
    }
  }

  async function handleRotatePhoto(turn: Turn) {
    if (!photo || photoBusy) return;
    const id = photoTurnId.current + 1;
    photoTurnId.current = id;
    setPhotoBusy(true);
    try {
      const rotation = nextRotation(photo.rotation, turn);
      const next = await applyRotation(photo, rotation);
      if (id !== photoTurnId.current) {
        if (next.url !== photo.sourceUrl) URL.revokeObjectURL(next.url);
        return;
      }
      const turnRotation = turn === 'right' ? 90 : 270;
      dispatch(setCorners(corners.map((point) => rotatePoint(point, photo, turnRotation))));
      setPhoto((current) => {
        if (!current) {
          if (next.url !== photo.sourceUrl) URL.revokeObjectURL(next.url);
          return current;
        }
        if (current.url !== current.sourceUrl) URL.revokeObjectURL(current.url);
        return { ...current, ...next };
      });
      setPhotoError(null);
    } catch {
      setPhotoError('Не удалось повернуть фото. Попробуйте ещё раз.');
    } finally {
      if (id === photoTurnId.current) setPhotoBusy(false);
    }
  }

  async function handleRotateTile(turn: Turn) {
    if (!tilePhoto || tileBusy) return;
    const id = tileTurnId.current + 1;
    tileTurnId.current = id;
    setTileBusy(true);
    try {
      const rotation = nextRotation(tilePhoto.rotation, turn);
      const next = await applyRotation(tilePhoto, rotation);
      if (id !== tileTurnId.current) {
        if (next.url !== tilePhoto.sourceUrl) URL.revokeObjectURL(next.url);
        return;
      }
      setTilePhoto((current) => {
        if (!current) {
          if (next.url !== tilePhoto.sourceUrl) URL.revokeObjectURL(next.url);
          return current;
        }
        if (current.url !== current.sourceUrl) URL.revokeObjectURL(current.url);
        return { ...current, ...next };
      });
      setTileError(null);
      setCompareOriginal(false);
    } catch {
      setTileError('Не удалось повернуть фото плитки. Попробуйте ещё раз.');
    } finally {
      if (id === tileTurnId.current) setTileBusy(false);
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

  const showMarkup = !compareOriginal && (markupVisible || dragging);
  const showTexture = tilePhoto !== null && !compareOriginal && !dragging;

  return (
    <div className={styles.page}>
      <EditorHeader />
      <div className={styles.workspace}>
        <EditorPreview
          photo={photo}
          tilePhoto={tilePhoto}
          quad={quad}
          projection={projection}
          wallWidthMm={wallWidth.ok ? wallWidth.mm : null}
          wallHeightMm={wallHeight.ok ? wallHeight.mm : null}
          tileWidthMm={tileWidth.ok ? tileWidth.mm : null}
          tileHeightMm={tileHeight.ok ? tileHeight.mm : null}
          corners={corners}
          vertical={grid.vertical}
          horizontal={grid.horizontal}
          markupVisible={showMarkup}
          textureVisible={showTexture}
          placingEnabled={corners.length < 4}
          onPlace={(point) => dispatch(addCorner(point))}
          onDragStart={(index) => {
            dragIndex.current = index;
            dragOrigin.current = corners[index] ?? null;
            setDragging(true);
          }}
          onDragMove={(index, point) => dispatch(moveCorner({ index, point }))}
          onDragEnd={() => {
            dragIndex.current = null;
            dragOrigin.current = null;
            setDragging(false);
          }}
          onDragCancel={() => {
            const index = dragIndex.current;
            const origin = dragOrigin.current;
            dragIndex.current = null;
            dragOrigin.current = null;
            setDragging(false);
            if (index === null || !origin) return;
            dispatch(moveCorner({ index, point: origin }));
          }}
          onChoosePhoto={() => fileInputRef.current?.click()}
        />
        <EditorPanel
          photoSelected={photo !== null}
          tilePhotoSelected={tilePhoto !== null}
          canChooseTile={canChooseTile}
          hint={nextHint}
          photoError={photoError}
          tileError={tileError}
          cornersCount={corners.length}
          wallWidthInput={wallWidthInput}
          wallHeightInput={wallHeightInput}
          tileWidthInput={tileWidthInput}
          tileHeightInput={tileHeightInput}
          resultText={resultText}
          markupVisible={markupVisible}
          compareOriginal={compareOriginal}
          fileInputRef={fileInputRef}
          tileInputRef={tileInputRef}
          onChoosePhoto={() => fileInputRef.current?.click()}
          onFileChange={handleFileChange}
          onChooseTile={() => tileInputRef.current?.click()}
          onTileFileChange={handleTileFileChange}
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
          onToggleCompare={() => setCompareOriginal((value) => !value)}
          onRotatePhoto={handleRotatePhoto}
          onRotateTile={handleRotateTile}
          photoBusy={photoBusy}
          tileBusy={tileBusy}
        />
      </div>
    </div>
  );
}
