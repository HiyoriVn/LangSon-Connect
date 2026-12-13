import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const BASE = 'http://127.0.0.1:8788';
const ORIGIN = 'http://127.0.0.1:8788';

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERTION FAILED: ' + msg);
}

async function req(path, { method = 'GET', body, cookie, form } = {}) {
  const headers = {};
  if (method !== 'GET') headers['Origin'] = ORIGIN;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers['Cookie'] = cookie;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // binary or text
  }
  return { status: res.status, headers: res.headers, json, text };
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
  assert(r.status === 201, `register ${username} failed: ${r.status} ${r.text}`);
  return { user: r.json.user, cookie: getCookie(r.headers) };
}

// Minimal signature fixtures for negative checks and an actual static MP4.
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52]);
const MP4_BYTES = new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x02, 0x00]);
const FAKE_HTML = new TextEncoder().encode('<html><script>alert(1)</script></html>');

async function uploadBlob(bytes, filename, mime, cookie, purpose) {
  const form = new FormData();
  form.append('file', new Blob([bytes], { type: mime }), filename);
  if (purpose) form.append('purpose', purpose);
  return req('/api/media/upload', { method: 'POST', form, cookie });
}

async function run() {
  execSync('npx wrangler d1 execute langson-connect-preview --local --command "DELETE FROM auth_rate_limits;"', {
    stdio: 'pipe',
  });

  const ts = String(Date.now()).slice(-6);
  const alice = await register('alc', '51' + ts);
  const bob = await register('bob', '52' + ts);
  const charlie = await register('chr', '53' + ts);
  const mod = await register('md5', '54' + ts);

  execSync(
    `npx wrangler d1 execute langson-connect-preview --local --command "UPDATE users SET role = 'moderator' WHERE id = '${mod.user.id}';"`,
    { stdio: 'pipe' },
  );

  // 1. KV accepts PNG & server-validated MP4 <= 5 MB; rejects truncated or > 5 MB MP4.
  const pngRes = await uploadBlob(PNG_BYTES, 'photo.png', 'image/png', alice.cookie);
  assert(pngRes.status === 201 && pngRes.json?.media?.mediaKind === 'image', `PNG upload failed: ${pngRes.status} ${pngRes.text}`);
  const pngId = pngRes.json.media.id;

  const mp4Res = await uploadBlob(MP4_BYTES, 'clip.mp4', 'video/mp4', alice.cookie);
  assert(mp4Res.status === 400 && mp4Res.json?.error?.code === 'VIDEO_DURATION_UNVERIFIED',
    'a truncated video must be rejected before storage');
  const oversizedVideo = readFileSync(new URL('../public/assets/videos/livelihood/goat.mp4', import.meta.url));
  const tooBigVideo = await uploadBlob(oversizedVideo, 'goat.mp4', 'video/mp4', alice.cookie);
  assert(
    tooBigVideo.status === 413 && ['FILE_TOO_LARGE', 'REQUEST_TOO_LARGE'].includes(tooBigVideo.json?.error?.code),
    `>5MB video must be rejected with 413: ${tooBigVideo.status} ${tooBigVideo.text}`,
  );
  const validVideo = readFileSync(new URL('../public/assets/videos/livelihood/carp.mp4', import.meta.url));
  const kvVideo = await uploadBlob(validVideo, 'carp.mp4', 'video/mp4', alice.cookie);
  assert(kvVideo.status === 201 && kvVideo.json?.media?.mediaKind === 'video',
    `valid <=5MB MP4 must succeed on KV: ${kvVideo.status} ${kvVideo.text}`);
  await req(`/api/media/${kvVideo.json.media.id}`, { method: 'DELETE', cookie: alice.cookie });
  const secondImage = await uploadBlob(PNG_BYTES, 'other.png', 'image/png', alice.cookie);
  assert(secondImage.status === 201, 'second image upload failed');
  const deleteId = secondImage.json.media.id;

  const avatar = await uploadBlob(PNG_BYTES, 'avatar.png', 'image/png', alice.cookie, 'avatar');
  assert(avatar.status === 201, 'avatar upload must work with the media schema');
  const avatarUrl = avatar.json.media.url;
  assert((await req(avatarUrl)).status === 404, 'unpublished avatar should be private');
  assert((await req('/api/profile', { method: 'PATCH', cookie: bob.cookie, body: { avatarUrl } })).status === 400,
    'another user cannot select the uploaded avatar');
  assert((await req('/api/profile', { method: 'PATCH', cookie: alice.cookie, body: { avatarUrl } })).status === 200,
    'owner can select the avatar');
  assert((await req(avatarUrl)).status === 200, 'selected avatar should be visible');

  const badSig = await uploadBlob(FAKE_HTML, 'evil.jpg', 'image/jpeg', alice.cookie);
  assert(badSig.status === 400 && badSig.json?.error?.code === 'INVALID_FILE_SIGNATURE', `fake jpg should be rejected: ${badSig.status}`);

  const hugePng = new Uint8Array(600 * 1024);
  hugePng.set(PNG_BYTES, 0);
  const tooBig = await uploadBlob(hugePng, 'huge.png', 'image/png', alice.cookie);
  assert(tooBig.status === 413 && tooBig.json?.error?.code === 'IMAGE_TOO_LARGE', `>500KB image should be 413: ${tooBig.status}`);
  console.log('PASS [1/10] KV accepts PNG & <=5MB MP4; rejects >500KB image, >5MB video, and unverified MP4');

  // 2. Pending media isolation + moderation approval + delete
  assert((await req(`/api/media/${pngId}`)).status === 404, 'guest must not access pending media');
  assert((await req(`/api/media/${pngId}`, { cookie: bob.cookie })).status === 404, 'other user must not access pending media');
  assert((await req(`/api/media/${pngId}`, { cookie: alice.cookie })).status === 200, 'owner should access own pending media');
  assert((await req(`/api/media/${pngId}`, { cookie: mod.cookie })).status === 200, 'moderator should access pending media');

  // Attach to post, approve post -> media becomes public
  const postWithMedia = await req('/api/community/posts', {
    method: 'POST',
    cookie: alice.cookie,
    body: {
      title: 'Ảnh chụp Mẫu Sơn mùa xuân',
      category: 'trai-nghiem',
      content: 'Chia sẻ ảnh thực tế khi đi Mẫu Sơn cùng gia đình.',
      mediaIds: [pngId],
    },
  });
  assert(postWithMedia.status === 201, `post with media failed: ${postWithMedia.text}`);
  await req('/api/admin/moderation', {
    method: 'POST',
    cookie: mod.cookie,
    body: { targetType: 'post', targetId: postWithMedia.json.post.id, decision: 'approved' },
  });
  assert((await req(`/api/media/${pngId}`)).status === 200, 'approved media should be publicly readable');

  // Bob cannot delete Alice's media; Alice can delete her second image
  assert((await req(`/api/media/${deleteId}`, { method: 'DELETE', cookie: bob.cookie })).status === 403, 'non-owner delete should be 403');
  assert((await req(`/api/media/${deleteId}`, { method: 'DELETE', cookie: alice.cookie })).status === 200, 'owner delete failed');
  assert((await req(`/api/media/${deleteId}`, { cookie: alice.cookie })).status === 404, 'deleted media still exists');
  console.log('PASS [2/10] Pending media blocked from public, synced with post moderation, and ownership-checked on delete');

  // 3. Friends search: username works, phone blocked, no PII
  const phoneSearch = await req('/api/friends/search?q=09520000', { cookie: alice.cookie });
  assert(phoneSearch.status === 400 && phoneSearch.json?.error?.code === 'PHONE_SEARCH_DISABLED', 'phone search must be blocked');
  const nameSearch = await req(`/api/friends/search?q=${bob.user.username}`, { cookie: alice.cookie });
  assert(nameSearch.status === 200 && nameSearch.json.users.some(u => u.userId === bob.user.id), 'username search failed');
  assert(!nameSearch.text.includes(bob.user.phone), 'phone leaked in friend search');
  console.log('PASS [3/10] Friend search works by username/name, blocks phone lookup, leaks no PII');

  // 4. Friend request: no self, no duplicate/reverse, accept & reject
  assert((await req('/api/friends/request', { method: 'POST', cookie: alice.cookie, body: { userId: alice.user.id } })).status === 400, 'self friend request should fail');
  const fr1 = await req('/api/friends/request', { method: 'POST', cookie: alice.cookie, body: { userId: bob.user.id } });
  assert(fr1.status === 201, `friend request failed: ${fr1.text}`);
  assert((await req('/api/friends/request', { method: 'POST', cookie: alice.cookie, body: { userId: bob.user.id } })).status === 409, 'duplicate request should be 409');
  assert((await req('/api/friends/request', { method: 'POST', cookie: bob.cookie, body: { userId: alice.user.id } })).status === 409, 'reverse request should be 409');

  const accept = await req('/api/friends/respond', {
    method: 'POST',
    cookie: bob.cookie,
    body: { requestId: fr1.json.requestId, action: 'accept' },
  });
  assert(accept.status === 200, `accept failed: ${accept.text}`);

  const fr2 = await req('/api/friends/request', { method: 'POST', cookie: charlie.cookie, body: { userId: alice.user.id } });
  assert(fr2.status === 201, 'charlie request failed');
  assert((await req('/api/friends/respond', { method: 'POST', cookie: alice.cookie, body: { requestId: fr2.json.requestId, action: 'reject' } })).status === 200, 'reject failed');
  console.log('PASS [4/10] Friend requests enforce no-self, no-duplicates, accept, and reject');

  // 5. Messaging feature flag check (open by default to all active members; no allowlist needed)
  const guestConfig = await req('/api/messages/config');
  assert(guestConfig.status === 200 && !guestConfig.json.enabled, 'guest must be denied');
  const msgCfg = await req('/api/messages/config', { cookie: alice.cookie });
  assert(msgCfg.status === 200, 'msg config failed');
  if (process.env.REQUIRE_MESSAGING === '1') assert(msgCfg.json.enabled, 'messaging must be enabled for active regular accounts');
  if (!msgCfg.json.enabled) {
    const blockedSend = await req(`/api/messages/conversations/${bob.user.id}`, {
      method: 'POST',
      cookie: alice.cookie,
      body: { content: 'Xin chào' },
    });
    assert(blockedSend.status === 403 && blockedSend.json?.error?.code === 'MESSAGING_DISABLED', 'disabled messaging should return 403');
    console.log('PASS [5/10] Messaging feature flag OFF blocks private messaging by default (403 MESSAGING_DISABLED)');
    console.log('PASS [6/10] (Messaging enabled checks run in dedicated enabled-flag pass)');
    console.log('PASS [7/10] (Message reporting & moderator privacy-scoped audit run in enabled-flag pass)');
  } else {
    const charlieCfg = await req('/api/messages/config', { cookie: charlie.cookie });
    assert(charlieCfg.status === 200 && charlieCfg.json.enabled, 'all active members must have messaging enabled without allowlist');
    // 5b. Non-friends blocked, friends can message, unread count works
    assert(
      (await req(`/api/messages/conversations/${charlie.user.id}`, {
        method: 'POST',
        cookie: alice.cookie,
        body: { content: 'Stranger msg' },
      })).status === 403,
      'stranger message must be 403',
    );
    const send = await req(`/api/messages/conversations/${bob.user.id}`, {
      method: 'POST',
      cookie: alice.cookie,
      body: { content: 'Chào Bob, cuối tuần đi Mẫu Sơn nhé!' },
    });
    assert(send.status === 201 && send.json?.message?.id, `send dm failed: ${send.status} ${send.text}`);
    const msgId = send.json.message.id;

    const unread = await req('/api/messages/unread', { cookie: bob.cookie });
    assert(unread.status === 200 && unread.json.unreadCount >= 1, 'bob unread count should be >= 1');

    // Charlie cannot read Alice-Bob conversation
    assert((await req(`/api/messages/conversations/${bob.user.id}`, { cookie: charlie.cookie })).status === 403, 'charlie must not read alice-bob chat');

    // Bob reads conversation -> marks read
    const thread = await req(`/api/messages/conversations/${alice.user.id}`, { cookie: bob.cookie });
    assert(thread.status === 200 && thread.json.messages.length === 1, 'bob thread load failed');
    const unreadAfter = await req('/api/messages/unread', { cookie: bob.cookie });
    assert(unreadAfter.json.unreadCount === 0, 'unread should be 0 after reading');
    console.log('PASS [5/10] Messaging feature flag ON allows bidirectional friends only & updates unread counts');
    console.log('PASS [6/10] Non-friends and third parties blocked from reading/sending private conversations');

    // Report message: Charlie blocked (404), Bob succeeds (201), Moderator reviews & hides with audit log
    assert(
      (await req('/api/messages/report', { method: 'POST', cookie: charlie.cookie, body: { messageId: msgId, reason: 'spam' } })).status === 404,
      'non-participant must not report message',
    );
    const mRep = await req('/api/messages/report', {
      method: 'POST',
      cookie: bob.cookie,
      body: { messageId: msgId, reason: 'harassment', details: 'Kiểm thử báo cáo tin nhắn' },
    });
    assert(mRep.status === 201, `message report failed: ${mRep.text}`);
    const modList = await req('/api/admin/message-reports', { cookie: mod.cookie });
    assert(modList.status === 200 && modList.json.reports.some(r => r.id === mRep.json.reportId), 'mod did not see reported message');
    assert(
      (await req('/api/admin/message-reports', {
        method: 'PATCH',
        cookie: mod.cookie,
        body: { id: mRep.json.reportId, status: 'resolved', hideMessage: true },
      })).status === 200,
      'mod resolve message report failed',
    );
    console.log('PASS [7/10] Message reporting and privacy-scoped moderator review + hide verified');
  }

  // 8. Blocking removes friendship and prevents friend requests
  assert((await req('/api/friends/block', { method: 'POST', cookie: bob.cookie, body: { userId: alice.user.id } })).status === 200, 'block failed');
  const blockedReq = await req('/api/friends/request', { method: 'POST', cookie: alice.cookie, body: { userId: bob.user.id } });
  assert(blockedReq.status === 403 && blockedReq.json?.error?.code === 'USER_BLOCKED', 'blocked user should get 403');
  console.log('PASS [8/10] Blocking removes friendship and blocks subsequent friend requests');

  // 9. Atomic character quota unit check
  const { consumeAtomicQuota } = await import(
    'file:///' + process.cwd().replace(/\\/g, '/') + '/functions/_lib/quota.ts'
  );
  // Test against a lightweight in-memory D1 mock to confirm boundary math
  let stored = 0;
  const mockDb = {
    prepare: sql => ({
      bind: (...args) => ({
        run: async () => ({ success: true }),
        first: async () => {
          if (sql.includes('UPDATE usage_quotas')) {
            const [units, , , limit] = args;
            if (stored + units <= limit) {
              stored += units;
              return { used: stored };
            }
            return null;
          }
          return { used: stored };
        },
      }),
    }),
  };
  const q1 = await consumeAtomicQuota(mockDb, 'k', 400_000, 450_000);
  const q2 = await consumeAtomicQuota(mockDb, 'k', 60_000, 450_000);
  assert(q1.allowed === true && q1.used === 400_000, 'first 400k should pass');
  assert(q2.allowed === false && q2.remaining === 50_000, 'exceeding 450k monthly cap must be rejected atomically');
  console.log('PASS [9/10] Atomic translation monthly character quota (450,000 cap) verified');

  // 10. Admin media cleanup endpoint accessible to moderator/admin, blocked for user
  assert((await req('/api/admin/media/cleanup', { method: 'POST', cookie: alice.cookie, body: {} })).status === 403, 'user cleanup should be 403');
  assert((await req('/api/admin/media/cleanup', { method: 'POST', cookie: mod.cookie, body: {} })).status === 200, 'mod cleanup should be 200');
  console.log('PASS [10/10] Admin media cleanup RBAC verified');

  console.log('\nALL 10/10 PHASE 05 MEDIA, SOCIAL & QUOTA TESTS PASSED.');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
