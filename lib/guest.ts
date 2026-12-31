import {
  createLog,
  date,
  day,
  initial,
  plants,
  plantSteps,
  shift,
  type Data,
  type Repository,
  type Species,
} from './model';

export const speciesList = Object.keys(plants) as Species[];

// Keep the guest's goals, preferences and notes when changing plant scenarios.
export function sampleGrowth(db: Data, species: Species, drops: number, full = false): Data {
  const today = day();
  const garden: Data['garden'] = full
    ? speciesList
        .filter((s) => s !== species)
        .map((s, i) => ({ species: s, completed: shift(today, (i - 2) * 90) }))
    : [];
  const finished = drops === plantSteps[plantSteps.length - 1];
  garden.push(finished ? { species, completed: today } : { species });
  const data: Data = { ...db, logs: [], water: [], garden };
  const goals = db.trackers.filter((t) => !t.paused);
  // Spread sample entries across days, respecting single-entry daily goals.
  for (let i = 0; i < drops; i++) {
    const goal = goals[i % goals.length];
    const when = shift(today, -1 - Math.floor(i / Math.min(3, goals.length || 1)));
    if (goal) createLog(data, goal, date(when));
    else if (!full) data.water.push(when);
  }
  if (!goals.length && full) garden[garden.length - 1].carry = drops;
  return data;
}

export function guestSession() {
  const data = initial();
  // The first room log unlocks both a desk and a new leaf.
  const [room, , walk, gym] = data.trackers;
  for (const [i, t] of [walk, gym, room, room].entries()) {
    createLog(data, t, date(shift(day(), -[1, 3, 8, 15][i])));
  }
  // This repository exists only as long as the guest dashboard is mounted.
  const photos = new Map<string, Blob>();
  let current = data;
  const repo: Repository = {
    async load() {
      return current;
    },
    async save(next) {
      current = next;
    },
    async photo(key) {
      return photos.get(key);
    },
    async writeNote(id, note, files) {
      const old = current.notes.find((n) => n.id === id);
      for (const key of old?.photos ?? []) if (!note?.photos.includes(key)) photos.delete(key);
      files?.forEach((blob, key) => {
        if (note?.photos.includes(key)) photos.set(key, blob);
      });
      const notes = current.notes.filter((n) => n.id !== id);
      if (note) notes.unshift(note);
      current = { ...current, notes };
    },
  };
  return { data, repo, email: null, uid: null };
}
