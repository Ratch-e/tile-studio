export type LayoutStore = {
  read(): Promise<unknown>;
  write(record: unknown): Promise<void>;
  clear(): Promise<void>;
};

export type SaveResult = 'saved' | 'stale' | 'failed';

export type LayoutQueue = ReturnType<typeof createLayoutQueue>;

/** Пишет по одному. Более новая запись или удаление делают предыдущую попытку устаревшей. */
export function createLayoutQueue(store: LayoutStore) {
  let generation = 0;
  let chain = Promise.resolve();

  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = chain.then(task, task);
    chain = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  return {
    read: () => store.read(),
    save(record: unknown): Promise<SaveResult> {
      const id = ++generation;
      return enqueue(async () => {
        if (id !== generation) return 'stale';
        try {
          await store.write(record);
        } catch {
          return id === generation ? 'failed' : 'stale';
        }
        return id === generation ? 'saved' : 'stale';
      });
    },
    remove(): Promise<void> {
      generation += 1;
      return enqueue(() => store.clear());
    },
  };
}
