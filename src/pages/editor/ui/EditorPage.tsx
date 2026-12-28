import { useMemo, useState } from 'react';

import type { SavedLayout } from '../lib/savedLayout';
import { buildTileLevels } from '../lib/tileLevels';
import { useTilePixels } from '../model/useTilePixels';
import { EditorHeader } from './EditorHeader';
import { EditorPanel } from './EditorPanel';
import { EditorPreview } from './EditorPreview';
import { Palette } from './Palette';
import { useEditorDocument } from './useEditorDocument';
import { useEditorView } from './useEditorView';
import { useLayoutAutosave } from './useLayoutAutosave';
import { usePalette } from './usePalette';
import { usePhotoInput } from './usePhotoInput';
import { useSavedLayout, type RestoredLayout, type SaveStatus } from './useSavedLayout';

import styles from './EditorPage.module.css';

const DELETE_PROMPT = 'Удалить макет вместе с фото комнаты и плитки?';

type WorkspaceProps = {
  palette: ReturnType<typeof usePalette>;
  restored: RestoredLayout | null;
  saveStatus: SaveStatus;
  persist: boolean;
  onSave: (layout: SavedLayout) => Promise<void>;
  onRetrySave: () => void;
  onDelete: () => void;
  deleteError: boolean;
  locked: boolean;
};

function useWorkspaceModel(restored: RestoredLayout | null) {
  const layout = restored?.layout;
  const doc = useEditorDocument(layout);
  const view = useEditorView(layout);
  const room = usePhotoInput(
    () => {
      doc.reset();
      view.showMarking();
    },
    doc.rotate,
    restored?.room,
  );
  const tile = usePhotoInput(view.showSample, view.showSample, restored?.tile);
  return { doc, view, room, tile };
}

function useTexture(url: string | null, valid: boolean) {
  const { pixels, failed } = useTilePixels(url);
  const levels = useMemo(() => (pixels ? buildTileLevels(pixels) : null), [pixels]);
  const [rendered, setRendered] = useState(true);
  const textureFailed = failed || (valid && !rendered);
  return { levels, textureFailed, setRendered };
}

function useWorkspaceAutosave(model: ReturnType<typeof useWorkspaceModel>, props: WorkspaceProps) {
  const { doc, view, room, tile } = model;
  useLayoutAutosave({
    enabled: props.persist && !props.locked,
    dragging: view.dragging,
    room: room.photo,
    tile: tile.photo,
    corners: doc.corners,
    wallSize: doc.wallFields.value,
    tileSize: doc.tileFields.value,
    reserve: doc.reserveField.value,
    markupVisible: view.markupVisible,
    compareOriginal: view.compareOriginal,
    save: props.onSave,
  });
}

function EditorWorkspace(props: WorkspaceProps) {
  const model = useWorkspaceModel(props.restored);
  useWorkspaceAutosave(model, props);
  const { levels, setRendered, textureFailed } = useTexture(
    model.tile.photo?.url ?? null,
    model.doc.status.hasValidQuad,
  );
  return (
    <div className={styles.page} inert={props.locked} aria-busy={props.locked}>
      <EditorHeader
        saveStatus={props.persist ? props.saveStatus : 'idle'}
        onRetry={props.onRetrySave}
      />
      <div className={styles.workspace}>
        <EditorPreview {...model} levels={levels} onRender={setRendered} />
        <div>
          <Palette {...model} persist={props.persist} palette={props.palette} />
          <EditorPanel
            {...model}
            textureFailed={textureFailed}
            onDelete={props.onDelete}
            deleteError={props.deleteError}
            persist={props.persist}
          />
        </div>
      </div>
    </div>
  );
}

type LoadProps = {
  saved: ReturnType<typeof useSavedLayout>;
  deletion: ReturnType<typeof useDeleteLayout>;
};

function recoveryOptions({ saved, deletion }: LoadProps) {
  if (saved.load.phase === 'unavailable') {
    return {
      message: 'Не удалось открыть хранилище браузера.',
      label: 'Продолжить без сохранения',
      action: saved.continueWithoutSaving,
    };
  }
  return {
    message: deletion.deleteError
      ? 'Не удалось удалить макет'
      : 'Не удалось открыть сохранённый макет.',
    label: 'Удалить макет',
    action: () => void deletion.deleteLayout(),
  };
}

function LoadScreen(props: LoadProps) {
  const { saved, deletion } = props;
  const recovery = saved.load.phase === 'loading' ? null : recoveryOptions(props);
  return (
    <div className={styles.page} inert={deletion.deleting}>
      <EditorHeader saveStatus="idle" onRetry={saved.retrySave} />
      <p className={styles.status}>{recovery?.message ?? 'Загружаем макет…'}</p>
      {recovery && (
        <>
          <button type="button" onClick={saved.retryLoad}>
            Повторить загрузку
          </button>
          <button type="button" onClick={recovery.action}>
            {recovery.label}
          </button>
        </>
      )}
    </div>
  );
}

function useDeleteLayout(remove: () => Promise<void>) {
  const [session, setSession] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);

  async function deleteLayout() {
    if (deleting || !window.confirm(DELETE_PROMPT)) return;
    setDeleting(true);
    setDeleteError(false);
    try {
      await remove();
      setSession((value) => value + 1);
    } catch {
      setDeleteError(true);
    } finally {
      setDeleting(false);
    }
  }

  return { session, deleting, deleteError, deleteLayout };
}

export function EditorPage() {
  const saved = useSavedLayout();
  const palette = usePalette(saved.load.phase);
  const deletion = useDeleteLayout(saved.remove);

  if (saved.load.phase !== 'ready' && saved.load.phase !== 'temporary') {
    return <LoadScreen saved={saved} deletion={deletion} />;
  }

  return (
    <EditorWorkspace
      palette={palette}
      key={deletion.session}
      restored={saved.load.restored}
      saveStatus={saved.saveStatus}
      persist={saved.load.phase === 'ready'}
      onSave={saved.save}
      onRetrySave={saved.retrySave}
      onDelete={() => void deletion.deleteLayout()}
      deleteError={deletion.deleteError}
      locked={deletion.deleting}
    />
  );
}
