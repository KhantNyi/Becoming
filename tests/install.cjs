const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const ctx = await chromium.launchPersistentContext('', {
    channel: 'msedge',
    headless: true,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    const p = await ctx.newPage();
    p.setDefaultTimeout(15000);
    const url = 'http://127.0.0.1:4173';
    await p.goto(url);
    await p.waitForSelector('.guest-start');
    const link = await p.locator('link[rel=manifest]').getAttribute('href');
    const manifest = await (await ctx.request.get(new URL(link, url).href)).json();
    assert.equal(manifest.display, 'standalone');
    assert.equal(manifest.start_url, '/');
    for (const size of [192, 512]) {
      const icon = manifest.icons.find((i) => i.sizes === size + 'x' + size);
      const data = await (await ctx.request.get(url + icon.src)).body();
      assert.equal(data.readUInt32BE(16), size);
      assert.equal(data.readUInt32BE(20), size);
    }
    await p.waitForFunction(() => !!navigator.serviceWorker?.controller);
    const cdp = await ctx.newCDPSession(p);
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
    console.log('Browser installability checks', installabilityErrors);
    assert.deepEqual(installabilityErrors, []);
    assert.deepEqual(
      await p.evaluate(async () =>
        (await (await caches.open('becoming-offline-v1')).keys()).map((r) => new URL(r.url).pathname),
      ),
      ['/offline.html'],
    );
    await p.screenshot({ path: 'work/install.png' });
    await ctx.setOffline(true);
    await p.reload();
    await p.getByText('You’re offline').waitFor();
    await ctx.setOffline(false);
    await p.getByText('Try again').click();
    await p.waitForSelector('.guest-start');
    console.log('Verified production manifest, installability, icons, offline fallback and recovery.');
  } finally {
    await ctx.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
