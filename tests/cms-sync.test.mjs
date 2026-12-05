import { execSync } from 'node:child_process';

const BASE = process.env.TEST_BASE_URL || 'http://127.0.0.1:8788';
const ORIGIN = new URL(BASE).origin;
const IS_LOCAL = BASE.includes('127.0.0.1') || BASE.includes('localhost');

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERTION FAILED: ' + msg);
}

async function req(path, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (method !== 'GET') headers['Origin'] = ORIGIN;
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

function getCookie(headers) {
  const sc = headers.get('set-cookie') ?? '';
  const m = sc.match(/ls_session=([^;]+)/);
  return m ? `ls_session=${m[1]}` : '';
}

async function run() {
  if (IS_LOCAL) {
    execSync('npx wrangler d1 execute langson-connect-preview --local --command "DELETE FROM auth_rate_limits;"', {
      stdio: 'pipe',
    });
  }

  const ts = String(Date.now()).slice(-6);
  const username = `cmsadm_${ts}`;
  const phone = `0955${ts}`;
  const reg = await req('/api/auth/register', {
    method: 'POST',
    body: { phone, username, password: 'LangSon2026', displayName: 'CMS Admin Test' },
  });
  assert(reg.status === 201, `register failed: ${reg.status} ${reg.text}`);
  const cookie = getCookie(reg.headers);
  const userId = reg.json.user.id;

  if (IS_LOCAL) {
    execSync(
      `npx wrangler d1 execute langson-connect-preview --local --command "UPDATE users SET role = 'admin' WHERE id = '${userId}';"`,
      { stdio: 'pipe' },
    );
  }

  // 1. Draft item must NOT appear in public /api/content
  const draftId = `draft-place-${ts}`;
  const cDraft = await req('/api/admin/content/explore', {
    method: 'POST',
    cookie,
    body: { id: draftId, category: 'places', title: 'Bản nháp ẩn', status: 'draft' },
  });
  assert(cDraft.status === 201, `create draft failed: ${cDraft.text}`);
  let pub = await req('/api/content');
  assert(pub.status === 200 && !pub.json.explore.some(i => i.id === draftId), 'draft item leaked to /api/content!');
  await req(`/api/admin/content/explore?id=${draftId}`, { method: 'DELETE', cookie });
  console.log('PASS [1/5] Draft CMS items are hidden from public /api/content');

  // 2. Explore place: Add -> Edit -> Delete synced to /api/content
  const placeId = `chua-tien-${ts}`;
  assert(
    (
      await req('/api/admin/content/explore', {
        method: 'POST',
        cookie,
        body: {
          id: placeId,
          category: 'places',
          title: 'Chùa Tiên Test',
          subtitle: 'Di tích lịch sử',
          summary: 'Mô tả ban đầu',
          area: 'TP. Lạng Sơn',
          image: '/assets/tam-thanh.jpg',
        },
      })
    ).status === 201,
    'create place failed',
  );
  pub = await req('/api/content');
  let found = pub.json.explore.find(i => i.id === placeId);
  assert(found && found.title === 'Chùa Tiên Test' && found.area === 'TP. Lạng Sơn', 'new place not in /api/content');

  assert(
    (
      await req('/api/admin/content/explore', {
        method: 'PATCH',
        cookie,
        body: { id: placeId, title: 'Chùa Tiên Đã Cập Nhật', summary: 'Mô tả mới' },
      })
    ).status === 200,
    'edit place failed',
  );
  pub = await req('/api/content');
  found = pub.json.explore.find(i => i.id === placeId);
  assert(found && found.title === 'Chùa Tiên Đã Cập Nhật', 'edited place not reflected in /api/content');

  assert((await req(`/api/admin/content/explore?id=${placeId}`, { method: 'DELETE', cookie })).status === 200, 'delete place failed');
  pub = await req('/api/content');
  assert(!pub.json.explore.some(i => i.id === placeId), 'deleted place still in /api/content');
  console.log('PASS [2/5] Explore Place Add -> Edit -> Delete reflected live in /api/content');

  // 3. Lesson: Add -> Edit -> Delete synced to /api/content
  const lessonId = `lesson-test-${ts}`;
  assert(
    (
      await req('/api/admin/content/lessons', {
        method: 'POST',
        cookie,
        body: { id: lessonId, cat: 'ai', name: 'Bài học AI thử nghiệm', desc: 'Mô tả bài học', steps: [] },
      })
    ).status === 201,
    'create lesson failed',
  );
  pub = await req('/api/content');
  assert(pub.json.lessons.some(l => l.id === lessonId && l.name === 'Bài học AI thử nghiệm'), 'new lesson missing');

  assert(
    (
      await req('/api/admin/content/lessons', {
        method: 'PATCH',
        cookie,
        body: { id: lessonId, name: 'Bài học AI đã sửa' },
      })
    ).status === 200,
    'edit lesson failed',
  );
  pub = await req('/api/content');
  assert(pub.json.lessons.some(l => l.id === lessonId && l.name === 'Bài học AI đã sửa'), 'edited lesson not reflected');

  assert((await req(`/api/admin/content/lessons?id=${lessonId}`, { method: 'DELETE', cookie })).status === 200, 'delete lesson failed');
  pub = await req('/api/content');
  assert(!pub.json.lessons.some(l => l.id === lessonId), 'deleted lesson still in /api/content');
  console.log('PASS [3/5] Digital Lesson Add -> Edit -> Delete reflected live in /api/content');

  // 4. Dictionary word: Add -> Edit -> Delete synced to /api/content
  const wCreate = await req('/api/admin/content/dictionary', {
    method: 'POST',
    cookie,
    body: { language: 'Nùng', term: `slin_${ts}`, meaning: 'Nghĩa ban đầu', example: 'Ví dụ', source: 'Nhóm' },
  });
  assert(wCreate.status === 201 && wCreate.json?.id, 'create word failed');
  const wordId = wCreate.json.id;
  pub = await req('/api/content');
  assert(pub.json.dictionary.some(w => w.id === wordId && w.meaning === 'Nghĩa ban đầu'), 'new word missing');

  assert(
    (
      await req('/api/admin/content/dictionary', {
        method: 'PATCH',
        cookie,
        body: { id: wordId, meaning: 'Nghĩa đã cập nhật', verified: true },
      })
    ).status === 200,
    'edit word failed',
  );
  pub = await req('/api/content');
  assert(
    pub.json.dictionary.some(w => w.id === wordId && w.meaning === 'Nghĩa đã cập nhật' && w.verified === true),
    'edited word not reflected',
  );

  assert((await req(`/api/admin/content/dictionary?id=${wordId}`, { method: 'DELETE', cookie })).status === 200, 'delete word failed');
  pub = await req('/api/content');
  assert(!pub.json.dictionary.some(w => w.id === wordId), 'deleted word still in /api/content');
  console.log('PASS [4/5] Dictionary word Add -> Edit -> Delete reflected live in /api/content');

  // 5. Public /api/content does not expose internal metadata or PII
  const rawPub = JSON.stringify(pub.json);
  assert(!rawPub.includes('updated_by') && !rawPub.includes('password_hash') && !rawPub.includes(phone), 'internal fields leaked');
  console.log('PASS [5/5] Public /api/content exposes no internal metadata or PII');

  console.log('\nALL 5/5 CMS SYNCHRONIZATION TESTS PASSED.');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
