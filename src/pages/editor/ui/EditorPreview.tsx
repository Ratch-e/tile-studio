import type { Point, Quad } from '@/shared/lib';

import type { GridLine } from '../model/grid';
import type { LoadedPhoto } from '../model/photo';
import type { TextureProjection } from '../model/texture';
import { PhotoStage } from './PhotoStage';

import styles from './EditorPreview.module.css';

type EditorPreviewProps = {
  photo: LoadedPhoto | null;
  tilePhoto: LoadedPhoto | null;
  quad: Quad | null;
  projection: TextureProjection | null;
  wallWidthMm: number | null;
  wallHeightMm: number | null;
  tileWidthMm: number | null;
  tileHeightMm: number | null;
  corners: readonly Point[];
  vertical: readonly GridLine[];
  horizontal: readonly GridLine[];
  markupVisible: boolean;
  textureVisible: boolean;
  placingEnabled: boolean;
  onPlace: (point: Point) => void;
  onDragStart: (index: number) => void;
  onDragMove: (index: number, point: Point) => void;
  onDragEnd: () => void;
  onDragCancel: () => void;
  onChoosePhoto: () => void;
};

export function EditorPreview({
  photo,
  tilePhoto,
  quad,
  projection,
  wallWidthMm,
  wallHeightMm,
  tileWidthMm,
  tileHeightMm,
  corners,
  vertical,
  horizontal,
  markupVisible,
  textureVisible,
  placingEnabled,
  onPlace,
  onDragStart,
  onDragMove,
  onDragEnd,
  onDragCancel,
  onChoosePhoto,
}: EditorPreviewProps) {
  return (
    <section className={styles.preview}>
      {photo ? (
        <PhotoStage
          photo={photo}
          tilePhoto={tilePhoto}
          quad={quad}
          projection={projection}
          wallWidthMm={wallWidthMm}
          wallHeightMm={wallHeightMm}
          tileWidthMm={tileWidthMm}
          tileHeightMm={tileHeightMm}
          corners={corners}
          vertical={vertical}
          horizontal={horizontal}
          markupVisible={markupVisible}
          textureVisible={textureVisible}
          placingEnabled={placingEnabled}
          onPlace={onPlace}
          onDragStart={onDragStart}
          onDragMove={onDragMove}
          onDragEnd={onDragEnd}
          onDragCancel={onDragCancel}
        />
      ) : (
        <button type="button" className={styles.empty} onClick={onChoosePhoto}>
          Нажмите, чтобы выбрать фото комнаты
        </button>
      )}
    </section>
  );
}
