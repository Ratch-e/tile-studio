import { useMemo, useState } from 'react';

import type { SavedLayout } from '../lib/savedLayout';
import { buildTileLevels } from '../lib/tileLevels';
import { useTilePixels } from '../model/useTilePixels';
import { EditorHeader } from './EditorHeader';
import { EditorPanel } from './EditorPanel';
import { EditorPreview } from './EditorPreview';
import { useEditorDocument } from './useEditorDocument';
import { useEditorView } from './useEditorView';
import { useLayoutAutosave } from './useLayoutAutosave';
import { usePhotoInput } from './usePhotoInput';
import { useSavedLayout, type RestoredLayout, type SaveStatus } from './useSavedLayout';

import styles from './EditorPage.module.css';

const DELETE_PROMPT = 'Удалить макет вместе с фото комнаты и плитки?';

type WorkspaceProps = {
  restored: RestoredLayout | null;
  saveStatus: SaveStatus;
  onSave: (layout: SavedLayout) => Promise<void>;
  onRetrySave: () => void;
  onDelete: () => void;
};

function documentDraft(layout: SavedLayout | undefined) {
  if (!layout) return undefined;
  return { wallSize: layout.wallSize, tileSize: layout.tileSize, reserve: layout.reserve };
}

function viewDraft(layout: SavedLayout | undefined) {
  if (!layout) return undefined;
  return { markupVisible: layout.markupVisible, compareOriginal: layout.compareOriginal };
}

function EditorWorkspace({ restored, saveStatus, onSave, onRetrySave, onDelete }: WorkspaceProps) {
  const layout = restored?.layout;
  const doc = useEditorDocument(documentDraft(layout));
  const view = useEditorView(viewDraft(layout));
  const room = usePhotoInput(
    () => {
      doc.reset();
      view.showMarking();
    },
    doc.rotate,
    restored?.room ?? null,
  );
  const tile = usePhotoInput(view.showSample, view.showSample, restored?.tile ?? null);
  const { pixels, failed } = useTilePixels(tile.photo?.url ?? null);
  const levels = useMemo(() => (pixels ? buildTileLevels(pixels) : null), [pixels]);
  const [rendered, setRendered] = useState(true);

  useLayoutAutosave({
    enabled: true,
    dragging: view.dragging,
    room: room.photo,
    tile: tile.photo,
    corners: doc.corners,
    wallSize: doc.wallFields.value,
    tileSize: doc.tileFields.value,
    reserve: doc.reserveField.value,
    markupVisible: view.markupVisible,
    compareOriginal: view.compareOriginal,
    save: onSave,
  });

  return (
    <div className={styles.page}>
      <EditorHeader saveStatus={saveStatus} onRetry={onRetrySave} />
      <div className={styles.workspace}>
        <EditorPreview room={room} doc={doc} view={view} levels={levels} onRender={setRendered} />
        <EditorPanel
          room={room}
          tile={tile}
          doc={doc}
          view={view}
          textureFailed={failed || (doc.status.hasValidQuad && !rendered)}
          onDelete={onDelete}
        />
      </div>
    </div>
  );
}

function LoadScreen({
  text,
  saveStatus,
  onRetrySave,
  onRetryLoad,
  onDelete,
}: {
  text: string;
  saveStatus: SaveStatus;
  onRetrySave: () => void;
  onRetryLoad?: () => void;
  onDelete?: () => void;
}) {
  return (
    <div className={styles.page}>
      <EditorHeader saveStatus={saveStatus} onRetry={onRetrySave} />
      <p className={styles.status}>{text}</p>
      {onRetryLoad && (
        <button type="button" onClick={onRetryLoad}>
          Повторить загрузку
        </button>
      )}
      {onDelete && (
        <button type="button" onClick={onDelete}>
          Удалить макет
        </button>
      )}
    </div>
  );
}

export function EditorPage() {
  const saved = useSavedLayout();
  const [session, setSession] = useState(0);
  const [deleting, setDeleting] = useState(false);

  async function deleteLayout() {
    if (!window.confirm(DELETE_PROMPT)) return;
    setDeleting(true);
    try {
      await saved.remove();
      setSession((value) => value + 1);
    } catch {
      // Макет остаётся на экране: удаление можно повторить.
    } finally {
      setDeleting(false);
    }
  }

  if (saved.load.phase === 'loading' || deleting) {
    return <LoadScreen text="Загружаем макет…" saveStatus="idle" onRetrySave={saved.retrySave} />;
  }

  if (saved.load.phase === 'broken') {
    return (
      <LoadScreen
        text="Не удалось открыть сохранённый макет."
        saveStatus="idle"
        onRetrySave={saved.retrySave}
        onRetryLoad={saved.retryLoad}
        onDelete={() => void deleteLayout()}
      />
    );
  }

  return (
    <EditorWorkspace
      key={session}
      restored={saved.load.restored}
      saveStatus={saved.saveStatus}
      onSave={saved.save}
      onRetrySave={saved.retrySave}
      onDelete={() => void deleteLayout()}
    />
  );
}
