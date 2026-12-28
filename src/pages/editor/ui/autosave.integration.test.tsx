// @vitest-environment jsdom
import { configureStore } from '@reduxjs/toolkit';
import { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { surfaceReducer } from '@/entities/surface';
import { tileReducer } from '@/entities/tile';
import { readImageFile, readStoredImage } from '@/shared/lib';

import type { SavedLayout } from '../lib/savedLayout';
import { decode, initial, pause, samples, tile } from './autosaveFixture';
import { EditorPage } from './EditorPage';

vi.mock('../model/layoutStore', () => ({
  useLayoutStore: () => storage,
  usePaletteStore: () => ({ read: loadCards, write: vi.fn<() => Promise<void>>() }),
}));
vi.mock(import('@/shared/lib'), async (importOriginal) => ({
  ...(await importOriginal()),
  readImageFile: vi.fn<typeof readImageFile>(),
  readStoredImage: vi.fn<typeof readStoredImage>(),
}));
vi.mock('../model/useTilePixels', () => ({
  useTilePixels: () => ({ pixels: null, failed: false }),
}));

const loadCards = vi.fn<() => Promise<readonly unknown[]>>(async () => []);

it('keeps the last choice when the previous image finishes late or a replacement fails', async () => {
  loadCards.mockResolvedValueOnce(samples);
  await mount();
  const slow = pause();
  vi.mocked(readStoredImage).mockImplementationOnce(async (source, rotation) => {
    await slow.wait;
    return decode(source, rotation);
  });
  const cards = host.querySelectorAll<HTMLButtonElement>('article button[aria-pressed]');
  await act(async () => cards[0]?.click());
  await act(async () => cards[1]?.click());
  await act(async () => slow.resume());
  expect(record).toMatchObject({
    tileSize: { width: '60', height: '40' },
    corners: initial.corners,
    reserve: '15',
    tile: { rotation: 90 },
  });
  expect(record?.tile?.blob).toBe(samples[1].source);
  vi.mocked(readStoredImage).mockRejectedValueOnce(new Error('decode'));
  await act(async () => cards[0]?.click());
  expect(cards.item(1).getAttribute('aria-pressed')).toBe('true');
  expect(record?.tile?.blob).toBe(samples[1].source);
});
let record: SavedLayout | undefined;
const storage = {
  read: vi.fn<() => Promise<SavedLayout | undefined>>(async () => record),
  write: vi.fn<(next: SavedLayout) => Promise<void>>(async (next: SavedLayout) => {
    record = next;
  }),
  clear: vi.fn<() => Promise<void>>(async () => {
    record = undefined;
  }),
};

const revokeUrl = vi.fn<typeof URL.revokeObjectURL>();
let root: Root;
const host = document.createElement('div');

async function mount(strict = false) {
  const store = configureStore({ reducer: { surface: surfaceReducer, tile: tileReducer } });
  root = createRoot(host);
  await act(async () => {
    const editor = <EditorPage />;
    root.render(
      <Provider store={store}>{strict ? <StrictMode>{editor}</StrictMode> : editor}</Provider>,
    );
  });
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('confirm', () => true);
  vi.stubGlobal('URL', { revokeObjectURL: revokeUrl, createObjectURL: () => 'blob:thumb' });
  vi.mocked(readStoredImage).mockImplementation(decode);
  record = initial;
});

