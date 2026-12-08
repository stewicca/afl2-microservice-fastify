import os from 'node:os';
import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import formbody from '@fastify/formbody';
import { hashPassword, verifyPassword } from './auth.js';
import { createPool, createUser, findUserByUsername, initDb } from './db.js';
import {
  renderDashboardPage,
  renderLoginPage,
  renderRegisterPage,
} from './views.js';

const SESSION_COOKIE = 'session_user';

/**
 * Build and configure the Fastify application instance.
 * Accepts optional injected store functions for testing.
 */
export function buildApp({
  findUser,
  insertUser,
  cookieSecret = process.env.COOKIE_SECRET || 'afl2-microservice-secret-key',
} = {}) {
  const app = Fastify({ logger: true });

  app.register(formbody);
  app.register(cookie, { secret: cookieSecret });

  function getAuthenticatedUsername(request) {
    const raw = request.cookies?.[SESSION_COOKIE];
    if (!raw) return null;
    const unsigned = request.unsignCookie(raw);
    return unsigned.valid ? unsigned.value : null;
  }

  app.get('/', async (request, reply) => {
    const username = getAuthenticatedUsername(request);
    return reply.redirect(username ? '/dashboard' : '/login');
  });

  app.get('/register', async (request, reply) => {
    if (getAuthenticatedUsername(request)) {
      return reply.redirect('/dashboard');
    }
    return reply.type('text/html; charset=utf-8').send(renderRegisterPage());
  });

  app.post('/register', async (request, reply) => {
    const username = (request.body?.username || '').trim();
    const password = request.body?.password || '';
    const confirmPassword = request.body?.confirm_password || '';

    if (!username || !password || !confirmPassword) {
      return reply
        .code(400)
        .type('text/html; charset=utf-8')
        .send(renderRegisterPage({ error: 'Semua field wajib diisi.' }));
    }

    if (password !== confirmPassword) {
      return reply
        .code(400)
        .type('text/html; charset=utf-8')
        .send(renderRegisterPage({ error: 'Password dan Confirm Password tidak cocok.' }));
    }

    const existing = await findUser(username);
    if (existing) {
      return reply
        .code(409)
        .type('text/html; charset=utf-8')
        .send(renderRegisterPage({ error: 'Username sudah terdaftar.' }));
    }

    await insertUser(username, hashPassword(password));
    return reply.redirect('/login?registered=1');
  });

  app.get('/login', async (request, reply) => {
    if (getAuthenticatedUsername(request)) {
      return reply.redirect('/dashboard');
    }
    const message =
      request.query?.registered === '1'
        ? 'Registrasi berhasil! Silakan login.'
        : '';
    return reply
      .type('text/html; charset=utf-8')
      .send(renderLoginPage({ message }));
  });

  app.post('/login', async (request, reply) => {
    const username = (request.body?.username || '').trim();
    const password = request.body?.password || '';

    if (!username || !password) {
      return reply
        .code(400)
        .type('text/html; charset=utf-8')
        .send(renderLoginPage({ error: 'Username dan password wajib diisi.' }));
    }

    const user = await findUser(username);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return reply
        .code(401)
        .type('text/html; charset=utf-8')
        .send(renderLoginPage({ error: 'Username atau password salah.' }));
    }

    reply.setCookie(SESSION_COOKIE, user.username, {
      path: '/',
      httpOnly: true,
      signed: true,
      sameSite: 'lax',
    });

    return reply.redirect('/dashboard');
  });

  app.get('/dashboard', async (request, reply) => {
    const username = getAuthenticatedUsername(request);
    if (!username) {
      return reply.redirect('/login');
    }
    return reply
      .type('text/html; charset=utf-8')
      .send(renderDashboardPage({ username, instance: os.hostname() }));
  });

  app.post('/logout', async (_request, reply) => {
    reply.clearCookie(SESSION_COOKIE, { path: '/' });
    return reply.redirect('/login');
  });

  app.get('/health', async () => ({
    status: 'ok',
    instance: os.hostname(),
  }));

  return app;
}

async function start() {
  const pool = createPool();
  await initDb(pool);

  const app = buildApp({
    findUser: (username) => findUserByUsername(pool, username),
    insertUser: (username, passwordHash) => createUser(pool, username, passwordHash),
  });

  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '0.0.0.0';
  await app.listen({ port, host });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  start().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
