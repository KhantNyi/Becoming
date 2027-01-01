export type Period = 'day' | 'week' | 'month' | 'any';
export type TimerMode = 'stopwatch' | 'countdown' | 'focus';
export type TimerConfig = { mode: TimerMode | 'off'; minutes: number };
export type RunningTimer = {
  tracker: string;
  mode: TimerMode;
  minutes: number;
  since: number | null;
  elapsed: number;
  reviewing: boolean;
};
export type TimedSession = {
  seconds: number;
  mode: TimerMode;
  distance?: number;
  distanceUnit?: 'km' | 'mi';
};
export type Tracker = {
  timer?: TimerConfig;
  id: string;
  name: string;
  description?: string;
  unit?: string;
  icon: number;
  // Keep earned stages stable when someone edits their schedule.
  milestones?: number[];
  period: Period;
  target: number;
  pinned: boolean;
  paused: boolean;
  reminder: string;
  dismissed?: string;
};
export type Log = {
  session?: TimedSession;
  id: string;
  tracker: string;
  day: string;
  at: number;
  memo: string;
  cycle?: number;
  amount?: number;
  unit?: string;
};
export type VisionOptions = {
  size: 'small' | 'tall' | 'wide';
  tone: 'butter' | 'sage' | 'peach' | 'sky';
  tracker: string;
};
export type Memory = {
  // Active visions share private photo storage but stay out of the timeline until achieved.
  vision?: VisionOptions;
  id: string;
  day: string;
  title: string;
  body: string;
  photos: string[];
  createdAt?: number;
  updatedAt?: number;
  quote?: string;
  cycle?: number;
  week?: string;
};
export type Vision = Memory & { vision: VisionOptions };
export type Preferences = {
  visionOrder?: string[];
  pinnedVision?: string;
  thought: boolean;
  notes: boolean;
  recent: boolean;
  motion: boolean;
  name?: string;
  intention?: string;
};
export type Data = {
  timer?: RunningTimer | null;
  firstDay: string;
  trackers: Tracker[];
  logs: Log[];
  notes: Memory[];
  water: string[];
  garden: PlantRecord[];
  prefs: Preferences;
};
export interface Repository {
  load(): Promise<Data>;
  save(data: Data, memory?: { id: string; images?: Map<string, Blob> }): Promise<void>;
  writeNote(id: string, note: Memory | null, images?: Map<string, Blob>): Promise<void>;
  photo(key: string): Promise<Blob | undefined>;
}
export const templates: [string, Period, number][] = [
  ['Clean room', 'week', 1],
  ['Vitamins', 'day', 1],
  ['Walk', 'any', 1],
  ['Gym', 'week', 3],
  ['Personal goal', 'week', 1],
  ['Water plants', 'week', 1],
  ['Drink water', 'day', 8],
  ['Reading', 'day', 1],
  ['Stretch', 'week', 3],
  ['Sleep', 'day', 1],
  ['Mood', 'any', 1],
  ['Save money', 'month', 1],
  ['Cooking', 'week', 2],
  ['Meditation', 'day', 1],
  ['Learning', 'week', 3],
  ['Travel', 'any', 1],
  ['Run', 'week', 3],
  ['Dieting', 'day', 1],
  ['Skincare', 'day', 1],
  ['Language learning', 'week', 3],
  ['Self-improvement', 'any', 1],
];
export const pad = (n: number) => String(n).padStart(2, '0');
export const day = (d = new Date()) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
export const date = (key: string) => new Date(key + 'T12:00:00');
export function shift(key: string, n: number) {
  const d = date(key);
  d.setDate(d.getDate() + n);
  return day(d);
}
export function start(key: string, period: Period) {
  if (period === 'day') return key;
  if (period === 'month') return key.slice(0, 7) + '-01';
  return shift(key, -((date(key).getDay() + 6) % 7));
}
export const uid = () =>
  globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2);
export function tracker(icon: number): Tracker {
  const [name, period, target] = templates[icon];
  return {
    id: uid(),
    icon,
    name,
    period,
    target,
    pinned: true,
    paused: false,
    reminder: '',
  };
}
export function initial(): Data {
  return {
    firstDay: day(),
    trackers: [0, 1, 2, 3].map(tracker),
    logs: [],
    notes: [],
    water: [],
    garden: [{ species: 'Monstera' }],
    prefs: { thought: true, notes: true, recent: true, motion: true },
  };
}
export const count = (db: Data, id: string, from: string, to: string) =>
  db.logs.filter((l) => l.tracker === id && l.day >= from && l.day <= to).length;
