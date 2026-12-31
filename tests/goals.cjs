const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      colorScheme: 'light',
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.setDefaultTimeout(15000);
    const btn = (name) => page.getByRole('button', { name, exact: true }).click();
    const card = (name) => page.getByRole('article', { name, exact: true });
    await page.goto(process.argv[2] || 'http://127.0.0.1:4180');
    await btn('Try as guest');
    await page.waitForSelector('.tile');
    await page.click('nav [data-page=Goals]');
    await page.waitForSelector('.goal-open');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await card('Walk').getByRole('progressbar').count(), 0);
    await card('Walk').getByText('Last logged yesterday').waitFor();
    await btn('Log Clean room');
    await page.waitForSelector('.milestone');
    await btn('Close');
    await card('Clean room').getByText('Logged', { exact: true }).waitFor();
    assert.equal(await card('Clean room').getByRole('progressbar').getAttribute('aria-valuenow'), '1');
    await btn('Edit Run');
    await page.selectOption('select[name=unit]', 'km');
    await page.fill('#target input', '10');
    await btn('Save goal');
    await btn('Log Run');
    await page.fill('input[name=amount]', '6.5');
    await btn('Save log');
    await card('Run').getByText('6.5 / 10 km this week').waitFor();
    assert.equal(await card('Run').getByRole('progressbar').getAttribute('aria-valuenow'), '6.5');
    await page.waitForSelector('#toast', { state: 'hidden' });
    await page.evaluate(() => window.scrollTo(0, 0));
    const snap = async (width, name) => {
      await page.setViewportSize({ width, height: width > 760 ? 960 : 844 });
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.ok(
        await page
          .locator('.goal-card')
          .evaluateAll((cards) => cards.every((c) => c.scrollWidth <= c.clientWidth)),
      );
      await page.screenshot({ path: 'work/cards-' + name + '.png', fullPage: true });
    };
    await snap(390, 'phone');
    await snap(1280, 'desktop');
    await page.click('.theme-toggle');
    await snap(320, 'night');
    await btn('Edit Vitamins');
    const description =
      'A thoughtful description that wraps over multiple lines but stays fully accessible in the history view. '
        .repeat(2)
        .trim();
    await page.fill('#editor input[name=description]', description);
    await btn('Save goal');
    const preview = card('Vitamins').locator('.goal-copy span');
    await page.getByText(description, { exact: true }).waitFor();
    assert.ok(
      await preview.evaluate(
        (el) =>
          el.clientHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight) * 2) &&
          el.clientHeight < el.scrollHeight,
      ),
    );
    await btn('View Vitamins history');
    await page.locator('.intro').getByText(description).waitFor();
    await btn('Pause');
    await btn('My goals');
    await card('Vitamins').getByText('Resume').click();
    await btn('Log Vitamins');
    await card('Vitamins').getByText('Logged', { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log(
      'Passed responsive goal previews, measured and open goals, logging, history, editing and pause/resume.',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
