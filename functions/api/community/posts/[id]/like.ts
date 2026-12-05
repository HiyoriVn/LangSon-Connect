import { requireAuth } from '../../../../_lib/auth';
import { createNotification } from '../../../../_lib/community';
import { errorResponse, json, requireDb } from '../../../../_lib/http';
import { consumeRateLimit } from '../../../../_lib/rateLimit';
import type { Env } from '../../../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const postId = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!postId) return errorResponse(400, 'INVALID_ID', 'Thiếu mã bài viết.');

  const rate = await consumeRateLimit(db, `post:like:${auth.user.id}`, 60, 15 * 60, 5 * 60);
  if (!rate.allowed) {
    return errorResponse(429, 'RATE_LIMITED', 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.', {
      retryAfter: rate.retryAfter,
    });
  }

  const post = await db
    .prepare('SELECT id, author_id, title, moderation_status FROM community_posts WHERE id = ?')
    .bind(postId)
    .first<{ id: string; author_id: string; title: string; moderation_status: string }>();

  if (!post || post.moderation_status !== 'approved') {
    return errorResponse(404, 'POST_NOT_FOUND', 'Không tìm thấy bài viết công khai để thích.');
  }

  const existing = await db
    .prepare('SELECT 1 AS ok FROM community_post_likes WHERE post_id = ? AND user_id = ?')
    .bind(postId, auth.user.id)
    .first();

  let liked = false;
  if (existing) {
    await db
      .prepare('DELETE FROM community_post_likes WHERE post_id = ? AND user_id = ?')
      .bind(postId, auth.user.id)
      .run();
    liked = false;
  } else {
    await db
      .prepare('INSERT INTO community_post_likes (post_id, user_id, created_at) VALUES (?, ?, ?)')
      .bind(postId, auth.user.id, new Date().toISOString())
      .run();
    liked = true;
    if (post.author_id !== auth.user.id) {
      await createNotification(
        db,
        post.author_id,
        'post_like',
        'Lượt thích mới',
        `${auth.user.displayName} đã thích bài viết “${post.title.slice(0, 60)}”.`,
        '#/community',
      );
    }
  }

  const countRow = await db
    .prepare('SELECT COUNT(*) AS total FROM community_post_likes WHERE post_id = ?')
    .bind(postId)
    .first<{ total: number }>();

  return json({
    ok: true,
    liked,
    likeCount: Number(countRow?.total ?? 0),
  });
};
