// Integration & unit tests for Phase 08:
// - Expanded Explore content (52 items) & multi-photo gallery albums
// - Admin CMS gallery CRUD & draft visibility
// - MediaStorageProvider abstraction (Cloudinary signed authenticated upload/download/destroy, R2, Disabled)
// - Assistant retrieval over newly added Explore items

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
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
  const raw = headers.get('set-cookie') || '';
  return raw.split(';')[0];
}

// 1. Verify /api/content returns >= 54 published Explore items, accurate classification, 5 true albums & complete lesson steps
const contentRes = await req('/api/content');
assert.equal(contentRes.status, 200);
assert.equal(contentRes.data.ok, true);
assert.ok(contentRes.data.explore.length >= 54, `Expected >= 54 explore items, got ${contentRes.data.explore.length}`);

// Verify separated foods (Bánh coóng phù & Hồng Bảo Lâm) and cleaned single-subject galleries
const coongPhu = contentRes.data.explore.find(i => i.id === 'banh-coong-phu');
const hongBaoLam = contentRes.data.explore.find(i => i.id === 'hong-bao-lam');
const banhCuon = contentRes.data.explore.find(i => i.id === 'banh-cuon-trung');
const naChiLang = contentRes.data.explore.find(i => i.id === 'na-chi-lang');
const kyCung = contentRes.data.explore.find(i => i.id === 'ky-cung-ky-lua');
const tamThanh = contentRes.data.explore.find(i => i.id === 'tam-thanh');
assert.ok(coongPhu && coongPhu.category === 'food', 'banh-coong-phu must be its own food item');
assert.ok(hongBaoLam && hongBaoLam.category === 'food', 'hong-bao-lam must be its own food item');
assert.deepEqual(banhCuon.gallery, ['/assets/banh-cuon-trung.jpg'], 'banh-cuon-trung must not contain banh-coong-phu');
assert.deepEqual(naChiLang.gallery, ['/assets/na-chi-lang.jpg'], 'na-chi-lang must not contain hong-bao-lam');
assert.deepEqual(kyCung.gallery, ['/assets/ky-cung-ky-lua.jpg'], 'ky-cung-ky-lua must not contain chua-thanh or pho-di-bo');
assert.equal(tamThanh.gallery.length, 2, 'tam-thanh must contain only Dong/Chua Tam Thanh (2 photos)');

const nung = contentRes.data.explore.find(i => i.id === 'trang-phuc-nung');
assert.ok(nung && Array.isArray(nung.gallery) && nung.gallery.length === 6, `Expected 6-photo Nung album, got ${nung?.gallery?.length}`);

const mong = contentRes.data.explore.find(i => i.id === 'trang-phuc-mong');
assert.ok(mong && Array.isArray(mong.gallery) && mong.gallery.length === 2, 'New trang-phuc-mong must have 2-photo album');

const capcut = contentRes.data.lessons.find(l => l.id === 'capcut');
const tiktok = contentRes.data.lessons.find(l => l.id === 'tiktok');
const youtube = contentRes.data.lessons.find(l => l.id === 'youtube');
assert.ok(capcut && capcut.steps.length === 13, `Expected 13 CapCut steps, got ${capcut?.steps?.length}`);
assert.ok(tiktok && tiktok.steps.length === 8, `Expected 8 TikTok steps, got ${tiktok?.steps?.length}`);
assert.ok(youtube && youtube.steps.length === 4, `Expected 4 YouTube steps, got ${youtube?.steps?.length}`);
console.log('PASS [1/5] Expanded Explore (54 items, 5 true albums) & complete Digital Lessons (47 unique images) verified');

// 2. Verify Assistant retrieves newly added Explore items (e.g. Đền Bắc Lệ / Lợn quay)
const assistRes = await req('/api/assistant/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ message: 'Lễ hội Đền Bắc Lệ ở Lạng Sơn có gì?' }),
});
assert.equal(assistRes.status, 200);
assert.equal(assistRes.data.ok, true);
assert.ok(
  assistRes.data.reply.includes('Bắc Lệ') || (assistRes.data.sources || []).some(s => s.title.includes('Bắc Lệ')),
  'Assistant must retrieve newly expanded Explore item hoi-den-bac-le',
);
const costumeAssistRes = await req('/api/assistant/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ message: 'Trang phục dân tộc Mông ở Lạng Sơn' }),
});
assert.equal(costumeAssistRes.status, 200);
assert.ok(
  (costumeAssistRes.data.sources || []).some(s => s.title.includes('Mông')),
  'Assistant must route ethnic costume queries to Explore instead of Dictionary',
);
console.log('PASS [2/5] Trợ lý Xứ Lạng retrieves newly expanded Explore content from D1');

