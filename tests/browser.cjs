const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const allRecords = require('./records.cjs');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const p = await browser.newPage({
      viewport: { width: 1440, height: 960 },
      reducedMotion: 'no-preference',
    });
    const errors = [];
    p.setDefaultTimeout(25000);
    p.on('pageerror', (e) => {
      console.error(e);
      errors.push(e.message);
    });
    p.on('response', (r) => {
      if (r.status() >= 400) console.error('HTTP', r.status(), new URL(r.url()).pathname);
    });
    p.on('console', (e) => {
      if (e.type() === 'error') console.error(e.text());
    });
    await require('./records.cjs').signup(p, false);
    await p.waitForSelector('.tile');
    await p.evaluate(() => document.fonts.ready);
    async function snap(width, name) {
      await p.setViewportSize({ width, height: width > 760 ? 935 : 844 });
      await p.waitForTimeout(320);
      await p.screenshot({ path: 'work/' + name + '.png', fullPage: true });
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    }
    const click = (s) => p.locator(s).first().click();
    const length = async () => (await allRecords(p, 'logs')).length;
    await snap(1440, 'wide');
    await snap(390, 'phone');
    await click('.tile .plus');
    await p.waitForSelector('.hero-plant[data-drops="1"] .pouring');
    await p.waitForSelector('#toast .shower');
    await p.waitForTimeout(450);
    await p.screenshot({ path: 'work/cleaning.png' });
    assert.equal(await length(), 1);
    await click('#toast button');
    await p.waitForSelector('[data-drops="0"]');
    assert.equal(await length(), 0);
    await p.locator('.tile .plus').nth(1).dblclick();
    await p.waitForSelector('.hero-plant[data-drops="1"]');
    assert.equal(await length(), 1);
    await p.reload();
    await p.waitForSelector('.tile');
    assert.equal(await length(), 1);
    await click('.hero-plant[data-drops="1"]');
    await p.waitForSelector('.plant-detail');
    await click('[data-action=close]');
    await click('.bookmark');
    await p.waitForSelector('.bookmark.filled');
    await p.locator('#quick input').fill('Test note <span>');
    await p.locator('#quick input').press('Enter');
    await click('nav [data-page=Memories]');
    await p.waitForURL('**/notes');
    await p.getByText('Test note <span>', { exact: true }).click();
    await p.locator('textarea').fill('New text');
    await click('#noteForm button[type=submit],#noteForm button:not([type])');
    await click('nav [data-page=Home]');
    await p.waitForURL('**/');
    await p.waitForSelector('.tile');
    await click('[data-action=add]');
    await click('.sample[data-id="6"]');
    await click('#editor button.primary');
    await click('nav [data-page=Goals]');
    await click('.goal-open');
    await p.waitForSelector('.goal-feature');
    await snap(390, 'calendar');
    await p.locator('.steps button').last().click();
    await p.waitForSelector('.evolution [data-stage="3"]');
    assert.equal(await length(), 1);
    await click('.steps button');
    await click('[data-action=past]');
    await click('#past button');
    await p.waitForSelector('#past', { state: 'hidden' });
    assert.equal(await length(), 2);
    await click('[data-page=Progress]');
    await p.waitForURL('**/progress');
    await snap(320, 'progress');
    await click('[data-page=Goals]');
    await p.waitForURL('**/goals');
    await snap(390, 'goals');
    await click('[data-action=edit]');
    await snap(390, 'edit');
    await click('[data-action=close]');
    await click('#custom');
    await click('[data-action=down]');
    await p.waitForFunction(() => !document.querySelector('.sync').textContent.includes('Saving'));
    await click('[data-action=close]');
    await click('[data-page=Home]');
    await p.waitForURL('**/');
    await p.waitForSelector('.tile');
    await snap(320, 'small');
    await p.reload();
    assert.equal(await p.locator('.tile strong').first().textContent(), 'Vitamins');
    await p.waitForSelector('.hero-plant[data-drops="2"]');
    await click('[data-action=add]');
    await click('[data-id="4"]');
    await p.fill('#editor input[name=name]', 'A custom tracker');
    await p.selectOption('#editor select', 'month');
    await p.fill('#target input', '4');
    await p.locator('#editor input[name=remind]').check();
    await p.fill('#reminder-time input', '00:00');
    await click('#editor .primary');
    assert.equal(await p.locator('#reminders b').textContent(), 'A custom tracker');
    await click('[data-action=dismiss]');
    await p.waitForSelector('#reminders b', { state: 'hidden' });
    await p.reload();
    await p.waitForSelector('.tile');
    assert.equal(await p.locator('#reminders b').count(), 0);
    assert.equal(await p.locator('.tile small').last().textContent(), '0 of 4 this month');
    await click('nav [data-page=Goals]');
    await p.locator('.goal-open').last().click();
    await click('[data-action=pause]');
    await p.getByText('Resume', { exact: true }).waitFor();
    await click('[data-page=Home]');
    await p.waitForURL('**/');
    await p.waitForSelector('.tile');
    assert.equal(await p.locator('.tile').count(), 5);
    await click('[data-page=Goals]');
    await p.waitForURL('**/goals');
    await click('[data-action=pause]');
    await click('[data-page=Home]');
    await p.waitForURL('**/');
    await p.waitForSelector('.tile');
    assert.equal(await p.locator('.tile').count(), 6);
    await click('#custom');
    await p.locator('[name=motion]').click();
    await p.waitForSelector('body.quiet');
    await click('[data-action=close]');
    await click('button[aria-label="Log Walk"]');
    assert.equal(await p.locator('#celebrate').isVisible(), false);
    await click('#toast button');
    for (const w of [320, 360, 414, 560, 600, 740, 768, 820, 980, 1024, 1280, 1600]) {
      await p.setViewportSize({ width: w, height: 890 });
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w);
      const overlap = await p.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect();
        const a = box('h1'),
          b = box('.hero-plant');
        return a.right > b.left && a.bottom > b.top;
      });
      assert.equal(overlap, false, 'plant at ' + w);
      if ([768, 1024].includes(w)) await p.screenshot({ path: 'work/width-' + w + '.png' });
    }
    assert.deepEqual(errors, []);
    console.log('Browser checks passed');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
