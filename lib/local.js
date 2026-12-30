import * as Model from './model';
// Store structured records and image blobs separately. All changes for a note
// and its attachments share a transaction, including removals.
export const local = (() => {
  const legacyKey = 'becoming.v1';
  const collections = ['trackers', 'logs', 'notes'];
  let store,
    last = new Map(),
    queue = Promise.resolve();

  function open() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('becoming', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const name of collections) db.createObjectStore(name, { keyPath: 'id' });
        db.createObjectStore('settings');
        db.createObjectStore('photos');
        req.transaction.objectStore('logs').createIndex('byTrackerDay', ['tracker', 'day']);
        req.transaction.objectStore('notes').createIndex('byDay', 'day');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  function finished(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error || new Error('Save cancelled'));
    });
  }
  function records(data) {
    const rows = new Map();
    for (const name of ['trackers', 'logs']) {
      for (const item of data[name]) rows.set(name + '/' + item.id, JSON.stringify(item));
    }
    rows.set(
      'settings/home',
      JSON.stringify({
        firstDay: data.firstDay,
        water: data.water,
        prefs: data.prefs,
        order: data.trackers.map((t) => t.id),
      }),
    );
    return rows;
  }
  function save(data, migrateNotes = false) {
    const rows = records(data);
    const commit = async () => {
      if (!store) throw new Error('Storage unavailable');
      const tx = store.transaction(
        migrateNotes ? [...collections, 'settings'] : ['trackers', 'logs', 'settings'],
        'readwrite',
      );
      const done = finished(tx);
      if (migrateNotes) for (const note of data.notes) tx.objectStore('notes').put(note);
      for (const [key, value] of rows) {
        if (last.get(key) === value) continue;
        const [name, id] = key.split('/');
        const table = tx.objectStore(name);
        if (name === 'settings') table.put(JSON.parse(value), id);
        else table.put(JSON.parse(value));
      }
      for (const key of last.keys()) {
        if (rows.has(key)) continue;
        const [name, id] = key.split('/');
        tx.objectStore(name).delete(id);
      }
      await done;
      last = rows;
    };
    const result = queue.then(commit);
    queue = result.catch(() => {});
    return result;
  }
  // A log update arriving while an image is saving cannot overwrite the note.
  async function writeNote(id, note, images = new Map()) {
    const tx = store.transaction(['notes', 'photos'], 'readwrite');
    const notes = tx.objectStore('notes'),
      photos = tx.objectStore('photos');
    const reading = notes.get(id);
    reading.onsuccess = () => {
      const retained = new Set(note?.photos || []);
      for (const old of reading.result?.photos || []) {
        if (!retained.has(old)) photos.delete(old);
      }
      for (const [key, blob] of images) {
        if (retained.has(key)) photos.put(blob, key);
      }
      if (note) notes.put(note);
      else notes.delete(id);
    };
    await finished(tx);
  }
  function legacy() {
    const value = JSON.parse(localStorage.getItem(legacyKey));
    if (value) for (const n of value.notes) n.photos ??= [];
    return value;
  }
  async function load() {
    store = await open();
    const tx = store.transaction([...collections, 'settings']);
    const settings = tx.objectStore('settings').get('home');
    const entries = collections.map((name) => [name, tx.objectStore(name).getAll()]);
    await finished(tx);
    if (!settings.result) {
      const data = legacy() || Model.initial();
      await save(data, true);
      return data;
    }
    const { order, ...data } = settings.result;
    for (const [name, req] of entries) data[name] = req.result;
    const position = new Map(order.map((id, i) => [id, i]));
    data.trackers.sort((a, b) => position.get(a.id) - position.get(b.id));
    data.logs.sort((a, b) => b.at - a.at);
    data.notes.sort(compareNotes);
    last = records(data);
    return data;
  }
  function compareNotes(a, b) {
    return b.day.localeCompare(a.day) || (b.createdAt || 0) - (a.createdAt || 0);
  }
  async function photo(id) {
    const tx = store.transaction('photos');
    const req = tx.objectStore('photos').get(id);
    await finished(tx);
    return req.result;
  }
  return { load, save, writeNote, photo, compareNotes, legacy };
})();
