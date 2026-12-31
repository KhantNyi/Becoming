const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { illustrations, templates } = require('../lib/model.ts');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const p = await browser.newPage({
      viewport: { width: 320, height: 800 },
      reducedMotion: 'reduce',
      colorScheme: 'dark',
    });
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    const button = (name) => p.getByRole('button', { name, exact: true }).click();
    await p.goto(process.argv[2] || 'http://127.0.0.1:4180');
    await button('Try as guest');
    await p.waitForSelector('.tile');
    await button('Account');
    await button('Personalize my dashboard');
    const checkWidth = async () =>
      assert.ok(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll('.interest-grid button,.tile,.sample,.goal-card')].every(
              (e) => e.scrollWidth <= e.clientWidth + 1,
            ),
        ),
      );
    await p.locator('.interest-grid button').last().scrollIntoViewIfNeeded();
    await checkWidth();
    await button('Cancel');
    await p.click('nav [data-page=Goals]');
    await p.waitForSelector('.goal-card');
    for (let id = 17; id <= 20; id++) {
      const name = templates[id][0];
      await button('Add goal');
      await p.fill('#find', name.replace('-', ' '));
      await p.locator('.sample[data-id="' + id + '"]').click();
      assert.equal(await p.inputValue('input[name=icon]:checked'), String(id));
      await button('Save goal');
      await button('View ' + name + ' history');
      await p.waitForSelector('.evolution .routine');
      for (let i = 0; i < 4; i++) {
        await p.locator('.steps button').nth(i).click();
        await p
          .locator('.evolution p')
          .filter({ hasText: illustrations[id][1 + i] })
          .waitFor();
        const frame = p.locator('.evolution .routine');
        assert.equal(await frame.evaluate((e) => getComputedStyle(e).filter), 'none');
        await frame.screenshot({ path: 'work/routine-' + id + '-' + i + '.png' });
      }
      await button('My goals');
      await button('Log ' + name);
      if (id === 17) {
        await p.waitForSelector('.milestone');
        await button('Close');
      } else await p.waitForSelector('#toast');
      await checkWidth();
    }
    await p.click('nav [data-page=Home]');
    await p.waitForSelector('.hero-plant[data-drops="8"]');
    await checkWidth();
    await p.setViewportSize({ width: 390, height: 844 });
    await p.locator('.tile').last().scrollIntoViewIfNeeded();
    await p.waitForSelector('#toast', { state: 'hidden' });
    await p.screenshot({ path: 'work/routines-night.png' });
    await p.click('.theme-toggle');
    await p.locator('.tile').last().scrollIntoViewIfNeeded();
    await p.screenshot({ path: 'work/routines-light.png' });
    assert.deepEqual(errors, []);
    console.log(
      'Verified four new goal presets, all 16 previews, logging, shared growth and narrow-screen layout.',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
