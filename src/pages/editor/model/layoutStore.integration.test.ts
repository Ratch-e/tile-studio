import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { createLayoutQueue } from '../lib/layoutQueue';
import { useLayoutStore as createStore } from './layoutStore';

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
