const test = require('node:test');
const assert = require('node:assert/strict');
const { day, shift, start, initial, createLog, tracker, status, weeks } = require('../lib/model.ts');
const noon = (d) => new Date(d + 'T12:00:00');

test('month calendar groups multiple logs by date and tracker, including leap day', () => {
  const { calendar, monthStart } = require('../lib/model.ts');
  const db = initial(),
    walk = db.trackers[2];
  for (const d of ['2024-01-31', '2024-02-01', '2024-02-29', '2024-02-29', '2024-03-01'])
    createLog(db, walk, noon(d));
  createLog(db, db.trackers[0], noon('2024-02-01'));
  const month = calendar(db, walk.id, '2024-02-04');
  assert.equal(month.offset, 3);
  assert.equal(month.days.length, 29);
  assert.equal(month.days[28].count, 2);
  assert.equal(month.total, 3);
  assert.equal(month.active, 2);
  const all = calendar(db, null, '2024-02-29');
  assert.equal(all.total, 4);
  assert.equal(all.active, 2);
  assert.equal(all.days[0].count, 2);
  assert.equal(all.days[28].count, 2);
  assert.equal(all.logs.every((log) => log.day.startsWith('2024-02')), true);
  assert.equal(monthStart('2024-01-20', -1), '2023-12-01');
});

test('weekly tracking resets on Monday without deleting past activity', () => {
  const db = initial(),
    clean = db.trackers[0];
  createLog(db, clean, noon('2024-06-19'));
  assert.deepEqual(status(db, clean, '2024-06-23'), { n: 1, done: true });
  assert.deepEqual(status(db, clean, '2024-06-24'), { n: 0, done: false });
  assert.deepEqual(
    weeks(db, clean.id, '2024-06-24').map((w) => w.n),
    [0, 0, 1, 0],
  );
});
test('daily single targets reject duplicate entries, repeatable ones count each entry', () => {
  const db = initial(),
    vitamins = db.trackers[1],
    water = tracker(6);
  for (let i = 0; i < 8; i++) for (const t of [vitamins, water]) createLog(db, t, noon('2024-06-19'));
  assert.deepEqual(status(db, vitamins, '2024-06-19'), { n: 1, done: true });
  assert.deepEqual(status(db, water, '2024-06-19'), { n: 8, done: true });
  assert.equal(status(db, vitamins, '2024-06-20').n, 0);
});
test('open-ended walks have no quota, gym has a weekly goal', () => {
  const db = initial(),
    [, , walk, gym] = db.trackers;
  for (const t of [walk, gym])
    for (let i = 0; i < 3; i++) createLog(db, t, noon(shift('2024-06-17', i)));
  assert.deepEqual(status(db, walk, '2024-06-19'), { n: 3, done: false });
  assert.deepEqual(status(db, gym, '2024-06-19'), { n: 3, done: true });
});
test('calendar boundaries use local dates and support leap years', () => {
  assert.equal(start('2025-01-01', 'week'), '2024-12-30');
  assert.equal(start('2024-03-05', 'month'), '2024-03-01');
  assert.equal(shift('2024-03-01', -1), '2024-02-29');
  assert.equal(day(new Date(2024, 1, 5, 0, 1)), '2024-02-05');
});
test('backdating keeps the most recent activity first, paused and future entries are rejected', () => {
  const db = initial(),
    t = db.trackers[0];
  for (const d of ['2024-02-11', '2024-02-04', '2024-02-07', '2099-04-01']) createLog(db, t, noon(d));
  t.paused = true;
  createLog(db, t, noon('2024-02-18'));
  assert.deepEqual(
    db.logs.map((l) => l.day),
    ['2024-02-11', '2024-02-07', '2024-02-04'],
  );
});
test('one shared plant counts individual logs, old watering and backfills, never skipped days', () => {
  const { plantGrowth, goalGrowth } = require('../lib/model.ts');
  const db = initial(),
    [room, vitamins, walk] = db.trackers;
  db.water = ['2021-04-07'];
  createLog(db, room, noon('2024-01-02'));
  createLog(db, walk, noon('2024-01-02'));
  createLog(db, walk, noon('2024-01-02'));
  createLog(db, vitamins, noon('2020-02-02'));
  createLog(db, vitamins, noon('2020-02-02'));
  assert.equal(plantGrowth(db).total, 5);
  assert.equal(plantGrowth(db).stage, 1);
  assert.equal(goalGrowth(db, walk).total, 2);
  db.logs.pop();
  assert.equal(plantGrowth(db).total, 4);
  assert.equal(plantGrowth(db).stage, 0);
  assert.deepEqual(db.water, ['2021-04-07']);
});
test('per-goal milestones are independent of the calendar and support larger targets', () => {
  const { goalGrowth, thresholds, plantGrowth, templates, illustrations } = require('../lib/model.ts');
  const db = initial(),
    [room, , , gym] = db.trackers;
  assert.equal(templates.length, illustrations.length);
  assert.deepEqual(thresholds(room), [0, 3, 8, 12]);
  assert.deepEqual(thresholds(gym), [0, 9, 24, 36]);
  for (let i = 1; i <= 120; i++) {
    createLog(db, room, noon('2022-02-10'));
    assert.equal(goalGrowth(db, room).stage, i >= 12 ? 3 : i >= 8 ? 2 : i >= 3 ? 1 : 0);
  }
  assert.equal(plantGrowth(db).stage, 3);
  assert.equal(plantGrowth(db).total, 120);
  assert.equal(goalGrowth(db, gym).stage, 0);
  room.milestones = thresholds(room);
  room.target = 60;
  assert.equal(goalGrowth(db, room).stage, 3);
});

