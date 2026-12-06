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
  { code: 'de', name: 'Tiếng Đức', nativeName: 'Deutsch' },
  { code: 'es', name: 'Tiếng Tây Ban Nha', nativeName: 'Español' },
] as const;

export const ETHNIC_LANGUAGE_CODES = new Set(['tay', 'nung', 'dao', 'tyz', 'nut', 'ium']);

export const DEFAULT_WORKERS_AI_TRANSLATION_MODEL = '@cf/meta/m2m100-1.2b';
export const DEFAULT_WORKERS_AI_DAILY_NEURON_LIMIT = 4_000; // 40% of Workers Free 10,000 Neurons/day
const WORKERS_AI_CHUNK_MAX_CHARS = 420;

/**
 * Proper-noun glossary built from the 54 Explore items to prevent M2M100-1.2B
 * from literally translating local place/cultural names (e.g. "Lạng Sơn" -> "paint", "Mẫu Sơn" -> "monastery").
 * Ordered longest-first to avoid partial sub-matches.
 */
export const LANG_SON_GLOSSARY: readonly string[] = [
  'Cửa khẩu Quốc tế Hữu Nghị',
  'Thung lũng Bắc Sơn',
  'Đền Mẫu Đồng Đăng',
  'Phố đi bộ Kỳ Lừa',
  'Động Tam Thanh',
  'Chùa Tam Thanh',
  'Thành Nhà Mạc',
  'Đỉnh Mẫu Sơn',
  'Đỉnh Nà Lay',
  'Ải Chi Lăng',
  'Đền Kỳ Cùng',
  'Thác Đăng Mò',
  'Ga Đồng Đăng',
  'Bánh coóng phù',
  'Bánh áp chao',
  'Bánh ngải',
  'Đoàn Thành',
  'Chùa Thành',
  'Chùa Tiên',
  'Giếng Tiên',
  'Nàng Tô Thị',
  'Núi Tô Thị',
  'Quỳnh Sơn',
  'Lạng Sơn',
  'Mẫu Sơn',
  'Chi Lăng',
  'Bắc Sơn',
  'Tam Thanh',
  'Nhị Thanh',
  'Đồng Đăng',
  'Hữu Nghị',
  'Kỳ Lừa',
  'Kỳ Cùng',
  'Đăng Mò',
  'Nà Lay',
  'Xứ Lạng',
  'Bảo Lâm',
  'Mai Pha',
  'Thất Khê',
  'Bình Gia',
  'Lộc Bình',
  'Cao Lộc',
  'Tràng Định',
  'Hữu Lũng',
  'Văn Lãng',
  'Bắc Lệ',
  'Bắc Nga',
  'Bủng Kham',
  'Phài Lừa',
  'Ná Nhèm',
  'Lồng Tồng',
  'Tả Phủ',
  'Khâu nhục',
  'Phở chua',
  'Hát Then',
  'Đàn Tính',
] as const;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function protectGlossaryTerms(text: string): {
  protectedText: string;
  replacements: Array<{ token: string; original: string }>;
} {
  let result = text;
  const replacements: Array<{ token: string; original: string }> = [];
  let seed = 79101;

  for (const term of LANG_SON_GLOSSARY) {
    const regex = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegex(term)}(?![\\p{L}\\p{N}])`, 'giu');
    if (!regex.test(result)) continue;
    regex.lastIndex = 0;
    result = result.replace(regex, match => {
      while (result.includes(String(seed))) seed += 1;
      const token = String(seed++);
      replacements.push({ token, original: match });
      return token;
    });
  }

  return { protectedText: result, replacements };
}

export function restoreGlossaryTerms(
  translated: string,
  replacements: Array<{ token: string; original: string }>,
): { text: string; allRestored: boolean } {
  if (replacements.length === 0) return { text: translated, allRestored: true };
  let out = translated;
  let allRestored = true;

  for (const { token, original } of replacements) {
    if (!out.includes(token)) {
      allRestored = false;
      continue;
    }
    out = out.split(token).join(original);
  }

  // Ensure no leftover sentinel tokens remain
  if (replacements.some(r => out.includes(r.token))) {
    allRestored = false;
  }

  return { text: out, allRestored };
}

export type TranslationProviderName = 'unconfigured' | 'workers-ai' | 'google-cloud-v2' | 'libretranslate';

export interface TranslationConfigInfo {
  enabled: boolean;
  provider: TranslationProviderName;
  model?: string;
  configured: boolean;
  autoDetectSupported: boolean;
  maxChars: number;
  languages: readonly LanguageOption[];
  notice: string;
}

/**
 * Conservative Neuron estimate for @cf/meta/m2m100-1.2b:
 * Official pricing: $0.342 / 1M input tokens + $0.342 / 1M output tokens, 1,000 Neurons = $0.011
 * (~31.1 Neurons per 1,000 tokens). Assuming <= 0.5 tokens/char for Vietnamese/CJK and equal output length,
 * input+output tokens ~= charCount => ~0.032 Neurons/char.
 */
export function estimateTranslationNeurons(charCount: number): number {
  const safeChars = Math.max(1, Math.floor(charCount));
  const estimatedInputTokens = Math.ceil(safeChars / 2);
  const estimatedTotalTokens = estimatedInputTokens * 2;
  return Math.max(1, Math.ceil((estimatedTotalTokens * 32) / 1000));
}

export function splitTextIntoChunks(text: string, maxChunkChars = WORKERS_AI_CHUNK_MAX_CHARS): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];
  if (normalized.length <= maxChunkChars) return [normalized];

  const paragraphs = normalized.split(/\n{2,}/);
  const chunks: string[] = [];

  for (const para of paragraphs) {
    const cleanPara = para.trim();
    if (!cleanPara) continue;
    if (cleanPara.length <= maxChunkChars) {
      chunks.push(cleanPara);
      continue;
    }

    // Split long paragraph by sentence or newline
    const sentences = cleanPara.split(/(?<=[.!?。！？\n])\s+/);
    let current = '';
    for (const sentence of sentences) {
      if (!sentence) continue;
      if (sentence.length > maxChunkChars) {
        if (current) {
          chunks.push(current);
          current = '';
        }
        // Fallback word-level split
        const words = sentence.split(/\s+/);
        let buf = '';
        for (const w of words) {
          if (w.length > maxChunkChars) {
            if (buf) {
              chunks.push(buf);
              buf = '';
            }
            for (let i = 0; i < w.length; i += maxChunkChars) {
              chunks.push(w.slice(i, i + maxChunkChars));
            }
          } else if ((buf ? buf.length + 1 : 0) + w.length > maxChunkChars) {
            chunks.push(buf);
            buf = w;
          } else {
            buf = buf ? `${buf} ${w}` : w;
          }
        }
        if (buf) chunks.push(buf);
      } else if ((current ? current.length + 1 : 0) + sentence.length > maxChunkChars) {
        chunks.push(current);
        current = sentence;
      } else {
        current = current ? `${current} ${sentence}` : sentence;
      }
    }
    if (current) chunks.push(current);
  }

  return chunks;
}

export function getTranslationConfig(env: Env): TranslationConfigInfo {
  const enabled = env.TRANSLATION_ENABLED === 'true';
  const rawProvider = (env.TRANSLATION_PROVIDER ?? 'unconfigured').trim().toLowerCase();
  const provider: TranslationProviderName =
    rawProvider === 'workers-ai' || rawProvider === 'google-cloud-v2' || rawProvider === 'libretranslate'
      ? rawProvider
      : 'unconfigured';

  const workersAiAllowed = env.WORKERS_AI_ENABLED !== 'false';
  const model = (env.TRANSLATION_MODEL ?? DEFAULT_WORKERS_AI_TRANSLATION_MODEL).trim() || DEFAULT_WORKERS_AI_TRANSLATION_MODEL;

  const hasCredentials =
    provider === 'workers-ai'
      ? workersAiAllowed && Boolean(env.AI && typeof env.AI.run === 'function')
      : provider === 'google-cloud-v2'
        ? Boolean(env.TRANSLATION_API_KEY?.trim())
        : provider === 'libretranslate'
          ? Boolean(env.TRANSLATION_API_URL?.trim())
          : false;

  const configured = enabled && hasCredentials;

  let notice = '';
  if (!enabled || provider === 'unconfigured') {
    notice =
      'Dịch vụ dịch máy chủ chưa được kích hoạt (chưa cấu hình credential nhà cung cấp). Trình duyệt Chrome hỗ trợ gói ngôn ngữ vẫn có thể dùng dịch tại chỗ Việt–Anh, hoặc dùng Hội thoại Việt–Anh và Từ điển dân tộc.';
  } else if (provider === 'workers-ai' && !workersAiAllowed) {
    notice =
      'Cloudflare Workers AI đang tạm tắt qua cờ cấu hình (WORKERS_AI_ENABLED=false) để bảo vệ hạn mức miễn phí.';
  } else if (!hasCredentials) {
    notice =
      provider === 'workers-ai'
        ? 'Nhà cung cấp Cloudflare Workers AI đã được chọn nhưng thiếu binding env.AI trên Cloudflare Pages.'
        : 'Nhà cung cấp dịch đã được chọn nhưng thiếu khóa cấu hình (Secret) trên máy chủ. Vui lòng thiết lập Cloudflare Secret trước khi sử dụng.';
  } else if (provider === 'workers-ai') {
    notice = `Đang sử dụng Cloudflare Workers AI (${model}, gói miễn phí, Zero Data Retention). Vui lòng chọn rõ ngôn ngữ nguồn và ngôn ngữ đích.`;
  } else {
    notice = `Đang sử dụng dịch vụ dịch phía máy chủ (${provider}) với danh sách ngôn ngữ đã kiểm chứng.`;
  }

  return {
    enabled,
    provider,
    model: provider === 'workers-ai' ? model : undefined,
    configured,
    // @cf/meta/m2m100-1.2b defaults omitted source_lang to English and does NOT auto-detect
    autoDetectSupported: configured && provider !== 'workers-ai',
    maxChars: 2500,
    languages: OFFICIAL_PROVIDER_LANGUAGES,
    notice,
  };
}

export interface TranslateResult {
  translatedText: string;
  detectedSourceLanguage?: string;
  provider: TranslationProviderName;
  model?: string;
  chunksProcessed?: number;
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
    if (cfg.provider === 'workers-ai') {
      if (!env.AI || typeof env.AI.run !== 'function') {
        throw new ProviderError(503, 'TRANSLATION_NOT_CONFIGURED', cfg.notice);
      }
      if (!input.source || input.source === 'auto') {
        throw new ProviderError(
          400,
          'AUTO_DETECT_UNSUPPORTED',
          'Mô hình dịch Cloudflare Workers AI không hỗ trợ tự động nhận diện ngôn ngữ. Vui lòng chọn rõ ngôn ngữ nguồn.',
        );
      }
      const model = cfg.model ?? DEFAULT_WORKERS_AI_TRANSLATION_MODEL;
      const chunks = splitTextIntoChunks(input.text, WORKERS_AI_CHUNK_MAX_CHARS);
      const translatedChunks: string[] = [];

      const runWithTimeout = async <T,>(promise: Promise<T>, ms: number): Promise<T> => {
        let timeoutId: ReturnType<typeof setTimeout> | undefined;
        const timeoutPromise = new Promise<never>((_, reject) => {
          timeoutId = setTimeout(() => {
            reject(new ProviderError(504, 'UPSTREAM_TIMEOUT', 'Yêu cầu dịch quá thời gian chờ. Vui lòng thử lại.'));
          }, ms);
        });
        try {
          return await Promise.race([promise, timeoutPromise]);
        } finally {
          if (timeoutId) clearTimeout(timeoutId);
        }
      };

      for (const chunk of chunks) {
        const useGlossary = input.source === 'vi';
        const { protectedText, replacements } = useGlossary
          ? protectGlossaryTerms(chunk)
          : { protectedText: chunk, replacements: [] };

        const invokeChunk = async (payloadText: string): Promise<string> => {
          let raw: unknown;
          try {
            raw = await runWithTimeout(
              env.AI!.run(model, {
                text: payloadText,
                source_lang: input.source,
                target_lang: input.target,
              }),
              15_000,
            );
          } catch (aiErr) {
            if (aiErr instanceof ProviderError) throw aiErr;
            const msg = aiErr instanceof Error ? aiErr.message.toLowerCase() : String(aiErr).toLowerCase();
            if (msg.includes('429') || msg.includes('quota') || msg.includes('limit') || msg.includes('neurons')) {
              throw new ProviderError(
                429,
                'WORKERS_AI_QUOTA_EXCEEDED',
                'Cloudflare Workers AI đã chạm hạn mức miễn phí trong ngày (10.000 Neurons). Hệ thống không tự chuyển sang dịch vụ trả phí — vui lòng thử lại vào ngày mai.',
              );
            }
            throw new ProviderError(503, 'UPSTREAM_ERROR', 'Dịch vụ Cloudflare Workers AI tạm thời gặp lỗi. Vui lòng thử lại sau.');
          }
          const parsed = raw as { translated_text?: string } | null;
          const piece = typeof parsed?.translated_text === 'string' ? parsed.translated_text.trim() : '';
          if (!piece) {
            throw new ProviderError(503, 'UPSTREAM_EMPTY', 'Cloudflare Workers AI không trả về bản dịch hợp lệ.');
          }
          return piece;
        };

        let piece = await invokeChunk(protectedText);
        if (replacements.length > 0) {
          const restored = restoreGlossaryTerms(piece, replacements);
          if (restored.allRestored) {
            piece = restored.text;
          } else {
            // Safe fallback: re-translate raw chunk without placeholders so no broken placeholder ever leaks
            piece = await invokeChunk(chunk);
          }
        }
        translatedChunks.push(piece);
      }

      return {
        translatedText: translatedChunks.join('\n\n'),
        detectedSourceLanguage: input.source,
        provider: 'workers-ai',
        model,
        chunksProcessed: chunks.length,
      };
    }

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
