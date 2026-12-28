import { useRef, type ChangeEvent } from 'react';

import { readStoredImage, type Size, type Turn } from '@/shared/lib';

import type { Sample } from '../lib/palette';
import type { LoadedPhoto } from '../model/photo';
import { usePhoto } from '../model/usePhoto';

export function usePhotoInput(
  onLoad: () => void,
  onRotate: (size: Size, turn: Turn) => void,
  initial: LoadedPhoto | null = null,
) {
  const { load, rotate, run, ...state } = usePhoto(initial);
  const ref = useRef<HTMLInputElement>(null);

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void load(file, onLoad);
  }

  return {
    ...state,
    ref,
    onChange,
    applySample: (item: Sample, done: () => void) =>
      run(
        'load',
        () => readStoredImage(item.source, item.rotation),
        () => {
          done();
          onLoad();
        },
      ),
    choose: () => ref.current?.click(),
    turn: (direction: Turn) => void rotate(direction, (size) => onRotate(size, direction)),
  };
}

export type PhotoInput = ReturnType<typeof usePhotoInput>;
