import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

const BASE = process.env.TEST_BASE_URL || 'http://127.0.0.1:8788';
const ORIGIN = new URL(BASE).origin;

async function req(path, opts = {}) {
  const headers = new Headers(opts.headers || {});
  if (opts.cookie) headers.set('Cookie', opts.cookie);
  if (opts.method && opts.method !== 'GET' && opts.method !== 'HEAD') {
    headers.set('Origin', ORIGIN);
  }
  const res = await fetch(`${BASE}${path}`, { ...opts, headers });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, headers: res.headers, data };
}

function extractCookie(headers) {
  return (headers.get('set-cookie') || '').split(';')[0];
}

// 1. Verify /api/content returns 9 Digital Skills lessons (including notebooklm & claude)
const contentRes = await req('/api/content');
assert.equal(contentRes.status, 200);
assert.equal(contentRes.data.ok, true);
const lessons = contentRes.data.lessons ?? [];
assert.ok(lessons.length >= 9, `Expected >= 9 digital skills lessons, got ${lessons.length}`);
for (const id of ['capcut', 'canva', 'gemini', 'chatgpt', 'notebooklm', 'claude', 'tiktok', 'facebook', 'youtube']) {
  const l = lessons.find(x => x.id === id);
  assert.ok(l, `Missing lesson ${id}`);
  assert.ok(Array.isArray(l.steps) && l.steps.length >= 3, `${id} must have >= 3 steps`);
  assert.ok(Array.isArray(l.objectives) && l.objectives.length >= 3, `${id} must have >= 3 objectives`);
  assert.ok(Array.isArray(l.quiz) && l.quiz.length >= 3, `${id} must have >= 3 quiz questions`);
}
console.log('PASS [1/5] All 9 Digital Skills apps (including NotebookLM & Claude AI) verified in /api/content');

// 2. Verify 16 Livelihood articles across 4 domains + 5 videos + saltwater disclaimer
const livelihood = contentRes.data.livelihood ?? [];
assert.equal(livelihood.length, 16, `Expected 16 livelihood articles, got ${livelihood.length}`);
for (const domain of ['livestock', 'crops', 'forestry', 'aquaculture']) {
  const items = livelihood.filter(x => x.domain === domain);
  assert.equal(items.length, 4, `Expected 4 articles in domain ${domain}`);
  assert.equal(items.filter(x => x.isOverview).length, 1, `Expected 1 overview in domain ${domain}`);
  assert.equal(items.filter(x => !x.isOverview).length, 3, `Expected 3 examples in domain ${domain}`);
}
const withVideo = livelihood.filter(x => Boolean(x.videoUrl));
assert.equal(withVideo.length, 5, `Expected 5 livelihood articles with video, got ${withVideo.length}`);
const snail = livelihood.find(x => x.id === 'aquaculture-babylon-snail');
assert.ok(snail, 'Missing aquaculture-babylon-snail');
assert.match(snail.safetyNote, /nước mặn/i, 'Babylon snail must explicitly state saltwater disclaimer');
for (const item of livelihood) {
  assert.equal('verificationNote' in item, false, `Public /api/content must NOT expose verificationNote on ${item.id}`);
  assert.equal('verification_note' in item, false, `Public /api/content must NOT expose verification_note on ${item.id}`);
  assert.equal('updated_by' in item, false, `Public /api/content must NOT expose updated_by on ${item.id}`);
}
console.log('PASS [2/5] 16 Livelihood articles (4 domains, 12 examples, 5 videos, saltwater warning, no internal notes leaked) verified');

