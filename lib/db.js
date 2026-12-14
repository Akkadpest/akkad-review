// On-device storage (IndexedDB). Every review is tagged with techId,
// so each technician only sees their own records.
const NAME = 'akkad-review';
let opening;

function open() {
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    const req = indexedDB.open(NAME, 1);
    req.onupgradeneeded = () => {
      const d = req.result;
      const s = d.createObjectStore('reviews', { keyPath: 'id' });
      s.createIndex('techId', 'techId');
      d.createObjectStore('kv');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return opening;
}

function run(store, mode, fn) {
  return open().then(d => new Promise((resolve, reject) => {
    const t = d.transaction(store, mode);
    const req = fn(t.objectStore(store));
    t.oncomplete = () => resolve(req ? req.result : undefined);
    t.onerror = () => reject(t.error);
  }));
}

export const db = {
  reviewsFor: techId => run('reviews', 'readonly', s => s.index('techId').getAll(techId)),
  allReviews: () => run('reviews', 'readonly', s => s.getAll()),
  getReview: id => run('reviews', 'readonly', s => s.get(id)),
  putReview: r => run('reviews', 'readwrite', s => s.put(r)),
  delReview: id => run('reviews', 'readwrite', s => s.delete(id)),
  get: k => run('kv', 'readonly', s => s.get(k)),
  set: (k, v) => run('kv', 'readwrite', s => s.put(v, k)),
};

export const sortReviews = list =>
  list.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0));
