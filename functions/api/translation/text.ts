import { getSessionAuth } from '../../_lib/auth';
import { sanitizeText } from '../../_lib/community';
import { sha256Hex } from '../../_lib/crypto';
import { errorResponse, getClientIp, json, parseJsonBody, requireDb } from '../../_lib/http';
import { consumeRateLimit } from '../../_lib/rateLimit';
import {
  ETHNIC_LANGUAGE_CODES,
  getTranslationConfig,
  OFFICIAL_PROVIDER_LANGUAGES,
  ProviderError,
  translateWithProvider,
} from '../../_lib/translation';
import type { Env } from '../../_lib/types';

const VALID_CODES = new Set(OFFICIAL_PROVIDER_LANGUAGES.map(l => l.code));

export const onRequestPost: PagesFunction<Env> = async context => {
  const cfg = getTranslationConfig(context.env);
  if (!cfg.configured) {
    return errorResponse(503, 'TRANSLATION_NOT_CONFIGURED', cfg.notice);
  }

  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await getSessionAuth(db, context.request);
  const ipHash = await sha256Hex(getClientIp(context.request));
  const today = new Date().toISOString().slice(0, 10);
  const dailyQuota = Math.max(50, Number(context.env.TRANSLATION_DAILY_QUOTA ?? '1000') || 1000);

  const [ipRate, userRate, globalRate] = await Promise.all([
    consumeRateLimit(db, `translate:ip:${ipHash}`, 20, 15 * 60, 10 * 60),
    auth
      ? consumeRateLimit(db, `translate:user:${auth.user.id}`, 35, 15 * 60, 10 * 60)
      : Promise.resolve({ allowed: true, retryAfter: 0, remaining: 35 }),
    consumeRateLimit(db, `global:translate:${today}`, dailyQuota, 24 * 60 * 60, 60 * 60),
  ]);

  if (!ipRate.allowed || !userRate.allowed || !globalRate.allowed) {
    const retryAfter = Math.max(ipRate.retryAfter, userRate.retryAfter, globalRate.retryAfter);
    return errorResponse(
      429,
      'RATE_LIMITED',
      'Bạn đã gửi quá nhiều yêu cầu dịch hoặc hệ thống đã đạt giới hạn trong ngày. Vui lòng thử lại sau.',
      { retryAfter },
      { 'Retry-After': String(retryAfter) },
    );
  }

  const parsed = await parseJsonBody<{ text?: unknown; source?: unknown; target?: unknown }>(
    context.request,
    16 * 1024,
  );
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const textCheck = sanitizeText(body.text, 1, cfg.maxChars, 'Văn bản cần dịch');
  if (textCheck.error || !textCheck.value) {
    return errorResponse(400, 'INVALID_TEXT', textCheck.error ?? 'Văn bản cần dịch không hợp lệ.');
  }

  const source = typeof body.source === 'string' ? body.source.trim().toLowerCase() : 'auto';
  const target = typeof body.target === 'string' ? body.target.trim().toLowerCase() : '';

  if (ETHNIC_LANGUAGE_CODES.has(source) || ETHNIC_LANGUAGE_CODES.has(target)) {
    return errorResponse(
      400,
      'ETHNIC_DICTIONARY_ONLY',
      'Tiếng Tày, Nùng, Dao chỉ tra cứu qua Từ điển đã được nhóm cung cấp tại Thư viện số, không dùng dịch máy.',
    );
  }

  if (source !== 'auto' && !VALID_CODES.has(source)) {
    return errorResponse(400, 'UNSUPPORTED_SOURCE_LANGUAGE', 'Ngôn ngữ nguồn chưa nằm trong danh sách được hỗ trợ.');
  }
  if (!VALID_CODES.has(target)) {
    return errorResponse(400, 'UNSUPPORTED_TARGET_LANGUAGE', 'Ngôn ngữ đích chưa nằm trong danh sách được hỗ trợ.');
  }
  if (source !== 'auto' && source === target) {
    return errorResponse(400, 'SAME_LANGUAGE', 'Ngôn ngữ nguồn và ngôn ngữ đích phải khác nhau.');
  }

  try {
    const result = await translateWithProvider(context.env, {
      text: textCheck.value,
      source,
      target,
    });
    return json({
      ok: true,
      translatedText: result.translatedText,
      detectedSourceLanguage: result.detectedSourceLanguage ?? (source === 'auto' ? undefined : source),
      targetLanguage: target,
      provider: result.provider,
    });
  } catch (err) {
    if (err instanceof ProviderError) {
      return errorResponse(err.status, err.code, err.message);
    }
    return errorResponse(503, 'TRANSLATION_FAILED', 'Không thể dịch văn bản lúc này. Vui lòng thử lại sau.');
  }
};
