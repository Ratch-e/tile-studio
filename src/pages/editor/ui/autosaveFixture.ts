import type { LoadedImage, Rotation } from '@/shared/lib';

import { LAYOUT_VERSION, type SavedLayout } from '../lib/savedLayout';

const room = new Blob(['room']);
export const tile = new Blob(['tile']);
export const initial: SavedLayout = {
  version: LAYOUT_VERSION,
  room: { blob: room, rotation: 0 },
  tile: { blob: tile, rotation: 90 },
  corners: [
    { x: 0, y: 0 },
    { x: 245, y: 0 },
    { x: 245, y: 65 },
    { x: 0, y: 65 },
  ],
  wallSize: { width: '245,0', height: '65' },
  tileSize: { width: '20', height: '20' },
  reserve: '15',
  markupVisible: true,
  compareOriginal: false,
};

export async function decode(source: Blob, rotation: Rotation): Promise<LoadedImage> {
  const url = source === room ? 'blob:room' : 'blob:tile';
  const width = source === tile ? 20 : 245;
  const height = source === tile ? 20 : 65;
  return {
    source,
    rotation,
    url,
    sourceUrl: url,
    width,
    height,
    sourceWidth: width,
    sourceHeight: height,
  };
}

export const samples = [
  {
    id: '1',
    name: 'Шалфей',
    source: new Blob(['green']),
    width: '20',
    height: '20',
    rotation: 0,
    color: '',
    link: '',
  },
  {
    id: '2',
    name: 'Песок',
    source: new Blob(['sand']),
    width: '60',
    height: '40',
    rotation: 90,
    color: '',
    link: '',
  },
] as const;

export function pause() {
  let resume: () => void;
  const wait = new Promise<void>((resolve) => {
    resume = resolve;
  });
  return { wait, resume: () => resume() };
}
