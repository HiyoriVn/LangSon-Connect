import { logAudit, requireRole } from '../../_lib/auth';
import { sanitizeText } from '../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../_lib/http';
import type { Env } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'moderator']);
  if (auth instanceof Response) return auth;

  const url = new URL(context.request.url);
  const status = url.searchParams.get('status') ?? 'open';
  const hasFilter = status === 'open' || status === 'resolved' || status === 'dismissed';

  const rows = await db
    .prepare(
      `SELECT
         r.id, r.target_type, r.target_id, r.reason, r.details, r.status,
         r.resolution_note, r.created_at, r.resolved_at,
         u.username AS reporter_username, u.display_name AS reporter_display_name
       FROM content_reports r
       INNER JOIN users u ON u.id = r.reporter_id
       ${hasFilter ? 'WHERE r.status = ?' : ''}
       ORDER BY r.created_at DESC
       LIMIT 100`,
    )
    .bind(...(hasFilter ? [status] : []))
    .all();

  return json({ ok: true, reports: rows.results ?? [] });
};

export const onRequestPatch: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'moderator']);
  if (auth instanceof Response) return auth;

  const parsed = await parseJsonBody<{
    id?: unknown;
    status?: unknown;
    resolutionNote?: unknown;
    hideTarget?: unknown;
  }>(context.request, 8 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const reportId = typeof body.id === 'string' ? body.id.trim() : '';
  if (!reportId) return errorResponse(400, 'INVALID_ID', 'Thiếu mã báo cáo.');

  if (body.status !== 'resolved' && body.status !== 'dismissed') {
    return errorResponse(400, 'INVALID_STATUS', 'Trạng thái xử lý chỉ nhận resolved hoặc dismissed.');
  }

  const noteCheck = sanitizeText(body.resolutionNote ?? '', 0, 300, 'Ghi chú xử lý');
  if (noteCheck.error || noteCheck.value === undefined) {
    return errorResponse(400, 'INVALID_NOTE', noteCheck.error ?? 'Ghi chú không hợp lệ.');
  }

  const report = await db
    .prepare('SELECT id, target_type, target_id, status FROM content_reports WHERE id = ? LIMIT 1')
    .bind(reportId)
    .first<{ id: string; target_type: 'post' | 'comment' | 'review'; target_id: string; status: string }>();

  if (!report) return errorResponse(404, 'REPORT_NOT_FOUND', 'Không tìm thấy báo cáo.');

  const nowIso = new Date().toISOString();
  await db
    .prepare(
      `UPDATE content_reports
       SET status = ?, resolution_note = ?, resolved_by = ?, resolved_at = ?
       WHERE id = ?`,
    )
    .bind(body.status, noteCheck.value || null, auth.user.id, nowIso, reportId)
    .run();

  if (body.hideTarget === true && body.status === 'resolved') {
    const table =
      report.target_type === 'post'
        ? 'community_posts'
        : report.target_type === 'comment'
          ? 'community_comments'
          : 'item_reviews';
    await db
      .prepare(
        `UPDATE ${table}
         SET moderation_status = 'hidden', moderation_note = ?, moderated_by = ?, moderated_at = ?, updated_at = ?
         WHERE id = ?`,
      )
      .bind(noteCheck.value || 'Ẩn theo báo cáo vi phạm', auth.user.id, nowIso, nowIso, report.target_id)
      .run();

    if (report.target_type === 'post' || report.target_type === 'review') {
      await db
        .prepare(
          `UPDATE media_objects
           SET moderation_status = 'hidden', updated_at = ?
           WHERE target_type = ? AND target_id = ?`,
        )
        .bind(nowIso, report.target_type, report.target_id)
        .run();
    }
  }

  await logAudit(db, auth.user.id, 'admin.report_resolve', 'report', reportId, {
    status: body.status,
    hideTarget: Boolean(body.hideTarget),
    targetType: report.target_type,
    targetId: report.target_id,
  });

  return json({ ok: true, id: reportId, status: body.status });
};