test('three daily logs mature a plant on day 90, and extra drops carry to a new species', () => {
  const { plantGrowth, nextPlant, plantSteps } = require('../lib/model.ts');
  const db = initial();
  for (let i = 0; i < 270; i++) {
    assert.equal(plantGrowth(db).stage, plantSteps.filter((n) => n <= i).length - 1);
    assert.equal(nextPlant(db, 'Pink orchid'), undefined);
    createLog(db, db.trackers[2], noon(shift('2024-01-01', Math.floor(i / 3))));
  }
  assert.equal(plantGrowth(db).mature, true);
  assert.equal(nextPlant(db, 'Monstera'), undefined);
  createLog(db, db.trackers[2]);
  const newer = nextPlant(db, 'Orange tree');
  assert.equal(plantGrowth(newer).total, 1);
  assert.equal(newer.garden[0].completed, day());
  createLog(newer, newer.trackers[2], noon('2020-05-01'));
  assert.equal(plantGrowth(newer).total, 2);
  newer.logs.shift();
  assert.equal(plantGrowth(newer).total, 2);
  newer.logs.pop();
  assert.equal(plantGrowth(newer).total, 1);
  assert.equal(plantGrowth(newer).species, 'Orange tree');
  assert.equal(db.garden.length, 1);
});
test('legacy profiles retain previously completed Monsteras', () => {
  const { restoreGarden, plantGrowth, nextPlant } = require('../lib/model.ts');
  const db = initial();
  delete db.garden;
  db.water = Array(100).fill('2024-01-01');
  db.garden = restoreGarden(db);
  assert.ok(plantGrowth(db).mature);
  const next = nextPlant(db, 'Pink orchid');
  assert.equal(plantGrowth(next).target, 270);
  assert.equal(plantGrowth(next).total, 0);
});

test('a partially grown plant from the old dashboard keeps its earned leaves', () => {
  const { restoreGarden, plantGrowth } = require('../lib/model.ts');
  const db = initial();
  delete db.garden;
  db.water = Array(15).fill('2024-04-01');
  db.garden = restoreGarden(db);
  assert.equal(plantGrowth(db).stage, 3);
  assert.equal(plantGrowth(db).target, 270);
});

test('garden history follows each plant through switches and old log removals', () => {
  const { plantGrowth, nextPlant } = require('../lib/model.ts');
  const first = initial();
  first.water = Array(269).fill('2024-03-01');
  createLog(first, first.trackers[2], noon('2024-03-02'));
  const second = nextPlant(first, 'Pine bonsai');
  createLog(second, second.trackers[3], noon('2024-03-03'));
  assert.equal(plantGrowth(second, 0).logs[0].day, '2024-03-02');
  assert.equal(plantGrowth(second, 0).species, 'Monstera');
  assert.equal(plantGrowth(second, 1).species, 'Pine bonsai');
  assert.equal(plantGrowth(second, 1).total, 1);
  second.logs.pop();
  assert.equal(plantGrowth(second, 0).mature, true);
  assert.equal(plantGrowth(second, 0).logs.length, 0);
  assert.equal(plantGrowth(second).total, 1);
});

