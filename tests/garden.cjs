const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { initial, createLog, day, shift, date } = require('../lib/model.ts');
const { signup } = require('./records.cjs');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      colorScheme: 'dark',
    });
    p.setDefaultTimeout(16000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const seed = initial();
    for (let i = 0; i < 269; i++)
      createLog(seed, seed.trackers[2], date(shift(day(), -Math.floor(i / 3))));
    await p.addInitScript((db) => localStorage.setItem('becoming.v1', JSON.stringify(db)), seed);
    const snap = async (name) => {
      await p.waitForTimeout(400);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
      await p.screenshot({ path: 'work/' + name + '.png' });
    };
    await signup(p, true);
    await p.waitForSelector('.hero-plant[data-drops="269"]');
    assert.equal(await p.locator('html').getAttribute('data-theme'), 'night');
    await snap('night');
    await p.click('.theme-toggle');
    await p.reload();
    await p.waitForSelector('.hero-plant[data-drops="269"]');
    assert.equal(await p.locator('html').getAttribute('data-theme'), 'light');
    await p.click('.theme-toggle');
    await p.fill('#quick input', 'Before the orchid');
    await p.click('#quick button');
    await p.getByText('Before the orchid').waitFor();
    await p.click('.hero-plant');
    await p.click('.plant-detail .secondary');
    assert.equal(await p.locator('.seed-options').count(), 0);
    await p.waitForSelector('.specimen');
    await p.click('.plant-status .primary');
    await p.click('[aria-label="Log Walk"]');
    await p.getByText('Your plant joined the garden!').waitFor();
    await p.waitForTimeout(750);
    await snap('bloom');
    await p.click('.milestone .link');
    await p.waitForSelector('.hero-plant[data-drops="269"]');
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.click('[aria-label="Log Walk"]');
    await p.waitForSelector('.milestone');
    assert.equal(
      await p.locator('.bloom .plant-art').evaluate((e) => getComputedStyle(e).animationName),
      'none',
    );
    await p.click('.milestone .primary');
    await p.waitForSelector('.shelf .specimen');
    await snap('garden');
    await p.getByText('Grow a new plant', { exact: true }).click();
    await p.getByRole('button', { name: 'Pink orchid', exact: true }).click();
    await p.click('.plant-picker .primary');
    await p.waitForSelector('.shelf .specimen:nth-child(2)');
    await p.click('nav [data-page=Home]');
    await p.waitForSelector('.hero-plant[data-drops="0"] [data-species="Pink orchid"]');
    await p.click('[aria-label="Log Walk"]');
    await p.waitForSelector('.hero-plant[data-drops="1"]');
    await p.reload();
    await p.waitForSelector('.hero-plant[data-drops="1"] [data-species="Pink orchid"]');
    await p.click('nav [data-page=Progress]');
    await p.getByText('My garden', { exact: true }).click();
    await p.locator('.shelf .specimen').getByText('Monstera').waitFor();
    assert.equal(await p.locator('.shelf .specimen').count(), 2);
    assert.equal(await p.locator('.seed-options').count(), 0);
    await snap('collection');
    assert.equal(await p.locator('.album').count(), 0);
    await p.locator('.shelf .specimen').first().click();
    await p.locator('.album').getByText('Before the orchid').waitFor();
    await p.locator('.album').scrollIntoViewIfNeeded();
    await snap('album');
    assert.deepEqual(errors, []);
    console.log(
      'Passed night mode, maturity, undo, reduced motion, species selection, garden reload and next cycle',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
