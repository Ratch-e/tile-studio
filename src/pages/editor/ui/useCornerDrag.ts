import { useRef, type PointerEvent } from 'react';

import { clampPoint, type Point, type Size } from '@/shared/lib';

import { findCornerAt, markerRadius } from '../lib/corner';
import type { EditorDocument } from './useEditorDocument';

/** Радиус захвата угла в пикселях экрана: маркер на маленьком экране мельче пальца. */
const MOUSE_GRAB_RADIUS_PX = 12;
const TOUCH_GRAB_RADIUS_PX = 22;

type StageEvent = PointerEvent<SVGSVGElement>;

/** `offset` — от точки касания до центра угла, чтобы угол не прыгал под палец. */
type ActiveDrag = { index: number; pointerId: number; origin: Point; offset: Point };

type CornerDragOptions = {
  photo: Size;
  doc: Pick<EditorDocument, 'corners' | 'move' | 'place'>;
  /** Разметка видна, и фото сейчас не меняется. */
  enabled: boolean;
  setDragging: (dragging: boolean) => void;
};

function pointFromEvent(event: StageEvent, photo: Size): Point {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * photo.width,
    y: ((event.clientY - rect.top) / rect.height) * photo.height,
  };
}

function grabRadius(event: StageEvent, photo: Size): number {
  const photoPxPerScreenPx = photo.width / event.currentTarget.getBoundingClientRect().width;
  const radiusPx = event.pointerType === 'mouse' ? MOUSE_GRAB_RADIUS_PX : TOUCH_GRAB_RADIUS_PX;
  return Math.max(markerRadius(photo), radiusPx * photoPxPerScreenPx);
}

function grabCorner(event: StageEvent, photo: Size, corners: readonly Point[]): ActiveDrag | null {
  const point = pointFromEvent(event, photo);
  const index = findCornerAt(corners, point, grabRadius(event, photo));
  const origin = index === null ? undefined : corners[index];
  if (index === null || !origin) return null;
  const offset = { x: origin.x - point.x, y: origin.y - point.y };
  return { index, pointerId: event.pointerId, origin, offset };
}

/** Без захвата отпускание можно пропустить, и угол остался бы в движении. */
function capturePointer(event: StageEvent): boolean {
  try {
    event.currentTarget.setPointerCapture(event.pointerId);
    return true;
  } catch {
    // Указатель уже отпущен.
    return false;
  }
}

/** Обработчики указателя для SVG поверх фото: новый угол или перетаскивание готового. */
export function useCornerDrag({ photo, doc, enabled, setDragging }: CornerDragOptions) {
  const drag = useRef<ActiveDrag | null>(null);

  function activeFor(event: StageEvent): ActiveDrag | null {
    return drag.current?.pointerId === event.pointerId ? drag.current : null;
  }

  function onPointerDown(event: StageEvent) {
    if (!enabled || drag.current || event.button !== 0) return;
    const grabbed = grabCorner(event, photo, doc.corners);
    if (grabbed) startDrag(event, grabbed);
    // Пятый угол стена не принимает сама.
    else doc.place(clampPoint(pointFromEvent(event, photo), photo));
  }

  function startDrag(event: StageEvent, grabbed: ActiveDrag) {
    event.preventDefault();
    if (!capturePointer(event)) return;
    drag.current = grabbed;
    setDragging(true);
  }

  function onPointerMove(event: StageEvent) {
    const active = activeFor(event);
    if (!active) return;
    const point = pointFromEvent(event, photo);
    const moved = { x: point.x + active.offset.x, y: point.y + active.offset.y };
    doc.move(active.index, clampPoint(moved, photo));
  }

  function finishDrag(event: StageEvent, cancelled: boolean) {
    const active = activeFor(event);
    if (!active) return;
    drag.current = null;
    if (cancelled) doc.move(active.index, active.origin);
    setDragging(false);
  }

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: (event: StageEvent) => finishDrag(event, false),
    onPointerCancel: (event: StageEvent) => finishDrag(event, true),
    onLostPointerCapture: (event: StageEvent) => finishDrag(event, true),
  };
}
