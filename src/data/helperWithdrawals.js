import { recordDemoWithdrawal } from './helperEarnings.js';

const storeName = 'withdrawals';

async function useLedger(helperId, mode, change) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('mazbot-demo-earnings', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      const read = store.get(helperId);
      let result, validationError;
      read.onsuccess = () => {
        const records = read.result || [];
        try {
          result = change ? change(records) : records;
          if (change && !records.includes(result)) store.put([...records, result], helperId);
        } catch (error) {
          validationError = error;
          transaction.abort();
        }
      };
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(validationError || transaction.error || new Error('The withdrawal could not be saved.'));
    });
  } finally {
    db.close();
  }
}

export const getHelperWithdrawals = helperId => useLedger(helperId, 'readonly');
export const saveHelperWithdrawal = (helperId, draft, earned, id) => useLedger(helperId, 'readwrite',
  records => recordDemoWithdrawal(records, draft, earned, id));
