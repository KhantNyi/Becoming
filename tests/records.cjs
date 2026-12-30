async function allRecords(p, name) {
  return p.evaluate(
    (name) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('becoming');
        req.onsuccess = () => {
          const query = req.result.transaction(name).objectStore(name).getAll();
          query.onsuccess = () => {
            req.result.close();
            resolve(query.result);
          };
          query.onerror = () => reject(query.error);
        };
        req.onerror = () => reject(req.error);
      }),
    name,
  );
}
module.exports = allRecords;