export const formatAmount = (amount: number) =>
  Number(amount.toFixed(3)).toLocaleString('en-US', {
    maximumFractionDigits: 3,
  });
export const validAmount = (n: number | undefined): n is number =>
  typeof n === 'number' && n > 0 && n <= 1e9 && Number(n.toFixed(3)) === n;
export function sumFor(logs: Log[], t: Tracker, from: string, to: string) {
  let n = 0;
  for (const l of logs) {
    if (l.tracker !== t.id || l.day < from || l.day > to) continue;
    if (!t.unit) n++;
    else if (l.unit === t.unit && validAmount(l.amount)) n += l.amount;
  }
  return Number(n.toFixed(3));
}
export const onceDaily = (t: Tracker) => !t.unit && t.period === 'day' && t.target === 1;
export function status(db: Data, t: Tracker, today = day()) {
  const n = sumFor(db.logs, t, start(today, t.period), today);
  return { n, done: t.period !== 'any' && n >= t.target };
}
export function createLog(
  db: Data,
  t: Tracker,
  when = new Date(),
  memo = '',
  amount?: number,
  session?: TimedSession,
) {
  const key = day(when);
  if (t.paused || !Number.isFinite(+when) || key > day()) return;
  if (session && (!Number.isSafeInteger(session.seconds) || session.seconds < 1)) return;
  if (
    session &&
    (session.distance !== undefined || session.distanceUnit !== undefined) &&
    (!validAmount(session.distance) || (session.distanceUnit !== 'km' && session.distanceUnit !== 'mi'))
  )
    return;
  const noDistance = session && (t.unit === 'km' || t.unit === 'mi') && amount === undefined;
  if (t.unit && !noDistance && !validAmount(amount)) return;
  if (onceDaily(t) && count(db, t.id, key, key)) return;
  const entry = {
    id: uid(),
    cycle: db.garden.length - 1,
    tracker: t.id,
    day: key,
    at: +when,
    memo,
    ...(t.unit && !noDistance ? { unit: t.unit, amount } : {}),
    ...(session ? { session } : {}),
  };
  db.logs.unshift(entry);
  db.logs.sort((a, b) => b.at - a.at);
  return entry;
}
export function weeks(db: Data, id: string, today = day()) {
  const t = db.trackers.find((t) => t.id === id);
  return Array.from({ length: 4 }, (_, i) => {
    const from = shift(start(today, 'week'), 7 * (i - 3));
    return { from, n: t ? sumFor(db.logs, t, from, shift(from, 6)) : 0 };
  });
}
export function monthStart(key: string, offset = 0) {
  const d = date(key);
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  return day(d);
}
export function calendar(db: Data, id: string | null, key: string) {
  const first = monthStart(key),
    end = monthStart(first, 1);
  const counts = new Map<string, number>();
  const logs = db.logs.filter(
    (log) => (id === null || log.tracker === id) && log.day >= first && log.day < end,
  );
  for (const log of logs) {
    counts.set(log.day, (counts.get(log.day) || 0) + 1);
  }
  const days = [];
  for (let cursor = first; cursor < end; cursor = shift(cursor, 1)) {
    days.push({ key: cursor, count: counts.get(cursor) || 0 });
  }
  return {
    days,
    logs,
    total: logs.length,
    active: counts.size,
    offset: (date(first).getDay() + 6) % 7,
  };
}

export const thoughts = [
  'One day, this will feel easier. You might not even notice when.',
  'Remember when you had to look up every step?',
  'You can come back to something you love without making up for the time away.',
  'What would you still want to learn if nobody saw the result?',
  'One day, the part you keep getting stuck on will be the part you barely think about.',
  'Some of what feels like getting slower is noticing details you used to miss.',
  'You’re allowed to keep the part you love and change the plan.',
  'It’s worth remembering what you hoped this would make room for.',
  'You might have forgotten where you left off. You probably remember more than you think.',
  'A note about what to try next can make tomorrow’s start a little easier.',
  'Think of one thing you do without thinking now. There was a first time for that, too.',
  'It’s hard to hear how much you’ve changed when you’re listening to yourself every day.',
  'When did you last try something just because you were curious?',
  'A few months from now, you may be glad someone made a start. That someone gets to be you.',
];

