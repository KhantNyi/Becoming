const { chromium } = require('playwright');
const assert = require('node:assert/strict');

async function checkIcon(page, url, size, maskable) {
  const icon = await page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const width = img.naturalWidth,
      height = img.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, width, height);
    let leaf = 0,
      radius = 0,
      opaque = true;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const i = 4 * (y * width + x);
        if (data[i + 3] !== 255) opaque = false;
        if (data[i] - data[i + 1] < 55) continue;
        leaf++;
        radius = Math.max(radius, Math.hypot(x + 0.5 - width / 2, y + 0.5 - height / 2));
      }
    return { width, height, leaf, radius, opaque };
  }, url);
  assert.equal(icon.width, size);
  assert.equal(icon.height, size);
  assert.ok(icon.opaque);
  assert.ok(icon.leaf > size * size * 0.08, 'Missing or too small leaf on ' + url);
  if (maskable) assert.ok(icon.radius <= size * 0.4, 'Leaf outside the maskable safe zone');
}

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
    for (const purpose of ['any', 'maskable']) {
      for (const size of [192, 512]) {
        const icon = manifest.icons.find((i) => i.sizes === size + 'x' + size && i.purpose === purpose);
        assert.ok(icon, purpose + ' icon missing');
        await checkIcon(p, new URL(icon.src, url).href, size, purpose === 'maskable');
      }
    }
    const apple = p.locator('link[rel="apple-touch-icon"][sizes="180x180"]');
    await checkIcon(p, new URL(await apple.getAttribute('href'), url).href, 180, false);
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
