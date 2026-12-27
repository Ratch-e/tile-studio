import { useMemo, useState } from 'react';

import { buildTileLevels } from '../lib/tileLevels';
import { useTilePixels } from '../model/useTilePixels';
import { EditorHeader } from './EditorHeader';
import { EditorPanel } from './EditorPanel';
import { EditorPreview } from './EditorPreview';
import { useEditorDocument } from './useEditorDocument';
import { useEditorView } from './useEditorView';
import { usePhotoInput } from './usePhotoInput';

import styles from './EditorPage.module.css';

export function EditorPage() {
  const doc = useEditorDocument();
  const view = useEditorView();
  const room = usePhotoInput(() => {
    doc.reset();
    view.showMarking();
  }, doc.rotate);
  const tile = usePhotoInput(view.showSample, view.showSample);

  const { pixels, failed } = useTilePixels(tile.photo?.url ?? null);
  const levels = useMemo(() => (pixels ? buildTileLevels(pixels) : null), [pixels]);
  const [rendered, setRendered] = useState(true);
  const textureFailed = failed || (doc.status.hasValidQuad && !rendered);

  return (
    <div className={styles.page}>
      <EditorHeader />
      <div className={styles.workspace}>
        <EditorPreview room={room} doc={doc} view={view} levels={levels} onRender={setRendered} />
        <EditorPanel room={room} tile={tile} doc={doc} view={view} textureFailed={textureFailed} />
      </div>
    </div>
  );
}
