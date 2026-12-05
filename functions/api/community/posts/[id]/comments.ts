import { getSessionAuth, logAudit, requireAuth } from '../../../../_lib/auth';
import {
  createNotification,
  initialModerationStatus,
  isModeratorRole,
  parsePagination,
  sanitizeText,
} from '../../../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../../../_lib/http';
import { consumeRateLimit } from '../../../../_lib/rateLimit';
import type { Env, UserRole } from '../../../../_lib/types';

interface CommentRow {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  moderation_status: string;
  created_at: string;
  author_username: string;
  author_display_name: string;
  author_avatar_url: string | null;
  author_role: UserRole;
}

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const postId = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!postId) return errorResponse(400, 'INVALID_ID', 'Thiếu mã bài viết.');

  const auth = await getSessionAuth(db, context.request);
  const viewerId = auth?.user.id ?? '';
  const isMod = auth ? isModeratorRole(auth.user.role) : false;

  const post = await db
    .prepare('SELECT id, author_id, moderation_status FROM community_posts WHERE id = ?')
    .bind(postId)
    .first<{ id: string; author_id: string; moderation_status: string }>();

  if (!post || (post.moderation_status !== 'approved' && post.author_id !== viewerId && !isMod)) {
    return errorResponse(404, 'POST_NOT_FOUND', 'Không tìm thấy bài viết.');
  }

  const { page, limit, offset } = parsePagination(new URL(context.request.url), 20, 50);

  const filterSql = viewerId
    ? "c.post_id = ? AND (c.moderation_status = 'approved' OR c.author_id = ?)"
    : "c.post_id = ? AND c.moderation_status = 'approved'";
  const binds = viewerId ? [postId, viewerId] : [postId];

  const countRow = await db
    .prepare(`SELECT COUNT(*) AS total FROM community_comments c WHERE ${filterSql}`)
    .bind(...binds)
    .first<{ total: number }>();

  const rows = await db
    .prepare(
      `SELECT
         c.id, c.post_id, c.author_id, c.content, c.moderation_status, c.created_at,
         u.username AS author_username,
         u.display_name AS author_display_name,
         u.avatar_url AS author_avatar_url,
         u.role AS author_role
       FROM community_comments c
       INNER JOIN users u ON u.id = c.author_id
       WHERE ${filterSql}
       ORDER BY c.created_at ASC
       LIMIT ? OFFSET ?`,
    )
    .bind(...binds, limit, offset)
    .all<CommentRow>();

  const total = Number(countRow?.total ?? 0);
  return json({
    ok: true,
    comments: (rows.results ?? []).map(row => ({
      id: row.id,
      postId: row.post_id,
      content: row.content,
      moderationStatus: row.moderation_status,
      createdAt: row.created_at,
      author: {
        id: row.author_id,
        username: row.author_username,
        displayName: row.author_display_name,
        avatarUrl: row.author_avatar_url,
        role: row.author_role,
      },
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
};

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const postId = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!postId) return errorResponse(400, 'INVALID_ID', 'Thiếu mã bài viết.');

  const rate = await consumeRateLimit(db, `comment:create:${auth.user.id}`, 20, 15 * 60, 10 * 60);
  if (!rate.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      'Bạn bình luận quá nhanh. Vui lòng chờ vài phút.',
      { retryAfter: rate.retryAfter },
      { 'Retry-After': String(rate.retryAfter) },
    );
  }

  const post = await db
    .prepare('SELECT id, author_id, title, moderation_status FROM community_posts WHERE id = ?')
    .bind(postId)
    .first<{ id: string; author_id: string; title: string; moderation_status: string }>();

  if (!post || post.moderation_status !== 'approved') {
    return errorResponse(404, 'POST_NOT_FOUND', 'Chỉ có thể bình luận trên bài viết đã được công bố.');
  }

  const parsed = await parseJsonBody<{ content?: unknown }>(context.request, 8 * 1024);
  if (parsed.error) return parsed.error;

  const check = sanitizeText(parsed.data?.content, 2, 1000, 'Nội dung bình luận');
  if (check.error || !check.value) {
    return errorResponse(400, 'INVALID_COMMENT', check.error ?? 'Nội dung bình luận không hợp lệ.');
  }

  const id = crypto.randomUUID();
  const status = initialModerationStatus(auth.user.role);
  const nowIso = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO community_comments
       (id, post_id, author_id, content, moderation_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, postId, auth.user.id, check.value, status, nowIso, nowIso)
    .run();

  if (status === 'approved' && post.author_id !== auth.user.id) {
    await createNotification(
      db,
      post.author_id,
      'post_comment',
      'Bình luận mới',
      `${auth.user.displayName} đã bình luận trên bài viết “${post.title.slice(0, 60)}”.`,
      '#/community',
    );
  }

  await logAudit(db, auth.user.id, 'community.comment_create', 'comment', id, { postId, status });

  return json(
    {
      ok: true,
      comment: {
        id,
        postId,
        content: check.value,
        moderationStatus: status,
        createdAt: nowIso,
        author: {
          id: auth.user.id,
          username: auth.user.username,
          displayName: auth.user.displayName,
          avatarUrl: auth.user.avatarUrl,
          role: auth.user.role,
        },
      },
    },
    { status: 201 },
  );
};
