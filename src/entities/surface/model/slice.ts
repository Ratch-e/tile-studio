import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { rotatePoint, type Point, type Size, type Turn } from '@/shared/lib';

import type { SurfaceState } from './types';

const initialState: SurfaceState = {
  corners: [],
  wallWidthMm: null,
  wallHeightMm: null,
};

const surfaceSlice = createSlice({
  name: 'surface',
  initialState,
  reducers: {
    addCorner(state, action: PayloadAction<Point>) {
      if (state.corners.length >= 4) return;
      state.corners.push(action.payload);
    },
    moveCorner(state, action: PayloadAction<{ index: number; point: Point }>) {
      const { index, point } = action.payload;
      if (index < 0 || index >= state.corners.length) return;
      state.corners[index] = point;
    },
    undoCorner(state) {
      state.corners.pop();
    },
    resetCorners(state) {
      state.corners = [];
    },
    rotateWall(state, action: PayloadAction<{ size: Size; turn: Turn }>) {
      const { size, turn } = action.payload;
      if (state.corners.length < 4) {
        state.corners = [];
        return;
      }
      const turned = state.corners.map((corner) =>
        rotatePoint(corner, size, turn === 'right' ? 90 : 270),
      );
      state.corners =
        turn === 'right'
          ? [...turned.slice(-1), ...turned.slice(0, -1)]
          : [...turned.slice(1), ...turned.slice(0, 1)];
      const { wallWidthMm, wallHeightMm } = state;
      state.wallWidthMm = wallHeightMm;
      state.wallHeightMm = wallWidthMm;
    },
    setWallSize(state, action: PayloadAction<{ widthMm: number | null; heightMm: number | null }>) {
      state.wallWidthMm = action.payload.widthMm;
      state.wallHeightMm = action.payload.heightMm;
    },
    restoreSurface(_state, action: PayloadAction<SurfaceState>) {
      return {
        corners: action.payload.corners.map((corner) => ({ x: corner.x, y: corner.y })),
        wallWidthMm: action.payload.wallWidthMm,
        wallHeightMm: action.payload.wallHeightMm,
      };
    },
  },
});

export const {
  addCorner,
  moveCorner,
  undoCorner,
  resetCorners,
  rotateWall,
  setWallSize,
  restoreSurface,
} = surfaceSlice.actions;
export const surfaceReducer = surfaceSlice.reducer;
