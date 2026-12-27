import { useEffect, useRef } from 'react';

import type { Quad } from '@/shared/lib';

import type { LoadedPhoto } from '../model/photo';
import { readImagePixels, renderWallTexture, type TextureProjection } from '../model/texture';

import styles from './TileCanvas.module.css';

type TileCanvasProps = {
  room: LoadedPhoto;
  tile: LoadedPhoto;
  quad: Quad;
  projection: TextureProjection;
  wallWidthMm: number;
  wallHeightMm: number;
  tileWidthMm: number;
  tileHeightMm: number;
  visible: boolean;
};

export function TileCanvas({
  room,
  tile,
  quad,
  projection,
  wallWidthMm,
  wallHeightMm,
  tileWidthMm,
  tileHeightMm,
  visible,
}: TileCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    if (!visible) return undefined;

    let cancelled = false;
    canvas.width = room.width;
    canvas.height = room.height;

    void readImagePixels(tile.url).then((tilePixels) => {
      if (cancelled) return;
      const context = canvas.getContext('2d');
      if (!context) return;
      const started = performance.now();
      const image = renderWallTexture({
        photoWidth: room.width,
        photoHeight: room.height,
        quad,
        projection,
        wallWidthMm,
        wallHeightMm,
        tileWidthMm,
        tileHeightMm,
        tilePixels,
      });
      context.putImageData(image, 0, 0);
      canvas.dataset.renderMs = String(Math.round(performance.now() - started));
    });

    return () => {
      cancelled = true;
    };
  }, [
    projection,
    quad,
    room.height,
    room.width,
    tile.url,
    tileHeightMm,
    tileWidthMm,
    visible,
    wallHeightMm,
    wallWidthMm,
  ]);

  return (
    <canvas ref={canvasRef} className={styles.canvas} hidden={!visible} aria-hidden={!visible} />
  );
}
