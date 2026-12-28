import { describe, expect, it } from 'vitest';

import { createLayoutQueue, type LayoutStore } from './layoutQueue';

function memoryStore(hold?: Promise<void>) {
  let record: unknown;
  const store: LayoutStore = {
    read: async () => record,
    write: async (next) => {
      if (hold) await hold;
      record = next;
    },
    clear: async () => {
      record = undefined;
    },
  };
  return store;
}

function holdWrite() {
  const pending = {
    resume: (_value: void | PromiseLike<void>): void => undefined,
  };
  const promise = new Promise<void>((resume) => {
    pending.resume = resume;
  });
  return { promise, resume: () => pending.resume() };
}

describe('layout queue', () => {
  it('returns the last successful record', async () => {
    const queue = createLayoutQueue(memoryStore());
    await expect(queue.save({ n: 1 })).resolves.toBe('saved');
    await expect(queue.read()).resolves.toEqual({ n: 1 });
  });

  it('reports a failed write and keeps the previous record', async () => {
    const store = memoryStore();
    const queue = createLayoutQueue(store);
    await queue.save({ n: 1 });
    const failing = createLayoutQueue({
      ...store,
      write: async () => {
        throw new Error('write');
      },
    });
    await expect(failing.save({ n: 2 })).resolves.toBe('failed');
    await expect(failing.read()).resolves.toEqual({ n: 1 });
    await expect(queue.save({ n: 2 })).resolves.toBe('saved');
    await expect(queue.read()).resolves.toEqual({ n: 2 });
  });

  it('does not let an earlier write replace a newer one', async () => {
    const held = holdWrite();
    const queue = createLayoutQueue(memoryStore(held.promise));
    const first = queue.save({ n: 1 });
    const second = queue.save({ n: 2 });
    held.resume();
    await expect(first).resolves.toBe('stale');
    await expect(second).resolves.toBe('saved');
    await expect(queue.read()).resolves.toEqual({ n: 2 });
  });

  it('clears a layout even if a write finishes during deletion', async () => {
    const held = holdWrite();
    const queue = createLayoutQueue(memoryStore(held.promise));
    const saving = queue.save({ n: 1 });
    const removing = queue.remove();
    held.resume();
    await expect(saving).resolves.toBe('stale');
    await removing;
    await expect(queue.read()).resolves.toBeUndefined();
  });
});
