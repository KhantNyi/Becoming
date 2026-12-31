const { randomUUID } = require('node:crypto');
const assert = require('node:assert/strict');
const users = new WeakMap();
async function signup(p, copy = false) {
  const email = randomUUID() + '@example.test',
    password = randomUUID();
  await p.goto(process.argv[2] || 'http://127.0.0.1:4180');
  await p.getByText(/Local Firebase test environment/).waitFor();
  await p.getByText('Create an account', { exact: true }).click();
  await p.fill('input[name=email]', email);
  await p.fill('input[name=password]', password);
  await p.click('.account .primary');
  await p
    .getByRole('button', {
      name: copy ? 'Copy device data' : 'Start fresh',
      exact: true,
    })
    .click();
  await p.waitForSelector('.sync');
  const r = await fetch(
    'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-becoming',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  );
  assert.equal(r.status, 200);
  users.set(p, await r.json());
}
async function allRecords(p, name) {
  const { localId, idToken } = users.get(p);
  await p.waitForFunction(() => !document.querySelector('.sync')?.textContent.includes('Saving'));
  const r = await fetch(
    'http://127.0.0.1:8187/v1/projects/demo-becoming/databases/(default)/documents/users/' +
      localId +
      '/' +
      name +
      '?pageSize=1000',
    { headers: { Authorization: 'Bearer ' + idToken } },
  );
  assert.equal(r.status, 200);
  return ((await r.json()).documents || []).map(({ fields }) =>
    Object.fromEntries(
      Object.entries(fields).map(([k, v]) => [
        k,
        v.arrayValue ? v.arrayValue.values || [] : Object.values(v)[0],
      ]),
    ),
  );
}
module.exports = allRecords;
module.exports.signup = signup;
