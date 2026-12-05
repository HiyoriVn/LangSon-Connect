const BASE = 'http://127.0.0.1:8788';
const ORIGIN = 'http://127.0.0.1:8788';

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERTION FAILED: ' + msg);
}

async function req(path, { method = 'GET', body, cookie, origin = ORIGIN, extraHeaders = {} } = {}) {
  const headers = { ...extraHeaders };
  if (origin !== null && method !== 'GET') headers['Origin'] = origin;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers['Cookie'] = cookie;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // non-json
  }
  return { status: res.status, headers: res.headers, json, text };
}

function extractSessionCookie(headers) {
  const setCookie = headers.get('set-cookie') ?? '';
  const match = setCookie.match(/ls_session=([^;]+)/);
  return { setCookie, cookie: match ? `ls_session=${match[1]}` : '' };
}

async function run() {
  const results = [];
  const check = (name, fn) => results.push({ name, fn });

  const suffix = String(Date.now()).slice(-6);
  const testPhone = '0912' + suffix;
  const testUsername = 'user_' + suffix;
  const pass1 = 'LangSon123';
  const pass2 = 'LangSon456';
  let cookie = '';

  check('Health check returns 200 healthy + security headers', async () => {
    const r = await req('/api/health');
    assert(r.status === 200, `expected 200, got ${r.status}: ${r.text}`);
    assert(r.json?.ok === true && r.json?.schemaReady === true, 'health not ok: ' + r.text);
    assert(r.headers.get('x-content-type-options') === 'nosniff', 'missing nosniff');
    assert(r.headers.get('x-frame-options') === 'DENY', 'missing x-frame-options');
  });

  check('CSRF rejects missing Origin, wrong Origin, and cross-site Sec-Fetch-Site', async () => {
    const r1 = await req('/api/auth/login', { method: 'POST', origin: null, body: { identifier: 'x', password: 'y' } });
    assert(r1.status === 403 && r1.json?.error?.code === 'ORIGIN_REQUIRED', `r1: ${r1.status} ${r1.text}`);

    const r2 = await req('/api/auth/login', { method: 'POST', origin: 'https://evil.example', body: { identifier: 'x', password: 'y' } });
    assert(r2.status === 403 && r2.json?.error?.code === 'ORIGIN_MISMATCH', `r2: ${r2.status} ${r2.text}`);

    const r3 = await req('/api/auth/login', {
      method: 'POST',
      origin: ORIGIN,
      extraHeaders: { 'Sec-Fetch-Site': 'cross-site' },
      body: { identifier: 'x', password: 'y' },
    });
    assert(r3.status === 403 && r3.json?.error?.code === 'CSRF_BLOCKED', `r3: ${r3.status} ${r3.text}`);
  });

  check('Validation rejects invalid phone, username, and weak password', async () => {
    const r1 = await req('/api/auth/register', {
      method: 'POST',
      body: { phone: '12345', username: testUsername, password: pass1 },
    });
    assert(r1.status === 400 && r1.json?.error?.code === 'INVALID_PHONE', `r1: ${r1.status} ${r1.text}`);

    const r2 = await req('/api/auth/register', {
      method: 'POST',
      body: { phone: testPhone, username: 'ab', password: pass1 },
    });
    assert(r2.status === 400 && r2.json?.error?.code === 'INVALID_USERNAME', `r2: ${r2.status} ${r2.text}`);

    const r3 = await req('/api/auth/register', {
      method: 'POST',
      body: { phone: testPhone, username: testUsername, password: 'passwordonly' },
    });
    assert(r3.status === 400 && r3.json?.error?.code === 'INVALID_PASSWORD', `r3: ${r3.status} ${r3.text}`);
  });

  check('Register creates user, hashes password, sets HttpOnly SameSite=Lax cookie', async () => {
    const r = await req('/api/auth/register', {
      method: 'POST',
      body: { phone: testPhone, username: testUsername, password: pass1, displayName: 'Nguyễn Minh Lạng Sơn' },
    });
    assert(r.status === 201, `expected 201, got ${r.status}: ${r.text}`);
    assert(r.json?.user?.username === testUsername, 'username mismatch');
    assert(r.json?.user?.role === 'user', 'role should be user');
    assert(!('password_hash' in r.json.user), 'password_hash leaked');
    const c = extractSessionCookie(r.headers);
    assert(c.cookie.length > 20, 'missing session cookie');
    assert(/HttpOnly/i.test(c.setCookie) && /SameSite=Lax/i.test(c.setCookie), 'bad cookie flags: ' + c.setCookie);
    cookie = c.cookie;
  });

  check('Duplicate username and normalized +84 phone return 409', async () => {
    const r1 = await req('/api/auth/register', {
      method: 'POST',
      body: { phone: '0988' + suffix, username: testUsername, password: pass1 },
    });
    assert(r1.status === 409 && r1.json?.error?.code === 'USERNAME_TAKEN', `r1: ${r1.status} ${r1.text}`);

    const r2 = await req('/api/auth/register', {
      method: 'POST',
      body: { phone: '+84' + testPhone.slice(1), username: 'other_' + suffix, password: pass1 },
    });
    assert(r2.status === 409 && r2.json?.error?.code === 'PHONE_TAKEN', `r2: ${r2.status} ${r2.text}`);
  });

  check('GET /api/auth/me works for guest and authenticated user', async () => {
    const guest = await req('/api/auth/me');
    assert(guest.status === 200 && guest.json?.authenticated === false && guest.json?.user === null, 'guest me failed');

    const authed = await req('/api/auth/me', { cookie });
    assert(authed.status === 200 && authed.json?.authenticated === true && authed.json?.user?.username === testUsername, 'authed me failed');
  });

  check('GET/PATCH /api/profile requires auth and persists updates', async () => {
    const unauth = await req('/api/profile');
    assert(unauth.status === 401, `expected 401, got ${unauth.status}`);

    const patch = await req('/api/profile', {
      method: 'PATCH',
      cookie,
      body: {
        displayName: 'Minh Xứ Lạng',
        bio: 'Yêu thích phở chua và Mẫu Sơn.',
        avatarUrl: '/assets/langson-connect-logo.jpg',
      },
    });
    assert(patch.status === 200 && patch.json?.user?.displayName === 'Minh Xứ Lạng', `patch failed: ${patch.text}`);

    const get = await req('/api/profile', { cookie });
    assert(get.status === 200 && get.json?.user?.bio === 'Yêu thích phở chua và Mẫu Sơn.', 'profile not persisted');
    assert(get.json?.user?.avatarUrl === '/assets/langson-connect-logo.jpg', 'avatar not persisted');
  });

  check('RBAC blocks regular user from /api/admin/users with 403', async () => {
    const r = await req('/api/admin/users', { cookie });
    assert(r.status === 403 && r.json?.error?.code === 'FORBIDDEN', `expected 403, got ${r.status}: ${r.text}`);
  });

  check('Password change validates current password and updates hash', async () => {
    const bad = await req('/api/profile/password', {
      method: 'POST',
      cookie,
      body: { currentPassword: 'WrongPassword1', newPassword: pass2 },
    });
    assert(bad.status === 401, `expected 401, got ${bad.status}`);

    const ok = await req('/api/profile/password', {
      method: 'POST',
      cookie,
      body: { currentPassword: pass1, newPassword: pass2 },
    });
    assert(ok.status === 200 && ok.json?.ok === true, `password change failed: ${ok.text}`);
  });

  check('Logout revokes session in D1 and clears cookie', async () => {
    const out = await req('/api/auth/logout', { method: 'POST', cookie, body: {} });
    assert(out.status === 200, `logout failed: ${out.status}`);
    assert(/Max-Age=0/i.test(out.headers.get('set-cookie') ?? ''), 'cookie not cleared');

    const meAfter = await req('/api/auth/me', { cookie });
    assert(meAfter.status === 200 && meAfter.json?.authenticated === false, 'old session still valid!');
  });

  check('Login works with formatted phone + new password', async () => {
    const r = await req('/api/auth/login', {
      method: 'POST',
      body: { identifier: `+84 ${testPhone.slice(1, 4)} ${testPhone.slice(4)}`, password: pass2 },
    });
    assert(r.status === 200 && r.json?.user?.username === testUsername, `login failed: ${r.status} ${r.text}`);
  });

  check('Rate limiting blocks after 5 failed login attempts on same identifier', async () => {
    const rlUser = 'ratelimit_' + suffix;
    for (let i = 0; i < 5; i++) {
      const r = await req('/api/auth/login', {
        method: 'POST',
        body: { identifier: rlUser, password: 'WrongPassword1' },
      });
      assert(r.status === 401, `attempt ${i + 1} expected 401, got ${r.status}`);
    }
    const blocked = await req('/api/auth/login', {
      method: 'POST',
      body: { identifier: rlUser, password: 'WrongPassword1' },
    });
    assert(blocked.status === 429 && blocked.json?.error?.code === 'RATE_LIMITED', `expected 429, got ${blocked.status}: ${blocked.text}`);
    assert(Number(blocked.headers.get('retry-after')) > 0, 'missing Retry-After header');
  });

  let passed = 0;
  for (const item of results) {
    await item.fn();
    passed++;
    console.log(`PASS [${passed}/${results.length}] ${item.name}`);
  }
  console.log(`\nALL ${passed}/${results.length} API INTEGRATION TESTS PASSED.`);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
