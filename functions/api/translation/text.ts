import { getSessionAuth } from '../../_lib/auth';
import { sanitizeText } from '../../_lib/community';
import { sha256Hex } from '../../_lib/crypto';
import { errorResponse, getClientIp, json, parseJsonBody, requireDb } from '../../_lib/http';
import { consumeAtomicQuota } from '../../_lib/quota';
import { consumeRateLimit } from '../../_lib/rateLimit';
import {
  DEFAULT_WORKERS_AI_DAILY_NEURON_LIMIT,
  estimateTranslationNeurons,
  ETHNIC_LANGUAGE_CODES,
  getTranslationConfig,
  OFFICIAL_PROVIDER_LANGUAGES,
  ProviderError,
  translateWithProvider,
} from '../../_lib/translation';
import type { Env } from '../../_lib/types';

const VALID_CODES = new Set(OFFICIAL_PROVIDER_LANGUAGES.map(l => l.code));
const IP_DAILY_CHAR_LIMIT = 10_000;
const USER_DAILY_CHAR_LIMIT = 20_000;
const DEFAULT_GLOBAL_DAILY_CHAR_LIMIT = 15_000;
const DEFAULT_GLOBAL_MONTHLY_CHAR_LIMIT = 450_000; // Safely below Google Cloud 500k free tier

export const onRequestPost: PagesFunction<Env> = async context => {
  const cfg = getTranslationConfig(context.env);
  if (!cfg.configured) {
    return errorResponse(503, 'TRANSLATION_NOT_CONFIGURED', cfg.notice);
  }

  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await getSessionAuth(db, context.request);
  const ipHash = await sha256Hex(getClientIp(context.request));
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const month = now.toISOString().slice(0, 7);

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

  if (source === 'auto' && !cfg.autoDetectSupported) {
    return errorResponse(
      400,
      'AUTO_DETECT_UNSUPPORTED',
      'Nhà cung cấp dịch hiện tại không hỗ trợ tự động nhận diện ngôn ngữ. Vui lòng chọn rõ ngôn ngữ nguồn.',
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

  // Request-count rate limit
  const [ipRate, userRate] = await Promise.all([
    consumeRateLimit(db, `translate:ip:${ipHash}`, 20, 15 * 60, 10 * 60),
    auth
      ? consumeRateLimit(db, `translate:user:${auth.user.id}`, 35, 15 * 60, 10 * 60)
      : Promise.resolve({ allowed: true, retryAfter: 0, remaining: 35 }),
  ]);

  if (!ipRate.allowed || !userRate.allowed) {
    const retryAfter = Math.max(ipRate.retryAfter, userRate.retryAfter);
    return errorResponse(
      429,
      'RATE_LIMITED',
      'Bạn đã gửi quá nhiều yêu cầu dịch trong thời gian ngắn. Vui lòng thử lại sau.',
      { retryAfter },
      { 'Retry-After': String(retryAfter) },
    );
  }

  // Atomic character-based cost protection checked BEFORE calling provider
  const charCount = textCheck.value.length;
  const globalDailyLimit =
    Number(context.env.TRANSLATION_DAILY_CHAR_LIMIT ?? DEFAULT_GLOBAL_DAILY_CHAR_LIMIT) ||
    DEFAULT_GLOBAL_DAILY_CHAR_LIMIT;
  const globalMonthlyLimit =
    Number(context.env.TRANSLATION_MONTHLY_CHAR_LIMIT ?? DEFAULT_GLOBAL_MONTHLY_CHAR_LIMIT) ||
    DEFAULT_GLOBAL_MONTHLY_CHAR_LIMIT;

  const monthlyQuota = await consumeAtomicQuota(db, `translate:chars:month:${month}`, charCount, globalMonthlyLimit);
  if (!monthlyQuota.allowed) {
    return errorResponse(
      429,
      'MONTHLY_CHAR_QUOTA_EXCEEDED',
      'Hệ thống dịch đã đạt hạn mức ký tự miễn phí trong tháng này để tránh phát sinh chi phí ngoài dự kiến.',
    );
  }

  const dailyQuota = await consumeAtomicQuota(db, `translate:chars:day:${today}`, charCount, globalDailyLimit);
  if (!dailyQuota.allowed) {
    return errorResponse(
      429,
      'DAILY_CHAR_QUOTA_EXCEEDED',
      'Hệ thống dịch đã đạt hạn mức ký tự trong ngày hôm nay. Vui lòng quay lại vào ngày mai.',
    );
  }

  const ipCharQuota = await consumeAtomicQuota(
    db,
    `translate:chars:ip:${ipHash}:${today}`,
    charCount,
    IP_DAILY_CHAR_LIMIT,
  );
  if (!ipCharQuota.allowed) {
    return errorResponse(429, 'IP_CHAR_QUOTA_EXCEEDED', 'Thiết bị của bạn đã đạt hạn mức ký tự dịch trong ngày.');
  }

  if (auth) {
    const userCharQuota = await consumeAtomicQuota(
      db,
      `translate:chars:user:${auth.user.id}:${today}`,
      charCount,
      USER_DAILY_CHAR_LIMIT,
    );
    if (!userCharQuota.allowed) {
      return errorResponse(
        429,
        'USER_CHAR_QUOTA_EXCEEDED',
        'Tài khoản của bạn đã đạt hạn mức ký tự dịch trong ngày.',
      );
    }
  }

  let estimatedNeurons = 0;
  if (cfg.provider === 'workers-ai') {
    estimatedNeurons = estimateTranslationNeurons(charCount);
    const dailyNeuronLimit =
      Number(context.env.WORKERS_AI_DAILY_NEURON_LIMIT ?? DEFAULT_WORKERS_AI_DAILY_NEURON_LIMIT) ||
      DEFAULT_WORKERS_AI_DAILY_NEURON_LIMIT;
    const neuronQuota = await consumeAtomicQuota(
      db,
      `workers-ai:neurons:day:${today}`,
      estimatedNeurons,
      dailyNeuronLimit,
    );
    if (!neuronQuota.allowed) {
      return errorResponse(
        429,
        'WORKERS_AI_DAILY_NEURON_LIMIT_EXCEEDED',
        'Hệ thống đã đạt hạn mức Neurons miễn phí trong ngày dành cho LANGSON CONNECT để bảo vệ gói Workers Free. Vui lòng quay lại vào ngày mai.',
      );
    }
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
      model: result.model,
      chunksProcessed: result.chunksProcessed,
      charsUsed: charCount,
      estimatedNeurons: estimatedNeurons || undefined,
    });
  } catch (err) {
    if (err instanceof ProviderError) {
      return errorResponse(err.status, err.code, err.message);
    }
    return errorResponse(503, 'TRANSLATION_FAILED', 'Không thể dịch văn bản lúc này. Vui lòng thử lại sau.');
  }
};
