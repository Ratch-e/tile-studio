import { useEffect, useRef, useState } from 'react';

import {
  applyRotation,
  nextRotation,
  readImageFile,
  readStoredImage,
  type Size,
  type Turn,
} from '@/shared/lib';

import { revokePhoto, revokeRotatedCopy, type LoadedPhoto } from './photo';

export type PhotoError = 'load' | 'rotate';

/** Поворот сохраняет исходный URL, замена файла освобождает оба. */
const RELEASE = { load: revokePhoto, rotate: revokeRotatedCopy } as const;

async function rotatePhoto(source: LoadedPhoto, turn: Turn): Promise<LoadedPhoto> {
  const turned = await applyRotation(source, nextRotation(source.rotation, turn));
  return { ...source, ...turned };
}

/** Нумерует задачи. Начатая позже задача или размонтирование делают прежние неактуальными. */
function useLatestTask() {
  const lastId = useRef(0);

  useEffect(() => {
    return () => {
      lastId.current += 1;
    };
  }, []);

  return function start() {
    lastId.current += 1;
    const id = lastId.current;
    return () => id === lastId.current;
  };
}

/** Текущее фото и его object URL: освобождает их при замене и размонтировании. */
function useOwnedPhoto(initial: LoadedPhoto | null) {
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const current = useRef<LoadedPhoto | null>(null);

  useEffect(() => {
    let active = true;
    if (!initial) {
      return () => {
        active = false;
        if (current.current) revokePhoto(current.current);
        current.current = null;
      };
    }

    void readStoredImage(initial.source, initial.rotation).then(
      (next) => {
        if (!active || current.current) {
          revokePhoto(next);
          return;
        }
        current.current = next;
        setPhoto(next);
        revokePhoto(initial);
      },
      () => undefined,
    );

    return () => {
      active = false;
      if (current.current) revokePhoto(current.current);
      current.current = null;
    };
  }, [initial]);

  function replace(next: LoadedPhoto, release: (previous: LoadedPhoto) => void) {
    if (current.current) release(current.current);
    current.current = next;
    setPhoto(next);
  }

  return { photo, replace };
}

/** Загрузка и поворот одного фото. Применяется только результат последней начатой задачи. */
export function usePhoto(initial: LoadedPhoto | null = null) {
  const { photo, replace } = useOwnedPhoto(initial);
  const startTask = useLatestTask();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<PhotoError | null>(null);

  async function run(kind: PhotoError, read: () => Promise<LoadedPhoto>, onSuccess: () => void) {
    const isLatest = startTask();
    setBusy(true);
    const next = await read().catch(() => null);
    if (!isLatest()) {
      if (next) RELEASE[kind](next);
      return;
    }
    setBusy(false);
    setError(next ? null : kind);
    if (!next) return;
    replace(next, RELEASE[kind]);
    onSuccess();
  }

  function load(file: File, onLoaded: () => void) {
    return run('load', () => readImageFile(file), onLoaded);
  }

  async function rotate(turn: Turn, onRotated: (previousSize: Size) => void) {
    if (!photo || busy) return;
    const { width, height } = photo;
    await run(
      'rotate',
      () => rotatePhoto(photo, turn),
      () => onRotated({ width, height }),
    );
  }

  return { photo, busy, error, load, rotate };
}
