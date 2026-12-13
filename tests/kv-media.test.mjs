import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === './media' && context.parentURL?.endsWith('/functions/_lib/mediaStorage.ts')) {
      return next('./media.ts', context);
    }
    return next(specifier, context);
  },
});
const { KVMediaProvider, resolveMediaStorage } = await import('../functions/_lib/mediaStorage.ts');
hooks.deregister();

const BASE = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:8788';
const ORIGIN = new URL(BASE).origin;

const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

function makeMemoryKv() {
  const store = new Map();
  return {
    async put(key, value) {
      store.set(key, value instanceof ArrayBuffer ? value.slice(0) : value);
    },
    async get(key) {
      return store.get(key) ?? null;
    },
    async delete(key) {
      store.delete(key);
    },
  };
}

async function req(path, { method = 'GET', body, cookie, form, headers: extraHeaders } = {}) {
  const headers = new Headers(extraHeaders || {});
  if (method !== 'GET' && method !== 'HEAD') headers.set('Origin', ORIGIN);
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  if (cookie) headers.set('Cookie', cookie);
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  const buf = Buffer.from(await res.arrayBuffer());
  let json = null;
  try {
    json = JSON.parse(buf.toString('utf8'));
  } catch {
    // binary response
  }
  return { status: res.status, headers: res.headers, json, buf };
}

function getCookie(headers) {
  const sc = headers.get('set-cookie') ?? '';
  const m = sc.match(/ls_session=([^;]+)/);
  return m ? `ls_session=${m[1]}` : '';
}

async function register(prefix, tail) {
  const username = `${prefix}_${tail}`;
  const phone = `09${tail.padStart(8, '0').slice(0, 8)}`;
  const r = await req('/api/auth/register', {
    method: 'POST',
    body: { phone, username, password: 'LangSon2026', displayName: `User ${prefix}` },
  });
  assert.equal(r.status, 201, `register ${username} failed: ${r.status} ${r.buf.toString('utf8')}`);
  return { user: r.json.user, cookie: getCookie(r.headers) };
}

async function uploadBlob(bytes, filename, mime, cookie, purpose) {
  const form = new FormData();
  form.append('file', new Blob([bytes], { type: mime }), filename);
  if (purpose) form.append('purpose', purpose);
  return req('/api/media/upload', { method: 'POST', form, cookie });
}

// --- UNIT TESTS FOR KVMediaProvider ---

test('KVMediaProvider unit: upload, 200 GET, Range 206 (bounded/open/suffix), Range 416, and delete', async () => {
  const kv = makeMemoryKv();
  const provider = new KVMediaProvider(kv);
  assert.equal(provider.name, 'kv');
  assert.equal(provider.isConfigured(), true);

  const payload = new Uint8Array(1000);
  for (let i = 0; i < payload.length; i++) payload[i] = i % 251;

  const { storageKey } = await provider.upload({
    key: 'uploads/u1/m1.mp4',
    bytes: payload,
    mimeType: 'video/mp4',
    mediaKind: 'video',
    ownerId: 'u1',
    mediaId: 'm1',
  });
  assert.equal(storageKey, 'kv:uploads/u1/m1.mp4');

  const full = await provider.get(storageKey, { mimeType: 'video/mp4', mediaKind: 'video' });
  assert.equal(full.status, 200);
  assert.equal(full.acceptRanges, 'bytes');
  assert.equal(full.contentLength, 1000);
  assert.deepEqual(new Uint8Array(full.body), payload);

  const bounded = await provider.get(storageKey, { mimeType: 'video/mp4', mediaKind: 'video', rangeHeader: 'bytes=100-199' });
  assert.equal(bounded.status, 206);
  assert.equal(bounded.contentRange, 'bytes 100-199/1000');
  assert.equal(bounded.contentLength, 100);
  assert.deepEqual(new Uint8Array(bounded.body), payload.subarray(100, 200));

  const openEnd = await provider.get(storageKey, { mimeType: 'video/mp4', mediaKind: 'video', rangeHeader: 'bytes=900-' });
  assert.equal(openEnd.status, 206);
  assert.equal(openEnd.contentRange, 'bytes 900-999/1000');
  assert.deepEqual(new Uint8Array(openEnd.body), payload.subarray(900));

  const suffix = await provider.get(storageKey, { mimeType: 'video/mp4', mediaKind: 'video', rangeHeader: 'bytes=-50' });
  assert.equal(suffix.status, 206);
  assert.equal(suffix.contentRange, 'bytes 950-999/1000');
  assert.deepEqual(new Uint8Array(suffix.body), payload.subarray(950));

  const invalid = await provider.get(storageKey, { mimeType: 'video/mp4', mediaKind: 'video', rangeHeader: 'bytes=1000-' });
  assert.equal(invalid.status, 416);
  assert.equal(invalid.contentRange, 'bytes */1000');

  const multi = await provider.get(storageKey, { mimeType: 'video/mp4', mediaKind: 'video', rangeHeader: 'bytes=0-10,20-30' });
  assert.equal(multi.status, 416);

  await provider.delete(storageKey);
  assert.equal(await provider.get(storageKey, { mimeType: 'video/mp4', mediaKind: 'video' }), null);
});

