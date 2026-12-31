import {
  createLog,
  date,
  day,
  initial,
  tracker,
  plants,
  plantSteps,
  shift,
  type Data,
  type VisionOptions,
  uid,
  type Repository,
  type Species,
} from './model';

export const speciesList = Object.keys(plants) as Species[];

// Keep the guest's goals, preferences and notes when changing plant scenarios.
export function sampleGrowth(db: Data, species: Species, drops: number, full = false): Data {
  const today = day();
  const data: Data = { ...db, logs: [], water: [], garden: [] };
  const goals = db.trackers.filter((t) => !t.paused);
  const collection = full ? [...speciesList.filter((s) => s !== species), species] : [species];
  const final = plantSteps[plantSteps.length - 1];
  // Generate real per-cycle histories so every sample plant has its own chart.
  // Reserve today for manual test logs, including single-entry daily goals.
  let daysAgo = 1;
  for (let index = collection.length - 1; index >= 0; index--) {
    const count = index === collection.length - 1 ? drops : final;
    const plant: Data['garden'][number] = { species: collection[index] };
    if (count === final) plant.completed = shift(today, -daysAgo);
    data.garden.unshift(plant);
    if (!goals.length) {
      if (index) plant.carry = count;
      else data.water = Array(count).fill(today);
      continue;
    }
    for (let i = 0; i < count; daysAgo++) {
      const perDay = Math.min(goals.length, [3, 4, 2, 3, 2, 4, 3][(daysAgo + index) % 7], count - i);
      const when = date(shift(today, -daysAgo));
      for (let j = 0; j < perDay; j++, i++) {
        when.setHours(17 - j * 3);
        const goal = goals[i % goals.length];
        const log = createLog(data, goal, when, '', goal.unit ? [1, 2, 3][i % 3] : undefined);
        if (log) log.cycle = index;
      }
    }
  }
  return data;
}

export function guestSession() {
  const data = initial();
  data.trackers.push(tracker(16));
  // The first room log unlocks both a desk and a new leaf.
  const [room, vitamins, walk, gym, run] = data.trackers;
  room.description = 'Clear my desk and put clothes away on Sundays.';
  vitamins.description = 'Keep my morning routine simple.';
  walk.description = 'Get outside for a little fresh air after work.';
  gym.description = 'Build strength with full-body workouts.';
  run.description = 'Build up to my first 10K without stopping.';
  for (const [i, t] of [walk, gym, room, room].entries()) {
    createLog(data, t, date(shift(day(), -[1, 3, 8, 15][i])));
  }
  const samples: [string, string, VisionOptions['size'], string?][] = [
    ['A month in Kyoto', 'kyoto', 'wide'],
    ['My first 10K', 'coast', 'tall', run.id],
    ['Time to make things I love.', '', 'small'],
    ['My own studio', 'studio', 'tall'],
    ['', 'lunch', 'small'],
  ];
  data.notes = samples.map(([title, photo, size, tracker = ''], i) => ({
    id: uid(),
    title,
    day: day(),
    body: '',
    createdAt: Date.now() - i,
    photos: photo ? [photo] : [],
    vision: { size, tracker, tone: 'butter' },
  }));
  // This repository exists only as long as the guest dashboard is mounted.
  const photos = new Map<string, Blob>();
  let current = data;
  const repo: Repository = {
    async load() {
      return current;
    },
    async save(next, memory) {
      if (memory)
        await repo.writeNote(
          memory.id,
          next.notes.find((n) => n.id === memory.id) ?? null,
          memory.images,
        );
      current = next;
    },
    async photo(key) {
      if (samples.some(([, photo]) => photo && photo === key)) {
        const response = await fetch('/assets/vision/' + key + '.webp');
        return response.ok ? response.blob() : undefined;
      }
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