afterEach(async () => {
  await act(async () => root.unmount());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

function button(label: string) {
  const match = Array.from(host.querySelectorAll('button')).find(
    (item) => item.textContent === label,
  );
  if (!match) throw new Error('Нет кнопки «' + label + '»');
  return match;
}

function reserve() {
  const input = host.querySelector('input[inputmode="numeric"]');
  if (!(input instanceof HTMLInputElement)) throw new Error('Нет поля запаса');
  return input;
}

async function changeReserve(value: string) {
  const input = reserve();
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(reserve().value).toBe(value);
}

it('never overwrites the saved tile while restoring the two photos', async () => {
  // При повторном декодировании комната успевает открыться раньше образца.
  let decodedTile = false;
  const delayed = pause();
  vi.mocked(readStoredImage).mockImplementation(async (source, rotation) => {
    if (source === tile && decodedTile) await delayed.wait;
    if (source === tile) decodedTile = true;
    return decode(source, rotation);
  });
  await mount();
  const duringRestore = record?.tile?.blob;
  await act(async () => delayed.resume());
  expect(duringRestore).toBe(tile);
  expect(storage.write).not.toHaveBeenCalled();
  expect(record?.tile?.rotation).toBe(90);
  expect(button('Сравнить с исходным фото').disabled).toBe(false);
  expect(host.textContent).toContain('60 шт.');
  expect(Array.from(host.querySelectorAll('input')).map((input) => input.value)).toContain('245,0');
});

it('preserves the latest edit in the UI and storage after a failed deletion', async () => {
  await mount();
  await changeReserve('30');
  expect(record?.reserve).toBe('30');
  const deleting = pause();
  storage.clear.mockImplementationOnce(async () => {
    await deleting.wait;
    throw new Error('delete');
  });
  await act(async () => button('Удалить макет').click());
  await act(async () => deleting.resume());
  expect(record?.reserve).toBe('30');
  expect(reserve().value).toBe('30');
  expect(host.textContent).toContain('Не удалось удалить');
});

it('retains the last good record and retries the current draft after a write error', async () => {
  await mount();
  storage.write.mockRejectedValueOnce(new Error('write'));
  await changeReserve('');
  expect(host.textContent).toContain('Не удалось сохранить изменения');
  expect(record?.reserve).toBe('15');
  await act(async () => button('Повторить').click());
  expect(record?.reserve).toBe('');
  expect(host.textContent).toContain('Сохранено в браузере');
  await act(async () => root.unmount());
  await mount();
  expect(reserve().value).toBe('');
  expect(host.textContent).not.toContain('К покупке');
});

it('deletes both photos and opens an empty editor on the next visit', async () => {
  await mount();
  await act(async () => button('Удалить макет').click());
  expect(record).toBeUndefined();
  await act(async () => root.unmount());
  await mount();
  expect(host.querySelector('img')).toBeNull();
  expect(button('Выбрать фото комнаты').disabled).toBe(false);
  expect(record).toBeUndefined();
});

it('offers a temporary session without touching an inaccessible saved layout', async () => {
  storage.read.mockRejectedValueOnce(new DOMException('blocked', 'SecurityError'));
  await mount();
  await act(async () => button('Продолжить без сохранения').click());
  expect(button('Выбрать фото комнаты').disabled).toBe(false);
  const upload = host.querySelector('input[type="file"]');
  if (!(upload instanceof HTMLInputElement)) throw new Error('Нет загрузки фото');
  const file = new File(['temporary'], 'room.png', { type: 'image/png' });
  vi.mocked(readImageFile).mockResolvedValueOnce(await decode(file, 0));
  Object.defineProperty(upload, 'files', { value: [file] });
  await act(async () => {
    upload.dispatchEvent(new Event('change', { bubbles: true }));
  });
  expect(host.querySelector('img')).not.toBeNull();
  expect(host.textContent).not.toContain('Сохранено в браузере');
  expect(storage.clear).not.toHaveBeenCalled();
  expect(storage.write).not.toHaveBeenCalled();
});

it('keeps the existing record after a decode failure and retries the same draft', async () => {
  vi.mocked(readStoredImage).mockRejectedValueOnce(new Error('decode'));
  await mount();
  expect(storage.write).not.toHaveBeenCalled();
  expect(storage.clear).not.toHaveBeenCalled();
  await act(async () => button('Повторить загрузку').click());
  expect(reserve().value).toBe('15');
  expect(record?.tile?.blob).toBe(tile);
});

it('saves an edit back to the original value and restores it on reload', async () => {
  await mount();
  await changeReserve('30');
  expect(record?.reserve).toBe('30');
  await changeReserve('15');
  await act(async () => root.unmount());
  await mount();
  expect(reserve().value).toBe('15');
});

it('keeps restored URLs valid across StrictMode effect replay', async () => {
  await mount(true);
  expect(host.querySelector('img')?.getAttribute('src')).toBe('blob:room');
  expect(revokeUrl).not.toHaveBeenCalledWith('blob:room');
  expect(revokeUrl).not.toHaveBeenCalledWith('blob:tile');
  expect(readStoredImage).toHaveBeenCalledTimes(2);
  await act(async () => root.unmount());
  expect(revokeUrl).toHaveBeenCalledWith('blob:room');
  expect(revokeUrl).toHaveBeenCalledWith('blob:tile');
});

it('keeps the failed draft available for retry while deletion fails', async () => {
  await mount();
  storage.write.mockRejectedValueOnce(new Error('write'));
  await changeReserve('30');
  const deleting = pause();
  storage.clear.mockImplementationOnce(async () => {
    await deleting.wait;
    throw new Error('delete');
  });
  await act(async () => button('Удалить макет').click());
  const locked = reserve().closest('[inert]');
  await act(async () => deleting.resume());
  expect(locked).not.toBeNull();
  expect(record?.reserve).toBe('15');
  await act(async () => button('Повторить').click());
  expect(record?.reserve).toBe('30');
});