export const time = (at: number) =>
  new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
export const fmt = (key: string, long = false) =>
  date(key).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(long ? { year: 'numeric' } : {}),
  });
export function schedule(t: Tracker) {
  if (t.period === 'any') return t.unit ? 'Whenever · ' + t.unit : 'Whenever';
  if (t.unit) return formatAmount(t.target) + ' ' + t.unit + ' per ' + t.period;
  return t.target === 1
    ? { day: 'Daily', week: 'Once a week', month: 'Once a month' }[t.period]
    : t.target + ' times a ' + t.period;
}
export function summary(db: Data, t: Tracker, today: string) {
  const { n, done } = status(db, t, today);
  if (t.paused) return 'Paused';
  if (t.period === 'any') return formatAmount(n) + (t.unit ? ' ' + t.unit : '') + ' this week';
  const unit = t.period === 'day' ? 'today' : 'this ' + t.period;
  if (t.unit) return formatAmount(n) + ' of ' + formatAmount(t.target) + ' ' + t.unit + ' ' + unit;
  if (done && t.target === 1) {
    const last = db.logs.find((l) => l.tracker === t.id)!;
    return t.period === 'day' ? (t.icon === 1 ? 'Taken ' : 'Done ') + time(last.at) : 'Done ' + unit;
  }
  return !n && t.target === 1 ? schedule(t) : n + ' of ' + t.target + ' ' + unit;
}

// Icon IDs persist in local and Firebase profiles. Keep the original template order.
export const illustrations: [string, string, string, string, string][] = [
  ['Bedroom', 'Fresh sheets', 'Desk and chair', 'Desk setup', 'Sunlit workspace'],
  ['Vitamins', 'Vitamins', 'Orange slices', 'Morning tray', 'Citrus breakfast'],
  ['Trail', 'Footpath', 'Shady tree', 'Lakeside bench', 'Mountain bridge'],
  ['Strength', 'First workout', 'Building strength', 'Full-body strength', 'Peak performance'],
  ['Crystal', 'Crystal point', 'Quartz trio', 'Crystal cluster', 'Polished gem'],
  ['Houseplant', 'Seedling', 'New leaves', 'Split leaves', 'Full Monstera'],
  ['Aquarium', 'Water glass', 'Goldfish bowl', 'Planted tank', 'Aquarium'],
  ['Books', 'First book', 'Open pages', 'Book stack', 'Book collection'],
  ['Yoga', 'Rolled mat', 'Open mat', 'Yoga blocks', 'Stretching set'],
  ['Moon', 'Crescent', 'Starlight', 'Half moon', 'Full moon'],
  ['Heart', 'Little heart', 'Pink heart', 'Crystal heart', 'Ruby heart'],
  ['Savings', 'First coin', 'Coin stack', 'Treasure chest', 'Emerald treasure'],
  ['Cooking', 'Fresh ingredients', 'Pasta prep', 'On the stove', 'Pasta al basilico'],
  ['Zen stones', 'River stone', 'Balanced stones', 'Lotus bud', 'Lotus pool'],
  ['Sketchbook', 'Notebook', 'Sketch', 'Watercolor', 'Finished painting'],
  ['Island', 'Sandbar', 'Palm tree', 'Hammock', 'Island retreat'],
  ['Running', 'Treadmill', 'Outdoor run', 'Road race', 'Marathon finish'],
  ['Dieting', 'Fresh apple', 'Salad bowl', 'Avocado salad', 'Balanced bowl'],
  ['Skincare', 'Cleanser', 'Moisturizer', 'Serum', 'Skincare tray'],
  ['Language learning', 'Flashcards', 'First words', 'Conversation', 'World of languages'],
  ['Laptop', 'Open laptop', 'Study notes', 'Growing workspace', 'Focus desk'],
];
export function thresholds(t: Pick<Tracker, 'period' | 'target' | 'unit' | 'icon'>) {
  // A kilometre or a page is not an extra session. Art still advances per log.
  const n = t.unit ? (templates[t.icon]?.[1] === t.period ? templates[t.icon][2] : 1) : t.target;
  switch (t.period) {
    case 'month':
      return [0, 1, Math.max(3, 2 * n), Math.max(6, 4 * n)];
    case 'week':
      return [0, 3 * n, 8 * n, 12 * n];
    case 'day':
      return [0, 3 * n, 7 * n, 21 * n];
    case 'any':
      return [0, 3, 8, 20];
  }
}
export function growth(total: number, steps: number[]) {
  const stage = steps.reduce((index, value, i) => (total >= value ? i : index), 0);
  const next = steps[stage + 1];
  return {
    stage,
    total,
    steps,
    next,
    remaining: next ? next - total : 0,
    fraction: next ? (total - steps[stage]) / (next - steps[stage]) : 1,
  };
}
export function goalGrowth(db: Data, t: Tracker) {
  return growth(
    db.logs.reduce((n, l) => n + Number(l.tracker === t.id), 0),
    t.milestones ?? thresholds(t),
  );
}
export const plantSteps = [0, 5, 30, 90, 180, 270];
const oldSteps = [0, 1, 5, 15, 40, 100];
export const plants = {
  Monstera: [
    'Seedling',
    'Fresh leaves',
    'First split leaf',
    'Young Monstera',
    'New growth',
    'Flourishing',
  ],
  'Pine bonsai': [
    'Pine sprout',
    'New needles',
    'First branches',
    'Young pine',
    'Spreading canopy',
    'Mature bonsai',
  ],
  'Orange tree': [
    'Citrus sprout',
    'Sapling',
    'First branches',
    'Orange blossoms',
    'First fruit',
    'Full harvest',
  ],
  'Pink orchid': [
    'First leaves',
    'New leaves',
    'Flower spike',
    'First buds',
    'First blossoms',
    'Full bloom',
  ],
};
export type Species = keyof typeof plants;
type PlantRecord = {
  started?: string;
  species: Species;
  carry?: number;
  completed?: string;
  previousStage?: number;
};

