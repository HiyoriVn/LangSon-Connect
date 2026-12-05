import { execSync } from 'node:child_process';

const BASE = 'http://127.0.0.1:8788';
const ORIGIN = 'http://127.0.0.1:8788';

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERTION FAILED: ' + msg);
}

async function req(path, { method = 'GET', body, cookie, origin = ORIGIN } = {}) {
  const headers = {};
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
    // ignore
  }
  return { status: res.status, headers: res.headers, json, text };
}

function getCookie(headers) {
  const sc = headers.get('set-cookie') ?? '';
  const m = sc.match(/ls_session=([^;]+)/);
  return m ? `ls_session=${m[1]}` : '';
}

async function registerUser(prefix, phoneTail) {
  const username = `${prefix}_${phoneTail}`;
  const phone = `09${phoneTail.padStart(8, '0').slice(0, 8)}`;
  const r = await req('/api/auth/register', {
    method: 'POST',
    body: { phone, username, password: 'LangSon2026', displayName: `Test ${prefix}` },
  });
  assert(r.status === 201, `register ${username} failed: ${r.status} ${r.text}`);
  return { user: r.json.user, cookie: getCookie(r.headers) };
}

async function run() {
  // Clear local rate limits before running test suite
  execSync('npx wrangler d1 execute langson-connect-preview --local --command "DELETE FROM auth_rate_limits;"', {
    stdio: 'pipe',
  });

  const ts = String(Date.now()).slice(-6);
  const admin = await registerUser('adm', '11' + ts);
  const mod = await registerUser('mod', '22' + ts);
  const editor = await registerUser('edt', '33' + ts);
  const member = await registerUser('usr', '44' + ts);

  // Promote admin via CLI (no hardcoded admin password in code!)
  execSync(
    `npx wrangler d1 execute langson-connect-preview --local --command "UPDATE users SET role = 'admin' WHERE id = '${admin.user.id}';"`,
    { stdio: 'pipe' },
  );

  // Promote moderator & editor via Admin API
  let r = await req(`/api/admin/users/${mod.user.id}/role`, {
    method: 'PATCH',
    cookie: admin.cookie,
    body: { role: 'moderator' },
  });
  assert(r.status === 200 && r.json?.user?.role === 'moderator', `promote mod failed: ${r.text}`);

  r = await req(`/api/admin/users/${editor.user.id}/role`, {
    method: 'PATCH',
    cookie: admin.cookie,
    body: { role: 'editor' },
  });
  assert(r.status === 200 && r.json?.user?.role === 'editor', `promote editor failed: ${r.text}`);
  console.log('PASS [1/10] Bootstrapped admin via CLI and promoted moderator/editor via API');

  // RBAC matrix
  assert((await req('/api/admin/dashboard', { cookie: member.cookie })).status === 403, 'user dashboard should be 403');
  assert((await req('/api/admin/moderation', { cookie: editor.cookie })).status === 403, 'editor moderation should be 403');
  assert((await req('/api/admin/users', { cookie: mod.cookie })).status === 403, 'mod users should be 403');
  assert((await req('/api/admin/content/explore', { cookie: mod.cookie })).status === 403, 'mod explore should be 403');
  assert((await req('/api/admin/dashboard', { cookie: editor.cookie })).status === 200, 'editor dashboard should be 200');
  assert((await req('/api/admin/moderation', { cookie: mod.cookie })).status === 200, 'mod moderation should be 200');
  assert((await req('/api/admin/users', { cookie: admin.cookie })).status === 200, 'admin users should be 200');
  console.log('PASS [2/10] RBAC matrix enforced across admin, moderator, editor, and user');

  // Member creates post -> pending, hidden from guest, no phone leaked
  r = await req('/api/community/posts', {
    method: 'POST',
    cookie: member.cookie,
    body: {
      title: 'Kinh nghiệm đi Mẫu Sơn mùa đông',
      category: 'trai-nghiem',
      content: 'Nên mang áo ấm và kiểm tra thời tiết trước khi lên đỉnh Mẫu Sơn.',
    },
  });
  assert(r.status === 201 && r.json?.post?.moderationStatus === 'pending', `create post failed: ${r.text}`);
  assert(!('phone' in r.json.post.author), 'phone leaked in post author!');
  const postId = r.json.post.id;

  const guestDetail = await req(`/api/community/posts/${postId}`);
  assert(guestDetail.status === 404, `guest should not see pending post, got ${guestDetail.status}`);

  const guestList = await req('/api/community/posts');
  assert(!guestList.json.posts.some(p => p.id === postId), 'pending post leaked in guest list');
  console.log('PASS [3/10] New member post starts pending, hidden from guests, no PII leaked');

  // IDOR check: editor cannot edit or delete member's post
  const idorEdit = await req(`/api/community/posts/${postId}`, {
    method: 'PATCH',
    cookie: editor.cookie,
    body: { title: 'Hacked title' },
  });
  assert(idorEdit.status === 403, `IDOR edit should be 403, got ${idorEdit.status}`);

  const idorDel = await req(`/api/community/posts/${postId}`, {
    method: 'DELETE',
    cookie: editor.cookie,
  });
  assert(idorDel.status === 403, `IDOR delete should be 403, got ${idorDel.status}`);
  console.log('PASS [4/10] IDOR blocked when non-owner tries to edit or delete another user post');

  // Moderator approves post -> visible to guest + notification sent to author
  r = await req('/api/admin/moderation', {
    method: 'POST',
    cookie: mod.cookie,
    body: { targetType: 'post', targetId: postId, decision: 'approved', note: 'Nội dung phù hợp' },
  });
  assert(r.status === 200 && r.json?.moderationStatus === 'approved', `approve post failed: ${r.text}`);

  const guestDetailAfter = await req(`/api/community/posts/${postId}`);
  assert(guestDetailAfter.status === 200 && guestDetailAfter.json?.post?.id === postId, 'approved post not visible to guest');

  const notifs = await req('/api/notifications', { cookie: member.cookie });
  assert(notifs.status === 200 && notifs.json?.unreadCount >= 1, 'author did not receive moderation notification');
  console.log('PASS [5/10] Moderator approval publishes post and creates author notification');

  // Like & Comment flow
  const like1 = await req(`/api/community/posts/${postId}/like`, { method: 'POST', cookie: editor.cookie, body: {} });
  assert(like1.status === 200 && like1.json?.liked === true && like1.json?.likeCount === 1, 'like failed');
  const like2 = await req(`/api/community/posts/${postId}/like`, { method: 'POST', cookie: editor.cookie, body: {} });
  assert(like2.status === 200 && like2.json?.liked === false && like2.json?.likeCount === 0, 'unlike failed');

  const cmt = await req(`/api/community/posts/${postId}/comments`, {
    method: 'POST',
    cookie: member.cookie,
    body: { content: 'Cảm ơn thông tin rất hữu ích!' },
  });
  assert(cmt.status === 201 && cmt.json?.comment?.moderationStatus === 'pending', `comment failed: ${cmt.text}`);
  await req('/api/admin/moderation', {
    method: 'POST',
    cookie: mod.cookie,
    body: { targetType: 'comment', targetId: cmt.json.comment.id, decision: 'approved' },
  });
  const cmtList = await req(`/api/community/posts/${postId}/comments`);
  assert(cmtList.status === 200 && cmtList.json?.comments?.length === 1, 'approved comment not visible');
  console.log('PASS [6/10] Post likes toggle and moderated comments work end-to-end');

  // Reviews: invalid rating, upsert single review per user, real D1 average
  const badRating = await req('/api/reviews', {
    method: 'PUT',
    cookie: member.cookie,
    body: { itemType: 'places', itemId: 'mau-son', rating: 6 },
  });
  assert(badRating.status === 400, `rating=6 should fail, got ${badRating.status}`);

  // Clean existing mau-son reviews for deterministic average check
  execSync("npx wrangler d1 execute langson-connect-preview --local --command \"DELETE FROM item_reviews WHERE item_type = 'places' AND item_id = 'mau-son';\"", {
    stdio: 'pipe',
  });

  const rev1 = await req('/api/reviews', {
    method: 'PUT',
    cookie: member.cookie,
    body: { itemType: 'places', itemId: 'mau-son', rating: 4, comment: 'Cảnh đẹp và mát.' },
  });
  assert(rev1.status === 201 && rev1.json?.review?.moderationStatus === 'pending', `rev1 failed: ${rev1.text}`);

  const revUpdate = await req('/api/reviews', {
    method: 'PUT',
    cookie: member.cookie,
    body: { itemType: 'places', itemId: 'mau-son', rating: 5, comment: 'Rất đáng trải nghiệm!' },
  });
  assert(revUpdate.status === 200 && revUpdate.json?.updated === true && revUpdate.json?.review?.id === rev1.json.review.id, 'duplicate review should update existing');

  // Approve member's 5-star review + moderator adds 3-star review (auto-approved)
  await req('/api/admin/moderation', {
    method: 'POST',
    cookie: mod.cookie,
    body: { targetType: 'review', targetId: rev1.json.review.id, decision: 'approved' },
  });
  const modRev = await req('/api/reviews', {
    method: 'PUT',
    cookie: mod.cookie,
    body: { itemType: 'places', itemId: 'mau-son', rating: 3, comment: 'Đường đèo hơi sương mù.' },
  });
  assert(modRev.status === 201 && modRev.json?.review?.moderationStatus === 'approved', 'mod review should auto-approve');
  assert(modRev.json?.summary?.reviewCount === 2 && modRev.json?.summary?.averageRating === 4, `expected avg 4 / count 2, got ${JSON.stringify(modRev.json?.summary)}`);
  console.log('PASS [7/10] 1-5 star reviews enforce single upsert per user and calculate real D1 average');

  // Reports & hide target
  const rep1 = await req('/api/reports', {
    method: 'POST',
    cookie: editor.cookie,
    body: { targetType: 'post', targetId: postId, reason: 'spam', details: 'Kiểm thử báo cáo' },
  });
  assert(rep1.status === 201, `report failed: ${rep1.text}`);
  const repDup = await req('/api/reports', {
    method: 'POST',
    cookie: editor.cookie,
    body: { targetType: 'post', targetId: postId, reason: 'spam' },
  });
  assert(repDup.status === 409, 'duplicate open report should return 409');

  const resolve = await req('/api/admin/reports', {
    method: 'PATCH',
    cookie: mod.cookie,
    body: { id: rep1.json.report.id, status: 'resolved', hideTarget: true, resolutionNote: 'Đã ẩn nội dung' },
  });
  assert(resolve.status === 200, `resolve report failed: ${resolve.text}`);
  const guestHidden = await req(`/api/community/posts/${postId}`);
  assert(guestHidden.status === 404, 'hidden post should no longer be visible to guest');
  console.log('PASS [8/10] Content reporting, duplicate prevention, and moderator hide-on-resolve work');

  // Editor CMS CRUD (dictionary) + public /api/content
  const wordTerm = 'test_term_' + ts;
  const wCreate = await req('/api/admin/content/dictionary', {
    method: 'POST',
    cookie: editor.cookie,
    body: { language: 'Tày', term: wordTerm, meaning: 'Từ kiểm thử', example: 'Ví dụ kiểm thử', source: 'Nội bộ' },
  });
  assert(wCreate.status === 201 && wCreate.json?.id, `create word failed: ${wCreate.text}`);

  const wPatch = await req('/api/admin/content/dictionary', {
    method: 'PATCH',
    cookie: editor.cookie,
    body: { id: wCreate.json.id, verified: true },
  });
  assert(wPatch.status === 200, `patch word failed: ${wPatch.text}`);

  const wDel = await req(`/api/admin/content/dictionary?id=${wCreate.json.id}`, {
    method: 'DELETE',
    cookie: editor.cookie,
  });
  assert(wDel.status === 200, `delete word failed: ${wDel.text}`);

  const pubContent = await req('/api/content');
  assert(pubContent.status === 200 && pubContent.json.explore.length >= 20 && pubContent.json.dictionary.length >= 50, 'seeded public content missing');
  console.log('PASS [9/10] Editor CMS CRUD and seeded /api/content verified');

  // Audit logs
  const audits = await req('/api/admin/audit-logs?limit=10', { cookie: admin.cookie });
  assert(audits.status === 200 && audits.json.logs.length > 0, 'audit logs empty');
  console.log('PASS [10/10] Audit logs recorded and accessible to admin/moderator');

  console.log('\nALL 10/10 PHASE 03 COMMUNITY & ADMIN API TESTS PASSED.');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
