import { configureStore } from '@reduxjs/toolkit';

import { surfaceReducer } from '@/entities/surface';
import { tileReducer } from '@/entities/tile';

export const store = configureStore({
  reducer: {
    surface: surfaceReducer,
    tile: tileReducer,
  },
});
