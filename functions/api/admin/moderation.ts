import { logAudit, requireRole } from '../../_lib/auth';
import { createNotification, MODERATION_STATUSES, sanitizeText } from '../../_lib/community';
import type { ModerationStatus } from '../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../_lib/http';
import { getMediaByTargets } from '../../_lib/media';
import type { Env } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'moderator']);
  if (auth instanceof Response) return auth;

  const url = new URL(context.request.url);
  const statusFilter = url.searchParams.get('status') ?? 'pending';
  const validStatus = MODERATION_STATUSES.includes(statusFilter as ModerationStatus);

  const wherePost = validStatus ? 'WHERE p.moderation_status = ?' : '';
  const whereComment = validStatus ? 'WHERE c.moderation_status = ?' : '';
  const whereReview = validStatus ? 'WHERE r.moderation_status = ?' : '';
  const binds = validStatus ? [statusFilter] : [];

  const [posts, comments, reviews] = await Promise.all([
    db
      .prepare(
        `SELECT p.id, p.author_id, p.title, p.content, p.category, p.moderation_status, p.moderation_note, p.created_at,
                u.username AS author_username, u.display_name AS author_display_name
         FROM community_posts p
         INNER JOIN users u ON u.id = p.author_id
         ${wherePost}
         ORDER BY p.created_at DESC
         LIMIT 50`,
      )
      .bind(...binds)
      .all<Record<string, unknown>>(),
    db
      .prepare(
        `SELECT c.id, c.post_id, c.author_id, c.content, c.moderation_status, c.moderation_note, c.created_at,
                u.username AS author_username, u.display_name AS author_display_name,
                p.title AS post_title
         FROM community_comments c
         INNER JOIN users u ON u.id = c.author_id
         INNER JOIN community_posts p ON p.id = c.post_id
         ${whereComment}
         ORDER BY c.created_at DESC
         LIMIT 50`,
      )
      .bind(...binds)
      .all<Record<string, unknown>>(),
    db
      .prepare(
        `SELECT r.id, r.item_type, r.item_id, r.user_id, r.rating, r.comment, r.moderation_status, r.moderation_note, r.created_at,
                u.username AS author_username, u.display_name AS author_display_name
         FROM item_reviews r
         INNER JOIN users u ON u.id = r.user_id
         ${whereReview}
         ORDER BY r.created_at DESC
         LIMIT 50`,
      )
      .bind(...binds)
      .all<Record<string, unknown>>(),
  ]);

  const postRows = posts.results ?? [];
  const reviewRows = reviews.results ?? [];
  const [postMediaMap, reviewMediaMap] = await Promise.all([
    getMediaByTargets(
      db,
      'post',
      postRows.map(p => String(p.id)),
      auth.user.id,
      true,
    ),
    getMediaByTargets(
      db,
      'review',
      reviewRows.map(r => String(r.id)),
      auth.user.id,
      true,
    ),
  ]);

  return json({
    ok: true,
    filter: validStatus ? statusFilter : 'all',
    posts: postRows.map(p => ({ ...p, media: postMediaMap.get(String(p.id)) ?? [] })),
    comments: comments.results ?? [],
    reviews: reviewRows.map(r => ({ ...r, media: reviewMediaMap.get(String(r.id)) ?? [] })),
  });
};

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'moderator']);
  if (auth instanceof Response) return auth;

  const parsed = await parseJsonBody<{
    targetType?: unknown;
    targetId?: unknown;
    decision?: unknown;
    note?: unknown;
  }>(context.request, 8 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const targetType = body.targetType;
  if (targetType !== 'post' && targetType !== 'comment' && targetType !== 'review') {
    return errorResponse(400, 'INVALID_TARGET_TYPE', 'Loại nội dung phải là post, comment hoặc review.');
  }

  const targetId = typeof body.targetId === 'string' ? body.targetId.trim() : '';
  if (!targetId) return errorResponse(400, 'INVALID_TARGET_ID', 'Thiếu mã nội dung.');

  const decision = body.decision;
  if (decision !== 'approved' && decision !== 'rejected' && decision !== 'hidden') {
    return errorResponse(400, 'INVALID_DECISION', 'Quyết định kiểm duyệt chỉ nhận approved, rejected hoặc hidden.');
  }

  const noteCheck = sanitizeText(body.note ?? '', 0, 300, 'Ghi chú kiểm duyệt');
  if (noteCheck.error || noteCheck.value === undefined) {
    return errorResponse(400, 'INVALID_NOTE', noteCheck.error ?? 'Ghi chú không hợp lệ.');
  }

  const table =
    targetType === 'post'
      ? 'community_posts'
      : targetType === 'comment'
        ? 'community_comments'
        : 'item_reviews';
  const authorCol = targetType === 'review' ? 'user_id' : 'author_id';

  const existing = await db
    .prepare(`SELECT id, ${authorCol} AS owner_id FROM ${table} WHERE id = ? LIMIT 1`)
    .bind(targetId)
    .first<{ id: string; owner_id: string }>();

  if (!existing) {
    return errorResponse(404, 'TARGET_NOT_FOUND', 'Không tìm thấy nội dung cần kiểm duyệt.');
  }

  const nowIso = new Date().toISOString();
  await db
    .prepare(
      `UPDATE ${table}
       SET moderation_status = ?, moderation_note = ?, moderated_by = ?, moderated_at = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(decision, noteCheck.value || null, auth.user.id, nowIso, nowIso, targetId)
    .run();

  if (targetType === 'post' || targetType === 'review') {
    await db
      .prepare(
        `UPDATE media_objects
         SET moderation_status = ?, updated_at = ?
         WHERE target_type = ? AND target_id = ?`,
      )
      .bind(decision, nowIso, targetType, targetId)
      .run();
  }

  const labelMap = { post: 'bài viết', comment: 'bình luận', review: 'đánh giá' };
  const decisionLabel =
    decision === 'approved' ? 'đã được duyệt công khai' : decision === 'rejected' ? 'chưa được duyệt' : 'đã bị ẩn';
  const noteSuffix = noteCheck.value ? ` Lý do: ${noteCheck.value}` : '';

  if (existing.owner_id !== auth.user.id) {
    await createNotification(
      db,
      existing.owner_id,
      'moderation',
      'Kết quả kiểm duyệt nội dung',
      `Nội dung ${labelMap[targetType]} của bạn ${decisionLabel}.${noteSuffix}`,
      targetType === 'review' ? '#/explore' : '#/community',
    );
  }

  await logAudit(db, auth.user.id, `moderation.${decision}`, targetType, targetId, {
    note: noteCheck.value || undefined,
  });

  return json({ ok: true, targetType, targetId, moderationStatus: decision });
};
