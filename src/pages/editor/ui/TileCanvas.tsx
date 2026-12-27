import { useEffect, useRef } from 'react';

import type { Quad } from '@/shared/lib';

import { renderWallTexture, type WallTextureOptions } from '../lib/texture';

import styles from './TileCanvas.module.css';

/** Пауза, за которую успевают набрать следующую цифру размера. */
const INPUT_PAUSE_MS = 200;

type TileCanvasProps = {
  options: WallTextureOptions;
  visible: boolean;
  onRender: (succeeded: boolean) => void;
};

function drawTexture(canvas: HTMLCanvasElement, options: WallTextureOptions): boolean {
  const started = performance.now();
  try {
    const context = canvas.getContext('2d');
    if (!context) return false;
    const { width, height, data } = renderWallTexture(options);
    canvas.width = width;
    canvas.height = height;
    context.putImageData(new ImageData(data, width, height), 0, 0);
  } catch {
    // Браузеру не хватило памяти на холст.
    return false;
  }
  canvas.dataset.renderMs = String(Math.round(performance.now() - started));
  return true;
}

export function TileCanvas({ options, visible, onRender }: TileCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawnQuad = useRef<Quad | null>(null);
  useEffect(() => {
    if (!visible) return undefined;
    const draw = () => {
      if (!canvasRef.current) return;
      drawnQuad.current = options.quad;
      onRender(drawTexture(canvasRef.current, options));
    };
    // После перетаскивания сразу совмещаем плитку с новой разметкой.
    if (drawnQuad.current !== null && drawnQuad.current !== options.quad) {
      const frame = requestAnimationFrame(draw);
      return () => cancelAnimationFrame(frame);
    }
    const timer = setTimeout(draw, INPUT_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [options, visible, onRender]);

  return (
    <canvas ref={canvasRef} className={styles.canvas} hidden={!visible} aria-hidden={!visible} />
  );
}
