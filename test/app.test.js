import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/server.js';

function createTestApp() {
  const users = new Map();
  let nextId = 1;

  return buildApp({
    findUser: async (username) => users.get(username) || null,
    insertUser: async (username, passwordHash) => {
      const user = { id: nextId++, username, password_hash: passwordHash };
      users.set(username, user);
      return user;
    },
    cookieSecret: 'test-secret',
  });
}

describe('AFL-2 Auth Web Application', () => {
  it('renders register page with required fields', async () => {
    const app = createTestApp();
    const res = await app.inject({ method: 'GET', url: '/register' });
    assert.equal(res.statusCode, 200);
    assert.match(res.body, /name="username"/);
    assert.match(res.body, /name="password"/);
    assert.match(res.body, /name="confirm_password"/);
    await app.close();
  });

  it('rejects mismatched passwords on register', async () => {
    const app = createTestApp();
    const res = await app.inject({
      method: 'POST',
      url: '/register',
      payload: {
        username: 'alice',
        password: 'secret',
        confirm_password: 'wrong',
      },
    });
    assert.equal(res.statusCode, 400);
    assert.match(res.body, /tidak cocok/);
    await app.close();
  });

  it('registers, logs in, accesses dashboard, and logs out', async () => {
    const app = createTestApp();

    const regRes = await app.inject({
      method: 'POST',
      url: '/register',
      payload: {
        username: 'alice',
        password: 'password123',
        confirm_password: 'password123',
      },
    });
    assert.equal(regRes.statusCode, 302);
    assert.equal(regRes.headers.location, '/login?registered=1');

    const dupRes = await app.inject({
      method: 'POST',
      url: '/register',
      payload: {
        username: 'alice',
        password: 'password123',
        confirm_password: 'password123',
      },
    });
    assert.equal(dupRes.statusCode, 409);

    const badLogin = await app.inject({
      method: 'POST',
      url: '/login',
      payload: { username: 'alice', password: 'wrong' },
    });
    assert.equal(badLogin.statusCode, 401);

    const loginRes = await app.inject({
      method: 'POST',
      url: '/login',
      payload: { username: 'alice', password: 'password123' },
    });
    assert.equal(loginRes.statusCode, 302);
    assert.equal(loginRes.headers.location, '/dashboard');

    const setCookie = loginRes.headers['set-cookie'];
    assert.ok(setCookie, 'Expected session cookie to be set');
    const cookieHeader = Array.isArray(setCookie)
      ? setCookie[0].split(';')[0]
      : setCookie.split(';')[0];

    const dashRes = await app.inject({
      method: 'GET',
      url: '/dashboard',
      headers: { cookie: cookieHeader },
    });
    assert.equal(dashRes.statusCode, 200);
    assert.match(dashRes.body, /alice/);

    const unauthDash = await app.inject({ method: 'GET', url: '/dashboard' });
    assert.equal(unauthDash.statusCode, 302);
    assert.equal(unauthDash.headers.location, '/login');

    const logoutRes = await app.inject({
      method: 'POST',
      url: '/logout',
      headers: { cookie: cookieHeader },
    });
    assert.equal(logoutRes.statusCode, 302);
    assert.equal(logoutRes.headers.location, '/login');

    await app.close();
  });

  it('returns health check status', async () => {
    const app = createTestApp();
    const res = await app.inject({ method: 'GET', url: '/health' });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.status, 'ok');
    assert.ok(body.instance);
    await app.close();
  });
});
