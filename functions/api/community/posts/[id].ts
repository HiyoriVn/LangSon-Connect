import { getSessionAuth, logAudit, requireAuth } from '../../../_lib/auth';
import {
  initialModerationStatus,
  isModeratorRole,
  POST_CATEGORIES,
  sanitizeText,
} from '../../../_lib/community';
import type { PostCategory } from '../../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../../_lib/http';
import { getMediaByTargets } from '../../../_lib/media';
import { resolveMediaStorage } from '../../../_lib/mediaStorage';
import type { Env, UserRole } from '../../../_lib/types';

interface PostDetailRow {
  id: string;
  author_id: string;
  title: string;
  content: string;
  category: PostCategory;
  moderation_status: string;
  moderation_note: string | null;
  created_at: string;
  updated_at: string;
  author_username: string;
  author_display_name: string;
  author_avatar_url: string | null;
  author_role: UserRole;
  like_count: number;
  comment_count: number;
  liked_by_me: number;
}

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const postId = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!postId) return errorResponse(400, 'INVALID_ID', 'Thiếu mã bài viết.');

  const auth = await getSessionAuth(db, context.request);
  const viewerId = auth?.user.id ?? '';
  const isMod = auth ? isModeratorRole(auth.user.role) : false;

  const row = await db
    .prepare(
      `SELECT
         p.id, p.author_id, p.title, p.content, p.category,
         p.moderation_status, p.moderation_note, p.created_at, p.updated_at,
         u.username AS author_username,
         u.display_name AS author_display_name,
         u.avatar_url AS author_avatar_url,
         u.role AS author_role,
         (SELECT COUNT(*) FROM community_post_likes l WHERE l.post_id = p.id) AS like_count,
         (SELECT COUNT(*) FROM community_comments c WHERE c.post_id = p.id AND c.moderation_status = 'approved') AS comment_count,
         CASE WHEN ? != '' AND EXISTS (SELECT 1 FROM community_post_likes l WHERE l.post_id = p.id AND l.user_id = ?) THEN 1 ELSE 0 END AS liked_by_me
       FROM community_posts p
       INNER JOIN users u ON u.id = p.author_id
       WHERE p.id = ?
       LIMIT 1`,
    )
    .bind(viewerId, viewerId, postId)
    .first<PostDetailRow>();

  if (!row) {
    return errorResponse(404, 'POST_NOT_FOUND', 'Không tìm thấy bài viết.');
  }

  if (row.moderation_status !== 'approved' && row.author_id !== viewerId && !isMod) {
    return errorResponse(404, 'POST_NOT_FOUND', 'Bài viết không tồn tại hoặc chưa được công bố.');
  }

  const media = (await getMediaByTargets(db, 'post', [row.id], viewerId, isMod)).get(row.id) ?? [];

  return json({
    ok: true,
    post: {
      id: row.id,
      title: row.title,
      content: row.content,
      category: row.category,
      moderationStatus: row.moderation_status,
      moderationNote: row.moderation_note,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      author: {
        id: row.author_id,
        username: row.author_username,
        displayName: row.author_display_name,
        avatarUrl: row.author_avatar_url,
        role: row.author_role,
      },
      likeCount: Number(row.like_count ?? 0),
      commentCount: Number(row.comment_count ?? 0),
      likedByMe: Boolean(row.liked_by_me),
      media,
    },
  });
};

export const onRequestPatch: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const postId = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!postId) return errorResponse(400, 'INVALID_ID', 'Thiếu mã bài viết.');

  const existing = await db
    .prepare('SELECT id, author_id, title, content, category, moderation_status FROM community_posts WHERE id = ?')
    .bind(postId)
    .first<{
      id: string;
      author_id: string;
      title: string;
      content: string;
      category: PostCategory;
      moderation_status: string;
    }>();

  if (!existing) return errorResponse(404, 'POST_NOT_FOUND', 'Không tìm thấy bài viết.');

  if (existing.author_id !== auth.user.id && auth.user.role !== 'admin') {
    return errorResponse(403, 'FORBIDDEN', 'Bạn chỉ có thể chỉnh sửa bài viết của chính mình.');
  }

  const parsed = await parseJsonBody<{ title?: unknown; content?: unknown; category?: unknown }>(
    context.request,
    32 * 1024,
  );
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  let nextTitle = existing.title;
  let nextContent = existing.content;
  let nextCategory = existing.category;

  if (body.title !== undefined) {
    const check = sanitizeText(body.title, 5, 140, 'Tiêu đề bài viết');
    if (check.error || !check.value) return errorResponse(400, 'INVALID_TITLE', check.error ?? 'Tiêu đề không hợp lệ.');
    nextTitle = check.value;
  }

  if (body.content !== undefined) {
    const check = sanitizeText(body.content, 10, 3000, 'Nội dung bài viết');
    if (check.error || !check.value) return errorResponse(400, 'INVALID_CONTENT', check.error ?? 'Nội dung không hợp lệ.');
    nextContent = check.value;
  }

  if (body.category !== undefined) {
    if (typeof body.category !== 'string' || !POST_CATEGORIES.includes(body.category as PostCategory)) {
      return errorResponse(400, 'INVALID_CATEGORY', 'Chuyên mục bài viết không hợp lệ.');
    }
    nextCategory = body.category as PostCategory;
  }

  const nextStatus = initialModerationStatus(auth.user.role);
  const nowIso = new Date().toISOString();

  await db
    .prepare(
      `UPDATE community_posts
       SET title = ?, content = ?, category = ?, moderation_status = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(nextTitle, nextContent, nextCategory, nextStatus, nowIso, postId)
    .run();

  await logAudit(db, auth.user.id, 'community.post_update', 'post', postId, { status: nextStatus });

  return json({
    ok: true,
    post: {
      id: postId,
      title: nextTitle,
      content: nextContent,
      category: nextCategory,
      moderationStatus: nextStatus,
      updatedAt: nowIso,
    },
  });
};

export const onRequestDelete: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const postId = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!postId) return errorResponse(400, 'INVALID_ID', 'Thiếu mã bài viết.');

  const existing = await db
    .prepare('SELECT id, author_id FROM community_posts WHERE id = ?')
    .bind(postId)
    .first<{ id: string; author_id: string }>();

  if (!existing) return errorResponse(404, 'POST_NOT_FOUND', 'Không tìm thấy bài viết.');

  if (existing.author_id !== auth.user.id && !isModeratorRole(auth.user.role)) {
    return errorResponse(403, 'FORBIDDEN', 'Bạn không có quyền xóa bài viết này.');
  }

  const attached = await db
    .prepare("SELECT id, r2_key, media_kind FROM media_objects WHERE target_type = 'post' AND target_id = ?")
    .bind(postId)
    .all<{ id: string; r2_key: string; media_kind: string }>();

  await db.prepare('DELETE FROM community_posts WHERE id = ?').bind(postId).run();
  let mediaCleanupPending = 0;
  for (const item of attached.results ?? []) {
    const storage = resolveMediaStorage(context.env, item.r2_key);
    if (!storage.isConfigured()) {
      mediaCleanupPending++;
      continue;
    }
    try {
      await storage.delete(item.r2_key, item.media_kind === 'video' ? 'video' : 'image');
      await db.prepare("DELETE FROM media_objects WHERE id = ? AND target_type = 'post' AND target_id = ?")
        .bind(item.id, postId).run();
    } catch {
      mediaCleanupPending++;
    }
  }
  await logAudit(db, auth.user.id, 'community.post_delete', 'post', postId, { mediaCleanupPending });

  return json({ ok: true });
};
