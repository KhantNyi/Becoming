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
