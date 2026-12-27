import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { TileState } from './types'

const initialState: TileState = {
  widthMm: 200,
  heightMm: 200,
}

const tileSlice = createSlice({
  name: 'tile',
  initialState,
  reducers: {
    setTileSize(
      state,
      action: PayloadAction<{ widthMm: number | null; heightMm: number | null }>,
    ) {
      state.widthMm = action.payload.widthMm
      state.heightMm = action.payload.heightMm
    },
  },
})

export const { setTileSize } = tileSlice.actions
export const tileReducer = tileSlice.reducer
