import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'http://127.0.0.1:8788';
const ORIGIN = 'http://127.0.0.1:8788';

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERTION FAILED: ' + msg);
}

async function req(p, { method = 'GET', body, cookie, form } = {}) {
  const headers = {};
  if (method !== 'GET') headers['Origin'] = ORIGIN;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers['Cookie'] = cookie;
  const res = await fetch(BASE + p, {
    method,
    headers,
    body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // ignore
  }
  return { status: res.status, headers: res.headers, json, text };
}

function getCookie(headers) {
  const sc = headers.get('set-cookie') ?? '';
  const m = sc.match(/ls_session=([^;]+)/);
  return m ? `ls_session=${m[1]}` : '';
}

async function run() {
  execSync('npx wrangler d1 execute langson-connect-preview --local --command "DELETE FROM auth_rate_limits;"', {
    stdio: 'pipe',
  });

  // 1. Real weather endpoint (Open-Meteo)
  const w = await req('/api/weather');
  assert(w.status === 200 || w.status === 503, `unexpected weather status: ${w.status}`);
  if (w.status === 200) {
    assert(w.json?.ok === true && w.json.source === 'Open-Meteo' && typeof w.json.temperatureC === 'number', `bad weather payload: ${w.text}`);
    assert(w.json.location === 'TP. Lạng Sơn' && Boolean(w.json.fetchedAt), 'missing weather metadata');
  }
  console.log(`PASS [1/5] GET /api/weather verified (status=${w.status}, source=${w.json?.source ?? 'unavailable'})`);

  // 2. SEC-02: Re-login revokes previous session cookie
  const ts = String(Date.now()).slice(-6);
  const username = `sec_${ts}`;
  const phone = `0933${ts}`;
  const reg = await req('/api/auth/register', {
    method: 'POST',
    body: { phone, username, password: 'LangSon2026', displayName: 'Sec Tester' },
  });
  assert(reg.status === 201, `register failed: ${reg.text}`);
  const oldCookie = getCookie(reg.headers);
  const userId = reg.json.user.id;

  const relogin = await req('/api/auth/login', {
    method: 'POST',
    cookie: oldCookie,
    body: { identifier: username, password: 'LangSon2026' },
  });
  assert(relogin.status === 200, `relogin failed: ${relogin.text}`);
  const newCookie = getCookie(relogin.headers);
  assert(newCookie && newCookie !== oldCookie, 'relogin did not issue a new session token');

  const oldMe = await req('/api/auth/me', { cookie: oldCookie });
  assert(oldMe.json?.authenticated === false, 'old session cookie was not revoked on re-login!');
  const newMe = await req('/api/auth/me', { cookie: newCookie });
  assert(newMe.json?.authenticated === true, 'new session cookie invalid!');
  console.log('PASS [2/5] SEC-02: Re-login rotates session and revokes previous session cookie');

  // 3. SEC-05: Admin user list masks phone numbers
  execSync(
    `npx wrangler d1 execute langson-connect-preview --local --command "UPDATE users SET role = 'admin' WHERE id = '${userId}';"`,
    { stdio: 'pipe' },
  );
  const usersRes = await req('/api/admin/users', { cookie: newCookie });
  assert(usersRes.status === 200, `admin users failed: ${usersRes.status}`);
  const selfRow = usersRes.json.users.find(u => u.id === userId);
  assert(selfRow && selfRow.phone.includes('****') && !usersRes.text.includes(phone), `raw phone leaked in admin list: ${selfRow?.phone}`);
  console.log('PASS [3/5] SEC-05: GET /api/admin/users masks user phone numbers');

  // 4. SEC-04: Post detail returns attached media & deleting post cleans up media
  const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52]);
  const form = new FormData();
  form.append('file', new Blob([pngBytes], { type: 'image/png' }), 'sec.png');
  const up = await req('/api/media/upload', { method: 'POST', form, cookie: newCookie });
  assert(up.status === 201, `media upload failed: ${up.text}`);
  const mediaId = up.json.media.id;

  const post = await req('/api/community/posts', {
    method: 'POST',
    cookie: newCookie,
    body: { title: 'Bài viết kiểm tra dọn media', category: 'chia-se', content: 'Kiểm tra xóa bài dọn luôn tệp R2 đính kèm.', mediaIds: [mediaId] },
  });
  assert(post.status === 201, `post failed: ${post.text}`);
  const postId = post.json.post.id;

  const detail = await req(`/api/community/posts/${postId}`, { cookie: newCookie });
  assert(detail.status === 200 && Array.isArray(detail.json.post.media) && detail.json.post.media.length === 1, 'post detail missing attached media');

  assert((await req(`/api/community/posts/${postId}`, { method: 'DELETE', cookie: newCookie })).status === 200, 'delete post failed');
  assert((await req(`/api/media/${mediaId}`, { cookie: newCookie })).status === 404, 'attached media not cleaned up after post delete!');
  const cloudMediaId = crypto.randomUUID();
  const storedKey = `cld:image:png:qa/${cloudMediaId}`;
  execSync(
    `npx wrangler d1 execute langson-connect-preview --local --command "INSERT INTO media_objects (id, owner_id, r2_key, mime_type, media_kind, size_bytes, created_at, updated_at) VALUES ('${cloudMediaId}', '${userId}', '${storedKey}', 'image/png', 'image', 68, datetime('now'), datetime('now'));"`,
    { stdio: 'pipe' },
  );
  const cloudPost = await req('/api/community/posts', {
    method: 'POST',
    cookie: newCookie,
    body: { title: 'Kiểm tra giữ tham chiếu', category: 'chia-se', content: 'Kiểm tra kho thử nghiệm chưa cấu hình.', mediaIds: [cloudMediaId] },
  });
  assert(cloudPost.status === 201, 'post with unavailable provider fixture failed');
  assert((await req(`/api/community/posts/${cloudPost.json.post.id}`, { method: 'DELETE', cookie: newCookie })).status === 200,
    'post deletion should succeed while provider cleanup is pending');
  assert((await req(`/api/media/${cloudMediaId}`, { cookie: newCookie })).status === 404,
    'retained media for a deleted post must be private even to the former author');
  assert((await req(`/api/media/${cloudMediaId}`, { method: 'DELETE', cookie: newCookie })).status === 503,
    'provider failure must leave metadata available for cleanup retry');
  execSync(`npx wrangler d1 execute langson-connect-preview --local --command "DELETE FROM media_objects WHERE id = '${cloudMediaId}';"`,
    { stdio: 'pipe' });
  console.log('PASS [4/5] Post deletion removes R2 media and retains inaccessible metadata for failed provider cleanup');

  // 5. SEC-03: Built dist/_headers includes CSP, X-Frame-Options, nosniff, Permissions-Policy
  const headersPath = path.join(process.cwd(), 'dist', '_headers');
  assert(fs.existsSync(headersPath), 'dist/_headers missing from build output');
  const headersContent = fs.readFileSync(headersPath, 'utf8');
  assert(
    headersContent.includes('Content-Security-Policy:') &&
      headersContent.includes('X-Frame-Options: DENY') &&
      headersContent.includes('X-Content-Type-Options: nosniff') &&
      headersContent.includes('Permissions-Policy:'),
    'dist/_headers missing required security headers',
  );
  console.log('PASS [5/5] SEC-03: dist/_headers contains CSP, X-Frame-Options, nosniff, and Permissions-Policy');

  console.log('\nALL 5/5 PHASE 07 SECURITY & WEATHER TESTS PASSED.');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
