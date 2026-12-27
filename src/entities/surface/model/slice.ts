import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { Point } from '@/shared/lib';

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
    setCorners(state, action: PayloadAction<Point[]>) {
      state.corners = action.payload;
    },
    setWallSize(state, action: PayloadAction<{ widthMm: number | null; heightMm: number | null }>) {
      state.wallWidthMm = action.payload.widthMm;
      state.wallHeightMm = action.payload.heightMm;
    },
  },
});

export const { addCorner, moveCorner, undoCorner, resetCorners, setCorners, setWallSize } =
  surfaceSlice.actions;
export const surfaceReducer = surfaceSlice.reducer;