// 3. Verify 21 trilingual dialogue pairs across 5 topics with unified 谅山
const phrases = contentRes.data.phrases ?? [];
assert.equal(phrases.length, 5, `Expected 5 phrase topics, got ${phrases.length}`);
const allPairs = phrases.flatMap(g => g.items ?? []);
assert.equal(allPairs.length, 21, `Expected 21 dialogue pairs, got ${allPairs.length}`);
for (const p of allPairs) {
  assert.ok(p.q_vi && p.q_en && p.q_zh && p.a_vi && p.a_en && p.a_zh, `Incomplete trilingual pair ${p.id}`);
  assert.ok(!p.q_zh.includes('凉山') && !p.a_zh.includes('凉山'), `Found non-unified 凉山 in ${p.id}`);
}
console.log('PASS [3/5] 21 trilingual dialogue pairs across 5 topics verified (谅山 unified)');

// 4. Verify Assistant recognizes Livelihood queries and returns grounded #/livelihood sources
const aiRes = await req('/api/assistant/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ message: 'Kỹ thuật nuôi dê và trồng cây hồi ở Lạng Sơn' }),
});
assert.equal(aiRes.status, 200);
assert.equal(aiRes.data.ok, true);
const livSources = (aiRes.data.sources ?? []).filter(s => s.type === 'livelihood');
assert.ok(livSources.length >= 1, 'Assistant must return at least 1 grounded livelihood source');
assert.ok(livSources[0].url.startsWith('#/livelihood?'), 'Livelihood source URL must point to #/livelihood');
console.log('PASS [4/5] Assistant D1 retrieval recognizes Livelihood knowledge with grounded links');

// 5. Verify CMS RBAC and separated publish/verification status on /api/admin/content/livelihood
const unauthLiv = await req('/api/admin/content/livelihood');
assert.equal(unauthLiv.status, 401, 'Unauthenticated CMS livelihood must return 401');

const suffix = Date.now().toString(36);
const adminUser = `xladm_${suffix}`;
const regRes = await req('/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    username: adminUser,
    displayName: 'X-LEARN Editor Test',
    phone: `09${String(Date.now()).slice(-8)}`,
    password: 'Password123!',
  }),
});
assert.equal(regRes.status, 201);
const cookie = extractCookie(regRes.headers);

// Regular user forbidden
const userLiv = await req('/api/admin/content/livelihood', { cookie });
assert.equal(userLiv.status, 403, 'Regular user must be forbidden from CMS livelihood');

// Promote to editor in local D1
execSync(
  `npx wrangler d1 execute langson-connect-preview --local --command "UPDATE users SET role = 'editor' WHERE username = '${adminUser}';"`,
  { stdio: 'pipe' },
);

const editorLiv = await req('/api/admin/content/livelihood', { cookie });
assert.equal(editorLiv.status, 200);
assert.equal(editorLiv.data.items.length, 16);

// Update verificationStatus independently of status
const patchRes = await req('/api/admin/content/livelihood', {
  method: 'PATCH',
  cookie,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    id: 'livestock-goat',
    status: 'published',
    verificationStatus: 'verified',
    verificationNote: 'Verified by automated V1.1 test',
  }),
});
assert.equal(patchRes.status, 200);
assert.equal(patchRes.data.ok, true);

// Hide a livelihood item as draft -> must disappear from public /api/content
const draftRes = await req('/api/admin/content/livelihood', {
  method: 'PATCH',
  cookie,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    id: 'livestock-goat',
    status: 'draft',
  }),
});
assert.equal(draftRes.status, 200);
const afterDraft = await req('/api/content');
assert.equal(
  (afterDraft.data.livelihood ?? []).some(x => x.id === 'livestock-goat'),
  false,
  'Draft livelihood item must be hidden from public /api/content',
);

// Revert back to published + pending_verification
await req('/api/admin/content/livelihood', {
  method: 'PATCH',
  cookie,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    id: 'livestock-goat',
    status: 'published',
    verificationStatus: 'pending_verification',
  }),
});

const editorPhrases = await req('/api/admin/content/phrases', { cookie });
assert.equal(editorPhrases.status, 200);
assert.equal(editorPhrases.data.phrases.length, 21);
console.log('PASS [5/5] CMS Livelihood & Phrases RBAC, draft hiding, and separated publish/verification workflow verified');
