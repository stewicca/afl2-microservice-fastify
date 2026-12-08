import { escapeHtml } from './auth.js';

function layout(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body>
  <main>
    ${body}
  </main>
</body>
</html>`;
}

export function renderRegisterPage({ error = '' } = {}) {
  const errorHtml = error ? `<p style="color: red;">${escapeHtml(error)}</p>` : '';
  return layout(
    'Register',
    `<h1>Register</h1>
    ${errorHtml}
    <form method="POST" action="/register">
      <div>
        <label for="username">Username</label><br />
        <input id="username" name="username" type="text" required />
      </div>
      <div>
        <label for="password">Password</label><br />
        <input id="password" name="password" type="password" required />
      </div>
      <div>
        <label for="confirm_password">Confirm Password</label><br />
        <input id="confirm_password" name="confirm_password" type="password" required />
      </div>
      <br />
      <button type="submit">Register</button>
    </form>
    <p>Sudah punya akun? <a href="/login">Login di sini</a></p>`
  );
}

export function renderLoginPage({ error = '', message = '' } = {}) {
  const errorHtml = error ? `<p style="color: red;">${escapeHtml(error)}</p>` : '';
  const messageHtml = message ? `<p style="color: green;">${escapeHtml(message)}</p>` : '';
  return layout(
    'Login',
    `<h1>Login</h1>
    ${errorHtml}
    ${messageHtml}
    <form method="POST" action="/login">
      <div>
        <label for="username">Username</label><br />
        <input id="username" name="username" type="text" required />
      </div>
      <div>
        <label for="password">Password</label><br />
        <input id="password" name="password" type="password" required />
      </div>
      <br />
      <button type="submit">Login</button>
    </form>
    <p>Belum punya akun? <a href="/register">Register di sini</a></p>`
  );
}

export function renderDashboardPage({ username, instance }) {
  return layout(
    'Dashboard',
    `<h1>Dashboard</h1>
    <p>Selamat datang, <strong>${escapeHtml(username)}</strong>!</p>
    <p><small>Served by container: ${escapeHtml(instance)}</small></p>
    <form method="POST" action="/logout">
      <button type="submit">Logout</button>
    </form>`
  );
}
