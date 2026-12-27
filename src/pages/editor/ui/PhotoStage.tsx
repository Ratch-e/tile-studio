import { useRef, type PointerEvent } from 'react';

import { clampPoint, type Point, type Quad } from '@/shared/lib';

import type { GridLine } from '../model/grid';
import type { LoadedPhoto } from '../model/photo';
import type { TextureProjection } from '../model/texture';
import { TileCanvas } from './TileCanvas';

import styles from './PhotoStage.module.css';

type PhotoStageProps = {
  photo: LoadedPhoto;
  tilePhoto: LoadedPhoto | null;
  quad: Quad | null;
  projection: TextureProjection | null;
  wallWidthMm: number | null;
  wallHeightMm: number | null;
  tileWidthMm: number | null;
  tileHeightMm: number | null;
  corners: readonly Point[];
  vertical: readonly GridLine[];
  horizontal: readonly GridLine[];
  markupVisible: boolean;
  textureVisible: boolean;
  placingEnabled: boolean;
  onPlace: (point: Point) => void;
  onDragStart: (index: number) => void;
  onDragMove: (index: number, point: Point) => void;
  onDragEnd: () => void;
  onDragCancel: () => void;
};

function clientToPhoto(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
  photo: LoadedPhoto,
): Point {
  const rect = svg.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * photo.width;
  const y = ((clientY - rect.top) / rect.height) * photo.height;
  return clampPoint({ x, y }, photo);
}

export function PhotoStage({
  photo,
  tilePhoto,
  quad,
  projection,
  wallWidthMm,
  wallHeightMm,
  tileWidthMm,
  tileHeightMm,
  corners,
  vertical,
  horizontal,
  markupVisible,
  textureVisible,
  placingEnabled,
  onPlace,
  onDragStart,
  onDragMove,
  onDragEnd,
  onDragCancel,
}: PhotoStageProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragIndex = useRef<number | null>(null);

  function pointFromEvent(event: PointerEvent<SVGSVGElement | SVGCircleElement>): Point | null {
    const svg = svgRef.current;
    if (!svg) return null;
    return clientToPhoto(svg, event.clientX, event.clientY, photo);
  }

  function handleStagePointerDown(event: PointerEvent<SVGSVGElement>) {
    if (dragIndex.current !== null || !placingEnabled || event.button !== 0) return;
    const point = pointFromEvent(event);
    if (!point) return;
    onPlace(point);
  }

  function handleCornerPointerDown(event: PointerEvent<SVGCircleElement>, index: number) {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      const svg = svgRef.current;
      if (svg) {
        try {
          svg.setPointerCapture(event.pointerId);
        } catch {
          // Capture is unavailable for some synthetic events; drag still continues on the overlay.
        }
      }
    }
    dragIndex.current = index;
    onDragStart(index);
  }

  function handleStagePointerMove(event: PointerEvent<SVGSVGElement | SVGCircleElement>) {
    if (dragIndex.current === null) return;
    const point = pointFromEvent(event);
    if (!point) return;
    onDragMove(dragIndex.current, point);
  }

  function finishDrag(event: PointerEvent<SVGSVGElement | SVGCircleElement>, cancelled: boolean) {
    if (dragIndex.current === null) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const svg = svgRef.current;
    if (svg?.hasPointerCapture(event.pointerId)) {
      svg.releasePointerCapture(event.pointerId);
    }
    dragIndex.current = null;
    if (cancelled) onDragCancel();
    else onDragEnd();
  }

  const markerRadius = Math.max(photo.width, photo.height) * 0.012;
  const labelSize = markerRadius * 1.15;
  const canPrepareTexture =
    tilePhoto !== null &&
    quad !== null &&
    projection !== null &&
    wallWidthMm !== null &&
    wallHeightMm !== null &&
    tileWidthMm !== null &&
    tileHeightMm !== null;

  return (
    <div className={styles.stage}>
      <div className={styles.frame}>
        <img className={styles.photo} src={photo.url} alt="Фото комнаты" draggable={false} />
        {canPrepareTexture ? (
          <TileCanvas
            room={photo}
            tile={tilePhoto}
            quad={quad}
            projection={projection}
            wallWidthMm={wallWidthMm}
            wallHeightMm={wallHeightMm}
            tileWidthMm={tileWidthMm}
            tileHeightMm={tileHeightMm}
            visible={textureVisible}
          />
        ) : null}
        <svg
          ref={svgRef}
          className={styles.overlay}
          viewBox={`0 0 ${photo.width} ${photo.height}`}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={(event) => finishDrag(event, false)}
          onPointerCancel={(event) => finishDrag(event, true)}
        >
          {markupVisible
            ? vertical.map((line) => (
                <line
                  key={`v-${line.a.x}-${line.a.y}-${line.b.x}-${line.b.y}`}
                  x1={line.a.x}
                  y1={line.a.y}
                  x2={line.b.x}
                  y2={line.b.y}
                  className={styles.gridLine}
                />
              ))
            : null}
          {markupVisible
            ? horizontal.map((line) => (
                <line
                  key={`h-${line.a.x}-${line.a.y}-${line.b.x}-${line.b.y}`}
                  x1={line.a.x}
                  y1={line.a.y}
                  x2={line.b.x}
                  y2={line.b.y}
                  className={styles.gridLine}
                />
              ))
            : null}
          {markupVisible
            ? corners.map((corner, index) => (
                <g key={`c-${index + 1}`}>
                  <circle
                    cx={corner.x}
                    cy={corner.y}
                    r={markerRadius}
                    className={styles.corner}
                    onPointerDown={(event) => handleCornerPointerDown(event, index)}
                    onPointerMove={handleStagePointerMove}
                    onPointerUp={(event) => finishDrag(event, false)}
                    onPointerCancel={(event) => finishDrag(event, true)}
                  />
                  <text
                    x={corner.x}
                    y={corner.y}
                    className={styles.cornerLabel}
                    fontSize={labelSize}
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {index + 1}
                  </text>
                </g>
              ))
            : null}
        </svg>
      </div>
    </div>
  );
}
