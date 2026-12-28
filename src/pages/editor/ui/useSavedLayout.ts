import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';

import { restoreSurface } from '@/entities/surface';
import { setTileSize } from '@/entities/tile';
import { readStoredImage, type LoadedImage } from '@/shared/lib';

import { createLayoutQueue, type LayoutQueue, type SaveResult } from '../lib/layoutQueue';
import { parseSizeInput } from '../lib/parseSize';
import { parseSavedLayout, type SavedLayout } from '../lib/savedLayout';
import { useLayoutStore } from '../model/layoutStore';
import { revokePhoto } from '../model/photo';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export type RestoredLayout = {
  layout: SavedLayout;
  room: LoadedImage;
  tile: LoadedImage | null;
};

type LoadState =
  | { phase: 'loading' }
  | { phase: 'broken' }
  | { phase: 'unavailable' }
  | { phase: 'temporary'; restored: null }
  | { phase: 'ready'; restored: RestoredLayout | null };

async function decodeLayout(layout: SavedLayout): Promise<RestoredLayout> {
  const room = await readStoredImage(layout.room.blob, layout.room.rotation);
  if (!layout.tile) return { layout, room, tile: null };
  try {
    return { layout, room, tile: await readStoredImage(layout.tile.blob, layout.tile.rotation) };
  } catch (error) {
    revokePhoto(room);
    throw error;
  }
}

function applyDrafts(dispatch: ReturnType<typeof useDispatch>, layout: SavedLayout) {
  const wall = parseSizeInput(layout.wallSize);
  dispatch(
    restoreSurface({
      corners: [...layout.corners],
      wallWidthMm: wall.widthMm,
      wallHeightMm: wall.heightMm,
    }),
  );
  dispatch(setTileSize(parseSizeInput(layout.tileSize)));
}

async function readRestored(raw: unknown): Promise<LoadState> {
  if (raw === undefined) return { phase: 'ready', restored: null };
  const layout = parseSavedLayout(raw);
  if (!layout) return { phase: 'broken' };
  return { phase: 'ready', restored: await decodeLayout(layout) };
}

function releaseRestored(state: LoadState) {
  if (state.phase !== 'ready' || !state.restored) return;
  revokePhoto(state.restored.room);
  if (state.restored.tile) revokePhoto(state.restored.tile);
}

async function loadFromStorage(queue: LayoutQueue, cancelled: () => boolean): Promise<LoadState> {
  let raw: unknown;
  try {
    raw = await queue.read();
  } catch {
    return { phase: 'unavailable' };
  }
  if (cancelled()) return { phase: 'loading' };
  try {
    return await readRestored(raw);
  } catch {
    return { phase: 'broken' };
  }
}

function useLayoutLoad(queue: LayoutQueue, dispatch: ReturnType<typeof useDispatch>) {
  const [load, setLoad] = useState<LoadState>({ phase: 'loading' });

  useEffect(() => {
    if (load.phase !== 'loading') return undefined;
    let cancelled = false;
    void loadFromStorage(queue, () => cancelled).then((next) => {
      if (cancelled) {
        releaseRestored(next);
        return;
      }
      if (next.phase === 'ready' && next.restored) {
        applyDrafts(dispatch, next.restored.layout);
      }
      setLoad(next);
    });
    return () => {
      cancelled = true;
    };
  }, [load.phase, dispatch, queue]);

  function retryLoad() {
    setLoad({ phase: 'loading' });
  }

  return { load, setLoad, retryLoad };
}

function useLayoutWrites(queue: LayoutQueue) {
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const pending = useRef<SavedLayout | null>(null);

  const save = useCallback(
    async (layout: SavedLayout) => {
      pending.current = layout;
      setSaveStatus('saving');
      const result: SaveResult = await queue.save(layout);
      if (result === 'stale' || pending.current !== layout) return;
      setSaveStatus(result === 'saved' ? 'saved' : 'error');
    },
    [queue],
  );

  function retrySave() {
    if (pending.current) void save(pending.current);
  }
  async function clear() {
    try {
      await queue.remove();
    } catch (error) {
      // Удаление делает незавершённую запись устаревшей. Сохраняем возможность повтора.
      setSaveStatus((status) => (status === 'saving' ? 'error' : status));
      throw error;
    }
    pending.current = null;
    setSaveStatus('idle');
  }
  return { saveStatus, save, retrySave, clear };
}

/** Читает макет до автосохранения. Битую запись не затирает пустым состоянием. */
export function useSavedLayout() {
  const dispatch = useDispatch();
  const store = useLayoutStore();
  const [queue] = useState(() => createLayoutQueue(store));
  const { load, setLoad, retryLoad } = useLayoutLoad(queue, dispatch);
  const { saveStatus, save, retrySave, clear } = useLayoutWrites(queue);
  async function remove() {
    await clear();
    dispatch(restoreSurface({ corners: [], wallWidthMm: null, wallHeightMm: null }));
    dispatch(setTileSize({ widthMm: 200, heightMm: 200 }));
    setLoad({ phase: 'ready', restored: null });
  }

  return {
    load,
    saveStatus,
    save,
    remove,
    retryLoad,
    retrySave,
    continueWithoutSaving: () => setLoad({ phase: 'temporary', restored: null }),
  };
}
