import { useMemo } from 'react';

import type { TileLevels } from '../lib/tileLevels';
import { PhotoStage } from './PhotoStage';
import { TileCanvas } from './TileCanvas';
import type { EditorDocument } from './useEditorDocument';
import type { EditorView } from './useEditorView';
import type { PhotoInput } from './usePhotoInput';

import styles from './EditorPreview.module.css';

type PreviewProps = {
  room: PhotoInput;
  doc: EditorDocument;
  view: EditorView;
  levels: TileLevels | null;
  onRender: (succeeded: boolean) => void;
};

export function EditorPreview({ room, doc, view, levels, onRender }: PreviewProps) {
  const { photo } = room;
  const placement = doc.placement;
  const texture = useMemo(() => {
    if (!photo || !placement || !levels) return null;
    return { ...placement.texture, photo, tileLevels: levels };
  }, [photo, placement, levels]);

  return (
    <section className={styles.preview}>
      {photo ? (
        <PhotoStage photo={photo} doc={doc} view={view} busy={room.busy}>
          {texture && (
            <TileCanvas options={texture} visible={view.showTexture} onRender={onRender} />
          )}
        </PhotoStage>
      ) : (
        <button type="button" className={styles.empty} onClick={room.choose}>
          Нажмите, чтобы выбрать фото комнаты
        </button>
      )}
    </section>
  );
}
