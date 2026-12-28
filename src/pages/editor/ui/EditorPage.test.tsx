import { configureStore } from '@reduxjs/toolkit';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';

import { addCorner, rotateWall, setWallSize, surfaceReducer } from '@/entities/surface';
import { tileReducer } from '@/entities/tile';

import { EditorPage } from './EditorPage';

const size = { width: 1200, height: 300 };

vi.mock('../model/usePhoto', () => ({
  usePhoto: () => ({ photo: { url: 'room.png', ...size }, busy: false, error: null }),
}));

vi.mock('./useSavedLayout', () => ({
  useSavedLayout: () => ({
    load: { phase: 'ready', restored: null },
    saveStatus: 'idle',
    save: async () => undefined,
    remove: async () => undefined,
    retryLoad: () => undefined,
    retrySave: () => undefined,
  }),
}));

function markedWall() {
  const store = configureStore({ reducer: { surface: surfaceReducer, tile: tileReducer } });
  for (const point of [
    { x: 0, y: 0 },
    { x: 1200, y: 0 },
    { x: 1200, y: 300 },
    { x: 0, y: 300 },
  ]) {
    store.dispatch(addCorner(point));
  }
  store.dispatch(setWallSize({ widthMm: 2400, heightMm: 600 }));
  return store;
}

function renderEditor(store: ReturnType<typeof markedWall>) {
  return renderToStaticMarkup(
    <Provider store={store}>
      <EditorPage />
    </Provider>,
  );
}

describe('EditorPage', () => {
  it('shows the same dimensions in the fields, grid and result for a rotated wall', () => {
    const store = markedWall();
    expect(renderEditor(store)).toContain('12 столбцов и 3 ряда');
    store.dispatch(rotateWall({ size, turn: 'right' }));
    const html = renderEditor(store);
    expect(html).toContain('3 столбца и 12 рядов');
    expect(html.match(/<line /g)).toHaveLength(17);
    expect(html.match(/<circle /g)).toHaveLength(4);
    expect(html.match(/value="\d+"/g)).toEqual([
      'value="60"',
      'value="240"',
      'value="20"',
      'value="20"',
      'value="10"',
    ]);
  });

  it('shows the tiles to buy before a tile photo is chosen', () => {
    const store = markedWall();
    store.dispatch(setWallSize({ widthMm: 2450, heightMm: 650 }));
    const html = renderEditor(store);
    expect(html).toContain('13 столбцов и 4 ряда');
    expect(html.match(/\d+ шт\./g)).toEqual(['52 шт.', '6 шт.', '58 шт.']);
  });

  it.each([
    [null, 'Укажите ширину и высоту стены'],
    [100000, 'Слишком много линий сетки'],
  ] as const)('keeps markers and disables the sample for width %s', (widthMm, hint) => {
    const store = markedWall();
    store.dispatch(setWallSize({ widthMm, heightMm: 600 }));
    const html = renderEditor(store);
    expect(html).toContain(hint);
    expect(html.match(/<circle /g)).toHaveLength(4);
    expect(html).not.toContain('<line ');
    expect(html).not.toContain('Расчёт');
    expect(html).not.toContain('шт.');
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Выбрать фото плитки/);
  });
});
