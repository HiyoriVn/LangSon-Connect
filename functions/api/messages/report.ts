import { logAudit, requireAuth } from '../../_lib/auth';
import { REPORT_REASONS, sanitizeText } from '../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../_lib/http';
import { consumeRateLimit } from '../../_lib/rateLimit';
import type { Env } from '../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const rate = await consumeRateLimit(db, `dm:report:${auth.user.id}`, 10, 15 * 60, 15 * 60);
  if (!rate.allowed) {
    return errorResponse(429, 'RATE_LIMITED', 'Bạn gửi báo cáo quá nhanh. Vui lòng thử lại sau.');
  }

  const parsed = await parseJsonBody<{ messageId?: unknown; reason?: unknown; details?: unknown }>(
    context.request,
    4 * 1024,
  );
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const messageId = typeof body.messageId === 'string' ? body.messageId.trim() : '';
  if (!messageId) return errorResponse(400, 'INVALID_MESSAGE_ID', 'Thiếu mã tin nhắn cần báo cáo.');

  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (!REPORT_REASONS.includes(reason as (typeof REPORT_REASONS)[number])) {
    return errorResponse(400, 'INVALID_REASON', 'Lý do báo cáo không hợp lệ.');
  }

  const details = sanitizeText(body.details ?? '', 0, 400, 'Chi tiết báo cáo');
  if (details.error || details.value === undefined) {
    return errorResponse(400, 'INVALID_DETAILS', details.error ?? 'Chi tiết không hợp lệ.');
  }

  // Only a participant of the conversation can report its message (prevents IDOR probing)
  const msg = await db
    .prepare('SELECT id, sender_id, recipient_id FROM direct_messages WHERE id = ? LIMIT 1')
    .bind(messageId)
    .first<{ id: string; sender_id: string; recipient_id: string }>();

  if (!msg || (msg.sender_id !== auth.user.id && msg.recipient_id !== auth.user.id)) {
    return errorResponse(404, 'MESSAGE_NOT_FOUND', 'Không tìm thấy tin nhắn để báo cáo.');
  }

  const dup = await db
    .prepare("SELECT id FROM message_reports WHERE message_id = ? AND reporter_id = ? AND status = 'open' LIMIT 1")
    .bind(messageId, auth.user.id)
    .first();
  if (dup) {
    return errorResponse(409, 'ALREADY_REPORTED', 'Bạn đã báo cáo tin nhắn này rồi.');
  }

  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO message_reports (id, message_id, reporter_id, reason, details, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'open', ?)`,
    )
    .bind(id, messageId, auth.user.id, reason, details.value, nowIso)
    .run();

  await logAudit(db, auth.user.id, 'messages.report_create', 'direct_message', messageId, {
    reportId: id,
    reason,
  });

  return json({ ok: true, reportId: id }, { status: 201 });
};