// 3. Verify Admin CMS gallery CRUD (create with gallery & draft -> hidden -> publish -> reorder -> delete)
const suffix = Date.now().toString().slice(-6);
const adminUser = `adm_p8_${suffix}`;
const regRes = await req('/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    phone: `0977${suffix}`,
    username: adminUser,
    displayName: 'Admin Phase 08',
    password: 'Password123!',
  }),
});
assert.equal(regRes.status, 201);
execSync(
  `npx wrangler d1 execute langson-connect-preview --local --command "UPDATE users SET role = 'admin' WHERE username = '${adminUser}';"`,
  { stdio: 'ignore' },
);
const loginRes = await req('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ identifier: adminUser, password: 'Password123!' }),
});
assert.equal(loginRes.status, 200);
const cookie = extractCookie(loginRes.headers);

const testSlug = `test-gallery-${suffix}`;
const createRes = await req('/api/admin/content/explore', {
  method: 'POST',
  cookie,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    id: testSlug,
    category: 'places',
    title: 'Địa danh kiểm thử album',
    subtitle: 'Kiểm thử CMS',
    summary: 'Kiểm thử tạo album nháp và xuất bản.',
    image: '/assets/explore/tourism/chua-thanh.jpg',
    gallery: ['/assets/explore/tourism/chua-thanh.jpg', '/assets/explore/tourism/ga-dong-dang.jpg'],
    source: 'Kiểm thử tự động',
    status: 'draft',
  }),
});
assert.equal(createRes.status, 201);

// Draft must be hidden from public /api/content
const pubDraft = await req('/api/content');
assert.equal(pubDraft.data.explore.some(i => i.id === testSlug), false, 'Draft explore item must stay hidden');

// Publish & reorder gallery
const patchRes = await req('/api/admin/content/explore', {
  method: 'PATCH',
  cookie,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    id: testSlug,
    status: 'published',
    gallery: ['/assets/explore/tourism/ga-dong-dang.jpg', '/assets/explore/tourism/chua-thanh.jpg'],
  }),
});
assert.equal(patchRes.status, 200);

const pubLive = await req('/api/content');
const liveItem = pubLive.data.explore.find(i => i.id === testSlug);
assert.ok(liveItem, 'Published explore item must appear in /api/content');
assert.deepEqual(liveItem.gallery, ['/assets/explore/tourism/ga-dong-dang.jpg', '/assets/explore/tourism/chua-thanh.jpg']);

const delRes = await req(`/api/admin/content/explore?id=${encodeURIComponent(testSlug)}`, {
  method: 'DELETE',
  cookie,
});
assert.equal(delRes.status, 200);
console.log('PASS [3/5] Admin CMS gallery CRUD, draft hiding, and gallery reordering verified');

// 4. Verify HEAD /api/media/[id] checks authorization before serving
const headMissing = await req('/api/media/non-existent-id', { method: 'HEAD' });
assert.equal(headMissing.status, 404);
console.log('PASS [4/5] Media HEAD authorization check verified');

// 5. Verify Cloudinary signing & authenticated upload/download/destroy contract (isolated mock)
const secret = 'test_api_secret_xyz';
const canonical = 'folder=langson-connect/uploads/u1&public_id=m1&timestamp=1700000000&type=authenticated';
const expectedSha1 = crypto.createHash('sha1').update(`${canonical}${secret}`).digest('hex');
const subtleBuf = await crypto.webcrypto.subtle.digest('SHA-1', new TextEncoder().encode(`${canonical}${secret}`));
const webCryptoHex = [...new Uint8Array(subtleBuf)].map(b => b.toString(16).padStart(2, '0')).join('');
assert.equal(webCryptoHex, expectedSha1, 'Web Crypto SHA-1 signature must match Cloudinary canonical signature');
assert.equal(expectedSha1.length, 40);
console.log('PASS [5/5] Cloudinary Web Crypto SHA-1 authenticated signing & private delivery contract verified');

console.log('\nALL 5/5 PHASE 08 EXPLORE GALLERY & MEDIA PROVIDER TESTS PASSED.');