// Retain every stage earned under the previous growth schedule.
export function restoreGarden(db: Data): PlantRecord[] {
  if (db.garden?.length) return db.garden;
  return [
    {
      species: 'Monstera',
      previousStage: growth(db.logs.length + db.water.length, oldSteps).stage,
    },
  ];
}
export function plantGrowth(db: Data, index = db.garden.length - 1) {
  const current = db.garden[index];
  const steps = current.previousStage
    ? plantSteps.map((step, i) => (i <= current.previousStage! ? oldSteps[i] : step))
    : plantSteps;
  const logs = db.logs.filter((l) => (l.cycle ?? 0) === index);
  const credits = index === 0 ? db.water.length : (current.carry ?? 0);
  const target = steps[steps.length - 1];
  // Collected plants stay mature even if older logs are later removed.
  const archived = index < db.garden.length - 1;
  const result = growth(archived ? target : logs.length + credits, steps);
  return {
    ...result,
    target,
    mature: result.total >= target,
    species: current.species,
    logs,
    credits,
  };
}

export function nextPlant(db: Data, species: Species): Data | undefined {
  const { mature, total, target, species: active } = plantGrowth(db);
  if (!mature || species === active) return;
  const garden = db.garden.slice();
  const index = garden.length - 1;
  garden[index] = {
    ...garden[index],
    completed: garden[index].completed ?? day(),
  };
  garden.push({ species, started: day(), carry: total - target });
  return { ...db, garden };
}
export const logLabel = (n: number) => n + (n === 1 ? ' log' : ' logs');

