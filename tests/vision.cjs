const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { signup } = require('./records.cjs');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
      colorScheme: 'light',
    });
    p.setDefaultTimeout(12500);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const button = (name) => p.getByRole('button', { name, exact: true }).click();
    const nav = async (name) => {
      await p.click('nav [data-page=' + name + ']');
      await p.waitForSelector('nav [data-page=' + name + '][aria-current=page]');
    };
    const snap = async (name) => {
      await p.waitForTimeout(270);
      await p.screenshot({ path: 'work/vision-' + name + '.png', fullPage: true });
    };
    const save = async () => {
      await button('Save vision');
      await p.waitForSelector('.vision-editor', { state: 'hidden' });
    };
    const url = process.argv[2] || 'http://127.0.0.1:4180';
    await p.goto(url);
    await button('Try as guest');
    await p.waitForSelector('.tile');
    await nav('Vision');
    await p.waitForSelector('.vision-photo img[src]');
    assert.equal(await p.locator('.vision-grid button').count(), 5);
    await snap('phone');
    for (const width of [
      320, 360, 414, 740, 761, 768, 820, 890, 928, 930, 980, 1001, 1070, 1171, 1280, 1600,
    ]) {
      await p.setViewportSize({ width, height: 930 });
      if ([320, 761, 1280].includes(width)) await snap(String(width));
      const issue = await p.evaluate(() => {
        const rect = (s) => document.querySelector(s).getBoundingClientRect();
        const ok =
          document.documentElement.scrollWidth <= innerWidth &&
          Array.from(document.querySelectorAll('nav button')).every(
            (n) => n.scrollWidth <= n.clientWidth + 1,
          );
        const overlap =
          innerWidth > 760 &&
          (rect('nav').left < rect('.brand').right || rect('nav').right > rect('.header-tools').left);
        return !ok || overlap;
      });
      assert.ok(!issue, 'nav overflow at ' + width);
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await p.click('.theme-toggle');
    await snap('night');
    await button('My first 10K');
    await p.click('.vision-detail .secondary');
    await p.waitForSelector('.goal-feature');
    assert.match(await p.textContent('h1'), /Run/);
    await nav('Goals');
    assert.equal(await p.locator('.view-switch').count(), 0);
    await nav('Progress');
    await button('My garden');
    await p.waitForURL('**/progress/garden');
    await p.waitForSelector('nav [data-page=Progress][aria-current=page]');
    await nav('Memories');
    await p.waitForSelector('.no-notes');
    await button('Exit guest mode');
    console.log('Guest board, link, navigation and widths passed');
    if (!process.argv[2]) {
      await signup(p);
      await nav('Vision');
      await p.waitForSelector('.vision-empty');
      await button('Add your first vision');
      await p.fill('.vision-editor textarea', 'Learn to sail');
      await p.selectOption('.vision-editor select', { label: 'Walk' });
      await p.setInputFiles('.vision-editor input[type=file]', 'public/assets/vision/coast.webp');
      await p.waitForSelector('.vision-preview img[src]');
      await save();
      await button('Learn to sail');
      await button('Pin to Home');
      await p.waitForSelector('.vision-detail', { state: 'hidden' });
      await nav('Home');
      await p.waitForSelector('.vision-home img[src]');
      assert.equal(await p.locator('.photo-note').count(), 0);
      await nav('Vision');
      await button('Add');
      await p.fill('.vision-editor textarea', 'Read by the sea');
      await p.locator('.vision-options input[value=sage]').check();
      await save();
      await button('Read by the sea');
      await button('Edit vision');
      await p.locator('.vision-options input[value=tall]').check();
      await save();
      await button('Arrange board');
      await button('Learn to sail');
      await button('Read by the sea');
      await button('Done');
      await p.waitForSelector('[aria-label="Arrange board"]');
      await p.reload();
      await p.waitForSelector('.vision-photo img[src]');
      assert.equal(await p.locator('.vision-card').first().getAttribute('aria-label'), 'Learn to sail');
      assert.equal(await p.locator('.vision-paper').getAttribute('data-size'), 'tall');
      await button('Learn to sail');
      await button('Mark achieved');
      await p.getByText('Moved to Memories').waitFor();
      await p.click('#toast button');
      await p.waitForSelector('.vision-photo img[src]');
      await button('Learn to sail');
      await button('Mark achieved');
      await p.waitForSelector('.vision-detail', { state: 'hidden' });
      await nav('Memories');
      await p.waitForSelector('.photo-note img[src]');
      assert.equal(await p.locator('.note').count(), 1);
      await nav('Home');
      assert.equal(await p.locator('.vision-home').count(), 0);
      await nav('Vision');
      await button('Read by the sea');
      await button('Edit vision');
      await button('Delete vision');
      await button('Delete permanently');
      await p.waitForSelector('.vision-empty');
      await p.goto(url + '/goals/garden');
      await p.waitForURL('**/progress/garden');
      await p.waitForSelector('.garden');
      console.log(
        'Verified Firebase uploads, editing, pinning, reordering, persistence, archive, undo, deletion and legacy route.',
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
