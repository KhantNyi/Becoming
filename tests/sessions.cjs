const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const records = require('./records.cjs');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.setDefaultTimeout(30000);
  const button = (name) => p.getByRole('button', { name, exact: true }).click();
  const nav = (tab) => p.click('nav [data-page=' + tab + ']');
  const snap = async (name) => {
    await p.waitForTimeout(250);
    await p.screenshot({ path: 'work/session-' + name + '.png' });
    assert(
      await p.evaluate(() =>
        [document.documentElement, ...document.querySelectorAll('dialog[open]')].every(
          (el) => el.scrollWidth <= el.clientWidth,
        ),
      ),
    );
  };
  try {
    await records.signup(p);
    await button('Start Walk');
    await p.waitForSelector('.timer-digits');
    await snap('active');
    await button('Pause session');
    await p.waitForSelector('[aria-label="Resume session"]');
    await button('Minimize session');
    await nav('Vision');
    await p.waitForURL('**/vision');
    await snap('mini');
    await p.reload();
    await button('Resume session');
    await button('Open Walk session');
    await button('Finish session');
    await p.fill('.session-review [name=minutes]', '32');
    await p.fill('.session-review [name=seconds]', '0');
    await p.fill('[name=distance]', '2.4');
    await p.fill('[name=memo]', 'Evening walk');
    await snap('review');
    await p.setInputFiles('.session-review [type=file]', 'public/assets/vision/coast.webp');
    await p.waitForSelector('[aria-label="Remove photo"]');
    await button('Save session');
    await p.waitForSelector('.session-screen', { state: 'detached' });
    await nav('Home');
    await p.waitForSelector('.hero-plant[data-drops="1"]');
    await p.reload();
    await p.waitForSelector('.hero-plant[data-drops="1"]');
    assert.equal((await records(p, 'logs')).length, 1);
    const notes = await records(p, 'notes');
    assert.equal(notes.length, 1);
    assert.equal(notes[0].photos.length, 1);
    assert.equal(notes[0].title, 'Walk · 32m · 2.4 km');
    await nav('Memories');
    await p.getByText(notes[0].title, { exact: true }).first().waitFor();
    await nav('Progress');
    await button('Show distance');
    await p.locator('.session-total strong').getByText('2.4 km').waitFor();
    await button('Month');
    await snap('stats');
    await nav('Goals');
    await button('Start Walk');
    await button('Finish session');
    await button('Save session');
    await p.waitForSelector('.session-screen', { state: 'detached' });
    assert.equal((await records(p, 'logs')).length, 2);
    assert.equal((await records(p, 'notes')).length, 1);
    await button('Edit Gym');
    await p.selectOption('[name=timer]', 'countdown');
    await p.fill('[name=minutes]', '1');
    await button('Save goal');
    await p.waitForSelector('#editor', { state: 'detached' });
    await button('Start Gym');
    await p.getByText('Countdown', { exact: true }).waitFor();
    await button('Discard session');
    await button('Discard without saving');
    await p.waitForSelector('.session-screen', { state: 'detached' });
    await button('Start Walk');
    await button('Finish session');
    await p.fill('[name=memo]', 'Undo this');
    await button('Save session');
    await p.click('#toast button');
    await p.waitForSelector('#toast', { state: 'detached' });
    assert.equal((await records(p, 'logs')).length, 2);
    assert.equal((await records(p, 'notes')).length, 1);
    await p.setViewportSize({ width: 1280, height: 900 });
    await p.reload();
    await p.waitForSelector('.goal-actions');
    await snap('desktop');
    await button('View Walk history');
    await p.waitForSelector('.tracker .session-stats');
    assert.match(await p.textContent('.tracker .session-stats'), /2 sessions/);
    await p.setViewportSize({ width: 320, height: 720 });
    await snap('narrow');
    await p.click('.theme-toggle');
    await button('Start Walk');
    await button('Ambient sound');
    await snap('night');
    await button('Finish session');
    await p.fill('[name=distance]', '1');
    await p.selectOption('[name=distanceUnit]', 'mi');
    await button('Save session');
    await p.waitForSelector('.session-screen', { state: 'detached' });
    await p
      .locator('.session-stats')
      .getByText(/4.009 km/)
      .waitFor();
    await nav('Goals');
    await button('Start Gym');
    await p.getByText('Countdown', { exact: true }).waitFor();
    await p.clock.setFixedTime(new Date(Date.now() + 65000));
    await p.getByText('Countdown complete').waitFor();
    assert.equal(await p.inputValue('.session-review [name=minutes]'), '1');
    assert.equal((await records(p, 'logs')).length, 3);
    await button('Save session');
    await p.waitForSelector('.session-screen', { state: 'detached' });
    assert.equal((await records(p, 'logs')).length, 4);
    assert.deepEqual(errors, []);
    console.log(
      'Timer recovery, cross-tab controls, distance, photo memory, stats, one drop, discard and undo passed.',
    );
  } catch (e) {
    await p.screenshot({ path: 'work/session-error.png' });
    console.log(errors);
    throw e;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
