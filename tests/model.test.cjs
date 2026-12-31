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
