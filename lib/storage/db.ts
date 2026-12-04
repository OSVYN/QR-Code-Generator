/** Minimal promise wrapper around IndexedDB — avoids pulling in an extra dependency. */

export const DB_NAME = "qr-studio";
export const DB_VERSION = 1;
export const PROJECTS_STORE = "projects";

export class StorageUnavailableError extends Error {
  constructor(message = "IndexedDB is not available in this browser.") {
    super(message);
    this.name = "StorageUnavailableError";
  }
}

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === "undefined") return Promise.reject(new StorageUnavailableError());

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PROJECTS_STORE)) {
        const store = db.createObjectStore(PROJECTS_STORE, { keyPath: "id" });
        store.createIndex("updatedAt", "updatedAt");
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      // Another tab upgraded the schema: close so it can proceed, reopen lazily next time.
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new StorageUnavailableError());
    };
    request.onblocked = () => {
      dbPromise = null;
      reject(new StorageUnavailableError("The database is blocked by another open tab."));
    };
  });
  return dbPromise;
}

/** Runs `fn` inside a transaction and resolves with its result once the transaction commits. */
export async function withStore<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T> {
  const db = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(PROJECTS_STORE, mode);
    const request = fn(tx.objectStore(PROJECTS_STORE));
    let result: T;
    if (request) request.onsuccess = () => (result = request.result);
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("Transaction aborted"));
  });
}

/** Test helper: drop the cached connection. */
export function resetDatabaseConnection(): void {
  dbPromise?.then((db) => db.close()).catch(() => undefined);
  dbPromise = null;
}
