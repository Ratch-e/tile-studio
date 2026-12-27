import type { Point } from '@/shared/lib';

import type { GridLine } from '../model/grid';
import type { LoadedPhoto } from '../model/photo';
import { PhotoStage } from './PhotoStage';

import styles from './EditorPreview.module.css';

type EditorPreviewProps = {
  photo: LoadedPhoto | null;
  corners: readonly Point[];
  vertical: readonly GridLine[];
  horizontal: readonly GridLine[];
  markupVisible: boolean;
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
  corners,
  vertical,
  horizontal,
  markupVisible,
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
          corners={corners}
          vertical={vertical}
          horizontal={horizontal}
          markupVisible={markupVisible}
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