test('resolveMediaStorage routes MEDIA_PROVIDER=kv and kv: keys to KVMediaProvider', () => {
  const kv = makeMemoryKv();
  const provider = resolveMediaStorage({ MEDIA_PROVIDER: 'kv', MEDIA_KV: kv, ASSETS: {} });
  assert.equal(provider.name, 'kv');
  const byKey = resolveMediaStorage({ MEDIA_PROVIDER: 'cloudinary', MEDIA_KV: kv, ASSETS: {} }, 'kv:uploads/a/b.jpg');
  assert.equal(byKey.name, 'kv');
});

// --- LIVE WRANGLER LOCAL KV E2E TESTS ---

test('Wrangler local MEDIA_KV E2E: capabilities, 150KB/500KB/5MB caps, HEAD/206/416, eventual consistency, and dashboard', async () => {
  execSync('npx wrangler d1 execute langson-connect-preview --local --command "DELETE FROM auth_rate_limits;"', {
    stdio: 'pipe',
  });

  const cap = await req('/api/media/capabilities');
  assert.equal(cap.status, 200);
  assert.equal(cap.json?.uploadEnabled, true, 'KV upload capability must be enabled');

  const ts = String(Date.now()).slice(-6);
  const member = await register('kvu', '71' + ts);
  const mod = await register('kvm', '72' + ts);
  execSync(
    `npx wrangler d1 execute langson-connect-preview --local --command "UPDATE users SET role = 'moderator' WHERE id = '${mod.user.id}';"`,
    { stdio: 'pipe' },
  );

  // Avatar cap: 150 KB max
  const overAvatar = new Uint8Array(160 * 1024);
  overAvatar.set(PNG_BYTES, 0);
  const avReject = await uploadBlob(overAvatar, 'big-avatar.png', 'image/png', member.cookie, 'avatar');
  assert.equal(avReject.status, 413);
  assert.equal(avReject.json?.error?.code, 'AVATAR_TOO_LARGE');

  // Image cap: 500 KB max
  const overImage = new Uint8Array(520 * 1024);
  overImage.set(PNG_BYTES, 0);
  const imgReject = await uploadBlob(overImage, 'big-photo.png', 'image/png', member.cookie);
  assert.equal(imgReject.status, 413);
  assert.equal(imgReject.json?.error?.code, 'IMAGE_TOO_LARGE');

  // Video cap: <= 5 MB MP4 (carp.mp4 = 4.38 MB) succeeds; > 5 MB (goat.mp4 = 6.73 MB) rejected
  const carpBytes = readFileSync(new URL('../public/assets/videos/livelihood/carp.mp4', import.meta.url));
  const goatBytes = readFileSync(new URL('../public/assets/videos/livelihood/goat.mp4', import.meta.url));
  const vidReject = await uploadBlob(goatBytes, 'goat.mp4', 'video/mp4', member.cookie);
  assert.equal(vidReject.status, 413);
  assert.ok(['FILE_TOO_LARGE', 'REQUEST_TOO_LARGE'].includes(vidReject.json?.error?.code));

  const vidUp = await uploadBlob(carpBytes, 'carp.mp4', 'video/mp4', member.cookie);
  assert.equal(vidUp.status, 201, `carp.mp4 KV upload failed: ${vidUp.status} ${vidUp.buf.toString('utf8')}`);
  const vidId = vidUp.json.media.id;
  const vidUrl = `/api/media/${vidId}`;

  // Attach to post & approve so guest can stream Range 206
  const post = await req('/api/community/posts', {
    method: 'POST',
    cookie: member.cookie,
    body: {
      title: 'Video kiểm thử KV Range',
      category: 'chia-se',
      content: 'Kiểm thử phát và tua video cộng đồng trên Cloudflare Workers KV.',
      mediaIds: [vidId],
    },
  });
  assert.equal(post.status, 201);
  assert.equal((await req(vidUrl)).status, 404, 'pending KV video must be hidden from guest');

  const approved = await req('/api/admin/moderation', {
    method: 'POST',
    cookie: mod.cookie,
    body: { targetType: 'post', targetId: post.json.post.id, decision: 'approved' },
  });
  assert.equal(approved.status, 200);

  // HEAD
  const head = await req(vidUrl, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('accept-ranges'), 'bytes');
  assert.equal(head.headers.get('content-length'), String(carpBytes.length));
  assert.equal(head.buf.length, 0);

  // Range 206 (bounded, open-ended, suffix) — byte-exact match
  const size = carpBytes.length;
  for (const [header, start, end] of [
    ['bytes=1024-2047', 1024, 2047],
    [`bytes=${size - 512}-`, size - 512, size - 1],
    ['bytes=-256', size - 256, size - 1],
  ]) {
    const r = await req(vidUrl, { headers: { Range: header } });
    assert.equal(r.status, 206, `Range ${header} expected 206, got ${r.status}`);
    assert.equal(r.headers.get('accept-ranges'), 'bytes');
    assert.equal(r.headers.get('content-range'), `bytes ${start}-${end}/${size}`);
    assert.equal(r.headers.get('content-length'), String(end - start + 1));
    assert.deepEqual(r.buf, carpBytes.subarray(start, end + 1));
  }

  // Range 416 (out-of-bounds & multi-range)
  const r416 = await req(vidUrl, { headers: { Range: `bytes=${size}-` } });
  assert.equal(r416.status, 416);
  assert.equal(r416.headers.get('content-range'), `bytes */${size}`);
  const rMulti = await req(vidUrl, { headers: { Range: 'bytes=0-10,20-30' } });
  assert.equal(rMulti.status, 416);

  // KV eventual consistency: fresh kv: row missing from KV returns 503 MEDIA_SYNCING with Retry-After
  const syncId = `kv-sync-${ts}`;
  const nowIso = new Date().toISOString();
  execSync(
    `npx wrangler d1 execute langson-connect-preview --local --command "INSERT INTO media_objects (id, owner_id, r2_key, mime_type, media_kind, size_bytes, target_type, target_id, moderation_status, created_at, updated_at) VALUES ('${syncId}', '${member.user.id}', 'kv:uploads/${member.user.id}/${syncId}.png', 'image/png', 'image', 16, 'unattached', NULL, 'approved', '${nowIso}', '${nowIso}');"`,
    { stdio: 'pipe' },
  );
  const syncing = await req(`/api/media/${syncId}`);
  assert.equal(syncing.status, 503, `fresh missing KV object must return 503 MEDIA_SYNCING, got ${syncing.status}`);
  assert.equal(syncing.json?.error?.code, 'MEDIA_SYNCING');
  assert.equal(syncing.headers.get('retry-after'), '2');

  // Backdate > 60s -> returns 404 MEDIA_OBJECT_MISSING
  execSync(
    `npx wrangler d1 execute langson-connect-preview --local --command "UPDATE media_objects SET created_at = '2020-01-01T00:00:00.000Z' WHERE id = '${syncId}';"`,
    { stdio: 'pipe' },
  );
  const missing = await req(`/api/media/${syncId}`);
  assert.equal(missing.status, 404);
  assert.equal(missing.json?.error?.code, 'MEDIA_OBJECT_MISSING');
  execSync(
    `npx wrangler d1 execute langson-connect-preview --local --command "DELETE FROM media_objects WHERE id = '${syncId}';"`,
    { stdio: 'pipe' },
  );

  // Dashboard reports mediaProvider = kv
  const dash = await req('/api/admin/dashboard', { cookie: mod.cookie });
  assert.equal(dash.status, 200);
  assert.equal(dash.json?.stats?.mediaProvider, 'kv');
  assert.equal(dash.json?.stats?.mediaConfigured, true);

  // Delete post -> cleans up KV video
  const delPost = await req(`/api/community/posts/${post.json.post.id}`, { method: 'DELETE', cookie: member.cookie });
  assert.equal(delPost.status, 200);
  assert.equal((await req(vidUrl)).status, 404);
});
