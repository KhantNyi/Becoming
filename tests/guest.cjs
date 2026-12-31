const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'no-preference',
      colorScheme: 'light',
    });
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on('pageerror', (err) => errors.push(err.message));
    const requests = [];
    p.on('request', (r) => {
      if (
        /(firestore|identitytoolkit|securetoken)\.googleapis\.com|127\.0\.0\.1:(8187|9099)/.test(r.url())
      )
        requests.push(new URL(r.url()).host);
    });
    const snap = async (name) => {
      await p.waitForTimeout(400);
      await p.screenshot({ path: 'work/' + name + '.png' });
    };
    const button = (name) => p.getByRole('button', { name, exact: true }).click();
    const drops = (n) => p.waitForSelector('.hero-plant[data-drops="' + n + '"]');
    await p.goto((process.argv[2] || 'http://127.0.0.1:4180') + '/notes');
    await p.waitForSelector('.guest-start');
    await p.evaluate(() => localStorage.setItem('becoming.v1', 'untouched'));
    await button('Try as guest');
    await drops(4);
    await snap('guest-home');
    await button('Log Clean room');
    await p.getByText('New growth', { exact: true }).waitFor();
    await button('Replay');
    assert.equal(
      await p.locator('.bloom .plant-art').evaluate((el) => getComputedStyle(el).animationName),
      'sprout',
    );
    await button('Undo log');
    await drops(4);
    await p.click('[aria-label="New memory"]');
    await p.fill('#noteForm textarea', 'Guest-only memory');
    await p.setInputFiles('#photos', 'public/assets/clay.png');
    await p.waitForSelector('#previews img[src]');
    await p.click('#noteForm .primary');
    await p.waitForSelector('.photo-note img[src]');
    await button('Preview growth');
    await button('Orange tree');
    await snap('guest-preview');
    await button('Stage 4, 90 drops');
    await button('Play growth animation');
    await p.getByText('Orange blossoms!', { exact: true }).waitFor();
    await button('Undo preview');
    await drops(4);
    await button('Preview growth');
    await button('Pink orchid');
    await button('Set one drop before this stage');
    await drops(269);
    await button('Log Walk');
    await button('Visit my garden');
    assert.equal(await p.locator('.shelf figure').count(), 1);
    await button('Monstera');
    await button('Plant Monstera');
    await drops(0);
    await p.click('.theme-toggle');
    await button('Preview growth');
    await button('See the full garden');
    assert.equal(await p.locator('.shelf figure').count(), 3);
    await snap('guest-garden');
    await button('Close');
    await p.waitForSelector('.photo-note img[src]');
    await p.click('nav [data-page=Goals]');
    await p.waitForSelector('.goal-open');
    await button('Preview growth');
    for (const width of [320, 390, 820, 1280]) {
      await p.setViewportSize({ width, height: 780 });
      assert.ok(await p.locator('#sheet').evaluate((el) => el.scrollWidth <= el.clientWidth));
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    }
    await button('Stage 1, 0 drops');
    await button('Start at zero drops');
    await p.click('nav [data-page=Home]');
    await drops(0);
    await button('Exit guest mode');
    await button('Try as guest');
    await drops(4);
    assert.equal(await p.locator('.photo-note').count(), 0);
    await p.reload();
    await p.waitForSelector('.guest-start');
    assert.equal(await p.locator('#page').count(), 0);
    assert.equal(await p.evaluate(() => localStorage.getItem('becoming.v1')), 'untouched');
    assert.deepEqual(requests, []);
    assert.deepEqual(errors, []);
    console.log(
      'Guest checks passed: real milestones, replay, previews, undo, full garden, photos, reset and zero Firebase data requests.',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
