const databaseName = 'mazbot-helper-documents';
const storeName = 'documents';

async function withDocumentStore(mode, perform) {
  const database = await new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = perform(transaction.objectStore(storeName));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error || new Error('Document storage did not complete.'));
    });
  } finally {
    database.close();
  }
}

export const saveHelperDocument = (id, file) => withDocumentStore('readwrite', store => store.put(file, id));
export const readHelperDocument = id => withDocumentStore('readonly', store => store.get(id));
export const removeHelperDocument = id => withDocumentStore('readwrite', store => store.delete(id));
