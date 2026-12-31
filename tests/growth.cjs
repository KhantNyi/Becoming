const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { initial, createLog, date, day, shift } = require('../lib/model.ts');
const records = require('./records.cjs');

async function test() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'no-preference',
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(new URL(r.url()).pathname);
    });
    const seed = initial();
    for (const i of [0, 0, 2, 2])
      createLog(seed, seed.trackers[i], date(shift(day(), -15 - seed.logs.length)), '');
    await p.addInitScript((d) => localStorage.setItem('becoming.v1', JSON.stringify(d)), seed);
    await p.goto(process.argv[2] || 'http://127.0.0.1:4173');
    const room = p.locator('.tile-main').first();
    const check = async (drops, plant, bed) => {
      await p.waitForSelector(
        '.hero-plant[data-drops="' + drops + '"] .plant-art[data-stage="' + plant + '"]',
      );
      assert.equal(await room.locator('.illustration').getAttribute('data-stage'), String(bed));
      assert.equal((await records(p, 'logs')).length, drops);
    };
    await check(4, 1, 0);
    await room.click();
    await check(5, 2, 1);
    await p.waitForSelector('.tile .tidy');
    await p.waitForSelector('.hero-plant .shower');
    await p.click('#toast button');
    await check(4, 1, 0);
    await room.click();
    await check(5, 2, 1);
    await p.reload();
    await check(5, 2, 1);
    await p.click('.hero-plant');
    await p.getByText('3 logs', { exact: true }).waitFor();
    await p.getByText('2 logs', { exact: true }).waitFor();
    await p.locator('.plant-stages button').last().click();
    await p.waitForSelector('.plant-detail .plant-art[data-stage="5"]');
    await p.waitForTimeout(350);
    await p.screenshot({ path: 'work/plant-detail.png' });
    await p.click('[data-action=close]');
    await check(5, 2, 1);
    await p.click('nav [data-page=Goals]');
    await p.click('.goal-card:nth-child(4) .goal-log');
    await p.waitForSelector('#toast.log-toast');
    await p.waitForSelector('.goal-card .celebrating[data-icon="3"]');
    await p.click('nav [data-page=Home]');
    await check(6, 2, 1);
    await p.click('nav [data-page=Goals]');
    await p.locator('.goal-open').first().click();
    await p.click('.steps button:last-child');
    await p.waitForSelector('.evolution [data-stage="3"]');
    await p.waitForTimeout(350);
    await p.screenshot({ path: 'work/final-room.png' });
    await p.click('[data-action=edit]');
    await p.selectOption('#editor select', 'day');
    await p.click('#editor .primary');
    await p.waitForSelector('#editor', { state: 'hidden' });
    await p.reload();
    await p.waitForSelector('.evolution .illustration[data-stage="1"]');
    await p.click('nav [data-page=Home]');
    await check(6, 2, 1);
    assert.deepEqual(errors, []);
    console.log(
      'Verified simultaneous growth, animation, undo, reload, plant breakdown, preview isolation and schedule edit',
    );
  } finally {
    await browser.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
