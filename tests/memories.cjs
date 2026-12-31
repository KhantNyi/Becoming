const allRecords = require('./records.cjs');
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const model = require('../lib/model.ts');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const errors = [];
    p.on('pageerror', (e) => {
      console.error(e);
      errors.push(e.message);
    });
    p.setDefaultTimeout(25000);
    const today = model.day(),
      previous = model.date(today);
    previous.setFullYear(previous.getFullYear() - 1);
    const seed = model.initial();
    const t = seed.trackers[0];
    t.description = 'Make space to relax on the weekend.';
    for (const n of [0, 2, 7, 14, 20, 21, 26]) {
      const d = model.shift(today, -n);
      model.createLog(seed, t, model.date(d), '');
    }
    seed.notes.push({
      id: 'old',
      title: 'Sundays',
      day: model.day(previous),
      body: 'Cooking together',
      quote: '',
    });
    await p.addInitScript((seed) => localStorage.setItem('becoming.v1', JSON.stringify(seed)), seed);
    await p.goto(process.argv[2] || 'http://127.0.0.1:4173');
    const click = (s) => p.locator(s).first().click();
    async function snap(name, width) {
      await p.setViewportSize({ width, height: width < 600 ? 844 : 960 });
      await p.mouse.move(0, 0);
      await p.waitForTimeout(150);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
      await p.screenshot({ path: 'work/' + name + '.png', fullPage: true });
    }
    await click('nav [data-page=Goals]');
    await click('.goal-open');
    await p.waitForSelector('.goal-feature');
    await snap('tracker-mobile', 390);
    await snap('tracker-wide', 1280);
    for (const width of [320, 390, 560, 720, 780, 1024]) {
      await p.setViewportSize({ width, height: 844 });
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
      const overlap = await p.evaluate(() => {
        const picture = document.querySelector('.evolution .illustration').getBoundingClientRect();
        const actions = document
          .querySelector('.goal-feature [data-action=past]')
          .getBoundingClientRect();
        return actions.top < picture.bottom && actions.right > picture.left;
      });
      assert.equal(overlap, false, 'illustration over actions at ' + width);
    }
    await click('[data-action="prev-month"]');
    await click('[data-action="next-month"]');
    await click('.day.today');
    assert.equal(await p.locator('.daylogs .entry').count(), 1);
    await click('.daylogs [data-action="entry"]');
    await p.fill('#entryForm textarea', 'Fresh sheets');
    await click('#entryForm .primary');
    await click('[data-page=Notes]');
    await click('[data-action=filter][data-id=today]');
    assert.equal(await p.locator('.note').count(), 1);
    await click('[data-action=note][data-id=old]');
    await p.fill('textarea', 'Remember the recipe');
    await click('#noteForm .primary');
    await p.waitForSelector('#noteForm', { state: 'hidden' });
    assert.equal((await allRecords(p, 'notes')).find((n) => n.id === 'old').day, model.day(previous));
    await click('main .primary');
    await p.setInputFiles('#photos', [
      { name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('bad') },
    ]);
    await p.waitForSelector('#noteForm .error:not(:empty)');
    await p.setInputFiles('#photos', [
      path.resolve('public/assets/scenes.png'),
      path.resolve('public/assets/clay.png'),
    ]);
    await p.waitForSelector('#previews div:nth-child(2) img[src]');
    await click('#noteForm .primary');
    await p.waitForSelector('.photo-note img[src]');
    await p.reload();
    await click('[data-page=Notes]');
    await click('[data-id=photos]');
    await click('.photo-note');
    await p.waitForSelector('.viewer img[src]');
    await click('[data-action=next-photo]');
    assert.equal(await p.textContent('#slide'), '2 / 2');
    await click('[data-action=note][class=link]');
    await p.fill('#noteForm input[name=title]', 'Small things I love');
    await click('#noteForm .primary');
    await p.waitForSelector('#noteForm', { state: 'hidden' });
    await p.evaluate(() => document.getElementById('toast')?.setAttribute('hidden', ''));
    await snap('memories-mobile', 390);
    await snap('memories-small', 320);
    await click('.photo-note');
    await click('#sheet [data-action=note]');
    await click('[data-action=unattach]');
    await click('#noteForm .primary');
    await p.waitForSelector('#noteForm', { state: 'hidden' });
    assert.equal((await allRecords(p, 'notes')).find((n) => n.id !== 'old').photos.length, 1);
    await click('.photo-note');
    await click('#sheet [data-action=note]');
    await click('[data-action=delnote]');
    await click('#toast button');
    await p.waitForSelector('.photo-note img[src]');
    await p.goto(new URL('/', p.url()).href);
    await click('nav [data-page=Goals]');
    await click('.goal-open');
    await p.waitForSelector('.daylogs .entry');
    assert.equal(await p.locator('.daylogs .entry').first().getByText('Fresh sheets').count(), 1);
    await click('[data-page=Notes]');
    await p.waitForFunction(() => document.querySelector('.photo-note img')?.naturalWidth > 0);
    assert.deepEqual(errors, []);
    console.log(
      'Passed legacy migration, calendar navigation, entry editing, note date retention, upload validation, gallery, reload, deletion and undo',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
