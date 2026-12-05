import { logAudit, requireRole } from '../../_lib/auth';
import { sanitizeText } from '../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../_lib/http';
import type { Env } from '../../_lib/types';

/**
 * Privacy-scoped endpoint: moderators/admins can ONLY inspect specific messages
 * that were explicitly reported by a participant. Every read is audit-logged.
 */
export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'moderator']);
  if (auth instanceof Response) return auth;

  const status = new URL(context.request.url).searchParams.get('status') ?? 'open';
  const valid = status === 'open' || status === 'resolved' || status === 'dismissed';

  const rows = await db
    .prepare(
      `SELECT
         mr.id, mr.message_id, mr.reason, mr.details, mr.status, mr.resolution_note, mr.created_at,
         dm.content AS reported_content, dm.moderation_status AS message_status,
         ru.username AS reporter_username,
         su.username AS sender_username
       FROM message_reports mr
       INNER JOIN direct_messages dm ON dm.id = mr.message_id
       INNER JOIN users ru ON ru.id = mr.reporter_id
       INNER JOIN users su ON su.id = dm.sender_id
       ${valid ? 'WHERE mr.status = ?' : ''}
       ORDER BY mr.created_at DESC
       LIMIT 50`,
    )
    .bind(...(valid ? [status] : []))
    .all();

  await logAudit(db, auth.user.id, 'admin.message_reports_view', 'message_reports', undefined, {
    filter: valid ? status : 'all',
    count: (rows.results ?? []).length,
  });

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
    hideMessage?: unknown;
    resolutionNote?: unknown;
  }>(context.request, 4 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const id = typeof body.id === 'string' ? body.id.trim() : '';
  if (!id || (body.status !== 'resolved' && body.status !== 'dismissed')) {
    return errorResponse(400, 'INVALID_INPUT', 'Thiếu mã báo cáo hoặc trạng thái xử lý.');
  }

  const note = sanitizeText(body.resolutionNote ?? '', 0, 300, 'Ghi chú xử lý');
  if (note.error || note.value === undefined) {
    return errorResponse(400, 'INVALID_NOTE', note.error ?? 'Ghi chú không hợp lệ.');
  }

  const report = await db
    .prepare('SELECT id, message_id FROM message_reports WHERE id = ? LIMIT 1')
    .bind(id)
    .first<{ id: string; message_id: string }>();
  if (!report) return errorResponse(404, 'REPORT_NOT_FOUND', 'Không tìm thấy báo cáo tin nhắn.');

  const nowIso = new Date().toISOString();
  await db
    .prepare(
      `UPDATE message_reports
       SET status = ?, resolution_note = ?, resolved_by = ?, resolved_at = ?
       WHERE id = ?`,
    )
    .bind(body.status, note.value || null, auth.user.id, nowIso, id)
    .run();

  if (body.hideMessage === true && body.status === 'resolved') {
    await db
      .prepare("UPDATE direct_messages SET moderation_status = 'hidden' WHERE id = ?")
      .bind(report.message_id)
      .run();
  }

  await logAudit(db, auth.user.id, 'admin.message_report_resolve', 'message_report', id, {
    status: body.status,
    hideMessage: Boolean(body.hideMessage),
  });

  return json({ ok: true });
};
