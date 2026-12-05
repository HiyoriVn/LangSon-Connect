import type { Env } from './types';

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
}

export const OFFICIAL_PROVIDER_LANGUAGES: readonly LanguageOption[] = [
  { code: 'vi', name: 'Tiếng Việt', nativeName: 'Tiếng Việt' },
  { code: 'en', name: 'Tiếng Anh', nativeName: 'English' },
  { code: 'zh', name: 'Tiếng Trung (Giản thể)', nativeName: '中文 (简体)' },
  { code: 'fr', name: 'Tiếng Pháp', nativeName: 'Français' },
  { code: 'ja', name: 'Tiếng Nhật', nativeName: '日本語' },
  { code: 'ko', name: 'Tiếng Hàn', nativeName: '한국어' },
  { code: 'th', name: 'Tiếng Thái', nativeName: 'ไทย' },
] as const;

export const ETHNIC_LANGUAGE_CODES = new Set(['tay', 'nung', 'dao', 'tyz', 'nut', 'ium']);

export type TranslationProviderName = 'unconfigured' | 'google-cloud-v2' | 'libretranslate';

export interface TranslationConfigInfo {
  enabled: boolean;
  provider: TranslationProviderName;
  configured: boolean;
  autoDetectSupported: boolean;
  maxChars: number;
  languages: readonly LanguageOption[];
  notice: string;
}

export function getTranslationConfig(env: Env): TranslationConfigInfo {
  const enabled = env.TRANSLATION_ENABLED === 'true';
  const rawProvider = (env.TRANSLATION_PROVIDER ?? 'unconfigured').trim().toLowerCase();
  const provider: TranslationProviderName =
    rawProvider === 'google-cloud-v2' || rawProvider === 'libretranslate'
      ? rawProvider
      : 'unconfigured';

  const hasCredentials =
    provider === 'google-cloud-v2'
      ? Boolean(env.TRANSLATION_API_KEY?.trim())
      : provider === 'libretranslate'
        ? Boolean(env.TRANSLATION_API_URL?.trim())
        : false;

  const configured = enabled && hasCredentials;

  let notice = '';
  if (!enabled || provider === 'unconfigured') {
    notice =
      'Dịch vụ dịch máy chủ chưa được kích hoạt (chưa cấu hình credential nhà cung cấp). Trình duyệt Chrome hỗ trợ gói ngôn ngữ vẫn có thể dùng dịch tại chỗ Việt–Anh, hoặc dùng Hội thoại Việt–Anh và Từ điển dân tộc.';
  } else if (!hasCredentials) {
    notice =
      'Nhà cung cấp dịch đã được chọn nhưng thiếu khóa cấu hình (Secret) trên máy chủ. Vui lòng thiết lập Cloudflare Secret trước khi sử dụng.';
  } else {
    notice = `Đang sử dụng dịch vụ dịch phía máy chủ (${provider}) với danh sách ngôn ngữ đã kiểm chứng.`;
  }

  return {
    enabled,
    provider,
    configured,
    autoDetectSupported: configured,
    maxChars: 2500,
    languages: OFFICIAL_PROVIDER_LANGUAGES,
    notice,
  };
}

export interface TranslateResult {
  translatedText: string;
  detectedSourceLanguage?: string;
  provider: TranslationProviderName;
}

export class ProviderError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function translateWithProvider(
  env: Env,
  input: { text: string; source: string; target: string },
  fetchImpl: typeof fetch = fetch,
): Promise<TranslateResult> {
  const cfg = getTranslationConfig(env);
  if (!cfg.configured) {
    throw new ProviderError(503, 'TRANSLATION_NOT_CONFIGURED', cfg.notice);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);

  try {
    if (cfg.provider === 'google-cloud-v2') {
      const apiKey = env.TRANSLATION_API_KEY!.trim();
      const body: Record<string, string> = {
        q: input.text,
        target: input.target,
        format: 'text',
      };
      if (input.source !== 'auto') body.source = input.source;

      const res = await fetchImpl(
        `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: controller.signal,
        },
      );

      if (res.status === 429) {
        throw new ProviderError(429, 'UPSTREAM_RATE_LIMITED', 'Dịch vụ dịch đang quá tải. Vui lòng thử lại sau ít phút.');
      }
      if (!res.ok) {
        throw new ProviderError(503, 'UPSTREAM_ERROR', 'Dịch vụ dịch phía máy chủ tạm thời gặp lỗi.');
      }

      const data = (await res.json()) as {
        data?: { translations?: Array<{ translatedText?: string; detectedSourceLanguage?: string }> };
      };
      const first = data?.data?.translations?.[0];
      if (!first?.translatedText) {
        throw new ProviderError(503, 'UPSTREAM_EMPTY', 'Dịch vụ không trả về bản dịch hợp lệ.');
      }
      return {
        translatedText: first.translatedText,
        detectedSourceLanguage: first.detectedSourceLanguage,
        provider: 'google-cloud-v2',
      };
    }

    if (cfg.provider === 'libretranslate') {
      const baseUrl = env.TRANSLATION_API_URL!.trim().replace(/\/+$/, '');
      const payload: Record<string, string> = {
        q: input.text,
        source: input.source,
        target: input.target,
        format: 'text',
      };
      if (env.TRANSLATION_API_KEY?.trim()) {
        payload.api_key = env.TRANSLATION_API_KEY.trim();
      }

      const res = await fetchImpl(`${baseUrl}/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (res.status === 429) {
        throw new ProviderError(429, 'UPSTREAM_RATE_LIMITED', 'Dịch vụ dịch đang quá tải. Vui lòng thử lại sau.');
      }
      if (!res.ok) {
        throw new ProviderError(503, 'UPSTREAM_ERROR', 'Dịch vụ dịch tạm thời không phản hồi.');
      }

      const data = (await res.json()) as {
        translatedText?: string;
        detectedLanguage?: { language?: string };
      };
      if (!data?.translatedText) {
        throw new ProviderError(503, 'UPSTREAM_EMPTY', 'Dịch vụ không trả về bản dịch hợp lệ.');
      }
      return {
        translatedText: data.translatedText,
        detectedSourceLanguage: data.detectedLanguage?.language,
        provider: 'libretranslate',
      };
    }

    throw new ProviderError(503, 'TRANSLATION_NOT_CONFIGURED', cfg.notice);
  } catch (err) {
    if (err instanceof ProviderError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ProviderError(504, 'UPSTREAM_TIMEOUT', 'Yêu cầu dịch quá thời gian chờ. Vui lòng thử lại.');
    }
    throw new ProviderError(503, 'UPSTREAM_NETWORK_ERROR', 'Không thể kết nối tới dịch vụ dịch thuật.');
  } finally {
    clearTimeout(timer);
  }
}
