import { configureStore } from '@reduxjs/toolkit';

import { surfaceReducer } from '@/entities/surface';
import { tileReducer } from '@/entities/tile';

export const store = configureStore({
  reducer: {
    surface: surfaceReducer,
    tile: tileReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
