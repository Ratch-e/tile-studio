import { useRef, type ChangeEvent } from 'react';

import type { Size, Turn } from '@/shared/lib';

import { usePhoto } from '../model/usePhoto';

export function usePhotoInput(onLoad: () => void, onRotate: (size: Size, turn: Turn) => void) {
  const { photo, busy, error, load, rotate } = usePhoto();
  const ref = useRef<HTMLInputElement>(null);

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void load(file, onLoad);
  }

  return {
    photo,
    busy,
    error,
    ref,
    onChange,
    choose: () => ref.current?.click(),
    turn: (direction: Turn) => void rotate(direction, (size) => onRotate(size, direction)),
  };
}

export type PhotoInput = ReturnType<typeof usePhotoInput>;