test('Run progresses separately from Walk while contributing to the same plant', () => {
  const { goalGrowth, plantGrowth, illustrations, thresholds } = require('../lib/model.ts');
  const db = initial();
  const run = tracker(16);
  db.trackers.push(run);
  assert.equal(run.name, 'Run');
  assert.deepEqual(thresholds(run), [0, 9, 24, 36]);
  for (let i = 0; i <= 36; i++) {
    if (i) createLog(db, run, noon(shift('2024-03-01', i)));
    const label = illustrations[run.icon][1 + goalGrowth(db, run).stage];
    assert.equal(
      label,
      i >= 36 ? 'Marathon finish' : i >= 24 ? 'Road race' : i >= 9 ? 'Outdoor run' : 'Treadmill',
    );
  }
  assert.equal(plantGrowth(db).total, 36);
  assert.equal(goalGrowth(db, db.trackers[2]).total, 0);
});

test('fractional amounts can repeat daily and each valid log counts as a single drop', () => {
  const { plantGrowth, goalGrowth } = require('../lib/model.ts');
  const db = initial(),
    t = db.trackers[1],
    key = '2025-12-31';
  t.unit = 'km';
  for (const value of [undefined, NaN, Infinity, -1, 0, 0.0001, 1e10])
    assert.equal(createLog(db, t, noon(key), '', value), undefined);
  for (const value of [0.1, 0.2, 0.7]) createLog(db, t, noon(key), '', value);
  assert.deepEqual(status(db, t, key), { n: 1, done: true });
  assert.equal(plantGrowth(db).total, 3);
  assert.equal(goalGrowth(db, t).total, 3);
  assert.equal(weeks(db, t.id, key).at(-1).n, 1);
});
test('changing units keeps original measurements and separates weekly progress', () => {
  const { highlights } = require('../lib/model.ts');
  const db = initial(),
    t = db.trackers[2],
    key = '2025-12-31';
  createLog(db, t, noon(key));
  t.unit = 'km';
  createLog(db, t, noon(key), '', 2.25);
  t.unit = 'min';
  createLog(db, t, noon(key), '', 10);
  assert.equal(status(db, t, key).n, 10);
  assert.equal(highlights(db, db.logs)[0].measured, '10 min · 2.25 km');
  assert.equal(db.logs[1].unit, 'km');
  t.unit = '';
  assert.equal(status(db, t, key).n, 3);
});
test('weekly comparison uses matching weekdays over the year boundary and links late reflections', () => {
  const { weeklyReview } = require('../lib/model.ts');
  const db = initial(),
    t = db.trackers[2];
  for (const key of ['2024-12-23', '2024-12-27', '2024-12-30', '2025-01-01'])
    createLog(db, t, noon(key));
  db.notes.push({
    week: '2024-12-23',
    day: '2025-01-01',
    title: 'Looking back',
  });
  const review = weeklyReview(db, '2025-01-01');
  assert.equal(review.from, '2024-12-30');
  assert.equal(review.days, 2);
  assert.match(review.insight, /1 more entry/);
  const last = weeklyReview(db, '2025-01-01', -1);
  assert.equal(last.logs.length, 2);
  assert.equal(last.reflection.title, 'Looking back');
  assert.equal(last.to, '2024-12-29');
});
test('garden albums keep same-day transitions distinct and date older untagged notes', () => {
  const { gardenMemories } = require('../lib/model.ts');
  const db = initial(),
    boundary = '2024-12-31';
  db.garden = [
    { species: 'Monstera', completed: boundary },
    { species: 'Pink orchid', started: boundary },
  ];
  db.notes = [
    { day: boundary, cycle: 0, title: 'First' },
    { day: boundary, cycle: 1, title: 'Second' },
    { day: '2024-12-30', title: 'Legacy' },
    { day: boundary, title: 'Legacy on switch' },
  ];
  assert.deepEqual(
    gardenMemories(db, 0).notes.map((n) => n.title),
    ['First', 'Legacy'],
  );
  assert.deepEqual(
    gardenMemories(db, 1).notes.map((n) => n.title),
    ['Second', 'Legacy on switch'],
  );
});

test('weekly insight counts shared dates only once per day', () => {
  const { weeklyReview } = require('../lib/model.ts');
  const db = initial();
  for (const key of ['2025-02-03', '2025-02-04']) {
    for (const t of [db.trackers[2], db.trackers[2], db.trackers[3]]) createLog(db, t, noon(key));
  }
  const review = weeklyReview(db, '2025-02-05');
  assert.match(review.insight, /On 2 of those days, you also logged Gym/);
});

