import {
  collection,
  doc,
  getDocsFromServer,
  getDocFromServer,
  runTransaction,
  Bytes,
  writeBatch,
} from 'firebase/firestore';
import type { Data, Log, Tracker, Memory, Repository } from './model';
import { firebase } from './firebase';
import { uid as newId, restoreGarden } from './model';

type RecordType = Log | Tracker | Memory;
type Table = 'logs' | 'notes' | 'trackers';
type Change = { table: Table; id: string; value: RecordType | null };
function diff(table: Table, before: RecordType[], after: RecordType[]) {
  const old = new Map(before.map((item) => [item.id, JSON.stringify(item)]));
  const changes: Change[] = [];
  for (const item of after) {
    if (old.get(item.id) !== JSON.stringify(item)) changes.push({ table, id: item.id, value: item });
    old.delete(item.id);
  }
  for (const id of old.keys()) changes.push({ table, id, value: null });
  return changes;
}

export function cloud(uid: string) {
  const { db, auth } = firebase();
  const base = doc(db, 'users', uid);
  const home = doc(base, 'settings', 'home');
  const chunks = (key: string) => collection(base, 'photos', key, 'chunks');
  let revision = 0,
    previous: Data;
  function check() {
    if (auth.currentUser?.uid !== uid || auth.currentUser.isAnonymous || !auth.currentUser.email)
      throw Error('The signed-in account changed.');
  }
  async function exists() {
    check();
    return (await getDocFromServer(home)).exists();
  }
  async function load(): Promise<Data> {
    check();
    const meta = (await getDocFromServer(home)).data();
    if (!meta) throw Error('This account has not been initialized yet.');
    const [trackers, logs, notes] = await Promise.all(
      ['trackers', 'logs', 'notes'].map((k) => getDocsFromServer(collection(base, k))),
    );
    const confirm = (await getDocFromServer(home)).data();
    if (confirm?.revision !== meta.revision)
      throw Error('Changes were saved on another device. Please reload.');
    const order: string[] = meta.order;
    const data: Data = {
      firstDay: meta.firstDay,
      prefs: meta.prefs,
      timer: meta.timer ?? null,
      water: meta.water,
      garden: meta.garden,
      trackers: trackers.docs
        .map((d) => d.data() as Tracker)
        .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)),
      logs: logs.docs.map((d) => d.data() as Log).sort((a, b) => b.at - a.at),
      notes: notes.docs
        .map((d) => d.data() as Memory)
        .sort((a, b) => b.day.localeCompare(a.day) || (b.createdAt || 0) - (a.createdAt || 0)),
    };
    data.garden = restoreGarden(data);
    revision = meta.revision;
    previous = data;
    return data;
  }
  async function commit(next: Data, changes: Change[]) {
    check();

    await runTransaction(db, async (tx) => {
      const current = await tx.get(home);
      if ((current.data()?.revision ?? 0) !== revision)
        throw Error('Another session saved changes. Reload to see the latest version.');
      for (const { table, id, value } of changes) {
        const record = doc(base, table, id);
        if (value) tx.set(record, JSON.parse(JSON.stringify(value)));
        else tx.delete(record);
      }
      const { firstDay, water, prefs } = next;
      tx.set(home, {
        garden: next.garden,
        timer: next.timer ?? null,
        firstDay,
        water,
        prefs,
        order: next.trackers.map((t) => t.id),
        revision: revision + 1,
      });
    });
    revision++;
    previous = next;
  }
  // Photo contents are fetched only when visible. Use bounded requests and
  // unique IDs so a failed upload cannot replace an existing note's photo.
  async function cleanup(ids: string[]) {
    await Promise.allSettled(
      ids.map(async (key) => {
        const parts = await getDocsFromServer(chunks(key));
        const batch = writeBatch(db);
        for (const part of parts.docs) batch.delete(part.ref);
        if (parts.size) await batch.commit();
      }),
    );
  }
  async function upload(id: string, blob: Blob) {
    check();
    const size = 512 * 1024,
      total = Math.ceil(blob.size / size);
    if (!total || total > 30) throw Error('Photos must be at most 15 MB.');
    try {
      for (let i = 0; i < total;) {
        const batch = writeBatch(db),
          end = Math.min(i + 10, total);
        for (; i < end; i++) {
          const bytes = await blob.slice(i * size, (i + 1) * size).arrayBuffer();
          batch.set(doc(chunks(id), String(i).padStart(2, '0')), {
            payload: Bytes.fromUint8Array(new Uint8Array(bytes)),
            type: blob.type,
            total,
          });
        }
        await batch.commit();
      }
    } catch (error) {
      await cleanup([id]);
      throw error;
    }
  }
  async function photo(key: string) {
    check();
    const parts = await getDocsFromServer(chunks(key));
    if (parts.empty || parts.size !== parts.docs[0].data().total) throw Error('Incomplete photo');
    return new Blob(
      parts.docs.map((p) => new Uint8Array(p.data().payload.toUint8Array())),
      { type: parts.docs[0].data().type },
    );
  }
  async function initialize(data: Data, device?: Repository) {
    if (await exists()) throw Error('This account already has data. Reload to open it.');

    const uploaded: string[] = [];
    try {
      const notes: Memory[] = [];
      for (const item of data.notes) {
        const photos: string[] = [];
        for (const key of item.photos) {
          const blob = await device?.photo(key);
          if (!blob) throw Error('Missing local photo. Your device data is unchanged.');
          const copy = newId();
          await upload(copy, blob);
          uploaded.push(copy);
          photos.push(copy);
        }
        notes.push({ ...item, photos });
      }
      const profile = { ...data, garden: restoreGarden(data), notes };
      const changes = (['trackers', 'logs', 'notes'] as Table[]).flatMap((k) =>
        diff(k, [], profile[k]),
      );
      await commit(profile, changes);
      return profile;
    } catch (error) {
      if (!(await exists())) await cleanup(uploaded);
      throw error;
    }
  }
  async function save(next: Data, memory?: { id: string; images?: Map<string, Blob> }) {
    const changes: Change[] = [
      ...diff('logs', previous.logs, next.logs),
      ...diff('trackers', previous.trackers, next.trackers),
    ];
    if (!memory) return commit(next, changes);
    // Commit the timer, log, growth and optional memory in the same revision.
    return commitNote(next, changes, memory.id, memory.images);
  }
  async function writeNote(id: string, note: Memory | null, images?: Map<string, Blob>) {
    const notes = previous.notes.filter((n) => n.id !== id);
    if (note) notes.unshift(note);
    return commitNote({ ...previous, notes }, [], id, images);
  }
  async function commitNote(
    next: Data,
    changes: Change[],
    id: string,
    images = new Map<string, Blob>(),
  ) {
    const note = next.notes.find((n) => n.id === id) ?? null;
    const old = previous.notes.find((n) => n.id === id);
    const uploaded: string[] = [];
    try {
      for (const [key, blob] of images) {
        if (note?.photos.includes(key)) {
          await upload(key, blob);
          uploaded.push(key);
        }
      }
      await commit(next, [...changes, { table: 'notes', id, value: note }]);
    } catch (error) {
      await cleanup(uploaded);
      throw error;
    }
    await cleanup((old?.photos || []).filter((key) => !note?.photos.includes(key)));
  }
  return { load, save, writeNote, photo, initialize, exists };
}
