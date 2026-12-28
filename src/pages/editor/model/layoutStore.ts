const DB_NAME = 'tile-studio';
const STORE_NAME = 'layout';
const RECORD_KEY = 'current';

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.addEventListener('success', () => resolve(request.result), { once: true });
    request.addEventListener('error', () => reject(request.error ?? new Error('idb')), {
      once: true,
    });
  });
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.addEventListener(
      'upgradeneeded',
      () => {
        request.result.createObjectStore(STORE_NAME);
      },
      { once: true },
    );
    request.addEventListener('success', () => resolve(request.result), { once: true });
    request.addEventListener('error', () => reject(request.error ?? new Error('idb')), {
      once: true,
    });
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase();
  try {
    return await requestResult(run(db.transaction(STORE_NAME, mode).objectStore(STORE_NAME)));
  } finally {
    db.close();
  }
}

async function readSavedLayout(): Promise<unknown> {
  return withStore('readonly', (store) => store.get(RECORD_KEY));
}

async function writeSavedLayout(record: unknown): Promise<void> {
  await withStore('readwrite', (store) => store.put(record, RECORD_KEY));
}

async function clearSavedLayout(): Promise<void> {
  await withStore('readwrite', (store) => store.delete(RECORD_KEY));
}

/** Чтение, запись и очистка текущего макета в IndexedDB. */
export function useLayoutStore() {
  return { read: readSavedLayout, write: writeSavedLayout, clear: clearSavedLayout };
}
