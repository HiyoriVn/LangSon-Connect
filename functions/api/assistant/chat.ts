import { answerFromPublishedD1, synthesizeGroundedAnswerWithWorkersAI } from '../../_lib/assistant';
import { getSessionAuth } from '../../_lib/auth';
import { sanitizeText } from '../../_lib/community';
import { sha256Hex } from '../../_lib/crypto';
import { errorResponse, getClientIp, json, parseJsonBody, requireDb } from '../../_lib/http';
import { consumeRateLimit } from '../../_lib/rateLimit';
import type { Env } from '../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async context => {
  if (context.env.ASSISTANT_ENABLED === 'false') {
    return errorResponse(
      503,
      'ASSISTANT_DISABLED',
      'Trợ lý Xứ Lạng hiện đang tạm tắt để bảo trì. Vui lòng thử lại sau.',
    );
  }

  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await getSessionAuth(db, context.request);
  const ipHash = await sha256Hex(getClientIp(context.request));
  const today = new Date().toISOString().slice(0, 10);
  const dailyQuota = Math.max(50, Number(context.env.ASSISTANT_DAILY_QUOTA ?? '2000') || 2000);

  const [ipRate, userRate, globalRate] = await Promise.all([
    consumeRateLimit(db, `assistant:ip:${ipHash}`, 25, 15 * 60, 10 * 60),
    auth
      ? consumeRateLimit(db, `assistant:user:${auth.user.id}`, 40, 15 * 60, 10 * 60)
      : Promise.resolve({ allowed: true, retryAfter: 0, remaining: 40 }),
    consumeRateLimit(db, `global:assistant:${today}`, dailyQuota, 24 * 60 * 60, 60 * 60),
  ]);

  if (!ipRate.allowed || !userRate.allowed || !globalRate.allowed) {
    const retryAfter = Math.max(ipRate.retryAfter, userRate.retryAfter, globalRate.retryAfter);
    return errorResponse(
      429,
      'RATE_LIMITED',
      'Bạn đã gửi quá nhiều câu hỏi trong thời gian ngắn hoặc hệ thống đã chạm hạn mức trong ngày. Vui lòng thử lại sau.',
      { retryAfter },
      { 'Retry-After': String(retryAfter) },
    );
  }

  const parsed = await parseJsonBody<{ message?: unknown }>(context.request, 4 * 1024);
  if (parsed.error) return parsed.error;

  const check = sanitizeText(parsed.data?.message, 2, 500, 'Câu hỏi');
  if (check.error || !check.value) {
    return errorResponse(400, 'INVALID_MESSAGE', check.error ?? 'Câu hỏi không hợp lệ (2–500 ký tự).');
  }

  const provider = context.env.AI_PROVIDER || 'd1-retrieval';
  const baseResult = await answerFromPublishedD1(db, check.value, provider);
  const result = await synthesizeGroundedAnswerWithWorkersAI(db, context.env, check.value, baseResult);

  return json({
    ok: true,
    ...result,
    remaining: Math.min(ipRate.remaining, userRate.remaining),
  });
};
