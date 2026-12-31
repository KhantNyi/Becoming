const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    });
    p.setDefaultTimeout(20000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const btn = (name) => p.getByRole('button', { name, exact: true }).click();
    const snap = async (name) => {
      await p.waitForTimeout(250);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
      await p.screenshot({ path: 'work/' + name + '.png' });
    };
    await p.goto('http://127.0.0.1:4180');
    await p.getByText(/Local Firebase test environment/).waitFor();
    await btn('Create an account');
    await p.fill('input[name=email]', randomUUID() + '@example.test');
    await p.fill('input[name=password]', randomUUID());
    await btn('Create account');
    await btn('Personalize my dashboard');
    await p.fill('[name=name]', 'Alex');
    await p.fill('[name=intention]', 'Space to run outside');
    await snap('choices');
    await btn('Vitamins');
    await btn('Run');
    await snap('onboarding');
    await btn('Open my dashboard');
    await p.getByText('For Alex').waitFor();
    await p.getByText('Space to run outside').waitFor();
    assert.equal(await p.locator('.tile').count(), 4);
    await p.click('nav [data-page=Goals]');
    await btn('Edit Run');
    await p.selectOption('select[name=unit]', 'km');
    await p.fill('#target input', '10.5');
    await btn('Save goal');
    await p.waitForSelector('#editor', { state: 'hidden' });
    await p.click('nav [data-page=Home]');
    await p.waitForSelector('.tile-main');
    await btn('Log Run');
    await p.fill('[name=amount]', '2.5');
    await snap('measured');
    await btn('Save log');
    await p.waitForSelector('[data-drops="1"]');
    await p.getByText('2.5 of 10.5 km this week').waitFor();
    await p.click('.log-row [data-action=entry]');
    await p.fill('[name=amount]', '3.5');
    await btn('Save entry');
    await p.getByText('3.5 of 10.5 km this week').waitFor();
    await p.reload();
    await p.getByText('3.5 of 10.5 km this week').waitFor();
    await p.click('nav [data-page=Progress]');
    await p
      .locator('.weekly')
      .getByText(/3.5 km/)
      .waitFor();
    await btn('Details');
    await snap('weekly');
    await btn('Previous week');
    await btn('Next week');
    await btn('Write a reflection');
    await p.fill('#noteForm textarea', 'More mornings like this.');
    await p.click('#noteForm .primary');
    await p.waitForSelector('#noteForm', { state: 'hidden' });
    await p.reload();
    await btn('Read reflection');
    assert.equal(await p.inputValue('#noteForm textarea'), 'More mornings like this.');
    await btn('Close');
    await p.click('nav [data-page=Goals]');
    await btn('View Run history');
    await p.click('[data-action=past]');
    await p.fill('#past [name=amount]', '7');
    await btn('Save log');
    await p.waitForSelector('#past', { state: 'hidden' });
    await p.waitForSelector('.daylogs .entry');
    await p.locator('.daylogs').getByText('7 km').waitFor();
    await btn('My goals');
    await btn('Edit Run');
    await p.selectOption('select[name=unit]', 'custom');
    await p.fill('[name=customUnit]', 'laps');
    await p.fill('#target input', '20');
    await btn('Save goal');
    await p.waitForSelector('#editor', { state: 'hidden' });
    await p.click('nav [data-page=Home]');
    await p.waitForSelector('.tile-main');
    await p.getByText('0 of 20 laps this week').waitFor();
    await btn('Log Run');
    await p.fill('[name=amount]', '3');
    await btn('Save log');
    await p.waitForSelector('[data-drops="3"]');
    await p.getByText('3 of 20 laps this week').waitFor();
    assert.deepEqual(errors, []);
    console.log(
      'Verified onboarding, measured targets, editing, reload, weekly insights, saved reflection, past logs and changed units.',
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
