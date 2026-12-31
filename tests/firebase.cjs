const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const app = 'http://127.0.0.1:4180';
const account = randomUUID() + '@example.test',
  second = randomUUID() + '@example.test';
const password = randomUUID();

async function login(page, email, signup) {
  await page.waitForSelector('.welcome');
  assert.equal(await page.locator('#page,.tile,#quick').count(), 0);
  await page
    .locator('.account')
    .getByText(/Local Firebase test environment/)
    .waitFor();
  if (signup) await page.getByText('Create an account', { exact: true }).click();
  await page.fill('input[name=email]', email);
  await page.fill('input[name=password]', password);
  await page.click('.account .primary');
}
async function rules() {
  const signup = async (email) => {
    const r = await fetch(
      'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-becoming',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      },
    );
    assert.equal(r.status, 200);
    return r.json();
  };
  const a = await signup(account),
    b = await signup(second);
  const base =
    'http://127.0.0.1:8187/v1/projects/demo-becoming/databases/(default)/documents/users/' +
    a.localId +
    '/';
  const request = (url, user, method = 'GET') =>
    fetch(base + url, {
      method,
      headers: user ? { Authorization: 'Bearer ' + user.idToken } : {},
    });
  for (const user of [undefined, b]) {
    const data = {
      fields: {
        id: { stringValue: 'post' },
        day: { stringValue: '2024-01-01' },
        body: { stringValue: 'Private' },
      },
    };
    const r = await fetch(base + 'notes/post', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(user ? { Authorization: 'Bearer ' + user.idToken } : {}),
      },
      body: JSON.stringify(data),
    });
    assert.equal(r.status, 403);
  }
  const guestResponse = await fetch(
    'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-becoming',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ returnSecureToken: true }),
    },
  );
  assert.equal(guestResponse.status, 200);
  const guest = await guestResponse.json();
  const attempt = await fetch(base.replace(a.localId, guest.localId) + 'logs/post', {
    method: 'PATCH',
    headers: {
      Authorization: 'Bearer ' + guest.idToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        id: { stringValue: 'post' },
        tracker: { stringValue: 'walk' },
        day: { stringValue: '2024-01-01' },
        at: { integerValue: '1' },
      },
    }),
  });
  assert.equal(attempt.status, 403);
  const notes = await (await request('notes', a)).json();
  const key = notes.documents[0].fields.photos.arrayValue.values[0].stringValue;
  for (const url of ['settings/home', 'trackers', 'logs', 'notes', 'photos/' + key + '/chunks/00']) {
    assert.equal((await request(url, a)).status, 200, url);
    assert.equal((await request(url, b)).status, 403, url);
    assert.equal((await request(url)).status, 403, url);
  }
  assert.equal((await request('photos/' + key + '/chunks/00', b, 'DELETE')).status, 403);
  console.log(
    'Owner reads allowed, signed-out and cross-account reads and cross-account photo deletion denied',
  );
}

async function run() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const p = await browser.newPage({ reducedMotion: 'reduce' });
    p.setDefaultTimeout(18000);
    p.on('pageerror', (err) => console.error(err.message));
    await p.goto(app + '/notes');
    await p.waitForSelector('.welcome');
    assert.equal(await p.locator('#page,.tile,#quick,#timeline').count(), 0);
    await p.goto(app);
    await login(p, account, true);
    await p.getByRole('button', { name: 'Start fresh', exact: true }).click();
    await p.click('button[aria-label="Log Walk"]');
    await p.waitForSelector('.entry');
    await p.click('[aria-label="New memory"]');
    await p.fill('#noteForm textarea', 'A private memory');
    await p.setInputFiles('#photos', 'public/assets/clay.png');
    await p.waitForSelector('#previews img[src]');
    await p.click('#noteForm .primary');
    await p.waitForSelector('.photo-note');

    await p.waitForSelector('.sync');
    await p.waitForFunction(() => document.querySelector('.photo-note img')?.naturalWidth > 0);
    await p.waitForSelector('.hero-plant[data-drops="1"]');
    await p.click('button[aria-label="Log Gym"]');
    await p.waitForSelector('.hero-plant[data-drops="2"]');
    await p.reload();
    await p.waitForSelector('.hero-plant[data-drops="2"]');
    await p.click('#account');
    await p.getByText('Sign out').click();
    await p.waitForSelector('.welcome');
    assert.equal(await p.locator('.photo-note').count(), 0);
    await login(p, second, true);
    await p.getByRole('button', { name: 'Start fresh', exact: true }).click();
    await p.waitForSelector('.sync');
    assert.equal(await p.locator('.entry,.note').count(), 0);
    await rules();
    const other = await (await browser.newContext()).newPage();
    await other.goto(app);
    await login(other, account, false);
    await other.waitForSelector('.hero-plant[data-drops="2"]');
    await other.waitForFunction(() => document.querySelector('.photo-note img')?.naturalWidth > 0);
    assert.equal(await other.locator('.entry').count(), 2);
    assert.equal(await other.locator('.photo-note strong').innerText(), 'A private memory');
    const stale = await other.context().newPage();
    await stale.goto(app);
    await stale.waitForSelector('.sync');
    await other.click('.photo-note');
    await other.click('#sheet [data-action=note]');
    await other.click('[data-action=delnote]');
    await other.click('#toast button');
    await other.waitForFunction(() => document.querySelector('.photo-note img')?.naturalWidth > 0);
    await stale.click('[aria-label="Log Walk"]');
    await stale.getByText(/Another session saved changes/).waitFor();
    await stale.reload();
    await stale.waitForSelector('.photo-note img[src]');
    assert.equal(await stale.locator('.entry').count(), 2);
    console.log(
      'Passed signup, signed-out route blocking, persistence, sign-out, account isolation, second device and cloud photo undo',
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
