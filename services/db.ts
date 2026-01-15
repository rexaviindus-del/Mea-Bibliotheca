
const DB_NAME = 'SpurgeonsLibraryDB';
const STORE_NAME = 'books';
const DB_VERSION = 2; // Incremented version for schema change

export const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject('Error opening database');
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event: any) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('ownerId', 'ownerId', { unique: false });
      } else {
        // Handle upgrade if store already exists
        const tx = event.target.transaction;
        const store = tx.objectStore(STORE_NAME);
        if (!store.indexNames.contains('ownerId')) {
          store.createIndex('ownerId', 'ownerId', { unique: false });
        }
      }
    };
  });
};

export const saveBooksToDB = async (books: any[], userId: string) => {
  const db = await initDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  const index = store.index('ownerId');
  
  // To update the list for a specific user without touching others:
  // 1. Delete all books belonging to this user
  // 2. Add the current set
  return new Promise((resolve, reject) => {
    const request = index.getAllKeys(userId);
    request.onsuccess = () => {
      const keys = request.result;
      keys.forEach(key => store.delete(key));
      books.forEach(book => {
        store.add({ ...book, ownerId: userId });
      });
      tx.oncomplete = () => resolve(true);
    };
    request.onerror = () => reject('Failed to update user data');
  });
};

export const loadBooksFromDB = async (userId: string): Promise<any[]> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const index = store.index('ownerId');
    const request = index.getAll(userId);
    
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject('Error loading user specific books');
  });
};
