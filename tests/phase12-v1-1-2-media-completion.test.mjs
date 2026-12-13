import { execSync } from 'node:child_process';

const BASE = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:8788';
const ORIGIN = BASE;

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
    // binary or html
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

const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

async function uploadPng(cookie) {
  const form = new FormData();
  form.append('file', new Blob([PNG_BYTES], { type: 'image/png' }), 'review-photo.png');
  return req('/api/media/upload', { method: 'POST', form, cookie });
}

async function run() {
  execSync('npx wrangler d1 execute langson-connect-preview --local --command "DELETE FROM auth_rate_limits;"', {
    stdio: 'pipe',
  });

  const ts = String(Date.now()).slice(-6);
  const member = await register('rev', '61' + ts);
  const mod = await register('mod', '62' + ts);

  execSync(
    `npx wrangler d1 execute langson-connect-preview --local --command "UPDATE users SET role = 'moderator' WHERE id = '${mod.user.id}';"`,
    { stdio: 'pipe' },
  );

  // 1. Review media moderation preview + delete cleanup
  const up = await uploadPng(member.cookie);
  assert(up.status === 201 && up.json?.media?.id, `review media upload failed: ${up.status} ${up.text}`);
  const mediaId = up.json.media.id;

  const rev = await req('/api/reviews', {
    method: 'PUT',
    cookie: member.cookie,
    body: {
      itemType: 'places',
      itemId: 'mau-son',
      rating: 5,
      comment: 'Cảnh đẹp và không khí rất trong lành.',
      mediaIds: [mediaId],
    },
  });
  assert(rev.status === 201 && rev.json?.review?.id, `review create failed: ${rev.status} ${rev.text}`);
  const reviewId = rev.json.review.id;

  // Pending review media must be hidden from guest, visible to moderator, and included in moderation queue
  assert((await req(`/api/media/${mediaId}`)).status === 404, 'pending review media must be hidden from guest');
  const queue = await req('/api/admin/moderation?status=pending', { cookie: mod.cookie });
  assert(queue.status === 200 && queue.json?.ok, `moderation queue failed: ${queue.status}`);
  const queuedReview = (queue.json.reviews ?? []).find(r => r.id === reviewId);
  assert(queuedReview && Array.isArray(queuedReview.media) && queuedReview.media.some(m => m.id === mediaId),
    'moderation queue must include attached review media for moderator preview');

  // Approve review -> media becomes public
  const approved = await req('/api/admin/moderation', {
    method: 'POST',
    cookie: mod.cookie,
    body: { targetType: 'review', targetId: reviewId, decision: 'approved' },
  });
  assert(approved.status === 200, `approve review failed: ${approved.status}`);
  assert((await req(`/api/media/${mediaId}`)).status === 200, 'approved review media should be public');

  // Delete review -> attached media must be deleted and inaccessible
  const del = await req(`/api/reviews/${reviewId}`, { method: 'DELETE', cookie: member.cookie });
  assert(del.status === 200, `delete review failed: ${del.status}`);
  assert((await req(`/api/media/${mediaId}`)).status === 404, 'deleted review media must return 404');
  console.log('PASS [1/4] Review media moderation preview, approval sync, and deletion cleanup verified');

  // 2. Admin dashboard exposes media storage & zero-cost bandwidth stats
  const dash = await req('/api/admin/dashboard', { cookie: mod.cookie });
  assert(dash.status === 200 && dash.json?.ok, `dashboard failed: ${dash.status}`);
  assert(typeof dash.json.stats.mediaCount === 'number', 'dashboard missing mediaCount');
  assert(typeof dash.json.stats.mediaBytes === 'number', 'dashboard missing mediaBytes');
  assert(dash.json.stats.mediaGlobalQuotaBytes > 0, 'dashboard missing mediaGlobalQuotaBytes');
  assert(dash.json.stats.mediaMonthlyBandwidthLimitBytes > 0, 'dashboard missing mediaMonthlyBandwidthLimitBytes');
  console.log('PASS [2/4] Admin dashboard exposes zero-cost media storage and bandwidth telemetry');

  // 3. Admin cleanup releases stale upload reservations
  const staleId = 'stale-res-' + ts;
  execSync(
    `npx wrangler d1 execute langson-connect-preview --local --command "INSERT INTO media_upload_reservations (id, owner_id, size_bytes, created_at) VALUES ('${staleId}', '${member.user.id}', 1024, '2020-01-01T00:00:00.000Z');"`,
    { stdio: 'pipe' },
  );
  const cleanup = await req('/api/admin/media/cleanup', { method: 'POST', cookie: mod.cookie });
  assert(cleanup.status === 200 && cleanup.json?.ok, `cleanup failed: ${cleanup.status}`);
  assert(cleanup.json.releasedReservations >= 1, `expected stale reservation release, got ${cleanup.text}`);
  console.log('PASS [3/4] Admin media cleanup releases stale upload reservations');

  // 4. All 26 restored original images (16 livelihood + 5 NotebookLM + 5 Claude AI) return 200 OK & image/jpeg
  const content = await req('/api/content');
  assert(content.status === 200 && content.json?.ok, `content failed: ${content.status}`);
  const livelihood = content.json.livelihood ?? [];
  assert(livelihood.length === 16, `expected 16 livelihood items, got ${livelihood.length}`);
  for (const item of livelihood) {
    assert(typeof item.image === 'string' && item.image.startsWith('/assets/livelihood/'),
      `expected original /assets/livelihood/ path for ${item.id}, got ${item.image}`);
    const imgRes = await req(item.image);
    assert(imgRes.status === 200, `restored livelihood image failed (${imgRes.status}): ${item.image}`);
    assert((imgRes.headers.get('content-type') ?? '').startsWith('image/jpeg'),
      `unexpected MIME for ${item.image}: ${imgRes.headers.get('content-type')}`);
  }
  const restoredLessonImages = [
    '/assets/lessons/notebooklm-step-2.jpg',
    '/assets/lessons/notebooklm-step-3.jpg',
    '/assets/lessons/notebooklm-step-4.jpg',
    '/assets/lessons/notebooklm-note-step-2.jpg',
    '/assets/lessons/notebooklm-note-step-3.jpg',
    '/assets/lessons/claude-overview.jpg',
    '/assets/lessons/claude-step-2.jpg',
    '/assets/lessons/claude-step-4.jpg',
    '/assets/lessons/claude-step-5.jpg',
    '/assets/lessons/claude-step-6.jpg',
  ];
  for (const imgPath of restoredLessonImages) {
    const imgRes = await req(imgPath);
    assert(imgRes.status === 200, `restored lesson image failed (${imgRes.status}): ${imgPath}`);
    assert((imgRes.headers.get('content-type') ?? '').startsWith('image/jpeg'),
      `unexpected MIME for ${imgPath}: ${imgRes.headers.get('content-type')}`);
  }
  console.log('PASS [4/4] All 26 restored original images (16 livelihood + 5 NotebookLM + 5 Claude AI) return 200 OK (image/jpeg)');

  console.log('\nALL PHASE 12 (V1.1.2 MEDIA & CONTENT COMPLETION) CHECKS PASSED (4/4).');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
