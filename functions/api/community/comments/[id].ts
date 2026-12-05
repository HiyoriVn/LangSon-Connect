import { logAudit, requireAuth } from '../../../_lib/auth';
import { isModeratorRole } from '../../../_lib/community';
import { errorResponse, json, requireDb } from '../../../_lib/http';
import type { Env } from '../../../_lib/types';

export const onRequestDelete: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const commentId = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!commentId) return errorResponse(400, 'INVALID_ID', 'Thiếu mã bình luận.');

  const existing = await db
    .prepare('SELECT id, author_id FROM community_comments WHERE id = ?')
    .bind(commentId)
    .first<{ id: string; author_id: string }>();

  if (!existing) return errorResponse(404, 'COMMENT_NOT_FOUND', 'Không tìm thấy bình luận.');

  if (existing.author_id !== auth.user.id && !isModeratorRole(auth.user.role)) {
    return errorResponse(403, 'FORBIDDEN', 'Bạn không có quyền xóa bình luận này.');
  }

  await db.prepare('DELETE FROM community_comments WHERE id = ?').bind(commentId).run();
  await logAudit(db, auth.user.id, 'community.comment_delete', 'comment', commentId);

  return json({ ok: true });
};
