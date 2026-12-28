import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { createLayoutQueue } from '../lib/layoutQueue';
import { fieldError, parsePalette, type Sample } from '../lib/palette';
import { initial } from '../ui/autosaveFixture';
import { useLayoutStore as createStore, usePaletteStore as createPalette } from './layoutStore';

const sample: Sample = {
  id: '1',
  name: 'Песок',
  width: '60,0',
  height: '40.0',
  source: new Blob(['sand']),
  rotation: 90,
  color: '',
  link: '',
};
it('keeps both legacy photos and commits the collection independently', async () => {
  const store = createStore();
  const { read, write: writePalette } = createPalette();
  const readPalette = async () => parsePalette(await read());
  await store.write(initial);
  await expect(readPalette()).resolves.toEqual([]);
  await writePalette([sample]);
  const put = vi.spyOn(IDBObjectStore.prototype, 'put');
  put.mockImplementationOnce(function (this: IDBObjectStore, ...args) {
    put.mockRestore();
    return abortOnSuccess(this.put(...args));
  });
  await expect(writePalette([])).rejects.toThrow('abort');
  await expect(store.read()).resolves.toEqual(initial);
  await store.clear();
  const restored = await readPalette();
  expect(restored).toEqual([sample]);
  expect(await restored[0]?.source.text()).toBe('sand');
});
it('rejects invalid sample fields', () => {
  expect(fieldError(sample)).toBe('');
  for (const change of [{ name: ' ' }, { height: '0' }, { link: 'javascript:alert(1)' }]) {
    expect(fieldError({ ...sample, ...change })).toBeTruthy();
  }
});
beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// Реальный порядок событий IndexedDB: запрос успешен, но транзакцию ещё можно откатить.
function abortOnSuccess<T>(request: IDBRequest<T>) {
  request.addEventListener('success', () => request.transaction?.abort(), { once: true });
  return request;
}

it('only confirms a write after commit and allows retry after abort', async () => {
  const queue = createLayoutQueue(createStore());
  await expect(queue.save({ reserve: '15' })).resolves.toBe('saved');
  const put = vi.spyOn(IDBObjectStore.prototype, 'put');
  put.mockImplementationOnce(function (this: IDBObjectStore, ...args) {
    put.mockRestore();
    return abortOnSuccess(this.put(...args));
  });
  const result = await queue.save({ reserve: '30' });
  await expect(queue.read()).resolves.toEqual({ reserve: '15' });
  expect(result).toBe('failed');
  await expect(queue.save({ reserve: '30' })).resolves.toBe('saved');
  await expect(queue.read()).resolves.toEqual({ reserve: '30' });
});

it('rejects a deletion that rolls back after request success', async () => {
  const queue = createLayoutQueue(createStore());
  await queue.save({ reserve: '15' });
  const remove = vi.spyOn(IDBObjectStore.prototype, 'delete');
  remove.mockImplementationOnce(function (this: IDBObjectStore, key) {
    remove.mockRestore();
    return abortOnSuccess(this.delete(key));
  });
  await expect(queue.remove()).rejects.toBeDefined();
  await expect(queue.read()).resolves.toEqual({ reserve: '15' });
});

it('reports a failed request without leaving an unhandled transaction rejection', async () => {
  const queue = createLayoutQueue(createStore());
  await queue.save({ reserve: '15' });
  const put = vi.spyOn(IDBObjectStore.prototype, 'put');
  put.mockImplementationOnce(function (this: IDBObjectStore, ...args) {
    put.mockRestore();
    // Повтор ключа вызывает ошибку запроса и откат всей транзакции.
    return this.add(...args);
  });
  await expect(queue.save({ reserve: '30' })).resolves.toBe('failed');
  await expect(queue.read()).resolves.toEqual({ reserve: '15' });
});
