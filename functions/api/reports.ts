import { logAudit, requireAuth } from '../_lib/auth';
import { REPORT_REASONS, REPORT_TARGET_TYPES, sanitizeText } from '../_lib/community';
import type { ReportTargetType } from '../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../_lib/http';
import { consumeRateLimit } from '../_lib/rateLimit';
import type { Env } from '../_lib/types';

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const rate = await consumeRateLimit(db, `report:create:${auth.user.id}`, 10, 15 * 60, 15 * 60);
  if (!rate.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      'Bạn gửi quá nhiều báo cáo trong thời gian ngắn. Vui lòng thử lại sau.',
      { retryAfter: rate.retryAfter },
      { 'Retry-After': String(rate.retryAfter) },
    );
  }

  const parsed = await parseJsonBody<{
    targetType?: unknown;
    targetId?: unknown;
    reason?: unknown;
    details?: unknown;
  }>(context.request, 8 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const targetType = typeof body.targetType === 'string' ? body.targetType.trim() : '';
  if (!REPORT_TARGET_TYPES.includes(targetType as ReportTargetType)) {
    return errorResponse(400, 'INVALID_TARGET_TYPE', 'Loại nội dung báo cáo không hợp lệ.');
  }

  const targetId = typeof body.targetId === 'string' ? body.targetId.trim() : '';
  if (!targetId || targetId.length > 80) {
    return errorResponse(400, 'INVALID_TARGET_ID', 'Thiếu mã nội dung cần báo cáo.');
  }

  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (!REPORT_REASONS.includes(reason as (typeof REPORT_REASONS)[number])) {
    return errorResponse(400, 'INVALID_REASON', 'Lý do báo cáo không hợp lệ.');
  }

  const detailsCheck = sanitizeText(body.details ?? '', 0, 500, 'Mô tả chi tiết');
  if (detailsCheck.error || detailsCheck.value === undefined) {
    return errorResponse(400, 'INVALID_DETAILS', detailsCheck.error ?? 'Mô tả báo cáo không hợp lệ.');
  }

  const tableMap: Record<ReportTargetType, string> = {
    post: 'community_posts',
    comment: 'community_comments',
    review: 'item_reviews',
  };
  const targetExists = await db
    .prepare(`SELECT id FROM ${tableMap[targetType as ReportTargetType]} WHERE id = ? LIMIT 1`)
    .bind(targetId)
    .first();
  if (!targetExists) {
    return errorResponse(404, 'TARGET_NOT_FOUND', 'Nội dung cần báo cáo không tồn tại.');
  }

  const duplicate = await db
    .prepare(
      `SELECT id FROM content_reports
       WHERE reporter_id = ? AND target_type = ? AND target_id = ? AND status = 'open'
       LIMIT 1`,
    )
    .bind(auth.user.id, targetType, targetId)
    .first();
  if (duplicate) {
    return errorResponse(409, 'ALREADY_REPORTED', 'Bạn đã báo cáo nội dung này và báo cáo đang chờ xử lý.');
  }

  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO content_reports (id, reporter_id, target_type, target_id, reason, details, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`,
    )
    .bind(id, auth.user.id, targetType, targetId, reason, detailsCheck.value, nowIso)
    .run();

  await logAudit(db, auth.user.id, 'report.create', targetType, targetId, { reportId: id, reason });

  return json({ ok: true, report: { id, targetType, targetId, reason, status: 'open', createdAt: nowIso } }, { status: 201 });
};
