import type { ReactNode } from 'react';

import type { Point } from '@/shared/lib';

import { markerRadius } from '../lib/corner';
import type { GridLine } from '../lib/grid';
import type { LoadedPhoto } from '../model/photo';
import { useCornerDrag } from './useCornerDrag';
import type { EditorDocument } from './useEditorDocument';
import type { EditorView } from './useEditorView';

import styles from './PhotoStage.module.css';

type StageProps = {
  photo: LoadedPhoto;
  doc: Pick<EditorDocument, 'corners' | 'move' | 'place' | 'placement'>;
  view: Pick<EditorView, 'showMarkup' | 'setDragging'>;
  busy: boolean;
  children: ReactNode;
};

function GridLines({ lines }: { lines: readonly GridLine[] }) {
  return lines.map(({ a, b }) => (
    <line
      key={`${a.x}-${a.y}-${b.x}-${b.y}`}
      x1={a.x}
      y1={a.y}
      x2={b.x}
      y2={b.y}
      className={styles.gridLine}
    />
  ));
}

function Markers({ corners, radius }: { corners: readonly Point[]; radius: number }) {
  return corners.map((corner, index) => (
    <g key={`c-${index + 1}`}>
      <circle cx={corner.x} cy={corner.y} r={radius} className={styles.corner} />
      <text
        x={corner.x}
        y={corner.y}
        className={styles.cornerLabel}
        fontSize={radius * 1.15}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {index + 1}
      </text>
    </g>
  ));
}

export function PhotoStage({ photo, doc, view, busy, children }: StageProps) {
  const pointerHandlers = useCornerDrag({
    photo,
    doc,
    enabled: view.showMarkup && !busy,
    setDragging: view.setDragging,
  });
  const grid = doc.placement?.grid;
  return (
    <div className={styles.stage}>
      <div className={styles.frame}>
        <img className={styles.photo} src={photo.url} alt="Фото комнаты" draggable={false} />
        {children}
        <svg
          className={styles.overlay}
          viewBox={`0 0 ${photo.width} ${photo.height}`}
          {...pointerHandlers}
        >
          {view.showMarkup && (
            <>
              {grid && <GridLines lines={[...grid.vertical, ...grid.horizontal]} />}
              <Markers corners={doc.corners} radius={markerRadius(photo)} />
            </>
          )}
        </svg>
      </div>
    </div>
  );
}