// Keep sums grouped by the units recorded at the time, even after a goal is edited.
export function highlights(db: Data, logs: Log[]) {
  const groups = new Map<string, { tracker: Tracker; count: number; amounts: Map<string, number> }>();
  const trackers = new Map(db.trackers.map((t) => [t.id, t]));
  for (const log of logs) {
    const tracker = trackers.get(log.tracker);
    if (!tracker) continue;
    const row = groups.get(tracker.id) ?? {
      tracker,
      count: 0,
      amounts: new Map<string, number>(),
    };
    row.count++;
    if (log.unit && validAmount(log.amount))
      row.amounts.set(log.unit, (row.amounts.get(log.unit) ?? 0) + log.amount);
    groups.set(tracker.id, row);
  }
  return [...groups.values()]
    .sort((a, b) => b.count - a.count)
    .map(({ tracker, count, amounts }) => ({
      tracker,
      count,
      measured: [...amounts].map(([unit, n]) => formatAmount(n) + ' ' + unit).join(' · '),
    }));
}
export function board(db: Data) {
  const order = new Map((db.prefs.visionOrder ?? []).map((id, i) => [id, i]));
  return db.notes
    .filter((n): n is Vision => !!n.vision)
    .sort((a, b) => (order.get(a.id) ?? -1) - (order.get(b.id) ?? -1));
}

export function achieve(item: Vision, cycle: number, now = new Date()): Memory {
  const { vision, ...memory } = item;
  return { ...memory, day: day(now), cycle, createdAt: +now, updatedAt: +now };
}

export function weeklyReview(db: Data, today: string, offset = 0) {
  const from = shift(start(today, 'week'), offset * 7);
  const end = shift(from, 6);
  const to = end > today ? today : end;
  const range = (a: string, b: string) => db.logs.filter((l) => l.day >= a && l.day <= b);
  const logs = range(from, to);
  const prior = range(shift(from, -7), shift(to, -7));
  const days = new Set(logs.map((l) => l.day)).size;
  const goals = highlights(db, logs);
  const notes = db.notes.filter((n) => !n.vision && n.day >= from && n.day <= to);
  const reflection = db.notes.find((n) => n.week === from);
  const lead = goals[0];
  const comparison = prior.length ? logs.length - prior.length : null;
  const dayLabel = days === 1 ? 'day' : 'days';
  let insight = 'A quiet week. You can still save something worth remembering.';
  if (lead) {
    insight =
      'You logged ' +
      lead.tracker.name +
      ' ' +
      (lead.count === 1 ? 'once' : lead.count + ' times') +
      (lead.measured ? ' (' + lead.measured + ')' : '') +
      '.';
    const leadDays = new Set(logs.filter((l) => l.tracker === lead.tracker.id).map((l) => l.day));
    const partner = goals[1]?.tracker;
    const together =
      partner &&
      new Set(logs.filter((l) => l.tracker === partner.id && leadDays.has(l.day)).map((l) => l.day))
        .size;
    if (partner && together && together >= 2)
      insight += ' On ' + together + ' of those days, you also logged ' + partner.name + '.';
    else if (comparison !== null && comparison > 0)
      insight +=
        ' That’s ' +
        comparison +
        ' more ' +
        (comparison === 1 ? 'entry' : 'entries') +
        ' across all goals than the same days last week.';
    else if (goals.length > 1)
      insight += ' You made time for ' + goals.length + ' goals across ' + days + ' ' + dayLabel + '.';
    else if (days > 1) insight += ' Those entries span ' + days + ' ' + dayLabel + '.';
  }
  return { from, to, logs, days, goals, notes, reflection, insight };
}
export function gardenMemories(db: Data, index: number, today = day()) {
  const plant = db.garden[index];
  const { logs } = plantGrowth(db, index);
  const previous = db.garden[index - 1];
  const from =
    plant.started ??
    (previous?.completed ? shift(previous.completed, 1) : (logs.at(-1)?.day ?? db.firstDay));
  const to = db.garden[index + 1]?.started ?? plant.completed ?? today;
  const notes = db.notes.filter((n) => {
    if (n.vision) return false;
    if (n.cycle !== undefined) return n.cycle === index;
    // Older notes predate plant IDs. Give a switch day to the new plant.
    const next = db.garden[index + 1];
    const first = plant.started ?? (previous?.completed ? shift(previous.completed, 1) : '');
    return n.day >= first && (next?.started ? n.day < next.started : n.day <= to);
  });
  const dates = [
    from,
    ...logs.map((l) => l.day),
    ...notes.map((n) => n.day),
    ...(index === 0 ? db.water : []),
  ].sort();
  return {
    from: dates[0],
    to: dates[dates.length - 1] > to ? dates[dates.length - 1] : to,
    notes,
    goals: highlights(db, logs),
    days: new Set(logs.map((l) => l.day)).size,
  };
}
