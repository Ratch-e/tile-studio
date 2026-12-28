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

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.addEventListener('complete', () => resolve(), { once: true });
    tx.addEventListener('abort', () => reject(tx.error ?? new Error('abort')), { once: true });
    tx.addEventListener('error', () => reject(tx.error ?? new Error('idb')), { once: true });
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
    const tx = db.transaction(STORE_NAME, mode);
    const result = requestResult(run(tx.objectStore(STORE_NAME)));
    // Запрос и транзакция могут завершиться ошибкой одновременно.
    const [value] = await Promise.all([result, transactionDone(tx)]);
    return value;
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
async function readCollection(): Promise<unknown> {
  return withStore('readonly', (store) => store.get('palette'));
}
async function writeCollection(items: unknown) {
  await withStore('readwrite', (store) => store.put(items, 'palette'));
}
export function usePaletteStore() {
  return { read: readCollection, write: writeCollection };
}