test('new tracker presets have four stages and stable IDs and water the shared plant', () => {
  const { illustrations, goalGrowth, plantGrowth, templates } = require('../lib/model.ts');
  const db = initial();
  assert.equal(templates[16][0], 'Run');
  const names = ['Dieting', 'Skincare', 'Language learning', 'Self-improvement'];
  let drops = 0;
  for (const [i, name] of names.entries()) {
    const goal = tracker(17 + i);
    db.trackers.push(goal);
    assert.equal(goal.name, name);
    const labels = illustrations[goal.icon].slice(1);
    assert.equal(new Set(labels).size, 4);
    const steps = goalGrowth(db, goal).steps;
    for (let j = 0; j <= steps[3]; j++) {
      if (j) {
        createLog(db, goal, noon(shift('2024-05-01', j)));
        drops++;
      }
      if (steps.includes(j)) assert.equal(goalGrowth(db, goal).stage, steps.indexOf(j));
    }
  }
  assert.equal(plantGrowth(db).total, drops);
  assert.equal(illustrations[20][0], 'Laptop');
});

test('vision cards keep their photos, order and privacy until achieved', () => {
  const { board, gardenMemories, weeklyReview, achieve } = require('../lib/model.ts');
  const db = initial();
  const a = {
    id: 'a',
    day: '2025-01-02',
    title: 'Kyoto',
    vision: { size: 'wide' },
    photos: ['street'],
  };
  const b = { ...a, id: 'b' };
  db.notes = [a, b];
  db.prefs.visionOrder = ['b', 'deleted', 'a'];
  assert.deepEqual(board(db), [b, a]);
  assert.equal(weeklyReview(db, '2025-01-03').notes.length, 0);
  assert.equal(gardenMemories(db, 0, '2025-01-03').notes.length, 0);
  const saved = achieve(a, 0, noon('2025-01-03'));
  db.notes = [saved, b];
  assert.deepEqual(board(db), [b]);
  assert.equal(saved.day, '2025-01-03');
  assert.deepEqual(saved.photos, ['street']);
  assert.deepEqual(gardenMemories(db, 0, '2025-01-03').notes, [saved]);
  assert.deepEqual(weeklyReview(db, '2025-01-03').notes, [saved]);
});

const { clock, digits, amountFor, totals, timerConfig, distanceGoal } = require('../lib/sessions.ts');
test('clocks recover wall time, clamp countdowns and exclude every focus break', () => {
  const timer = { since: 4000, elapsed: 12000, minutes: 25, mode: 'stopwatch' };
  assert.equal(clock(timer, 5500).seconds, 13);
  assert.equal(clock({ ...timer, since: null }, 99999999).seconds, 12);
  assert.equal(digits(3723), '01:02:03');
  const fixed = { ...timer, since: 0, elapsed: 0, mode: 'countdown' };
  assert.deepEqual(clock(fixed, 2e6), { seconds: 1500, display: 0, done: true, rest: false });
  const focus = { ...fixed, mode: 'focus' };
  assert.deepEqual(clock(focus, 26 * 60000), { seconds: 1500, display: 240, done: false, rest: true });
  assert.equal(clock(focus, 61 * 60000).seconds, 3060);
});
test('walk and run sessions have optional distance, one drop and no double counting', () => {
  const db = initial(),
    walk = db.trackers[2],
    run = tracker(16);
  for (const goal of [walk, run]) {
    assert.equal(timerConfig(goal).mode, 'stopwatch');
    assert(distanceGoal(goal));
  }
  assert.equal(timerConfig(db.trackers[1]).mode, 'off');
  walk.unit = 'km';
  const timed = { seconds: 900, mode: 'stopwatch' };
  assert.equal(amountFor('km', timed), undefined);
  assert.equal(amountFor('min', timed), 15);
  assert.equal(amountFor('hr', timed), 0.25);
  assert.equal(createLog(db, walk, new Date(), '', undefined, { ...timed, seconds: 0 }), undefined);
  assert.equal(
    createLog(db, walk, new Date(), '', undefined, { ...timed, distance: -3, distanceUnit: 'mi' }),
    undefined,
  );
  createLog(db, walk, new Date(), '', undefined, timed);
  assert.equal(status(db, walk).n, 0);
  const withMiles = { ...timed, seconds: 1800, distance: 1, distanceUnit: 'mi' };
  createLog(db, walk, new Date(), '', amountFor('km', withMiles), withMiles);
  createLog(db, walk, new Date(), '', 2);
  assert.equal(db.logs.length, 3);
  assert.equal(require('../lib/model.ts').plantGrowth(db).total, 3);
  assert.equal(status(db, walk).n, 3.609);
  assert.deepEqual(totals(db.logs), { count: 2, seconds: 2700, average: 1350, km: 2 + 1.609344 });
});
